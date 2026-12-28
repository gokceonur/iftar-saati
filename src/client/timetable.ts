import { formatDate, formatTime, locative } from '../lib/format.ts';
import type { Moment } from '../lib/moment.ts';
import { monthRows, publishedMonths } from '../lib/timetable.ts';
import type { City, CityTimes } from '../lib/types.ts';
import { byId, setText, setupDialog, toast } from './dom.ts';

export class Timetable {
  private readonly body = byId('table-body');
  private readonly ramadanHtml = this.body.innerHTML;
  private readonly ramadanTitle = byId('table-title').textContent!;
  private readonly lastRamadanDate = this.body.querySelector<HTMLElement>('tr:last-child')!.dataset.date!;
  private readonly months: string[];
  private month?: string;
  private today = '';

  constructor(private readonly city: City, private readonly data: CityTimes) {
    this.months = publishedMonths(data);
    byId('show-ramadan').addEventListener('click', () => this.show(undefined));
    byId('show-month').addEventListener('click', () => this.show(this.nearestMonth()));
    byId('month-previous').addEventListener('click', () => this.step(-1));
    byId('month-next').addEventListener('click', () => this.step(1));
    byId('print').addEventListener('click', () => print());
    // A moon links to its row, and the row exists only in the Ramadan table.
    document.querySelector('.moons')!.addEventListener('click', () => this.show(undefined));
    this.setupCalendar();
  }

  /** Runs once a day. */
  update(today: string): void {
    const previous = this.today;
    this.today = today;
    const isOver = today > this.lastRamadanDate;
    byId('open-calendar').hidden = isOver;
    // After Ramadan the current month is more useful than a finished timetable. This also covers
    // a page that stays open for days, like an app on the home screen.
    const hasJustEnded = isOver && previous <= this.lastRamadanDate;
    const showedCurrentMonth = this.month !== undefined && this.month === previous.slice(0, 7);
    if (hasJustEnded || showedCurrentMonth) this.show(this.nearestMonth());
    else this.markToday();
  }

  setupShare(currentMoment: () => Moment): void {
    byId('share').addEventListener('click', async () => {
      const { times, ramadanDay } = currentMoment();
      const text = ramadanDay && times
        ? `${locative(this.city.name)} bugün iftar ${formatTime(times.aksam)}.`
        : `${this.city.name} için iftar ve imsak saatleri.`;
      const url = new URL(`/${this.city.slug}`, location.origin).href;
      try {
        if (navigator.share) await navigator.share({ title: `${this.city.name} iftar saati`, text, url });
        else {
          await navigator.clipboard.writeText(`${text} ${url}`);
          toast('Bağlantı kopyalandı.');
        }
      } catch (error) {
        // Closing the share sheet is not a failure.
        if ((error as DOMException).name !== 'AbortError') toast(`Paylaşılamadı. Adres: ${url}`);
      }
    });
  }

  private nearestMonth(): string {
    const current = this.today.slice(0, 7);
    return this.months.includes(current) ? current : this.months.at(-1)!;
  }

  private step(direction: 1 | -1): void {
    this.show(this.months[this.months.indexOf(this.month!) + direction]);
  }

  /** Shows a month, or the Ramadan table when `month` is undefined. */
  private show(month: string | undefined): void {
    if (month !== this.month) this.body.innerHTML = month ? monthRows(this.data, month) : this.ramadanHtml;
    this.month = month;
    byId('show-ramadan').setAttribute('aria-pressed', String(!month));
    byId('show-month').setAttribute('aria-pressed', String(Boolean(month)));
    byId('month-nav').hidden = !month;
    const name = month && formatDate(`${month}-01`, 'month');
    setText(byId('table-title'), name ? `${name} vakitleri` : this.ramadanTitle);
    setText(byId('month-name'), name ?? '');
    setText(byId('aksam-heading'), month ? 'Akşam' : 'İftar');
    byId<HTMLButtonElement>('month-previous').disabled = month === this.months[0];
    byId<HTMLButtonElement>('month-next').disabled = month === this.months.at(-1);
    this.markToday();
  }

  private markToday(): void {
    this.body.querySelectorAll<HTMLElement>('tr').forEach((row) => {
      const date = row.dataset.date!;
      row.classList.toggle('past', date < this.today);
      row.classList.toggle('today', date === this.today);
      if (date === this.today) row.setAttribute('aria-current', 'date');
      else row.removeAttribute('aria-current');
    });
  }

  private setupCalendar(): void {
    const dialog = byId<HTMLDialogElement>('calendar');
    setupDialog(dialog);
    byId('open-calendar').addEventListener('click', () => dialog.showModal());
    const update = () => {
      const path = dialog.querySelector<HTMLInputElement>('input[name="feed"]:checked')!.value;
      const feed = new URL(path, location.origin);
      byId<HTMLAnchorElement>('calendar-file').href = path;
      byId<HTMLAnchorElement>('calendar-google').href =
        `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(`webcal://${feed.host}${feed.pathname}`)}`;
    };
    dialog.addEventListener('change', update);
    update();
  }
}
