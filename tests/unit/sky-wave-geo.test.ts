import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cities } from '../../src/data/cities.ts';
import borderTowns from '../../src/data/border-towns.json';
import borders from '../../src/data/province-borders.json';
import { MAP_HEIGHT, MAP_WIDTH, provinceAt, toMapPoint } from '../../src/lib/geo.ts';
import { mix, moonPath, skyColors, sunHeight } from '../../src/lib/sky.ts';
import { dayTimes } from '../../src/lib/times.ts';
import { searchCities } from '../../src/lib/search.ts';
import { currentWave, waveSentence, waveStatus, type CountryTimes } from '../../src/lib/wave.ts';

const load = (slug: string) => JSON.parse(readFileSync(join(import.meta.dirname, `../../src/data/times/${slug}.json`), 'utf8'));

function contrastWithWhite(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 1.05 / (0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5) + 0.05);
}

describe('sky', () => {
  it('keeps white text readable at every minute, summer and winter, from the top to the middle of the sky', () => {
    for (const slug of ['istanbul', 'igdir', 'hatay', 'sinop']) {
      for (const date of ['2027-02-08', '2027-06-21', '2027-12-21']) {
        const times = dayTimes(load(slug), date)!;
        for (let minute = 0; minute < 1440; minute += 5) {
          const [top, middle] = skyColors(times, minute);
          expect(contrastWithWhite(top)).toBeGreaterThan(7);
          expect(contrastWithWhite(mix(top, middle, 1))).toBeGreaterThan(4.5);
        }
      }
    }
  });

  it('puts the sun on the horizon at sunrise and sunset, and higher in summer', () => {
    const winter = dayTimes(load('istanbul'), '2027-12-21')!;
    const summer = dayTimes(load('istanbul'), '2027-06-21')!;
    expect(sunHeight(winter, winter.gunes)).toBeCloseTo(0);
    expect(sunHeight(winter, winter.aksam)).toBeCloseTo(0);
    expect(sunHeight(winter, winter.ogle)).toBeGreaterThan(0);
    expect(sunHeight(winter, winter.imsak)).toBeLessThan(0);
    expect(sunHeight(summer, summer.ogle)).toBeGreaterThan(sunHeight(winter, winter.ogle));
  });

  it('draws the lit side of the moon on the right while it grows and on the left while it shrinks', () => {
    // The first arc draws the outer edge. Its sweep flag tells the side.
    expect(moonPath(5, 10)).toMatch(/^M0 -10A10 10 0 0 1 0 10/);
    expect(moonPath(25, 10)).toMatch(/^M0 -10A10 10 0 0 0 0 10/);
  });
});

describe('iftar wave', () => {
  const pack = (values: number[]) => values.map((v) => String(Math.floor(v / 60)).padStart(2, '0') + String(v % 60).padStart(2, '0')).join('');
  const data: CountryTimes = {
    from: '2027-02-08',
    days: [pack([300, 330, 1060, 1100]), pack([299, 329, 1061, 1101])],
  };

  it('shows this morning, then this evening, then the next morning', () => {
    expect(currentWave(data, '2027-02-08', 200)).toMatchObject({ vakit: 'imsak', date: '2027-02-08', first: 300, last: 330 });
    expect(currentWave(data, '2027-02-08', 330)).toMatchObject({ vakit: 'aksam', first: 1060, last: 1100 });
    expect(currentWave(data, '2027-02-08', 1159)).toMatchObject({ vakit: 'aksam' });
    expect(currentWave(data, '2027-02-08', 1160)).toMatchObject({ vakit: 'imsak', date: '2027-02-09' });
  });

  it('keeps the evening when the next day is not published, and gives nothing without data', () => {
    expect(currentWave(data, '2027-02-09', 1300)).toMatchObject({ vakit: 'aksam', date: '2027-02-09' });
    expect(currentWave(data, '2027-02-10', 600)).toBeUndefined();
  });

  it('counts the cities the wave has reached and names the next ones', () => {
    expect(waveStatus([1060, 1100, 1100], 1059)).toEqual({ done: 0, nextTime: 1060, next: [0] });
    expect(waveStatus([1060, 1100, 1100], 1060)).toEqual({ done: 1, nextTime: 1100, next: [1, 2] });
    expect(waveStatus([1060, 1100, 1100], 1100)).toEqual({ done: 3, next: [] });
  });
});

