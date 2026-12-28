/** Colours of the sky and the path of the sun, computed from the real times of the day. */
import { MINUTES_PER_DAY } from './clock.ts';
import type { DayTimes } from './times.ts';

type Rgb = [number, number, number];

/** Zenith, middle of the sky, and the band just above the horizon. */
export type SkyColors = [string, string, string];

interface Keyframe {
  at: number;
  colors: SkyColors;
}

const NIGHT: SkyColors = ['#070b1a', '#0c1430', '#18224a'];

function keyframes(t: DayTimes): Keyframe[] {
  const dawn = (t.imsak + t.gunes) / 2;
  return [
    { at: t.imsak - 25, colors: NIGHT },
    { at: t.imsak, colors: ['#0a1130', '#16224f', '#3b4783'] },
    { at: dawn, colors: ['#12235a', '#2c3f7c', '#b98088'] },
    { at: t.gunes, colors: ['#1a3f7a', '#3f6096', '#f0b07a'] },
    { at: t.gunes + 60, colors: ['#164583', '#2a639f', '#97bfda'] },
    { at: t.ogle, colors: ['#143f7c', '#265f9f', '#86b4d6'] },
    { at: t.ikindi, colors: ['#173f7a', '#355f97', '#c6c1b0'] },
    { at: t.aksam - 30, colors: ['#1a3064', '#5a4f7c', '#eda25a'] },
    { at: t.aksam, colors: ['#131b48', '#4f3a6b', '#f08a45'] },
    { at: t.aksam + 30, colors: ['#0c1436', '#2b2a5c', '#a4546a'] },
    { at: t.yatsi, colors: ['#080d22', '#121a43', '#2b2c60'] },
    { at: t.yatsi + 30, colors: NIGHT },
  ];
}

const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const toHex = (rgb: Rgb) => '#' + rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');

export function mix(a: string, b: string, amount: number): string {
  const [from, to] = [toRgb(a), toRgb(b)];
  return toHex(from.map((c, i) => c + (to[i] - c) * amount) as Rgb);
}

export function skyColors(times: DayTimes, minutes: number): SkyColors {
  const frames = keyframes(times);
  const next = frames.findIndex((frame) => frame.at > minutes);
  if (next === 0) return frames[0].colors;
  if (next < 0) return frames.at(-1)!.colors;
  const [a, b] = [frames[next - 1], frames[next]];
  const amount = (minutes - a.at) / (b.at - a.at);
  return a.colors.map((color, i) => mix(color, b.colors[i], amount)) as SkyColors;
}

/**
 * Height of the sun, proportional to the sine of its altitude: 0 on the horizon,
 * positive by day. Summer days rise higher than winter days, as they do in reality.
 */
export function sunHeight(times: DayTimes, minutes: number): number {
  const noon = (times.gunes + times.aksam) / 2;
  const angle = (m: number) => ((m - noon) / MINUTES_PER_DAY) * 2 * Math.PI;
  return Math.cos(angle(minutes)) - Math.cos(angle(times.aksam));
}

/** Illuminated part of the moon as an SVG path in a circle of radius `r` around 0,0. */
export function moonPath(hijriDay: number, r: number): string {
  // The first and the last crescents are drawn a little wider than they are, or they would be invisible at this size.
  const phase = Math.min(Math.max(hijriDay, 2.4), 27.4) / 29.53;
  const bulge = Math.cos(phase * 2 * Math.PI) * r;
  // Seen from the northern hemisphere, the waxing moon is lit on the right.
  const lit = phase < 0.5 ? 1 : 0;
  const isCrescent = bulge > 0;
  const inner = isCrescent ? 1 - lit : lit;
  const round = (n: number) => Math.round(n * 100) / 100;
  return `M0 ${-r}A${r} ${r} 0 0 ${lit} 0 ${r}A${round(Math.abs(bulge))} ${r} 0 0 ${inner} 0 ${-r}Z`;
}
