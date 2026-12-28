import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import months from '../../src/data/hijri-months.json';
import { bayram, estimateNextRamadan, hijriDate, ramadanDay, ramadans, relevantRamadan, specialDays } from '../../src/lib/hijri.ts';
import { activeVakit, currentMoment } from '../../src/lib/moment.ts';
import { dayTimes } from '../../src/lib/times.ts';
import type { CityTimes } from '../../src/lib/types.ts';

const istanbul: CityTimes = JSON.parse(readFileSync(join(import.meta.dirname, '../../src/data/times/istanbul.json'), 'utf8'));
const at = (local: string) => currentMoment(istanbul, months, Date.parse(`${local}+03:00`));

describe('hijri calendar', () => {
  it('knows Ramadan 1448', () => {
    expect(ramadans(months)).toEqual([
      { start: '2027-02-08', end: '2027-03-08', length: 29, hijriYear: 1448, gregorianYear: 2027 },
    ]);
  });

  it('gives the hijri date, and nothing after the calendar ends', () => {
    expect(hijriDate(months, '2026-12-27')).toEqual({ day: 18, month: 7, year: 1448 });
    expect(hijriDate(months, '2027-03-09')).toEqual({ day: 1, month: 10, year: 1448 });
    expect(hijriDate(months, '2028-03-01')).toBeUndefined();
    expect(hijriDate(months, '2020-01-01')).toBeUndefined();
  });

  it('counts the days of fasting and excludes the bayram', () => {
    const ramadan = relevantRamadan(months, '2027-02-20');
    expect(ramadanDay(ramadan, '2027-02-07')).toBeUndefined();
    expect(ramadanDay(ramadan, '2027-02-08')).toBe(1);
    expect(ramadanDay(ramadan, '2027-03-08')).toBe(29);
    expect(ramadanDay(ramadan, '2027-03-09')).toBeUndefined();
    expect(bayram(months, '2027-03-08')).toBeUndefined();
    expect(bayram(months, '2027-03-09')).toBe('Ramazan Bayramı');
    expect(bayram(months, '2027-03-11')).toBe('Ramazan Bayramı');
    expect(bayram(months, '2027-03-12')).toBeUndefined();
    expect(bayram(months, '2027-05-16')).toBe('Kurban Bayramı');
  });

  it('derives the same holy days that Diyanet announced for 2027', () => {
    // Miraç falls into 2027 twice, because the hijri year is shorter.
    expect(specialDays(months, '2026-12-27').filter((d) => d.date < '2028').map((d) => `${d.date} ${d.name}`)).toEqual([
      '2027-01-04 Miraç Kandili',
      '2027-01-22 Berat Kandili',
      '2027-02-08 Ramazan başlangıcı',
      '2027-03-05 Kadir Gecesi',
      '2027-03-09 Ramazan Bayramı',
      '2027-05-16 Kurban Bayramı',
      '2027-08-13 Mevlid Kandili',
      '2027-12-02 Regaip Kandili',
      '2027-12-24 Miraç Kandili',
    ]);
  });

  it('estimates the Ramadan after the published calendar', () => {
    expect(['2028-01-27', '2028-01-28']).toContain(estimateNextRamadan(months));
  });
});