describe('wave sentence', () => {
  it('describes the start, the middle and the end', () => {
    expect(waveSentence({ done: 0, nextTime: 1060, next: [0] }, 'aksam', true, ['Iğdır'])).toBe('İlk sırada 17:40 ile Iğdır. Vakit doğudan batıya ilerliyor.');
    expect(waveSentence({ done: 34, nextTime: 1092, next: [5, 6, 7] }, 'aksam', true, ['Ankara', 'Bartın', 'Bolu'])).toBe('34 ilde iftar açıldı. Sırada 18:12 ile Ankara ve 2 il daha.');
    expect(waveSentence({ done: 81, next: [] }, 'aksam', false, [])).toBe('81 ilin tamamında akşam oldu.');
    expect(waveSentence({ done: 2, nextTime: 330, next: [0] }, 'imsak', false, ['Van'])).toBe('2 ilde imsak girdi. Sırada 05:30 ile Van.');
  });
});

describe('city search', () => {
  const names = (query: string) => searchCities(query).map((city) => city.name);

  it('accepts Turkish letters, plain letters and plate codes', () => {
    expect(names('şanlı')).toEqual(['Şanlıurfa']);
    expect(names('SANLI')).toEqual(['Şanlıurfa']);
    expect(names('ığ')).toEqual(names('ig'));
    expect(names('6')).toEqual(['Ankara']);
    expect(names('06')).toEqual(['Ankara']);
    expect(names('82')).toEqual([]);
  });

  it('puts names that start with the query first, in Turkish order', () => {
    expect(names('van')).toEqual(['Van']);
    expect(names('ka').slice(0, 2)).toEqual(['Kahramanmaraş', 'Karabük']);
    expect(names('ka').indexOf('Ankara')).toBeGreaterThan(names('ka').indexOf('Kayseri'));
    expect(names('')).toHaveLength(81);
    expect(names('').indexOf('Çanakkale')).toBe(names('').indexOf('Bursa') + 1);
  });
});

const map = { borders, borderTowns };

describe('geo', () => {
  // Mostly coast, islands and border towns, where a simplified map is weakest.
  it.each([
    ['Alanya', 36.5444, 31.9954, 7], ['Çeşme', 38.3236, 26.3031, 35], ['Datça', 36.7266, 27.6853, 48], ['Erdek', 40.3981, 27.7939, 10],
    ['Enez', 40.725, 26.0828, 22], ['Yumurtalık', 36.7678, 35.7906, 1], ['Arsuz', 36.4114, 35.8856, 31], ['Cunda', 39.3336, 26.6256, 10],
    ['Bozcaada', 39.8344, 26.0689, 17], ['Gökçeada', 40.1983, 25.9061, 17], ['Avşa', 40.5122, 27.5, 10], ['Marmara Adası', 40.5869, 27.5561, 10],
    ['Darıca', 40.7739, 29.4003, 41], ['Gebze', 40.8028, 29.4307, 41], ['Büyükada', 40.8744, 29.1281, 34], ['Kadıköy', 40.9903, 29.029, 34],
    ['Kaş', 36.2018, 29.6377, 7], ['Bodrum', 37.0344, 27.4305, 48], ['Samandağ', 36.085, 35.9803, 31], ['Hopa', 41.3903, 41.4197, 8],
    ['Tuzla', 40.8161, 29.3006, 34], ['Sabiha Gökçen', 40.8986, 29.3092, 34], ['Çayırova', 40.8265, 29.3728, 41], ['Gemerek', 39.1853, 36.0719, 58],
  ])('knows the province of %s', (_, lat, lng, plate) => expect(provinceAt(map, lat, lng)).toBe(plate));

  it('finds every provincial centre in its own province', () => {
    expect(cities.filter((city) => provinceAt(map, city.lat, city.lng) !== city.plate).map((city) => city.name)).toEqual([]);
  });

  it('needs every border town: the borders alone give the wrong province', () => {
    for (const { name, plate, lat, lng } of borderTowns) {
      expect(provinceAt(map, lat, lng), name).toBe(plate);
      expect(provinceAt({ borders, borderTowns: [] }, lat, lng), name).not.toBe(plate);
    }
  });

  it('knows when a place is abroad', () => {
    for (const [lat, lng] of [[52.52, 13.4], [36.2, 37.16], [41.7151, 44.8271], [37.9838, 23.7275]]) {
      expect(provinceAt(map, lat, lng)).toBeUndefined();
    }
  });

  it('places every city inside the map', () => {
    for (const city of cities) {
      const { x, y } = toMapPoint(city.lat, city.lng);
      expect(x > 0 && x < MAP_WIDTH && y > 0 && y < MAP_HEIGHT).toBe(true);
    }
  });
});
