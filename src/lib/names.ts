import type { Vakit } from './times.ts';

export const VAKIT_NAMES: Record<Vakit, string> = {
  imsak: 'İmsak',
  gunes: 'Güneş',
  ogle: 'Öğle',
  ikindi: 'İkindi',
  aksam: 'Akşam',
  yatsi: 'Yatsı',
};

/** The countdown label for each vakit outside Ramadan. */
export const TIME_LEFT_UNTIL: Record<Vakit, string> = {
  imsak: 'İmsak vaktine kalan süre',
  gunes: 'Güneşin doğmasına kalan süre',
  ogle: 'Öğle ezanına kalan süre',
  ikindi: 'İkindi ezanına kalan süre',
  aksam: 'Akşam ezanına kalan süre',
  yatsi: 'Yatsı ezanına kalan süre',
};
