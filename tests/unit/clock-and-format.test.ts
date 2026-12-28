import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, epochAt, trDate, trMinutes } from '../../src/lib/clock.ts';
import { formatDate, formatDuration, formatTime, locative, searchKey, spokenDuration, splitCountdown } from '../../src/lib/format.ts';

describe('clock', () => {
  it('changes the date at midnight in Türkiye, not at midnight UTC', () => {
    expect(trDate(Date.parse('2027-02-08T20:59:59Z'))).toBe('2027-02-08');
    expect(trDate(Date.parse('2027-02-08T21:00:00Z'))).toBe('2027-02-09');
    expect(trMinutes(Date.parse('2027-02-08T21:00:30Z'))).toBe(0.5);
  });

  it('converts a Türkiye time to an instant and back', () => {
    const instant = epochAt('2027-02-08', 1116);
    expect(new Date(instant).toISOString()).toBe('2027-02-08T15:36:00.000Z');
    expect(trDate(instant)).toBe('2027-02-08');
    expect(trMinutes(instant)).toBe(1116);
  });

  it('adds days across months, years and the end of summer time elsewhere', () => {
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
    expect(daysBetween('2027-03-29', '2027-03-27')).toBe(-2);
  });
});

describe('format', () => {
  it('formats times, dates and durations in Turkish', () => {
    expect(formatTime(5)).toBe('00:05');
    expect(formatTime(1116)).toBe('18:36');
    expect(formatDate('2027-02-08', 'full')).toBe('8 Şubat 2027 Pazartesi');
    expect(formatDate('2027-02-08', 'short')).toBe('8 Şubat');
    expect(formatDuration(721)).toBe('12 sa 1 dk');
    expect(formatDuration(60)).toBe('1 sa');
    expect(formatDuration(0)).toBe('0 dk');
    expect(spokenDuration(61)).toBe('1 saat 1 dakika');
    expect(spokenDuration(0)).toBe('0 dakika');
  });

  it('counts down to zero exactly at the target', () => {
    expect(splitCountdown(3_723_000)).toEqual({ hours: '1', minutes: '02', seconds: '03' });
    expect(splitCountdown(200)).toEqual({ hours: '0', minutes: '00', seconds: '01' });
    expect(splitCountdown(0)).toEqual({ hours: '0', minutes: '00', seconds: '00' });
    expect(splitCountdown(-5000)).toEqual({ hours: '0', minutes: '00', seconds: '00' });
  });

  it.each([
    ['İstanbul', "İstanbul'da"], ['İzmir', "İzmir'de"], ['Tokat', "Tokat'ta"], ['Gaziantep', "Gaziantep'te"],
    ['Kars', "Kars'ta"], ['Muş', "Muş'ta"], ['Iğdır', "Iğdır'da"], ['Uşak', "Uşak'ta"], ['Kilis', "Kilis'te"],
    ['Kırklareli', "Kırklareli'nde"], ['Kocaeli', "Kocaeli'nde"], ['Hakkari', "Hakkari'de"], ['Düzce', "Düzce'de"],
  ])('%s -> %s', (name, expected) => expect(locative(name)).toBe(expected));

  it('folds Turkish letters for search', () => {
    expect(searchKey('Şanlıurfa')).toBe('sanliurfa');
    expect(searchKey('IĞDIR')).toBe('igdir');
    expect(searchKey(' İzmir ')).toBe('izmir');
    expect(searchKey('Çanakkale')).toBe('canakkale');
  });
});
