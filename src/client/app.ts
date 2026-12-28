import { cities } from '../data/cities.ts';
import months from '../data/hijri-months.json';
import { currentMoment, type Moment } from '../lib/moment.ts';
import { publishedMonths } from '../lib/timetable.ts';
import type { CityTimes } from '../lib/types.ts';
import { byId } from './dom.ts';
import { Hero } from './hero.ts';
import { registerOffline } from './offline.ts';
import { setupPicker } from './picker.ts';
import { updateRamadanMonth } from './ramadan.ts';
import { TableMode } from './table-mode.ts';
import { setupTheme } from './theme.ts';
import { Timetable } from './timetable.ts';
import { CountryWave } from './wave.ts';

interface PageData {
  slug: string;
  isHome: boolean;
  times: CityTimes;
}

const { slug, isHome, times }: PageData = JSON.parse(byId('page-data').textContent!);
const city = cities.find((c) => c.slug === slug)!;

const hero = new Hero(city, times);
const wave = new CountryWave(city, publishedMonths(times));
const timetable = new Timetable(city, times);
const tableMode = new TableMode();

let moment: Moment;
let shownMinute = -1;
let shownMode = '';
let shownDate = '';

/** The only clock of the page. Every part of the page is drawn from the same instant. */
function update(force = false): void {
  const now = Date.now();
  moment = currentMoment(times, months, now);
  hero.updateSecond(moment, now);

  const minute = Math.floor(now / 60_000);
  const mode = `${moment.mode} ${moment.target?.epochMs}`;
  if (force || minute !== shownMinute || mode !== shownMode) {
    shownMinute = minute;
    shownMode = mode;
    hero.updateMinute(moment, now);
    wave.update(now);
  }
  if (moment.today !== shownDate) {
    shownDate = moment.today;
    updateRamadanMonth(moment.today);
    timetable.update(moment.today);
  }
  tableMode.update(moment, now);
}

function tick(): void {
  update();
  setTimeout(tick, 1000 - (Date.now() % 1000));
}

setupTheme();
setupPicker(city, isHome);
timetable.setupShare(() => moment);
tick();
// Background tabs run slowly, so the page catches up as soon as it is visible again.
document.addEventListener('visibilitychange', () => update(true));
registerOffline();
