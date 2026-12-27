/** Turkish text formatting. */

const pad = (n: number) => String(n).padStart(2, '0');

/** 1096 -> "18:16" */
export function formatTime(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

const formatters = {
  /** 8 Şubat 2027 Pazartesi */
  full: new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long', timeZone: 'UTC' }),
  /** 8 Şubat Pazartesi */
  day: new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' }),
  /** 8 Şubat */
  short: new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' }),
  /** Şubat 2027 */
  month: new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
  /** Pzt */
  weekday: new Intl.DateTimeFormat('tr-TR', { weekday: 'short', timeZone: 'UTC' }),
  /** Şub */
  monthShort: new Intl.DateTimeFormat('tr-TR', { month: 'short', timeZone: 'UTC' }),
};

export function formatDate(date: string, style: keyof typeof formatters): string {
  return formatters[style].format(new Date(date));
}

/** 754 -> "12 sa 34 dk" */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} dk`;
  return rest === 0 ? `${hours} sa` : `${hours} sa ${rest} dk`;
}

/** The same duration in full words, for screen readers. */
export function spokenDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} saat`, (rest || !hours) && `${rest} dakika`].filter(Boolean).join(' ');
}

export function splitCountdown(ms: number): { hours: string; minutes: string; seconds: string } {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return {
    hours: String(Math.floor(total / 3600)),
    minutes: pad(Math.floor((total % 3600) / 60)),
    seconds: pad(total % 60),
  };
}

/** Compound names that end in the possessive -i take an extra n: Kırklareli'nde. */
const POSSESSIVE = new Set(['Kocaeli', 'Kırklareli']);

/** The locative case with vowel and consonant harmony: İstanbul'da, Tokat'ta, İzmir'de. */
export function locative(name: string): string {
  if (POSSESSIVE.has(name)) return `${name}'nde`;
  const lower = name.toLocaleLowerCase('tr');
  const vowel = [...lower].findLast((c) => 'aıoueiöü'.includes(c)) ?? 'e';
  const consonant = 'fstkçşhp'.includes(lower.at(-1)!) ? 't' : 'd';
  return `${name}'${consonant}${'aıou'.includes(vowel) ? 'a' : 'e'}`;
}

/** Lower case ASCII form for search: "Şanlıurfa" -> "sanliurfa". */
export function searchKey(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .replaceAll('ı', 'i')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim();
}
