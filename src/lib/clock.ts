/**
 * Türkiye wall-clock time, independent of the device time zone.
 * Türkiye has stayed on UTC+3 all year since 2016, so plain arithmetic is exact here.
 *
 * Dates are "YYYY-MM-DD" strings. Times of day are minutes after midnight.
 */
const OFFSET_MS = 3 * 3_600_000;
const DAY_MS = 86_400_000;

export const MINUTES_PER_DAY = 1440;

/** Today's date in Türkiye. */
export function trDate(epochMs: number): string {
  return new Date(epochMs + OFFSET_MS).toISOString().slice(0, 10);
}

/** Minutes after midnight in Türkiye, with the seconds as a fraction. */
export function trMinutes(epochMs: number): number {
  return ((epochMs + OFFSET_MS) % DAY_MS) / 60_000;
}

/** The instant at which a Türkiye clock shows `minutes` on `date`. */
export function epochAt(date: string, minutes: number): number {
  return Date.parse(date) - OFFSET_MS + minutes * 60_000;
}

export function addDays(date: string, count: number): string {
  return new Date(Date.parse(date) + count * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from `a` to `b`. Negative when `b` is earlier. */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / DAY_MS);
}

/** 0 is Sunday. */
export function weekday(date: string): number {
  return new Date(date).getUTCDay();
}
