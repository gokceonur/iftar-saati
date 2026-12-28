import months from '../data/hijri-months.json';
import { MINUTES_PER_DAY, addDays, daysBetween, trMinutes } from '../lib/clock.ts';
import { formatDate, formatDuration, formatTime, locative, spokenDuration, splitCountdown } from '../lib/format.ts';
import { HIJRI_MONTHS, estimateNextRamadan, hijriDate, relevantRamadan, specialDays } from '../lib/hijri.ts';
import type { Moment } from '../lib/moment.ts';
import { TIME_LEFT_UNTIL, VAKIT_NAMES } from '../lib/names.ts';
import { moonPath, skyColors, sunHeight } from '../lib/sky.ts';
import { VAKITLER, dayTimes, type DayTimes } from '../lib/times.ts';
import type { City, CityTimes } from '../lib/types.ts';
import { byId, setText } from './dom.ts';

/** How long the page mentions that imsak has just begun. */
const IMSAK_NOTE_MINUTES = 15;
const TURKEY_OFFSET_MINUTES = -180;

interface Texts {
  label: string;
  target: string;
  note: string;
  greeting?: string;
}

function tonight(moment: Moment, minutes: number): string | undefined {
  const { today, times } = moment;
  if (!times) return undefined;
  // A holy night lasts from akşam until the next imsak.
  const nightOf = minutes < times.imsak ? addDays(today, -1) : today;
  const holy = specialDays(months, nightOf)[0];
  if (!holy?.night || holy.date !== nightOf) return undefined;
  const started = nightOf !== today || minutes >= times.aksam;
  return started ? `Bu gece ${holy.name}. Mübarek olsun.` : `Bu akşam ${holy.name}.`;
}

function noteFor(moment: Moment, minutes: number): string {
  const { today, times, ramadanDay } = moment;
  const holy = tonight(moment, minutes);
  if (holy) return holy;
  if (moment.bayram) return `${moment.bayram}nız mübarek olsun.`;
  if (ramadanDay && times && minutes >= times.imsak && minutes < times.imsak + IMSAK_NOTE_MINUTES) {
    return 'İmsak vakti girdi, oruç başladı. Hayırlı oruçlar.';
  }
  const ramadan = relevantRamadan(months, today);
  if (ramadan && today === addDays(ramadan.start, -1) && moment.mode === 'imsak') return 'İlk sahur bu gece. Hayırlı Ramazanlar.';
  if (ramadan && today === ramadan.end) return 'Ramazan\'ın son günü. Yarın bayram.';
  if (new Date().getTimezoneOffset() !== TURKEY_OFFSET_MINUTES) return 'Bütün saatler Türkiye saatidir.';
  return '';
}

function textsFor(moment: Moment, city: City, minutes: number): Texts {
  const { mode, target } = moment;
  if (!target) {
    return {
      label: mode === 'ended' ? 'Yayımlanmış son günün vakitleri doldu' : 'Bu tarih için yayımlanmış vakit yok',
      target: 'Yeni vakitler eklenince sayaç yeniden başlayacak.',
      note: 'O zamana kadar güncel saatler Diyanet\'in sitesinde.',
    };
  }
  const time = formatTime(target.minutes);
  const note = noteFor(moment, minutes);
  switch (mode) {
    case 'iftar':
      return { label: 'İftara kalan süre', target: `İftar ${time}`, note };
    case 'iftar-now':
      return { label: `${locative(city.name)} iftar vakti girdi`, target: `İftar ${time}`, note: note || 'Allah kabul etsin.', greeting: 'Hayırlı iftarlar' };
    case 'imsak':
      return { label: TIME_LEFT_UNTIL.imsak, target: `Sahur bitişi ${time}`, note };
    default:
      return { label: TIME_LEFT_UNTIL[target.vakit], target: `${VAKIT_NAMES[target.vakit]} ${time}`, note };
  }
}

export class Hero {
  private readonly root = document.documentElement;
  private readonly section = byId('hero');
  private readonly path = byId('sun-path');
  private readonly parts = ['hours', 'minutes', 'seconds'].map((part) => byId('count').querySelector(`[data-part="${part}"]`)!);
  private readonly sun = document.createElement('i');
  private readonly dots = VAKITLER.map(() => document.createElement('i'));
  private readonly originalTitle = document.title;
  private drawnDate = '';

  constructor(private readonly city: City, private readonly data: CityTimes) {
    this.sun.className = 'sun-dot';
    this.dots.forEach((dot) => (dot.className = 'vakit-dot'));
    this.path.append(...this.dots, this.sun);
  }

  /** Runs every second. */
  updateSecond(moment: Moment, nowMs: number): void {
    const left = splitCountdown((moment.target?.epochMs ?? nowMs) - nowMs);
    [left.hours, left.minutes, left.seconds].forEach((text, i) => setText(this.parts[i], text));
  }

  /** Runs when the minute or the mode changes. */
  updateMinute(moment: Moment, nowMs: number): void {
    const minutes = trMinutes(nowMs);
    const texts = textsFor(moment, this.city, minutes);
    this.section.dataset.mode = moment.mode;
    setText(byId('count-label'), texts.label);
    setText(byId('count-target'), texts.target);
    setText(byId('hero-note'), texts.note);
    setText(byId('greeting'), texts.greeting ?? '');
    byId('greeting').hidden = !texts.greeting;

    const minutesLeft = Math.ceil(((moment.target?.epochMs ?? nowMs) - nowMs) / 60_000);
    byId('count').setAttribute('aria-label', `${texts.label}: ${spokenDuration(Math.max(0, minutesLeft))}`);
    // The countdown goes to the tab title only in the background, so search engines keep the real title.
    document.title = document.hidden && moment.target && moment.mode !== 'iftar-now'
      ? `${formatDuration(minutesLeft)} · ${VAKIT_NAMES[moment.target.vakit]} · ${this.city.name}`
      : this.originalTitle;

    for (const id of ['vakits', 'facts', 'sun-path']) byId(id).hidden = !moment.times;
    byId('open-table-mode').hidden = !moment.target;
    byId('official-link').hidden = Boolean(moment.target);
    if (!moment.times) return;
    if (this.drawnDate !== moment.today) this.updateDay(moment, moment.times);
    this.paintSky(moment.times, minutes);
    this.markVakits(moment, minutes);
  }