describe('countdown', () => {
  it('counts down to the next vakit outside Ramadan', () => {
    expect(at('2026-12-27T14:00:00')).toMatchObject({ mode: 'vakit', target: { vakit: 'ikindi', date: '2026-12-27' } });
    expect(at('2026-12-27T16:00:00')).toMatchObject({ mode: 'vakit', target: { vakit: 'aksam' } });
    expect(at('2026-12-27T23:00:00')).toMatchObject({ mode: 'vakit', target: { vakit: 'imsak', date: '2026-12-28' } });
    expect(at('2026-12-28T00:30:00')).toMatchObject({ mode: 'vakit', target: { vakit: 'imsak', date: '2026-12-28' } });
  });

  it('counts down to the first imsak from the evening before Ramadan', () => {
    expect(at('2027-02-07T18:00:00')).toMatchObject({ mode: 'vakit', target: { vakit: 'aksam' } });
    expect(at('2027-02-07T19:00:00')).toMatchObject({ mode: 'imsak', target: { vakit: 'imsak', date: '2027-02-08' } });
  });

  it('follows a day of fasting: imsak, iftar, the iftar moment, next imsak', () => {
    expect(at('2027-02-08T05:00:00')).toMatchObject({ mode: 'imsak', ramadanDay: 1, target: { date: '2027-02-08' } });
    expect(at('2027-02-08T06:35:00')).toMatchObject({ mode: 'iftar', target: { vakit: 'aksam', minutes: 1116 } });
    expect(at('2027-02-08T18:35:59').mode).toBe('iftar');
    expect(at('2027-02-08T18:36:00').mode).toBe('iftar-now');
    expect(at('2027-02-08T18:45:59').mode).toBe('iftar-now');
    expect(at('2027-02-08T18:46:00')).toMatchObject({ mode: 'imsak', target: { date: '2027-02-09' } });
  });

  it('does not announce another sahur after the last iftar', () => {
    expect(at('2027-03-08T18:00:00')).toMatchObject({ mode: 'iftar', ramadanDay: 29 });
    expect(at('2027-03-08T20:00:00')).toMatchObject({ mode: 'vakit', target: { vakit: 'yatsi' } });
    expect(at('2027-03-09T12:00:00')).toMatchObject({ mode: 'vakit', bayram: 'Ramazan Bayramı', ramadanDay: undefined });
  });

  it('gives the same answer in every device time zone', () => {
    const original = process.env.TZ;
    try {
      for (const zone of ['Europe/Istanbul', 'America/Los_Angeles', 'Asia/Tokyo', 'UTC']) {
        process.env.TZ = zone;
        expect(at('2027-02-20T20:00:00')).toMatchObject({ mode: 'imsak', target: { date: '2027-02-21' } });
        expect(at('2027-02-21T01:00:00')).toMatchObject({ mode: 'imsak', target: { date: '2027-02-21' } });
      }
    } finally {
      process.env.TZ = original;
    }
  });

  it('reports missing data instead of a wrong countdown', () => {
    expect(at('2026-03-01T12:00:00').mode).toBe('no-data');
    expect(at('2028-01-01T12:00:00').mode).toBe('no-data');
  });

  it('keeps the times of the last published evening, although nothing comes after them', () => {
    expect(at('2027-12-31T19:00:00')).toMatchObject({ mode: 'vakit', target: { vakit: 'yatsi' } });
    const evening = at('2027-12-31T23:30:00');
    expect(evening.mode).toBe('ended');
    expect(evening.target).toBeUndefined();
    expect(evening.times?.aksam).toBe(1072);
  });

  it('has a target in the future for every hour of the published range', () => {
    const start = Date.parse('2026-12-27T00:00:00+03:00');
    for (let hour = 0; hour < 369 * 24; hour++) {
      const now = start + hour * 3_600_000;
      const moment = currentMoment(istanbul, months, now);
      expect(moment.mode).not.toBe('no-data');
      if (moment.mode !== 'iftar-now') expect(moment.target!.epochMs).toBeGreaterThan(now);
      expect(moment.target!.epochMs - now).toBeLessThan(15 * 3_600_000);
    }
  });

  it('finds the vakit in effect', () => {
    const times = dayTimes(istanbul, '2027-02-08')!;
    expect(activeVakit(times, 0)).toBe('yatsi');
    expect(activeVakit(times, times.imsak)).toBe('imsak');
    expect(activeVakit(times, times.aksam - 1)).toBe('ikindi');
    expect(activeVakit(times, 1439)).toBe('yatsi');
  });
});
