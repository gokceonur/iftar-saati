/**
 * Downloads the official prayer times of the 81 provincial centres from Diyanet
 * and writes them to src/data/. Nothing is written unless every city passes validation.
 *
 * Usage: npm run fetch-data
 *
 * Diyanet publishes the table of a calendar year on each city page, plus the next 30 days.
 * Run this once the next year's table is online (usually in December), then commit the result.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cities } from '../src/data/cities.ts';
import type { CityTimes, HijriMonth } from '../src/lib/types.ts';
import { parseCityPage, toCityTimes, toHijriMonths, type OfficialDay } from './parse-diyanet.ts';

const DATA_DIR = join(import.meta.dirname, '..', 'src', 'data');
const DELAY_MS = 2000;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchCity(id: string): Promise<OfficialDay[]> {
  const response = await fetch(`https://namazvakitleri.diyanet.gov.tr/tr-TR/${id}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return parseCityPage(await response.text());
}

const times = new Map<string, CityTimes>();
let calendar: HijriMonth[] | undefined;

for (const city of cities) {
  if (times.size > 0) await pause(DELAY_MS);
  // One failure stops the run: a partial update would leave cities with different date ranges.
  const days = await fetchCity(city.id).catch((error) => {
    throw new Error(`${city.name} (${city.id}): ${error.message}`);
  });
  times.set(city.slug, toCityTimes(days));

  const months = toHijriMonths(days);
  calendar ??= months;
  if (JSON.stringify(months) !== JSON.stringify(calendar)) {
    throw new Error(`${city.name}: hijri calendar differs from the other cities`);
  }
  console.log(`${times.size}/${cities.length} ${city.name}: ${days.length} days from ${days[0].date}`);
}

const ranges = new Set([...times.values()].map((t) => `${t.from}+${t.days.length}`));
if (ranges.size !== 1) throw new Error(`Cities cover different ranges: ${[...ranges].join(', ')}`);

mkdirSync(join(DATA_DIR, 'times'), { recursive: true });
for (const [slug, data] of times) {
  writeFileSync(join(DATA_DIR, 'times', `${slug}.json`), JSON.stringify(data) + '\n');
}
writeFileSync(join(DATA_DIR, 'hijri-months.json'), JSON.stringify(calendar, null, 2) + '\n');
console.log(`Done. Range: ${[...ranges][0]}`);
