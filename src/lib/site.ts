/** Data that every page shares at build time. */
import { cities } from '../data/cities.ts';
import months from '../data/hijri-months.json';
import { ramadans, type Ramadan } from './hijri.ts';
import type { City, CityTimes } from './types.ts';

const files = import.meta.glob<CityTimes>('../data/times/*.json', { eager: true, import: 'default' });

export function cityTimes(city: City): CityTimes {
  return files[`../data/times/${city.slug}.json`];
}

export const citiesByName = [...cities].sort((a, b) => a.name.localeCompare(b.name, 'tr'));

export const DEFAULT_CITY = cities.find((city) => city.slug === 'istanbul')!;

/** The Ramadan that the static pages describe: the last complete one in the official calendar. */
export const ramadan: Ramadan = ramadans(months).at(-1)!;
