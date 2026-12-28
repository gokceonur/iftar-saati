import { cities } from '../data/cities.ts';
import months from '../data/hijri-months.json';
import { trDate, trMinutes } from '../lib/clock.ts';
import { formatTime } from '../lib/format.ts';
import { MAP_HEIGHT, MAP_WIDTH, toMapPoint } from '../lib/geo.ts';
import { ramadanDay, relevantRamadan } from '../lib/hijri.ts';
import { currentWave, waveSentence, waveStatus, type CountryTimes, type Wave } from '../lib/wave.ts';
import type { City } from '../lib/types.ts';
import { byId, prefersReducedMotion, setText } from './dom.ts';

const PLAY_MS = 7000;
/** The slider starts a little before the first city and ends a little after the last one. */
const MARGIN_MINUTES = 3;

export class CountryWave {
  private readonly provinces = new Map(
    [...document.querySelectorAll<SVGPathElement>('.province')].map((path) => [Number(path.dataset.plate), path]),
  );
  private readonly list = byId('wave-list');
  private readonly range = byId<HTMLInputElement>('wave-range');
  private readonly hoverLabel = byId('map-hover');
  private items: HTMLAnchorElement[] = [];
  private data?: CountryTimes;
  private loadedMonth = '';
  private wave?: Wave;
  /** The minute on the slider while the visitor looks at another time. */
  private preview?: number;
  private animation = 0;
  private nowMs = 0;

  constructor(private readonly city: City, private readonly publishedMonths: string[]) {
    byId('wave-retry').addEventListener('click', () => this.load());
    addEventListener('online', () => {
      if (!this.data && this.loadedMonth) void this.load();
    });
    byId('wave-live').addEventListener('click', () => this.showLive());
    byId('wave-play').addEventListener('click', () => (this.animation ? this.stop() : this.play()));
    byId('wave-play').hidden = prefersReducedMotion();
    this.range.addEventListener('input', () => {
      this.stop();
      this.show(Number(this.range.value));
    });
    this.setupHover();
  }

  /** Runs every minute. */
  update(nowMs: number): void {
    this.nowMs = nowMs;
    const month = trDate(nowMs).slice(0, 7);
    byId('turkiye').hidden = !this.publishedMonths.includes(month);
    if (byId('turkiye').hidden) return;
    if (month !== this.loadedMonth) void this.load();
    else this.render();
  }

