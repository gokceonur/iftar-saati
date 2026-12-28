import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { openAt } from './helpers.ts';

const NOW = '2027-02-20T18:10:00';

test.describe('city picker', () => {
  test('finds a city without Turkish letters, opens it, and remembers it', async ({ page }) => {
    await openAt(page, '/', NOW);
    await page.getByRole('button', { name: 'İl seç' }).click();
    await page.getByRole('searchbox').fill('sanli');
    await expect(page.locator('#picker-list a')).toHaveText(['63Şanlıurfa']);
    await page.getByRole('searchbox').press('Enter');
    await expect(page).toHaveURL(/\/sanliurfa$/);
    await page.goto('/');
    await expect(page).toHaveURL(/\/sanliurfa$/);
  });

  test('finds a city by plate code and explains an empty result', async ({ page }) => {
    await openAt(page, '/', NOW);
    await page.getByRole('button', { name: 'İl seç' }).click();
    await page.getByRole('searchbox').fill('06');
    await expect(page.locator('#picker-list a')).toHaveText(['06Ankara']);
    await page.getByRole('searchbox').fill('Londra');
    await expect(page.locator('#picker-empty')).toBeVisible();
  });

  test('understands the city id that older versions saved', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('iftar-saati-city', '9206'));
    await page.goto('/');
    await expect(page).toHaveURL(/\/ankara$/);
  });

  test('browsing another city does not replace the saved one until asked', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('iftar-saati-city', 'ankara'));
    await openAt(page, '/izmir', NOW);
    await page.getByRole('button', { name: 'Varsayılan ilim yap' }).click();
    await expect(page.locator('#toast')).toHaveText('Site artık İzmir ile açılacak.');
    expect(await page.evaluate(() => localStorage.getItem('iftar-saati-city'))).toBe('izmir');
  });

  // Both towns are close to the border between İstanbul and Kocaeli.
  for (const [town, latitude, longitude, slug] of [['Gebze', 40.8, 29.43, 'kocaeli'], ['Tuzla', 40.8161, 29.3006, 'istanbul']] as const) {
    test(`uses the location only after a tap: ${town}`, async ({ page, context }) => {
      await context.grantPermissions(['geolocation']);
      await context.setGeolocation({ latitude, longitude });
      await openAt(page, '/ankara', NOW);
      await page.getByRole('button', { name: 'İl seç' }).click();
      await page.getByRole('button', { name: 'Konumumu kullan' }).click();
      await expect(page).toHaveURL(new RegExp(`/${slug}$`));
    });
  }

  test('looking at another city from the start page does not make it the saved one', async ({ page }) => {
    await openAt(page, '/', NOW);
    await page.locator('.wave-list a', { hasText: 'Iğdır' }).click();
    await expect(page).toHaveURL(/\/igdir$/);
    await expect(page.getByRole('button', { name: 'Varsayılan ilim yap' })).toBeVisible();
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('İstanbul');
  });

  test('ignores a location that arrives after the dialog was closed', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (success) => {
        (window as never as { answer: () => void }).answer = () => success({ coords: { latitude: 39.9, longitude: 32.8 } } as GeolocationPosition);
      };
    });
    await openAt(page, '/', NOW);
    await page.getByRole('button', { name: 'İl seç' }).click();
    await page.getByRole('button', { name: 'Konumumu kullan' }).click();
    await page.keyboard.press('Escape');
    const borders = page.waitForResponse('**/data/il-sinirlari.json');
    await page.evaluate(() => (window as never as { answer: () => void }).answer());
    await borders;
    await expect(page.locator('#locate')).toBeEnabled();
    await expect(page).toHaveURL(/\/$/);
    expect(await page.evaluate(() => localStorage.getItem('iftar-saati-city'))).toBeNull();
  });

  test('explains when the visitor is abroad or refuses', async ({ page, context }) => {
    await openAt(page, '/', NOW);
    await page.getByRole('button', { name: 'İl seç' }).click();
    await page.getByRole('button', { name: 'Konumumu kullan' }).click();
    await expect(page.locator('#picker-status')).toContainText('İlini listeden seçebilirsin.');
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 52.52, longitude: 13.4 });
    await page.getByRole('button', { name: 'Konumumu kullan' }).click();
    await expect(page.locator('#picker-status')).toContainText('Türkiye dışında');
  });
});

