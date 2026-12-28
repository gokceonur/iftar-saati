/** Imsak and akşam of all 81 cities for one month. See CountryTimes for the format. */
import type { APIRoute } from 'astro';
import { cities } from '../../../data/cities.ts';
import { addDays, daysBetween } from '../../../lib/clock.ts';
import { cityTimes } from '../../../lib/site.ts';
import { publishedMonths } from '../../../lib/timetable.ts';
import type { CountryTimes } from '../../../lib/wave.ts';

const all = cities.map(cityTimes);
const { from, days } = all[0];
const lastDate = addDays(from, days.length - 1);

export const getStaticPaths = () => publishedMonths(all[0]).map((month) => ({ params: { month } }));

export const GET: APIRoute = ({ params }) => {
  const start = `${params.month}-01` < from ? from : `${params.month}-01`;
  const result: CountryTimes = { from: start, days: [] };
  // One extra day: on the last evening of a month the page shows the imsak of the 1st.
  const nextMonth = addDays(`${params.month}-01`, 31).slice(0, 8) + '01';
  for (let date = start; date <= nextMonth && date <= lastDate; date = addDays(date, 1)) {
    const packed = all.map((times) => times.days[daysBetween(from, date)]);
    result.days.push(packed.map((day) => day.slice(0, 4)).join('') + packed.map((day) => day.slice(16, 20)).join(''));
  }
  return new Response(JSON.stringify(result));
};