  private async load(): Promise<void> {
    const month = trDate(this.nowMs).slice(0, 7);
    this.loadedMonth = month;
    byId('wave-error').hidden = true;
    try {
      const response = await fetch(`/data/turkiye/${month}.json`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      this.data = await response.json();
      this.list.hidden = false;
      this.render();
    } catch {
      this.data = undefined;
      this.wave = undefined;
      this.list.hidden = true;
      byId('wave-controls').hidden = true;
      byId('wave-error').hidden = false;
      setText(byId('wave-status'), 'Harita şu an vakit göstermiyor. İl sayfaları çalışmaya devam ediyor.');
    }
  }

  private render(): void {
    if (!this.data) return;
    const today = trDate(this.nowMs);
    const wave = currentWave(this.data, today, trMinutes(this.nowMs));
    if (!wave) return;
    if (wave.vakit !== this.wave?.vakit || wave.date !== this.wave.date) this.startWave(wave);
    if (this.preview === undefined) this.paint(this.liveMinute());
  }

  /** Before the day of the wave begins, no city has been reached. */
  private liveMinute(): number {
    return this.wave!.date > trDate(this.nowMs) ? -1 : trMinutes(this.nowMs);
  }

  private get isIftar(): boolean {
    return this.wave!.vakit === 'aksam' && ramadanDay(relevantRamadan(months, this.wave!.date), this.wave!.date) !== undefined;
  }

  private startWave(wave: Wave): void {
    this.wave = wave;
    this.stop();
    this.preview = undefined;
    byId<HTMLButtonElement>('wave-live').disabled = true;
    setText(byId('wave-title'), `Türkiye'de ${this.isIftar ? 'iftar' : wave.vakit === 'aksam' ? 'akşam' : 'imsak'}`);

    this.range.min = String(wave.first - MARGIN_MINUTES);
    this.range.max = String(wave.last + MARGIN_MINUTES);
    setText(byId('wave-first'), `${formatTime(wave.first)} ${this.namesAt(wave.first)}`);
    setText(byId('wave-last'), `${formatTime(wave.last)} ${this.namesAt(wave.last)}`);
    byId('wave-controls').hidden = false;

    cities.forEach((city, i) => {
      const early = 1 - (wave.times[i] - wave.first) / (wave.last - wave.first);
      this.provinces.get(city.plate)!.style.setProperty('--early', early.toFixed(2));
    });
    this.buildList(wave);
  }

  private namesAt(minutes: number): string {
    return cities.filter((_, i) => this.wave!.times[i] === minutes).map((city) => city.name).join(', ');
  }

  private buildList(wave: Wave): void {
    const order = cities.map((_, i) => i).sort((a, b) => wave.times[a] - wave.times[b] || cities[a].name.localeCompare(cities[b].name, 'tr'));
    this.items = [];
    const nodes = order.map((i) => {
      const link = document.createElement('a');
      const name = document.createElement('span');
      const time = document.createElement('span');
      link.href = `/${cities[i].slug}`;
      name.className = 'name';
      name.textContent = cities[i].name;
      time.className = 'time num';
      time.textContent = formatTime(wave.times[i]);
      link.classList.toggle('here', cities[i].slug === this.city.slug);
      link.append(name, time);
      this.items[i] = link;
      return link;
    });
    this.list.replaceChildren(...nodes);
    // Only once per wave: later the visitor owns the scroll position.
    const focus = this.items[waveStatus(wave.times, this.liveMinute()).next[0] ?? cities.findIndex((c) => c.slug === this.city.slug)];
    this.list.scrollLeft = focus.offsetLeft - (this.list.clientWidth - focus.offsetWidth) / 2;
  }

  private show(minute: number): void {
    this.preview = minute;
    byId<HTMLButtonElement>('wave-live').disabled = false;
    this.paint(minute);
  }

  private showLive(): void {
    this.stop();
    this.preview = undefined;
    byId<HTMLButtonElement>('wave-live').disabled = true;
    this.paint(this.liveMinute());
  }

  private paint(minute: number): void {
    const wave = this.wave!;
    const status = waveStatus(wave.times, minute);
    const next = new Set(status.next);
    cities.forEach((city, i) => {
      const done = wave.times[i] <= minute;
      for (const element of [this.provinces.get(city.plate)!, this.items[i]]) {
        element.classList.toggle('done', done);
        element.classList.toggle('next', next.has(i));
      }
    });
    const sentence = waveSentence(status, wave.vakit, this.isIftar, status.next.map((i) => cities[i].name));
    const prefix = this.preview === undefined ? '' : `Saat ${formatTime(Math.floor(minute))}: `;
    setText(byId('wave-status'), prefix + sentence);

    const { min, max } = this.range;
    const value = Math.min(Number(max), Math.max(Number(min), Math.floor(minute)));
    this.range.value = String(value);
    this.range.style.setProperty('--fill', `${((value - Number(min)) / (Number(max) - Number(min))) * 100}%`);
    this.range.setAttribute('aria-valuetext', `${formatTime(value)}. ${sentence}`);
  }

  private play(): void {
    const first = Number(this.range.min);
    const last = Number(this.range.max);
    const started = performance.now();
    byId('wave-play').lastChild!.textContent = ' Durdur';
    const step = (time: number) => {
      const progress = Math.min(1, Math.max(0, (time - started) / PLAY_MS));
      this.show(first + (last - first) * progress);
      if (progress < 1) this.animation = requestAnimationFrame(step);
      else this.stop();
    };
    this.animation = requestAnimationFrame(step);
  }

  private stop(): void {
    cancelAnimationFrame(this.animation);
    this.animation = 0;
    byId('wave-play').lastChild!.textContent = ' Oynat';
  }

  private setupHover(): void {
    const map = byId('map');
    map.addEventListener('pointerover', (event) => {
      const plate = Number((event.target as Element).closest<SVGPathElement>('.province')?.dataset.plate);
      const city = cities[plate - 1];
      if (event.pointerType === 'touch' || !city || !this.wave) return;
      const { x, y } = toMapPoint(city.lat, city.lng);
      this.hoverLabel.style.left = `${(x / MAP_WIDTH) * 100}%`;
      this.hoverLabel.style.top = `${(y / MAP_HEIGHT) * 100}%`;
      this.hoverLabel.textContent = `${city.name} ${formatTime(this.wave.times[plate - 1])}`;
      this.hoverLabel.hidden = false;
    });
    map.addEventListener('pointerleave', () => (this.hoverLabel.hidden = true));
  }
}
