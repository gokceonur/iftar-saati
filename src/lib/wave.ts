/** Iftar crosses Türkiye from east to west in a little over an hour. This module tracks it. */
import { addDays, daysBetween } from './clock.ts';
import { formatTime } from './format.ts';
import { readMinutes } from './times.ts';

/** How long after the last iftar the country view switches to the next imsak. */
const SWITCH_TO_IMSAK_MINUTES = 60;

/**
 * Imsak and akşam of all cities for one month, plus the first day of the next month.
 * Each day packs "HHMM" values: imsak of every city in plate order, then akşam of every city.
 */
export interface CountryTimes {
  from: string;
  days: string[];
}

export interface CountryDay {
  imsak: number[];
  aksam: number[];
}

export function countryDay(data: CountryTimes, date: string): CountryDay | undefined {
  const packed = data.days[daysBetween(data.from, date)];
  if (!packed) return undefined;
  const values = Array.from({ length: packed.length / 4 }, (_, i) => readMinutes(packed, i));
  const half = values.length / 2;
  return { imsak: values.slice(0, half), aksam: values.slice(half) };
}

export interface Wave {
  vakit: 'imsak' | 'aksam';
  date: string;
  /** Times in plate order. */
  times: number[];
  first: number;
  last: number;
}

function wave(vakit: Wave['vakit'], date: string, times: number[]): Wave {
  return { vakit, date, times, first: Math.min(...times), last: Math.max(...times) };
}

/** Which wave matters now: this morning's imsak, this evening's akşam, or tomorrow's imsak. */
export function currentWave(data: CountryTimes, today: string, minutes: number): Wave | undefined {
  const day = countryDay(data, today);
  if (!day) return undefined;
  const imsak = wave('imsak', today, day.imsak);
  if (minutes < imsak.last) return imsak;
  const aksam = wave('aksam', today, day.aksam);
  if (minutes < aksam.last + SWITCH_TO_IMSAK_MINUTES) return aksam;
  const tomorrow = addDays(today, 1);
  const next = countryDay(data, tomorrow);
  return next ? wave('imsak', tomorrow, next.imsak) : aksam;
}

export interface WaveStatus {
  /** Number of cities the wave has reached. */
  done: number;
  /** Time of the next cities, or undefined when the wave is over. */
  nextTime?: number;
  /** Indexes of the cities that share the next time. */
  next: number[];
}

export function waveStatus(times: number[], minutes: number): WaveStatus {
  const waiting = times.filter((time) => time > minutes);
  if (waiting.length === 0) return { done: times.length, next: [] };
  const nextTime = Math.min(...waiting);
  return {
    done: times.length - waiting.length,
    nextTime,
    next: times.flatMap((time, i) => (time === nextTime ? [i] : [])),
  };
}

/** One sentence about the state of the country, for example "34 ilde iftar açıldı. Sırada 18:12 ile Ankara." */
export function waveSentence(status: WaveStatus, vakit: Wave['vakit'], isIftar: boolean, nextNames: string[]): string {
  const past = isIftar ? 'iftar açıldı' : vakit === 'aksam' ? 'akşam oldu' : 'imsak girdi';
  if (status.nextTime === undefined) return `81 ilin tamamında ${past}.`;
  const [name, ...others] = nextNames;
  const next = `${formatTime(status.nextTime)} ile ${name}${others.length ? ` ve ${others.length} il daha` : ''}`;
  if (status.done === 0) return `İlk sırada ${next}. Vakit doğudan batıya ilerliyor.`;
  return `${status.done} ilde ${past}. Sırada ${next}.`;
}
