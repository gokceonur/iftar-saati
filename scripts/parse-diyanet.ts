/** Parsing and validation of the Diyanet city page. No network and no file access here. */
import type { CityTimes, HijriMonth } from '../src/lib/types.ts';

export interface OfficialDay {
  date: string;
  hijri: { day: number; month: number; year: number };
  times: string[];
}

const GREGORIAN = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const HIJRI = ['Muharrem', 'Safer', 'Rebiulevvel', 'Rebiulahir', 'Cemaziyelevvel', 'Cemaziyelahir', 'Recep', 'Şaban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce'];
const DAY_MS = 86_400_000;

function decode(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, '&')
    .trim();
}

function monthNumber(name: string, names: string[]): number {
  const index = names.indexOf(name);
  if (index < 0) throw new Error(`Unknown month name: ${name}`);
  return index + 1;
}

function parseRow(cells: string[]): OfficialDay {
  const [day, month, year] = cells[0].split(/\s+/);
  const [hijriDay, hijriMonth, hijriYear] = cells[1].split(/\s+/);
  const pad = (n: number | string) => String(n).padStart(2, '0');
  return {
    date: `${year}-${pad(monthNumber(month, GREGORIAN))}-${pad(day)}`,
    hijri: { day: Number(hijriDay), month: monthNumber(hijriMonth, HIJRI), year: Number(hijriYear) },
    times: cells.slice(2, 8),
  };
}

/** Merges the monthly and the yearly table of the page into one gapless list of days. */
export function parseCityPage(html: string): OfficialDay[] {
  const byDate = new Map<string, OfficialDay>();
  for (const id of ['table-caption-monthly', 'table-caption-yearly']) {
    const start = html.indexOf(`id="${id}"`);
    if (start < 0) throw new Error(`Table ${id} not found. The page changed, or the request was refused.`);
    const table = html.slice(start, html.indexOf('</table>', start));
    for (const [, row] of table.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)) {
      const cells = [...row.matchAll(/<td[^>]*>(.*?)<\/td>/gs)].map((match) => decode(match[1]));
      if (cells.length === 0) continue;
      if (cells.length !== 8) throw new Error(`Expected 8 columns, found ${cells.length}`);
      const day = parseRow(cells);
      byDate.set(day.date, day);
    }
  }
  const days = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  validate(days);
  return days;
}

function validate(days: OfficialDay[]): void {
  if (days.length === 0) throw new Error('No days found');
  days.forEach((day, i) => {
    if (day.times.length !== 6 || day.times.some((t) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t))) {
      throw new Error(`${day.date}: invalid times ${day.times.join(' ')}`);
    }
    if (day.times.some((t, n) => n > 0 && t <= day.times[n - 1])) {
      throw new Error(`${day.date}: times are not in order ${day.times.join(' ')}`);
    }
    if (i > 0 && Date.parse(day.date) - Date.parse(days[i - 1].date) !== DAY_MS) {
      throw new Error(`Missing days between ${days[i - 1].date} and ${day.date}`);
    }
  });
}

export function toCityTimes(days: OfficialDay[]): CityTimes {
  return { from: days[0].date, days: days.map((day) => day.times.join('').replaceAll(':', '')) };
}

/** Collapses the hijri date of every day into a list of month starts. */
export function toHijriMonths(days: OfficialDay[]): HijriMonth[] {
  const months: HijriMonth[] = [];
  for (const { date, hijri } of days) {
    const start = new Date(Date.parse(date) - (hijri.day - 1) * DAY_MS).toISOString().slice(0, 10);
    const last = months.at(-1);
    if (last && last.month === hijri.month && last.year === hijri.year) {
      if (last.start !== start) throw new Error(`${date}: hijri day ${hijri.day} does not continue the month`);
      continue;
    }
    months.push({ start, year: hijri.year, month: hijri.month });
  }
  return months;
}