test.describe('country map', () => {
  test('shows which cities have reached iftar', async ({ page }) => {
    await openAt(page, '/istanbul', NOW);
    await expect(page.locator('#wave-title')).toHaveText("Türkiye'de iftar");
    await expect(page.locator('#wave-status')).toHaveText(/^\d+ ilde iftar açıldı\. Sırada 18:1\d ile /);
    const done = await page.locator('.province.done').count();
    expect(done).toBeGreaterThan(10);
    expect(await page.locator('.wave-list a.done').count()).toBe(done);
    await expect(page.locator('.wave-list a')).toHaveCount(81);
  });

  test('the slider previews another time and returns to now', async ({ page }) => {
    await openAt(page, '/istanbul', NOW);
    const slider = page.getByRole('slider');
    await slider.press('End');
    await expect(page.locator('#wave-status')).toContainText('81 ilin tamamında iftar açıldı.');
    await page.getByRole('button', { name: 'Şimdi' }).click();
    await expect(page.locator('#wave-status')).toHaveText(/^\d+ ilde/);
  });

  test('offers a retry when the times cannot be loaded', async ({ page }) => {
    let online = false;
    await page.route('**/data/turkiye/*.json', (route) => (online ? route.continue() : route.abort()));
    await openAt(page, '/istanbul', NOW);
    await expect(page.locator('#wave-error')).toBeVisible();
    await expect(page.locator('#wave-list')).toBeHidden();
    online = true;
    await page.getByRole('button', { name: 'Tekrar dene' }).click();
    await expect(page.locator('.wave-list a')).toHaveCount(81);
    await expect(page.locator('#wave-error')).toBeHidden();
  });

  test('loads by itself when the connection returns', async ({ page }) => {
    let online = false;
    await page.route('**/data/turkiye/*.json', (route) => (online ? route.continue() : route.abort()));
    await openAt(page, '/istanbul', NOW);
    await expect(page.locator('#wave-error')).toBeVisible();
    online = true;
    await page.evaluate(() => dispatchEvent(new Event('online')));
    await expect(page.locator('.wave-list a')).toHaveCount(81);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the page is still a complete timetable', async ({ page }) => {
    await page.goto('/ankara');
    await expect(page.locator('#table-body tr')).toHaveCount(29);
    await expect(page.getByText('Canlı geri sayım için JavaScript gerekiyor.')).toBeVisible();
    for (const id of ['count', 'open-picker', 'wave-list', 'print']) await expect(page.locator(`#${id}`)).toBeHidden();
    await expect(page.locator('#city-index a')).toHaveCount(81);
  });
});

