import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import months from '../../src/data/hijri-months.json';
import { ramadans } from '../../src/lib/hijri.ts';
import { monthRows, publishedMonths, ramadanRows } from '../../src/lib/timetable.ts';

const ankara = JSON.parse(readFileSync(join(import.meta.dirname, '../../src/data/times/ankara.json'), 'utf8'));
const dates = (html: string) => [...html.matchAll(/data-date="([\d-]+)"/g)].map((match) => match[1]);

describe('timetable', () => {
  it('lists every day of Ramadan and marks Kadir Gecesi', () => {
    const html = ramadanRows(ankara, ramadans(months)[0]);
    expect(dates(html)).toHaveLength(29);
    expect(dates(html)[0]).toBe('2027-02-08');
    expect(dates(html).at(-1)).toBe('2027-03-08');
    expect(html).toMatch(/data-date="2027-03-05" id="gun-26">.*?Kadir Gecesi/);
    expect(html.match(/Kadir Gecesi/g)).toHaveLength(1);
  });

  it('lists the published days of a month', () => {
    expect(dates(monthRows(ankara, '2027-02'))).toHaveLength(28);
    expect(dates(monthRows(ankara, '2026-12'))).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31']);
    expect(monthRows(ankara, '2030-01')).toBe('');
  });

  it('knows the published months', () => {
    const list = publishedMonths(ankara);
    expect(list).toHaveLength(13);
    expect(list.slice(0, 3)).toEqual(['2026-12', '2027-01', '2027-02']);
    expect(list.at(-1)).toBe('2027-12');
  });
});
