import { describe, expect, it } from "vitest";

import { generateSlots, isBookableDate, weekdayOf, type SlotRules } from "@/lib/slots";

// 2026-12-17 06:00 UTC = 11:30 IST (a Thursday)
const NOW = new Date("2026-12-17T06:00:00Z");

const base = (over: Partial<SlotRules> = {}): SlotRules => ({
  date: "2026-12-18",
  openTime: "10:00",
  closeTime: "12:00",
  slotMinutes: 30,
  durationMin: 30,
  workingDays: [0, 1, 2, 3, 4, 5, 6],
  booked: [],
  now: NOW,
  ...over,
});

const labels = (d: Date[]) => d.map((x) => x.toISOString());

describe("generateSlots", () => {
  it("creates slots inside opening hours (IST)", () => {
    expect(labels(generateSlots(base()))).toEqual([
      "2026-12-18T04:30:00.000Z", // 10:00 IST
      "2026-12-18T05:00:00.000Z",
      "2026-12-18T05:30:00.000Z",
      "2026-12-18T06:00:00.000Z", // 11:30 IST
    ]);
  });

  it("does not offer a slot that would end after closing", () => {
    const slots = generateSlots(base({ durationMin: 60 }));
    expect(slots).toHaveLength(3); // 10:00, 10:30, 11:00 (ends 12:00)
  });

  it("removes slots that overlap an existing booking", () => {
    const booked = [{ startsAt: new Date("2026-12-18T05:00:00Z"), endsAt: new Date("2026-12-18T05:30:00Z") }];
    const slots = labels(generateSlots(base({ booked })));
    expect(slots).not.toContain("2026-12-18T05:00:00.000Z");
    expect(slots).toContain("2026-12-18T04:30:00.000Z");
  });

  it("a long service is blocked by a booking in the middle of it", () => {
    const booked = [{ startsAt: new Date("2026-12-18T05:00:00Z"), endsAt: new Date("2026-12-18T05:30:00Z") }];
    const slots = labels(generateSlots(base({ durationMin: 60, booked })));
    expect(slots).not.toContain("2026-12-18T04:30:00.000Z"); // 10:00-11:00 clashes with 10:30-11:00
  });

  it("hides times that have already passed today", () => {
    const slots = generateSlots(base({ date: "2026-12-17", openTime: "10:00", closeTime: "13:00" }));
    expect(slots[0].toISOString()).toBe("2026-12-17T06:30:00.000Z"); // 12:00 IST, after 11:30 now
  });

  it("returns nothing on a non-working day", () => {
    expect(weekdayOf("2026-12-20")).toBe(0); // Sunday
    expect(generateSlots(base({ date: "2026-12-20", workingDays: [1, 2, 3, 4, 5, 6] }))).toEqual([]);
  });

  it("rejects past dates, far-future dates and garbage", () => {
    expect(isBookableDate("2026-12-16", NOW)).toBe(false);
    expect(isBookableDate("2027-02-01", NOW)).toBe(false);
    expect(isBookableDate("not-a-date", NOW)).toBe(false);
    expect(isBookableDate("2026-12-17", NOW)).toBe(true);
  });
});