test.describe('timetable', () => {
  test('switches between Ramadan and any month of the year', async ({ page }) => {
    await openAt(page, '/istanbul', '2026-12-27T14:00:00');
    await expect(page.locator('#table-body tr')).toHaveCount(29);
    await page.getByRole('button', { name: 'Aylık' }).click();
    await expect(page.locator('#month-name')).toHaveText('Aralık 2026');
    await expect(page.getByRole('button', { name: 'Önceki ay' })).toBeDisabled();
    await page.getByRole('button', { name: 'Sonraki ay' }).click();
    await expect(page.locator('#month-name')).toHaveText('Ocak 2027');
    await expect(page.locator('#table-body tr')).toHaveCount(31);
    await expect(page.locator('#aksam-heading')).toHaveText('Akşam');
    await page.getByRole('button', { name: 'Ramazan', exact: true }).click();
    await expect(page.locator('#table-body tr')).toHaveCount(29);
  });

  test('a page that stays open follows the month and the end of Ramadan', async ({ page }) => {
    await openAt(page, '/istanbul', '2027-03-08T23:59:00');
    await expect(page.locator('#table-title')).toHaveText('Ramazan 2027 imsakiyesi');
    await expect(page.locator('#open-calendar')).toBeVisible();
    await page.clock.runFor(90_000);
    await expect(page.locator('#table-title')).toHaveText('Mart 2027 vakitleri');
    await expect(page.locator('#open-calendar')).toBeHidden();
    await page.clock.setSystemTime(new Date('2027-04-01T09:00:00+03:00'));
    await page.clock.runFor(2000);
    await expect(page.locator('#table-title')).toHaveText('Nisan 2027 vakitleri');
    await expect(page.locator('tr.today')).toHaveAttribute('data-date', '2027-04-01');
  });

  test('a moon jumps to its day, also from the monthly view', async ({ page }) => {
    await openAt(page, '/istanbul', '2026-12-27T14:00:00');
    await page.getByRole('button', { name: 'Aylık' }).click();
    await page.getByRole('link', { name: /26.*Kadir Gecesi/ }).click();
    await expect(page.locator('#gun-26')).toBeInViewport();
  });

  test('the calendar file holds every day of Ramadan with a reminder', async ({ page, request }) => {
    await openAt(page, '/ankara', NOW);
    await page.getByRole('button', { name: 'Takvime ekle' }).click();
    await page.getByText('İftar ve imsak').click();
    const href = await page.getByRole('link', { name: 'Takvim dosyasını aç' }).getAttribute('href');
    expect(href).toBe('/takvim/ankara.ics');
    const file = await (await request.get(href!)).text();
    expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(58);
    expect(file.match(/BEGIN:VALARM/g)).toHaveLength(58);
    const times = JSON.parse(readFileSync('src/data/times/ankara.json', 'utf8')).days[43].slice(16, 20);
    expect(file).toContain(`İftar Ankara ${times.slice(0, 2)}:${times.slice(2)}`);
  });

  test('prints the timetable on one page', async ({ page }) => {
    await openAt(page, '/ankara', NOW);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('#hero')).toBeHidden();
    await expect(page.locator('.timetable')).toBeVisible();
    const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
    expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  });

  test('copies a link when the device has no share sheet', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
    await openAt(page, '/ankara', NOW);
    await page.getByRole('button', { name: 'Paylaş' }).click();
    await expect(page.locator('#toast')).toHaveText('Bağlantı kopyalandı.');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Ankara'da bugün iftar 18:36\. http.*\/ankara$/);
  });
});

test('table mode follows the countdown and rings at iftar', async ({ page }) => {
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start;
    const counter = window as never as { strikes: number };
    counter.strikes = 0;
    OscillatorNode.prototype.start = function (...args) { counter.strikes++; return start.apply(this, args); };
  });
  const strikes = () => page.evaluate(() => (window as never as { strikes: number }).strikes);
  await openAt(page, '/istanbul', '2027-02-08T18:35:40');
  await page.getByRole('button', { name: 'Sofra modu' }).click();
  const dialog = page.locator('#table-mode');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.label').first()).toHaveText('İftara kalan süre');
  await expect(dialog.getByRole('timer', { name: 'İftara kalan süre: 1 dakika' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Vakit girince ses çal' }).click();
  const preview = await strikes();
  expect(preview).toBeGreaterThan(0);
  await page.clock.runFor(25_000);
  await expect(dialog.locator('.greeting')).toHaveText('Hayırlı iftarlar');
  expect(await strikes()).toBe(preview * 2);
  await dialog.getByRole('button', { name: 'Kapat' }).click();
  await expect(dialog).toBeHidden();
});

test('the theme choice survives a reload', async ({ page }) => {
  await openAt(page, '/istanbul', NOW);
  const root = page.locator('html');
  await page.locator('#theme-toggle').click();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.locator('#theme-toggle').click();
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');
});

test('the theme button works when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError'); } });
  });
  await openAt(page, '/istanbul', NOW);
  for (const theme of ['light', 'dark']) {
    await page.locator('#theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  }
});

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' });

  test('an opened city works without a connection, and others explain why not', async ({ page, context }) => {
    // As it arrives from a shared link, with a tracking parameter.
    await page.goto('/ankara?utm_source=whatsapp');
    await expect(page.locator('.wave-list a')).toHaveCount(81);
    await page.waitForFunction(async () => {
      const urls = (await (await caches.open('iftar-saati-1')).keys()).map((request) => request.url);
      return ['/ankara?utm_source=whatsapp', '/cevrimdisi', '.json', '.js', '.css', '.woff2'].every((end) => urls.some((url) => url.endsWith(end)));
    });
    await context.setOffline(true);
    await page.goto('/ankara');
    await expect(page.locator('h1')).toContainText('Ankara iftar saati');
    await expect(page.locator('#count-label')).not.toHaveText('Geri sayım hazırlanıyor');
    await expect(page.locator('.wave-list a')).toHaveCount(81);
    await page.goto('/rize');
    await expect(page.locator('h1')).toHaveText('İnternet yok');
  });
});
