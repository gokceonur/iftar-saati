/** Builds the calendar files with reminders (RFC 5545). */
import { epochAt } from './clock.ts';
import { formatTime } from './format.ts';

export interface CalendarEvent {
  uid: string;
  title: string;
  description: string;
  date: string;
  minutes: number;
  alarmMinutesBefore: number;
}

const EVENT_MINUTES = 15;

const stamp = (epochMs: number) => new Date(epochMs).toISOString().replace(/[-:]|\.\d{3}/g, '');
const escape = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');

/** RFC 5545 limits a line to 75 octets. Longer lines continue after a line break and a space. */
export function fold(line: string): string {
  const encoder = new TextEncoder();
  let result = '';
  let octets = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (octets + size > 75) {
      result += '\r\n ';
      octets = 1;
    }
    result += char;
    octets += size;
  }
  return result;
}

/** `createdMs` is written into every event. It must not be "now", or every build would change every file. */
export function buildCalendar(name: string, createdMs: number, events: CalendarEvent[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//iftarsaati.gokceonur.com//Imsakiye//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escape(name)}`,
    'X-WR-TIMEZONE:Europe/Istanbul',
    ...events.flatMap((event) => {
      const start = epochAt(event.date, event.minutes);
      const title = `${event.title} ${formatTime(event.minutes)}`;
      return [
        'BEGIN:VEVENT',
        `UID:${event.uid}`,
        `DTSTAMP:${stamp(createdMs)}`,
        `DTSTART:${stamp(start)}`,
        `DTEND:${stamp(start + EVENT_MINUTES * 60_000)}`,
        `SUMMARY:${escape(title)}`,
        `DESCRIPTION:${escape(event.description)}`,
        'TRANSP:TRANSPARENT',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escape(title)}`,
        `TRIGGER:-PT${event.alarmMinutesBefore}M`,
        'END:VALARM',
        'END:VEVENT',
      ];
    }),
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}
