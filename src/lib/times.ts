import { daysBetween } from './clock.ts';
import type { CityTimes } from './types.ts';

export const VAKITLER = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'] as const;
export type Vakit = (typeof VAKITLER)[number];

/** Minutes after midnight for each vakit of one day. */
export type DayTimes = Record<Vakit, number>;

export function readMinutes(packed: string, index: number): number {
  const at = index * 4;
  return Number(packed.slice(at, at + 2)) * 60 + Number(packed.slice(at + 2, at + 4));
}

/** The six times of a date, or undefined when the date is outside the published range. */
export function dayTimes(data: CityTimes, date: string): DayTimes | undefined {
  const packed = data.days[daysBetween(data.from, date)];
  if (!packed) return undefined;
  return Object.fromEntries(VAKITLER.map((vakit, i) => [vakit, readMinutes(packed, i)])) as DayTimes;
}
