import months from '../data/hijri-months.json';
import { daysBetween } from '../lib/clock.ts';
import { formatDate } from '../lib/format.ts';
import { specialDays } from '../lib/hijri.ts';
import { byId } from './dom.ts';

const SHOWN_HOLY_DAYS = 5;

/** Runs once a day: marks today in the month of moons and lists the next holy days. */
export function updateRamadanMonth(today: string): void {
  document.querySelectorAll<HTMLElement>('.moon-day').forEach((day) => {
    const date = day.dataset.date!;
    day.classList.toggle('past', date < today);
    day.classList.toggle('today', date === today);
    if (date === today) day.setAttribute('aria-current', 'date');
    else day.removeAttribute('aria-current');
  });

  const rows = specialDays(months, today).slice(0, SHOWN_HOLY_DAYS).map(({ date, name, night }) => {
    const item = document.createElement('li');
    const days = daysBetween(today, date);
    const cell = (className: string, text: string) => {
      const span = document.createElement('span');
      span.className = className;
      span.textContent = text;
      item.append(span);
    };
    cell('name', name);
    cell('left num', days === 0 ? 'bugün' : days === 1 ? 'yarın' : `${days} gün`);
    cell('when', `${formatDate(date, 'day')}${night ? ' akşamı' : ''}`);
    return item;
  });
  byId('holy-days').replaceChildren(...rows);
}
