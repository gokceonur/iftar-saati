/** Timetable rows as HTML. The build renders the Ramadan table and the browser renders the months with the same code. */
import { addDays } from './clock.ts';
import { formatDate, formatTime } from './format.ts';
import type { Ramadan } from './hijri.ts';
import { VAKITLER, dayTimes } from './times.ts';
import type { CityTimes } from './types.ts';

/** Kadir Gecesi is the night that follows the 26th day of fasting. */
export const KADIR_GECESI_DAY = 26;

function row(data: CityTimes, date: string, heading: string, id = ''): string {
  const times = dayTimes(data, date);
  if (!times) return '';
  const cells = VAKITLER.map((vakit) => {
    const classes = vakit === 'aksam' ? ' class="key iftar"' : vakit === 'imsak' ? ' class="key"' : '';
    return `<td${classes}>${formatTime(times[vakit])}</td>`;
  });
  return `<tr data-date="${date}"${id && ` id="${id}"`}><th scope="row">${heading}</th>${cells.join('')}</tr>`;
}

const dateLabel = (date: string) =>
  `${Number(date.slice(8))} ${formatDate(date, 'monthShort')} <span class="weekday">${formatDate(date, 'weekday')}</span>`;

export function ramadanRows(data: CityTimes, ramadan: Ramadan): string {
  return Array.from({ length: ramadan.length }, (_, i) => {
    const date = addDays(ramadan.start, i);
    const tag = i + 1 === KADIR_GECESI_DAY ? '<span class="tag">Kadir Gecesi</span>' : '';
    return row(data, date, `<span class="day-number">${i + 1}</span>${dateLabel(date)}${tag}`, `gun-${i + 1}`);
  }).join('');
}

/** `month` is "YYYY-MM". Days outside the published range are left out. */
export function monthRows(data: CityTimes, month: string): string {
  let rows = '';
  for (let date = `${month}-01`; date.startsWith(month); date = addDays(date, 1)) {
    rows += row(data, date, dateLabel(date));
  }
  return rows;
}

/** Every month that has published times, as "YYYY-MM". */
export function publishedMonths(data: CityTimes): string[] {
  const last = addDays(data.from, data.days.length - 1).slice(0, 7);
  const months = [data.from.slice(0, 7)];
  while (months.at(-1)! < last) {
    months.push(addDays(`${months.at(-1)}-01`, 31).slice(0, 7));
  }
  return months;
}
