import { and, asc, eq, gte, lt, ne } from "drizzle-orm";

import type { DB } from "@/db";
import { booking, business, service, type BookingStatus } from "@/db/schema";
import { generateSlots, isValidSlot, type SlotRules } from "./slots";

const MAX_OPEN_PER_PHONE = 3;

export async function getBusinessBySlug(db: DB, slug: string) {
  const [row] = await db.select().from(business).where(eq(business.slug, slug)).limit(1);
  return row ?? null;
}

export async function getBusinessByOwner(db: DB, ownerId: string) {
  const [row] = await db.select().from(business).where(eq(business.ownerId, ownerId)).limit(1);
  return row ?? null;
}

export async function listActiveServices(db: DB, businessId: string) {
  return db
    .select()
    .from(service)
    .where(and(eq(service.businessId, businessId), eq(service.active, true)))
    .orderBy(asc(service.name));
}

async function rulesFor(db: DB, biz: typeof business.$inferSelect, durationMin: number, date: string, now: Date): Promise<SlotRules> {
  const dayStart = new Date(`${date}T00:00:00+05:30`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 3600_000);
  const rows = await db
    .select({ startsAt: booking.startsAt, endsAt: booking.endsAt })
    .from(booking)
    .where(
      and(
        eq(booking.businessId, biz.id),
        ne(booking.status, "cancelled"),
        lt(booking.startsAt, dayEnd),
        gte(booking.endsAt, dayStart),
      ),
    );
  return {
    date,
    openTime: biz.openTime,
    closeTime: biz.closeTime,
    slotMinutes: biz.slotMinutes,
    durationMin,
    workingDays: biz.workingDays,
    booked: rows,
    now,
  };
}

export async function availableSlots(db: DB, slug: string, serviceId: string, date: string, now = new Date()) {
  const biz = await getBusinessBySlug(db, slug);
  if (!biz) return [];
  const [svc] = await db
    .select()
    .from(service)
    .where(and(eq(service.id, serviceId), eq(service.businessId, biz.id), eq(service.active, true)))
    .limit(1);
  if (!svc) return [];
  return generateSlots(await rulesFor(db, biz, svc.durationMin, date, now));
}

export type CreateBookingResult =
  | { ok: true; id: string }
  | { ok: false; reason: "not_found" | "slot_unavailable" | "too_many_open" };

export async function createBooking(
  db: DB,
  input: { slug: string; serviceId: string; startsAt: Date; name: string; phone: string },
  now = new Date(),
): Promise<CreateBookingResult> {
  const biz = await getBusinessBySlug(db, input.slug);
  if (!biz) return { ok: false, reason: "not_found" };
  const [svc] = await db
    .select()
    .from(service)
    .where(and(eq(service.id, input.serviceId), eq(service.businessId, biz.id), eq(service.active, true)))
    .limit(1);
  if (!svc) return { ok: false, reason: "not_found" };

  // Re-check on the server: never trust the time the browser sent.
  const date = new Date(input.startsAt.getTime() + 330 * 60_000).toISOString().slice(0, 10);
  const rules = await rulesFor(db, biz, svc.durationMin, date, now);
  if (!isValidSlot(rules, input.startsAt)) return { ok: false, reason: "slot_unavailable" };

  // Simple abuse limit: a phone number can hold only a few upcoming open bookings.
  const open = await db
    .select({ id: booking.id })
    .from(booking)
    .where(
      and(
        eq(booking.businessId, biz.id),
        eq(booking.customerPhone, input.phone),
        gte(booking.startsAt, now),
        ne(booking.status, "cancelled"),
        ne(booking.status, "completed"),
      ),
    );
  if (open.length >= MAX_OPEN_PER_PHONE) return { ok: false, reason: "too_many_open" };

  try {
    const [row] = await db
      .insert(booking)
      .values({
        businessId: biz.id,
        serviceId: svc.id,
        customerName: input.name,
        customerPhone: input.phone,
        startsAt: input.startsAt,
        endsAt: new Date(input.startsAt.getTime() + svc.durationMin * 60_000),
      })
      .returning({ id: booking.id });
    return { ok: true, id: row.id };
  } catch (e) {
    // 23P01 = exclusion_violation: someone booked the same time a moment earlier.
    if (isPgError(e, "23P01")) return { ok: false, reason: "slot_unavailable" };
    throw e;
  }
}

function isPgError(e: unknown, code: string): boolean {
  let cur: unknown = e;
  for (let i = 0; i < 3 && cur; i++) {
    if (typeof cur === "object" && (cur as { code?: string }).code === code) return true;
    cur = (cur as { cause?: unknown }).cause;
  }
  return false;
}

export async function getBookingPublic(db: DB, slug: string, id: string) {
  const biz = await getBusinessBySlug(db, slug);
  if (!biz) return null;
  const [row] = await db
    .select({ b: booking, serviceName: service.name })
    .from(booking)
    .innerJoin(service, eq(service.id, booking.serviceId))
    .where(and(eq(booking.id, id), eq(booking.businessId, biz.id)))
    .limit(1);
  return row ? { biz, ...row } : null;
}

export async function listUpcomingBookings(db: DB, businessId: string, from = new Date()) {
  return db
    .select({ b: booking, serviceName: service.name })
    .from(booking)
    .innerJoin(service, eq(service.id, booking.serviceId))
    .where(and(eq(booking.businessId, businessId), gte(booking.endsAt, from)))
    .orderBy(asc(booking.startsAt));
}

const ALLOWED_MOVES: Record<BookingStatus, BookingStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

/** The business id comes from the logged-in owner, so one shop can never touch another's data. */
export async function setBookingStatus(db: DB, businessId: string, bookingId: string, next: BookingStatus) {
  const [cur] = await db
    .select({ status: booking.status })
    .from(booking)
    .where(and(eq(booking.id, bookingId), eq(booking.businessId, businessId)))
    .limit(1);
  if (!cur || !ALLOWED_MOVES[cur.status].includes(next)) return false;
  await db.update(booking).set({ status: next }).where(and(eq(booking.id, bookingId), eq(booking.businessId, businessId)));
  return true;
}
