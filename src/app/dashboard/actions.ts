"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getDb } from "@/db";
import { BOOKING_STATUSES, business, service, type BookingStatus } from "@/db/schema";
import { setBookingStatus } from "@/lib/bookings";
import { requireOwner } from "@/lib/session";
import { businessInput, serviceInput } from "@/lib/validation";

export type FormState = { error?: string; ok?: boolean };

function parseBusiness(formData: FormData) {
  return businessInput.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    phone: formData.get("phone") || undefined,
    openTime: formData.get("openTime"),
    closeTime: formData.get("closeTime"),
    slotMinutes: formData.get("slotMinutes"),
    workingDays: formData.getAll("workingDays"),
  });
}

export async function createBusinessAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, biz } = await requireOwner();
  if (biz) redirect("/dashboard");
  const parsed = parseBusiness(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  try {
    await getDb().insert(business).values({ ...parsed.data, ownerId: user.id });
  } catch (e) {
    if (JSON.stringify(e, Object.getOwnPropertyNames(e)).includes("23505")) return { error: "That web address is taken. Try another." };
    throw e;
  }
  redirect("/dashboard/services");
}

export async function updateBusinessAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { biz } = await requireOwner();
  if (!biz) redirect("/dashboard");
  const parsed = parseBusiness(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { slug: _ignored, ...rest } = parsed.data; // the public link never changes after creation
  void _ignored;
  await getDb().update(business).set(rest).where(eq(business.id, biz.id));
  revalidatePath("/dashboard/settings");
  return { ok: true };
}

export async function addServiceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { biz } = await requireOwner();
  if (!biz) redirect("/dashboard");
  const parsed = serviceInput.safeParse({
    name: formData.get("name"),
    durationMin: formData.get("durationMin"),
    priceInr: formData.get("priceInr"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  await getDb().insert(service).values({ ...parsed.data, businessId: biz.id });
  revalidatePath("/dashboard/services");
  return { ok: true };
}

export async function toggleServiceAction(formData: FormData) {
  const { biz } = await requireOwner();
  if (!biz) return;
  const id = String(formData.get("id"));
  const active = formData.get("active") === "true";
  await getDb()
    .update(service)
    .set({ active: !active })
    .where(and(eq(service.id, id), eq(service.businessId, biz.id)));
  revalidatePath("/dashboard/services");
}

export async function setStatusAction(formData: FormData) {
  const { biz } = await requireOwner();
  if (!biz) return;
  const next = String(formData.get("status")) as BookingStatus;
  if (!BOOKING_STATUSES.includes(next)) return;
  await setBookingStatus(getDb(), biz.id, String(formData.get("id")), next);
  revalidatePath("/dashboard");
}
