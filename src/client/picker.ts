import { cities } from '../data/cities.ts';
import { provinceAt, type ProvinceBorder } from '../lib/geo.ts';
import { searchCities } from '../lib/search.ts';
import type { City } from '../lib/types.ts';
import { byId, setupDialog, toast } from './dom.ts';
import { saveCity, savedCity } from './store.ts';

async function cityAt(lat: number, lng: number): Promise<City | undefined> {
  const response = await fetch('/data/il-sinirlari.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const plate = provinceAt((await response.json()) as ProvinceBorder[], lat, lng);
  return cities.find((city) => city.plate === plate);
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
  // Without this, the back button can return to a page with the dialog still open.
  addEventListener('pagehide', () => dialog.close());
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
      async ({ coords }) => {
        const answer = await cityAt(coords.latitude, coords.longitude).catch(() => 'offline' as const);
        locate.disabled = false;
        // The answer can take seconds. By then the visitor may have closed the dialog and moved on.
        if (!dialog.open) return;
        if (answer === 'offline') say('İl sınırları yüklenemedi. İnternet bağlantını kontrol et.', true);
        else if (answer) go(answer);
        else say('Türkiye dışında görünüyorsun. Burada yalnız Türkiye\'deki iller var.', true);
      },
      (error) => {
        locate.disabled = false;
        say(LOCATION_ERRORS[error.code], true);
      },
      { timeout: 10_000, maximumAge: 600_000 },
    );
  });

  // Someone who arrives from a search or a shared link gets that city as their own. Someone who
  // is only looking around on this site does not: they need to say so with the button.
  const cameFromThisSite = document.referrer.startsWith(location.origin);
  if (!savedCity() && !isHome && !cameFromThisSite) saveCity(current);
  const makeDefault = byId('make-default');
  makeDefault.hidden = isHome || savedCity() === current;
  makeDefault.addEventListener('click', () => {
    saveCity(current);
    makeDefault.hidden = true;
    toast(`Site artık ${current.name} ile açılacak.`);
  });
}
