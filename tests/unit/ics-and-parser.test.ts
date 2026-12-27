import { describe, expect, it } from 'vitest';
import { parseCityPage, toCityTimes, toHijriMonths } from '../../scripts/parse-diyanet.ts';
import { buildCalendar, fold } from '../../src/lib/ics.ts';

describe('calendar file', () => {
  const file = buildCalendar('İstanbul iftar', Date.UTC(2026, 11, 27), [
    { uid: 'a@x', title: 'İftar, İstanbul', description: 'Oruç 12 sa; hayırlı iftarlar', date: '2027-02-08', minutes: 1116, alarmMinutesBefore: 15 },
  ]);

  it('writes the event in UTC with a reminder and escaped text', () => {
    expect(file).toContain('DTSTART:20270208T153600Z\r\n');
    expect(file).toContain('DTSTAMP:20261227T000000Z\r\n');
    expect(file).toContain('DTEND:20270208T155100Z\r\n');
    expect(file).toContain('SUMMARY:İftar\\, İstanbul 18:36\r\n');
    expect(file).toContain('DESCRIPTION:Oruç 12 sa\\; hayırlı iftarlar\r\n');
    expect(file).toContain('TRIGGER:-PT15M\r\n');
  });

  it('folds long lines at 75 octets without breaking a letter', () => {
    const line = 'DESCRIPTION:' + 'şğıöü'.repeat(30);
    const folded = fold(line);
    for (const part of folded.split('\r\n')) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.replaceAll('\r\n ', '')).toBe(line);
  });
});

describe('Diyanet page parser', () => {
  const row = (date: string, hijri: string, times: string) =>
    `<tr><td>${date}</td><td>${hijri}</td>${times.split(' ').map((t) => `<td>${t}</td>`).join('')}</tr>`;
  const table = (id: string, rows: string[]) => `<table><caption id="${id}"></caption><tr><th>x</th></tr>${rows.join('')}</table>`;
  const page = (monthly: string[], yearly: string[]) => table('table-caption-monthly', monthly) + table('table-caption-yearly', yearly);
  const TIMES = '06:36 08:02 13:23 16:08 18:34 19:55';

  it('merges both tables, decodes entities and finds the month starts', () => {
    const days = parseCityPage(page(
      [row('07 Şubat 2027 Pazar', '30 Şaban 1448', TIMES)],
      [row('07 Şubat 2027 Pazar', '30 Şaban 1448', TIMES), row('08 &#350;ubat 2027 Pazartesi', '1 Ramazan 1448', TIMES)],
    ));
    expect(toCityTimes(days)).toEqual({ from: '2027-02-07', days: ['063608021323160818341955', '063608021323160818341955'] });
    expect(toHijriMonths(days)).toEqual([
      { start: '2027-01-09', year: 1448, month: 8 },
      { start: '2027-02-08', year: 1448, month: 9 },
    ]);
  });

  it('refuses a gap, times out of order, and a page without tables', () => {
    const first = row('07 Şubat 2027 Pazar', '30 Şaban 1448', TIMES);
    expect(() => parseCityPage(page([first], [row('09 Şubat 2027 Salı', '2 Ramazan 1448', TIMES)]))).toThrow('Missing days');
    expect(() => parseCityPage(page([], [row('07 Şubat 2027 Pazar', '30 Şaban 1448', '08:36 08:02 13:23 16:08 18:34 19:55')]))).toThrow('not in order');
    expect(() => parseCityPage('<html>Request rejected</html>')).toThrow('not found');
  });
});
