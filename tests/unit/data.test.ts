import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cities } from '../../src/data/cities.ts';
import months from '../../src/data/hijri-months.json';
import provinces from '../../src/data/provinces.json';
import { daysBetween } from '../../src/lib/clock.ts';
import { ramadans } from '../../src/lib/hijri.ts';
import { VAKITLER, dayTimes } from '../../src/lib/times.ts';
import type { CityTimes } from '../../src/lib/types.ts';

const DIR = join(import.meta.dirname, '../../src/data/times');
const load = (slug: string): CityTimes => JSON.parse(readFileSync(join(DIR, `${slug}.json`), 'utf8'));

describe('cities', () => {
  it('has the 81 provinces in plate order with unique slugs', () => {
    expect(cities.map((c) => c.plate)).toEqual(Array.from({ length: 81 }, (_, i) => i + 1));
    expect(new Set(cities.map((c) => c.slug)).size).toBe(81);
    expect(cities.every((c) => /^[a-z]+$/.test(c.slug))).toBe(true);
  });

  it('has one times file and one map shape for each city', () => {
    expect(readdirSync(DIR).sort()).toEqual(cities.map((c) => `${c.slug}.json`).sort());
    expect(Object.keys(provinces).map(Number).sort((a, b) => a - b)).toEqual(cities.map((c) => c.plate));
  });
});

describe('times', () => {
  const all = cities.map((city) => ({ city, data: load(city.slug) }));

  it('covers the same range in every city', () => {
    expect(new Set(all.map(({ data }) => `${data.from}/${data.days.length}`)).size).toBe(1);
  });

  it.each(all)('$city.name: times are in order and change by a few minutes a day', ({ data }) => {
    let previous: number[] | undefined;
    for (const packed of data.days) {
      expect(packed).toMatch(/^\d{24}$/);
      const times = VAKITLER.map((_, i) => Number(packed.slice(i * 4, i * 4 + 2)) * 60 + Number(packed.slice(i * 4 + 2, i * 4 + 4)));
      expect(times.every((t, i) => t < 1440 && (i === 0 || t > times[i - 1]))).toBe(true);
      if (previous) expect(Math.max(...times.map((t, i) => Math.abs(t - previous![i])))).toBeLessThanOrEqual(4);
      previous = times;
    }
  });

  it('covers every Ramadan of the hijri calendar completely', () => {
    const { from, days } = all[0].data;
    const list = ramadans(months);
    expect(list.length).toBeGreaterThan(0);
    for (const ramadan of list) {
      expect(daysBetween(from, ramadan.start)).toBeGreaterThanOrEqual(0);
      expect(daysBetween(from, ramadan.end)).toBeLessThan(days.length);
    }
  });

  it('matches times copied by hand from the Diyanet site', () => {
    const first = dayTimes(load('istanbul'), '2027-02-08')!;
    expect(first).toEqual({ imsak: 395, gunes: 481, ogle: 803, ikindi: 969, aksam: 1116, yatsi: 1197 });
  });
});

describe('hijri months', () => {
  it('are 29 or 30 days long and follow each other', () => {
    for (let i = 1; i < months.length; i++) {
      expect([29, 30]).toContain(daysBetween(months[i - 1].start, months[i].start));
      expect(months[i].month).toBe((months[i - 1].month % 12) + 1);
    }
  });
});
