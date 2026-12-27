/** Calendar files with reminders: /takvim/ankara.ics and /takvim/ankara-iftar.ics */
import type { APIRoute } from 'astro';
import { cities } from '../../data/cities.ts';
import { addDays, epochAt } from '../../lib/clock.ts';
import { formatDuration } from '../../lib/format.ts';
import { buildCalendar, type CalendarEvent } from '../../lib/ics.ts';
import { cityTimes, ramadan } from '../../lib/site.ts';
import { dayTimes } from '../../lib/times.ts';
import type { City } from '../../lib/types.ts';

export const getStaticPaths = () =>
  cities.flatMap((city) => [
    { params: { file: city.slug }, props: { city, withImsak: true } },
    { params: { file: `${city.slug}-iftar` }, props: { city, withImsak: false } },
  ]);

export const GET: APIRoute<{ city: City; withImsak: boolean }> = ({ props: { city, withImsak } }) => {
  const data = cityTimes(city);
  const events = Array.from({ length: ramadan.length }, (_, i): CalendarEvent[] => {
    const date = addDays(ramadan.start, i);
    const times = dayTimes(data, date)!;
    const description = `Ramazan'ın ${i + 1}. günü. Oruç süresi ${formatDuration(times.aksam - times.imsak)}.`;
    const event = (vakit: 'imsak' | 'aksam', title: string, alarmMinutesBefore: number): CalendarEvent => ({
      uid: `${date}-${vakit}-${city.slug}@iftarsaati.gokceonur.com`,
      title: `${title} ${city.name}`,
      description,
      date,
      minutes: times[vakit],
      alarmMinutesBefore,
    });
    const iftar = event('aksam', 'İftar', 15);
    return withImsak ? [event('imsak', 'İmsak', 45), iftar] : [iftar];
  }).flat();
  return new Response(buildCalendar(`${city.name} Ramazan ${ramadan.gregorianYear}`, epochAt(data.from, 0), events));
};
