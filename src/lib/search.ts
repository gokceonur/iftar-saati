import { cities } from '../data/cities.ts';
import { searchKey } from './format.ts';
import type { City } from './types.ts';

const entries = [...cities]
  .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
  .map((city) => ({ city, key: searchKey(city.name) }));

/** Matches a plate code, or names. Names that start with the query come first. An empty query gives every city. */
export function searchCities(query: string): City[] {
  const key = searchKey(query);
  if (/^\d+$/.test(key)) return entries.filter(({ city }) => city.plate === Number(key)).map(({ city }) => city);
  const starts = entries.filter((entry) => entry.key.startsWith(key));
  const contains = entries.filter((entry) => !entry.key.startsWith(key) && entry.key.includes(key));
  return [...starts, ...contains].map(({ city }) => city);
}
