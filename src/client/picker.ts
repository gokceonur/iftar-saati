import { cities } from '../data/cities.ts';
import { searchKey } from '../lib/format.ts';
import { nearestCity, toMapPoint } from '../lib/geo.ts';
import type { City } from '../lib/types.ts';
import { byId, setupDialog, toast } from './dom.ts';
import { saveCity, savedCity } from './store.ts';

/** Someone this close to a provincial centre is in Türkiye, even if the simplified border says otherwise. */
const NEAR_CITY_KM = 40;

const entries = [...cities]
  .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
  .map((city) => ({ city, key: searchKey(city.name) }));

/** Matches a plate code, or the start of a name before the middle of a name. */
export function searchCities(query: string): City[] {
  const key = searchKey(query);
  if (/^\d+$/.test(key)) return entries.filter(({ city }) => city.plate === Number(key)).map(({ city }) => city);
  const starts = entries.filter((entry) => entry.key.startsWith(key));
  const contains = entries.filter((entry) => !entry.key.startsWith(key) && entry.key.includes(key));
  return [...starts, ...contains].map(({ city }) => city);
}

function cityAt(lat: number, lng: number): City | undefined {
  const point = new DOMPoint();
  Object.assign(point, toMapPoint(lat, lng));
  const province = [...document.querySelectorAll<SVGPathElement>('.province')].find((path) => path.isPointInFill(point));
  if (province) return cities[Number(province.dataset.plate) - 1];
  const { city, km } = nearestCity(cities, lat, lng);
  return km <= NEAR_CITY_KM ? city : undefined;
}

const LOCATION_ERRORS: Record<number, string> = {
  1: 'Konum izni verilmedi. İlini listeden seçebilirsin.',
  2: 'Konumun bulunamadı. İlini listeden seçebilirsin.',
  3: 'Konum çok geç geldi. Tekrar dene ya da ilini listeden seç.',
};

export function setupPicker(current: City, isHome: boolean): void {
  const dialog = byId<HTMLDialogElement>('picker');
  const search = byId<HTMLInputElement>('picker-search');
  const list = byId('picker-list');
  const status = byId('picker-status');
  const locate = byId<HTMLButtonElement>('locate');

  const go = (city: City) => {
    saveCity(city);
    if (city === current) {
      dialog.close();
      toast(`${city.name} gösteriliyor.`);
    } else {
      location.href = `/${city.slug}`;
    }
  };

  const render = () => {
    const matches = searchCities(search.value);
    list.replaceChildren(...matches.map((city, i) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      const plate = document.createElement('span');
      plate.className = 'plate';
      plate.textContent = String(city.plate).padStart(2, '0');
      link.href = `/${city.slug}`;
      link.append(plate, city.name);
      if (city === current) link.setAttribute('aria-current', 'page');
      link.classList.toggle('first', i === 0 && search.value !== '');
      link.addEventListener('click', (event) => {
        saveCity(city);
        if (city !== current) return;
        event.preventDefault();
        go(city);
      });
      item.append(link);
      return item;
    }));
    byId('picker-empty').hidden = matches.length > 0;
  };

  const say = (message: string, isError = false) => {
    status.textContent = message;
    status.classList.toggle('error', isError);
  };

  setupDialog(dialog);
  byId('open-picker').addEventListener('click', () => {
    search.value = '';
    say('');
    render();
    dialog.showModal();
    search.focus();
  });
  search.addEventListener('input', render);
  search.addEventListener('keydown', (event) => {
    const [first] = searchCities(search.value);
    if (event.key === 'Enter' && search.value && first) go(first);
  });

  locate.addEventListener('click', () => {
    if (!navigator.geolocation) {
      say(LOCATION_ERRORS[2], true);
      return;
    }
    locate.disabled = true;
    say('Konumun aranıyor…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        locate.disabled = false;
        const city = cityAt(coords.latitude, coords.longitude);
        if (city) go(city);
        else say('Türkiye dışında görünüyorsun. Burada yalnız Türkiye\'deki iller var.', true);
      },
      (error) => {
        locate.disabled = false;
        say(LOCATION_ERRORS[error.code], true);
      },
      { timeout: 10_000, maximumAge: 600_000 },
    );
  });

  // The first city page someone opens becomes their city. After that only an explicit choice changes it.
  const saved = savedCity();
  if (!saved && !isHome) saveCity(current);
  const makeDefault = byId('make-default');
  makeDefault.hidden = !saved || saved === current;
  makeDefault.addEventListener('click', () => {
    saveCity(current);
    makeDefault.hidden = true;
    toast(`Site artık ${current.name} ile açılacak.`);
  });
}
