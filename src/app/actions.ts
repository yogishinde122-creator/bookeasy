"use server";

import { redirect } from "next/navigation";

import { getDb } from "@/db";
import { availableSlots, createBooking } from "@/lib/bookings";
import { formatIST } from "@/lib/slots";
import { bookingInput } from "@/lib/validation";

export type Slot = { iso: string; label: string };

export async function getSlotsAction(slug: string, serviceId: string, date: string): Promise<Slot[]> {
  if (typeof slug !== "string" || typeof serviceId !== "string" || typeof date !== "string") return [];
  const slots = await availableSlots(getDb(), slug, serviceId, date);
  return slots.map((s) => ({
    iso: s.toISOString(),
    label: formatIST(s, { hour: "numeric", minute: "2-digit", hour12: true }),
  }));
}

export type BookingFormState = { error?: string };

export async function createBookingAction(_prev: BookingFormState, formData: FormData): Promise<BookingFormState> {
  // Hidden field that real people never fill in; simple bot trap.
  if (formData.get("website")) return { error: "Something went wrong. Please try again." };

  const parsed = bookingInput.safeParse({
    slug: formData.get("slug"),
    serviceId: formData.get("serviceId"),
    startsAt: formData.get("startsAt"),
    name: formData.get("name"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check your details." };

  const { slug, serviceId, startsAt, name, phone } = parsed.data;
  const result = await createBooking(getDb(), { slug, serviceId, startsAt: new Date(startsAt), name, phone });
  if (!result.ok) {
    if (result.reason === "slot_unavailable") return { error: "Sorry, that time was just taken. Please pick another slot." };
    if (result.reason === "too_many_open") return { error: "This number already has several upcoming bookings. Please call the shop." };
    return { error: "This service is no longer available." };
  }
  redirect(`/b/${slug}/booked/${result.id}`);
}