  private updateDay(moment: Moment, times: DayTimes): void {
    this.drawnDate = moment.today;
    const steps = Array.from({ length: 97 }, (_, i) => i * 15);
    const points = steps.map((m) => `${((m / MINUTES_PER_DAY) * 1000).toFixed(1)} ${this.pathY(times, m).toFixed(2)}`);
    byId('sun-curve').setAttribute('d', `M${points.join('L')}`);
    VAKITLER.forEach((vakit, i) => this.place(this.dots[i], times, times[vakit]));
    this.section.querySelectorAll<HTMLElement>('.vakit').forEach((item, i) => {
      setText(item.querySelector('.time')!, formatTime(times[VAKITLER[i]]));
    });
    setText(this.section.querySelector('[data-vakit="aksam"] .name')!, moment.ramadanDay ? 'İftar' : VAKIT_NAMES.aksam);
    this.showFacts(moment, times);
  }

  /** The horizon is the middle of the drawing, at 50. */
  private pathY(times: DayTimes, minutes: number): number {
    return 50 - sunHeight(times, minutes) * 32;
  }

  private place(dot: HTMLElement, times: DayTimes, minutes: number): void {
    const y = this.pathY(times, minutes);
    dot.style.left = `${(minutes / MINUTES_PER_DAY) * 100}%`;
    dot.style.top = `${y}%`;
    dot.classList.toggle('below', y > 50.5);
  }

  private paintSky(times: DayTimes, minutes: number): void {
    const [top, middle, low] = skyColors(times, minutes);
    this.root.style.setProperty('--sky-top', top);
    this.root.style.setProperty('--sky-middle', middle);
    this.root.style.setProperty('--sky-low', low);
    this.root.style.setProperty('--stars', String(Math.min(1, Math.max(0, (-sunHeight(times, minutes) - 0.12) / 0.25))));
    document.querySelector('meta[name="theme-color"]')!.setAttribute('content', top);
    this.place(this.sun, times, minutes);
  }

  private markVakits(moment: Moment, minutes: number): void {
    const next = moment.target?.date === moment.today && moment.mode !== 'iftar-now' ? moment.target.vakit : undefined;
    this.section.querySelectorAll<HTMLElement>('.vakit').forEach((item) => {
      const vakit = item.dataset.vakit as (typeof VAKITLER)[number];
      item.classList.toggle('next', vakit === next);
      item.classList.toggle('past', moment.times![vakit] <= minutes);
    });
  }

  private showFacts(moment: Moment, times: DayTimes): void {
    const { today } = moment;
    const hijri = hijriDate(months, today);
    setText(byId('today-date'), formatDate(today, 'day'));
    setText(byId('today-hijri'), hijri ? `${hijri.day} ${HIJRI_MONTHS[hijri.month - 1]} ${hijri.year}` : '');
    if (hijri) this.section.querySelector('.moon .lit')!.setAttribute('d', moonPath(hijri.day, 10));

    const length = times.aksam - times.imsak;
    const yesterday = dayTimes(this.data, addDays(today, -1));
    const change = yesterday && length - (yesterday.aksam - yesterday.imsak);
    // Nobody fasts on a bayram, so the page must not call it a fast.
    setText(byId('fast-label'), moment.bayram ? 'İmsak akşam arası' : 'Oruç süresi');
    setText(byId('fast-length'), formatDuration(length));
    setText(byId('fast-change'), change === undefined ? '' : change === 0 ? 'dünle aynı' : `dünden ${Math.abs(change)} dk ${change > 0 ? 'uzun' : 'kısa'}`);

    const [label, value, detail] = this.season(moment);
    setText(byId('season-label'), label);
    setText(byId('season-value'), value);
    setText(byId('season-detail'), detail);
  }

  private season({ today, ramadanDay, bayram }: Moment): [string, string, string] {
    const ramadan = relevantRamadan(months, today);
    if (ramadan && ramadanDay) {
      const left = ramadan.length - ramadanDay;
      return [`Ramazan ${ramadan.gregorianYear}`, `${ramadanDay}. gün`, left > 0 ? `${left} gün kaldı` : 'son gün'];
    }
    if (bayram) {
      const hijri = hijriDate(months, today)!;
      return ['Bugün', bayram, `${hijri.day - (hijri.month === 12 ? 9 : 0)}. gün`];
    }
    if (ramadan && today < ramadan.start) {
      const days = daysBetween(today, ramadan.start);
      return days === 1
        ? [`Ramazan ${ramadan.gregorianYear}`, 'Yarın başlıyor', formatDate(ramadan.start, 'day')]
        : ["Ramazan'a", `${days} gün`, formatDate(ramadan.start, 'day')];
    }
    const estimate = estimateNextRamadan(months);
    return ['Sonraki Ramazan', formatDate(estimate, 'month'), `yaklaşık ${daysBetween(today, estimate)} gün sonra`];
  }
}
