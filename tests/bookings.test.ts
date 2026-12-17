import { beforeAll, describe, expect, it } from "vitest";

import { schema } from "@/db";
import type { DB } from "@/db";
import {
  availableSlots,
  createBooking,
  getBookingPublic,
  listUpcomingBookings,
  setBookingStatus,
} from "@/lib/bookings";
import { normalizeIndianPhone } from "@/lib/validation";
import { seedShop, testDb } from "./helpers";

const NOW = new Date("2026-12-17T06:00:00Z");
const DAY = "2026-12-18";
const T10 = new Date("2026-12-18T04:30:00Z"); // 10:00 IST

let db: DB;
let svcId: string;

beforeAll(async () => {
  ({ db } = await testDb());
  const { svc } = await seedShop(db);
  svcId = svc.id;
});

const book = (startsAt: Date, phone = "9876543210", name = "Asha") =>
  createBooking(db, { slug: "test-salon", serviceId: svcId, startsAt, name, phone }, NOW);

describe("booking flow", () => {
  it("lists free slots, books one, and then it is no longer offered", async () => {
    const before = await availableSlots(db, "test-salon", svcId, DAY, NOW);
    expect(before.some((s) => s.getTime() === T10.getTime())).toBe(true);

    const r = await book(T10);
    expect(r.ok).toBe(true);

    const after = await availableSlots(db, "test-salon", svcId, DAY, NOW);
    expect(after.some((s) => s.getTime() === T10.getTime())).toBe(false);
  });

  it("refuses to book the same slot twice", async () => {
    const again = await book(T10, "9123456780", "Ravi");
    expect(again).toEqual({ ok: false, reason: "slot_unavailable" });
  });

  it("refuses times that are not real slots", async () => {
    expect(await book(new Date("2026-12-18T04:45:00Z"), "9000000001")).toEqual({ ok: false, reason: "slot_unavailable" });
    expect(await book(new Date("2026-12-18T18:00:00Z"), "9000000002")).toEqual({ ok: false, reason: "slot_unavailable" });
    expect(await book(new Date("2026-12-16T04:30:00Z"), "9000000003")).toEqual({ ok: false, reason: "slot_unavailable" });
  });

  it("the database constraint blocks an overlap even if the app check is bypassed", async () => {
    const [biz] = await db.select().from(schema.business);
    await expect(
      db.insert(schema.booking).values({
        businessId: biz.id,
        serviceId: svcId,
        customerName: "Hacker",
        customerPhone: "9999999999",
        startsAt: new Date("2026-12-18T04:45:00Z"),
        endsAt: new Date("2026-12-18T05:15:00Z"),
      }),
    ).rejects.toBeTruthy();
  });

  it("two people booking the same slot at the same moment: exactly one wins", async () => {
    const slot = new Date("2026-12-18T05:30:00Z");
    const results = await Promise.all([book(slot, "9111111111", "A"), book(slot, "9222222222", "B")]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok)).toHaveLength(1);
  });

  it("limits how many open bookings one phone number can hold", async () => {
    const phone = "9333333333";
    const slots = [new Date("2026-12-18T06:00:00Z"), new Date("2026-12-18T06:30:00Z"), new Date("2026-12-18T07:00:00Z")];
    for (const s of slots) expect((await book(s, phone)).ok).toBe(true);
    expect(await book(new Date("2026-12-19T04:30:00Z"), phone)).toEqual({ ok: false, reason: "too_many_open" });
  });

  it("a cancelled booking frees the slot again", async () => {
    const list = await listUpcomingBookings(db, (await db.select().from(schema.business))[0].id, NOW);
    const first = list.find((x) => x.b.startsAt.getTime() === T10.getTime())!;
    const [biz] = await db.select().from(schema.business);

    expect(await setBookingStatus(db, biz.id, first.b.id, "cancelled")).toBe(true);
    expect((await book(T10, "9444444444", "Meera")).ok).toBe(true);
  });

  it("status changes follow the allowed order and stay inside the shop", async () => {
    const [biz] = await db.select().from(schema.business);
    const list = await listUpcomingBookings(db, biz.id, NOW);
    const pending = list.find((x) => x.b.status === "pending")!;

    expect(await setBookingStatus(db, biz.id, pending.b.id, "completed")).toBe(false); // must confirm first
    expect(await setBookingStatus(db, biz.id, pending.b.id, "confirmed")).toBe(true);
    expect(await setBookingStatus(db, biz.id, pending.b.id, "completed")).toBe(true);
    expect(await setBookingStatus(db, biz.id, pending.b.id, "pending")).toBe(false);

    const otherShop = "00000000-0000-4000-8000-000000000000";
    expect(await setBookingStatus(db, otherShop, list[1].b.id, "cancelled")).toBe(false);
  });

  it("a confirmation page only opens for the matching shop", async () => {
    const [biz] = await db.select().from(schema.business);
    const any = (await listUpcomingBookings(db, biz.id, NOW))[0];
    expect(await getBookingPublic(db, "test-salon", any.b.id)).not.toBeNull();
    expect(await getBookingPublic(db, "other-shop", any.b.id)).toBeNull();
  });
});

describe("phone numbers", () => {
  it.each([
    ["9876543210", "9876543210"],
    ["+91 98765 43210", "9876543210"],
    ["098765-43210", "9876543210"],
  ])("accepts %s", (input, out) => expect(normalizeIndianPhone(input)).toBe(out));

  it.each(["12345", "5876543210", "abc", ""])("rejects %s", (input) => expect(normalizeIndianPhone(input)).toBeNull());
});
