/** "Sofra modu": a full screen countdown that keeps the screen on and can play a sound. */
import type { Moment } from '../lib/moment.ts';
import { byId, setText, setupDialog } from './dom.ts';

/** Partials of a soft bell: frequency ratio, volume, and seconds until it fades. */
const BELL = [[1, 0.5, 3.2], [2, 0.22, 2.2], [2.76, 0.14, 1.4], [5.4, 0.06, 0.7]] as const;
const STRIKES = [[0, 440], [1.1, 554.37], [2.2, 659.25]] as const;

function strikeBell(audio: AudioContext): void {
  for (const [delay, pitch] of STRIKES) {
    for (const [ratio, volume, seconds] of BELL) {
      const start = audio.currentTime + delay;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.frequency.value = pitch * ratio;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume * 0.5, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + seconds);
    }
  }
}

export class TableMode {
  private readonly dialog = byId<HTMLDialogElement>('table-mode');
  private readonly mirrors = [...this.dialog.querySelectorAll<HTMLElement>('[data-mirror]')];
  private readonly chime = byId('chime');
  private wakeLock?: WakeLockSentinel;
  private audio?: AudioContext;
  private targetMs?: number;

  constructor() {
    setupDialog(this.dialog);
    byId('open-table-mode').addEventListener('click', () => this.open());
    this.dialog.addEventListener('close', () => this.release());
    this.chime.addEventListener('click', () => this.toggleChime());
    // The browser drops the lock when the tab goes to the background.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || !this.dialog.open) return;
      void this.keepScreenOn();
      // A phone call or a locked screen pauses the sound, and it does not continue by itself.
      void this.audio?.resume();
    });
  }

  /** Runs every second. */
  update(moment: Moment, nowMs: number): void {
    const reached = this.targetMs !== undefined && nowMs >= this.targetMs && nowMs - this.targetMs < 60_000;
    if (reached && this.dialog.open && this.audio) strikeBell(this.audio);
    const target = moment.target?.epochMs;
    this.targetMs = target !== undefined && target > nowMs ? target : undefined;
    if (this.dialog.open) this.mirror();
  }

  private mirror(): void {
    this.dialog.dataset.mode = byId('hero').dataset.mode;
    for (const element of this.mirrors) {
      const source = byId(element.dataset.mirror!);
      element.hidden = source.hidden;
      if (element.dataset.mirror === 'count') {
        if (element.innerHTML !== source.innerHTML) element.innerHTML = source.innerHTML;
        element.setAttribute('aria-label', source.getAttribute('aria-label') ?? '');
      } else setText(element, source.textContent!);
    }
  }

  private open(): void {
    this.mirror();
    this.dialog.showModal();
    // iPhone has no full screen for pages. There the dialog simply covers the page.
    void document.documentElement.requestFullscreen?.().catch(() => {});
    void this.keepScreenOn();
  }

  private async keepScreenOn(): Promise<void> {
    try {
      const lock = await navigator.wakeLock.request('screen');
      // The visitor may have closed the dialog while the browser was deciding.
      if (!this.dialog.open) return void lock.release();
      this.wakeLock = lock;
      setText(byId('wake-status'), 'Ekran açık kalacak.');
    } catch {
      setText(byId('wake-status'), 'Bu cihazda ekran kendiliğinden kapanabilir.');
    }
  }

  private release(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    void this.wakeLock?.release();
    this.wakeLock = undefined;
    if (this.audio) this.toggleChime();
  }

  private toggleChime(): void {
    if (this.audio) {
      void this.audio.close();
      this.audio = undefined;
    } else {
      // Browsers allow sound only after a tap, so the context starts here. The bell also shows how loud it will be.
      this.audio = new AudioContext();
      strikeBell(this.audio);
    }
    this.chime.setAttribute('aria-pressed', String(Boolean(this.audio)));
    setText(this.chime.querySelector('span')!, this.audio ? 'Ses açık' : 'Vakit girince ses çal');
  }
}
