import { z } from "zod";

/** Accepts 9876543210, +91 98765 43210, 098765-43210 ... returns the 10 digits. */
export function normalizeIndianPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2)
    : digits.length === 11 && digits.startsWith("0") ? digits.slice(1)
    : digits;
  return /^[6-9]\d{9}$/.test(local) ? local : null;
}

const phone = z
  .string()
  .transform((v, ctx) => {
    const n = normalizeIndianPhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit mobile number" });
      return z.NEVER;
    }
    return n;
  });

export const bookingInput = z.object({
  slug: z.string().min(1).max(60),
  serviceId: z.uuid(),
  startsAt: z.iso.datetime({ offset: true }),
  name: z.string().trim().min(2, "Enter your name").max(60),
  phone,
});

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/, "3-40 letters, numbers or hyphens");

export const businessInput = z.object({
  name: z.string().trim().min(2).max(60),
  slug: slugSchema,
  phone: z.string().trim().max(20).optional(),
  openTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  closeTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  slotMinutes: z.coerce.number().int().min(10).max(120),
  workingDays: z.array(z.coerce.number().int().min(0).max(6)).min(1),
}).refine((v) => v.openTime < v.closeTime, { message: "Closing time must be after opening time", path: ["closeTime"] });

export const serviceInput = z.object({
  name: z.string().trim().min(2).max(60),
  durationMin: z.coerce.number().int().min(10).max(480),
  priceInr: z.coerce.number().int().min(0).max(1_000_000),
});
