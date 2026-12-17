/**
 * Pure slot logic. All business hours are treated as India time (IST, UTC+05:30,
 * no daylight saving), so a "10:00" opening time always means 10:00 in India.
 */
export const IST_OFFSET = "+05:30";
export const MAX_DAYS_AHEAD = 30;

export type Interval = { startsAt: Date; endsAt: Date };

export type SlotRules = {
  date: string; // YYYY-MM-DD (India date)
  openTime: string; // HH:MM
  closeTime: string; // HH:MM
  slotMinutes: number;
  durationMin: number;
  workingDays: number[]; // 0 = Sunday ... 6 = Saturday
  booked: Interval[]; // existing non-cancelled bookings
  now: Date;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function istInstant(date: string, time: string): Date {
  return new Date(`${date}T${time}:00${IST_OFFSET}`);
}

export function istToday(now: Date): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00${IST_OFFSET}`);
  d.setUTCDate(d.getUTCDate() + days);
  return new Date(d.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

export function weekdayOf(date: string): number {
  return new Date(`${date}T12:00:00${IST_OFFSET}`).getUTCDay();
}

export function isBookableDate(date: string, now: Date): boolean {
  if (!DATE_RE.test(date) || Number.isNaN(new Date(`${date}T00:00:00${IST_OFFSET}`).getTime())) {
    return false;
  }
  const today = istToday(now);
  return date >= today && date <= addDays(today, MAX_DAYS_AHEAD);
}

/** Start times (as Date) a customer may pick for the given service duration. */
export function generateSlots(rules: SlotRules): Date[] {
  const { date, openTime, closeTime, slotMinutes, durationMin, workingDays, booked, now } = rules;
  if (!isBookableDate(date, now)) return [];
  if (!TIME_RE.test(openTime) || !TIME_RE.test(closeTime)) return [];
  if (slotMinutes < 5 || durationMin < 1) return [];
  if (!workingDays.includes(weekdayOf(date))) return [];

  const open = istInstant(date, openTime).getTime();
  const close = istInstant(date, closeTime).getTime();
  const step = slotMinutes * 60_000;
  const length = durationMin * 60_000;

  const slots: Date[] = [];
  for (let start = open; start + length <= close; start += step) {
    const end = start + length;
    if (start <= now.getTime()) continue;
    const clashes = booked.some(
      (b) => start < b.endsAt.getTime() && end > b.startsAt.getTime(),
    );
    if (!clashes) slots.push(new Date(start));
  }
  return slots;
}

export function isValidSlot(rules: SlotRules, startsAt: Date): boolean {
  return generateSlots(rules).some((s) => s.getTime() === startsAt.getTime());
}

export function formatIST(d: Date, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...opts }).format(d);
}
