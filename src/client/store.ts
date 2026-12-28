/** Saved choices. Storage can be blocked, for example in private windows, and the page must still work. */
import { cities } from '../data/cities.ts';
import type { City } from '../lib/types.ts';

const CITY_KEY = 'iftar-saati-city';
const THEME_KEY = 'iftar-saati-theme';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // The choice lasts for this page only.
  }
}

/** Older versions saved the Diyanet id instead of the slug. */
export function savedCity(): City | undefined {
  const value = read(CITY_KEY);
  return cities.find((city) => city.slug === value || city.id === value);
}

export const saveCity = (city: City) => write(CITY_KEY, city.slug);

export type Theme = 'auto' | 'light' | 'dark';

export function savedTheme(): Theme {
  const value = read(THEME_KEY);
  return value === 'light' || value === 'dark' ? value : 'auto';
}

export const saveTheme = (theme: Theme) => write(THEME_KEY, theme === 'auto' ? null : theme);
