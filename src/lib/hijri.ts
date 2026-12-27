import { addDays, daysBetween, weekday } from './clock.ts';
import type { HijriMonth } from './types.ts';

export const HIJRI_MONTHS = [
  'Muharrem', 'Safer', 'Rebiülevvel', 'Rebiülahir', 'Cemaziyelevvel', 'Cemaziyelahir',
  'Recep', 'Şaban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce',
] as const;

const RAMAZAN = 9;
const LUNAR_MONTH_DAYS = 29.530588;

export interface HijriDate {
  day: number;
  month: number;
  year: number;
}

export interface Ramadan {
  /** First day of fasting. */
  start: string;
  /** Last day of fasting. The next day is the first day of the bayram. */
  end: string;
  length: number;
  hijriYear: number;
  gregorianYear: number;
}

export interface SpecialDay {
  date: string;
  name: string;
  /** True for the nights: they begin with akşam on `date`. */
  night: boolean;
}

export function hijriDate(months: HijriMonth[], date: string): HijriDate | undefined {
  const month = months.findLast((m) => m.start <= date);
  if (!month) return undefined;
  const day = daysBetween(month.start, date) + 1;
  // Past the last known month the calendar is unknown once 30 days are over.
  return day <= 30 ? { day, month: month.month, year: month.year } : undefined;
}

/** Every Ramadan whose first and last day are both in the official calendar. */
export function ramadans(months: HijriMonth[]): Ramadan[] {
  return months.flatMap((month, i) => {
    const next = months[i + 1];
    if (month.month !== RAMAZAN || !next) return [];
    return [{
      start: month.start,
      end: addDays(next.start, -1),
      length: daysBetween(month.start, next.start),
      hijriYear: month.year,
      gregorianYear: Number(month.start.slice(0, 4)),
    }];
  });
}

/** The Ramadan to show on `date`: the current or next one, otherwise the last one published. */
export function relevantRamadan(months: HijriMonth[], date: string): Ramadan | undefined {
  const all = ramadans(months);
  return all.find((r) => r.end >= date) ?? all.at(-1);
}

/** 1-based day of fasting, or undefined outside Ramadan. */
export function ramadanDay(ramadan: Ramadan | undefined, date: string): number | undefined {
  if (!ramadan || date < ramadan.start || date > ramadan.end) return undefined;
  return daysBetween(ramadan.start, date) + 1;
}

/** Rough start of the first Ramadan after the official calendar ends. It can be off by a day or two. */
export function estimateNextRamadan(months: HijriMonth[]): string {
  const last = months.at(-1)!;
  const monthsLeft = (RAMAZAN - last.month + 12) % 12 || 12;
  return addDays(last.start, Math.round(monthsLeft * LUNAR_MONTH_DAYS));
}

/** The name of the bayram that `date` belongs to. */
export function bayram(months: HijriMonth[], date: string): string | undefined {
  const hijri = hijriDate(months, date);
  if (hijri?.month === 10 && hijri.day <= 3) return 'Ramazan Bayramı';
  if (hijri?.month === 12 && hijri.day >= 10 && hijri.day <= 13) return 'Kurban Bayramı';
  return undefined;
}

/** Holy nights and bayrams from `from` on, derived from the official month starts. */
export function specialDays(months: HijriMonth[], from: string): SpecialDay[] {
  const days = months.flatMap(({ start, month }): SpecialDay[] => {
    const on = (day: number) => addDays(start, day - 1);
    switch (month) {
      case 3:
        return [{ date: on(11), name: 'Mevlid Kandili', night: true }];
      case 7: {
        // Regaip is the night before the first Friday of Recep, so it falls on a Thursday.
        const toThursday = (4 - weekday(start) + 7) % 7;
        return [
          { date: addDays(start, toThursday), name: 'Regaip Kandili', night: true },
          { date: on(26), name: 'Miraç Kandili', night: true },
        ];
      }
      case 8:
        return [{ date: on(14), name: 'Berat Kandili', night: true }];
      case 9:
        return [
          { date: on(1), name: 'Ramazan başlangıcı', night: false },
          { date: on(26), name: 'Kadir Gecesi', night: true },
        ];
      case 10:
        return [{ date: on(1), name: 'Ramazan Bayramı', night: false }];
      case 12:
        return [{ date: on(10), name: 'Kurban Bayramı', night: false }];
      default:
        return [];
    }
  });
  return days.filter((day) => day.date >= from).sort((a, b) => a.date.localeCompare(b.date));
}
