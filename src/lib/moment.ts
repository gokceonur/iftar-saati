import { addDays, epochAt, trDate } from './clock.ts';
import { bayram, ramadanDay, relevantRamadan } from './hijri.ts';
import { VAKITLER, dayTimes, type DayTimes, type Vakit } from './times.ts';
import type { CityTimes, HijriMonth } from './types.ts';

/** How long the page celebrates iftar before it starts to count down to imsak. */
const IFTAR_MOMENT_MINUTES = 10;

export interface Target {
  vakit: Vakit;
  /** The day the target falls on. */
  date: string;
  minutes: number;
  epochMs: number;
}

/**
 * What the countdown shows right now.
 * - `iftar`: fasting, counting down to akşam
 * - `iftar-now`: akşam has just begun on a day of fasting
 * - `imsak`: the night before a day of fasting, counting down to the end of sahur
 * - `vakit`: outside Ramadan, counting down to the next vakit
 * - `ended`: the last published evening. The times of today are known, but no later ones
 * - `no-data`: the date is outside the published times
 */
export type Mode = 'iftar' | 'iftar-now' | 'imsak' | 'vakit' | 'ended' | 'no-data';

export interface Moment {
  mode: Mode;
  today: string;
  times?: DayTimes;
  target?: Target;
  /** 1-based day of fasting when today is in Ramadan. */
  ramadanDay?: number;
  /** The name of the bayram when today is one. */
  bayram?: string;
}

export function currentMoment(data: CityTimes, months: HijriMonth[], nowMs: number): Moment {
  const today = trDate(nowMs);
  const tomorrow = addDays(today, 1);
  const times = dayTimes(data, today);
  if (!times) return { mode: 'no-data', today };

  const ramadan = relevantRamadan(months, today);
  const base = { today, times, ramadanDay: ramadanDay(ramadan, today), bayram: bayram(months, today) };

  const targetOn = (date: string, vakit: Vakit): Target | undefined => {
    const minutes = (date === today ? times : dayTimes(data, date))?.[vakit];
    return minutes === undefined ? undefined : { vakit, date, minutes, epochMs: epochAt(date, minutes) };
  };
  const nowBefore = (vakit: Vakit, extraMinutes = 0) => nowMs < epochAt(today, times[vakit] + extraMinutes);

  if (base.ramadanDay) {
    if (nowBefore('imsak')) return { ...base, mode: 'imsak', target: targetOn(today, 'imsak') };
    if (nowBefore('aksam')) return { ...base, mode: 'iftar', target: targetOn(today, 'aksam') };
    if (nowBefore('aksam', IFTAR_MOMENT_MINUTES)) return { ...base, mode: 'iftar-now', target: targetOn(today, 'aksam') };
  }

  const nextImsak = targetOn(tomorrow, 'imsak');
  if (ramadanDay(ramadan, tomorrow) && !nowBefore('aksam') && nextImsak) {
    return { ...base, mode: 'imsak', target: nextImsak };
  }

  const nextVakit = VAKITLER.find((vakit) => nowBefore(vakit));
  const target = nextVakit ? targetOn(today, nextVakit) : nextImsak;
  return target ? { ...base, mode: 'vakit', target } : { ...base, mode: 'ended' };
}

/** The vakit that is in effect right now. Before imsak it is still the yatsı of the day before. */
export function activeVakit(times: DayTimes, minutes: number): Vakit {
  return VAKITLER.findLast((vakit) => times[vakit] <= minutes) ?? 'yatsi';
}
