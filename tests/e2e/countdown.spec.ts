import { expect, test } from '@playwright/test';
import { openAt } from './helpers.ts';

const label = '#count-label';
const count = '#count';

test('outside Ramadan it counts down to the next vakit and to Ramadan', async ({ page }) => {
  await openAt(page, '/istanbul', '2026-12-27T14:00:00');
  await expect(page.locator(label)).toHaveText('İkindi ezanına kalan süre');
  await expect(page.locator('#season-value')).toHaveText('43 gün');
  await expect(page.locator('.vakit.next')).toHaveAttribute('data-vakit', 'ikindi');
  await expect(page.locator('body')).not.toContainText('Bayramınız');
});

test('in Ramadan it reaches iftar, celebrates, then counts down to imsak', async ({ page }) => {
  await openAt(page, '/istanbul', '2027-02-08T18:35:50');
  await expect(page.locator(label)).toHaveText('İftara kalan süre');
  await expect(page.locator(count)).toHaveText(/0\s*:\s*00\s*:\s*(10|09|08)/);
  await page.clock.runFor(12_000);
  await expect(page.locator(label)).toHaveText("İstanbul'da iftar vakti girdi");
  await expect(page.locator('#greeting')).toHaveText('Hayırlı iftarlar');
  await page.clock.runFor(10 * 60_000);
  await expect(page.locator(label)).toHaveText('İmsak vaktine kalan süre');
  await expect(page.locator('#count-target')).toHaveText('Sahur bitişi 06:34');
  await expect(page.locator('#greeting')).toBeHidden();
});

test('the first day of the bayram is not a day of fasting', async ({ page }) => {
  await openAt(page, '/istanbul', '2027-03-09T12:00:00');
  await expect(page.locator(label)).toHaveText('Öğle ezanına kalan süre');
  await expect(page.locator('#hero-note')).toHaveText('Ramazan Bayramınız mübarek olsun.');
  await expect(page.locator('#season-detail')).toHaveText('1. gün');
  await expect(page.locator('.facts')).not.toContainText('Oruç');
  await expect(page.locator('#table-title')).toHaveText('Mart 2027 vakitleri');
});

test('an open page moves to the next day without a reload', async ({ page }) => {
  await openAt(page, '/istanbul', '2027-02-20T23:59:30');
  await expect(page.locator('#season-value')).toHaveText('13. gün');
  await page.clock.runFor(60_000);
  await expect(page.locator('#season-value')).toHaveText('14. gün');
  await expect(page.locator('tr.today')).toHaveAttribute('data-date', '2027-02-21');
});

test('after the published range it says so and links to the official site', async ({ page }) => {
  await openAt(page, '/van', '2028-01-05T12:00:00');
  await expect(page.locator(label)).toHaveText('Bu tarih için yayımlanmış vakit yok');
  await expect(page.locator('#official-link')).toBeVisible();
  await expect(page.locator(count)).toBeHidden();
  await expect(page.locator('#turkiye')).toBeHidden();
});

test('the last published evening still shows the times of the day', async ({ page }) => {
  await openAt(page, '/istanbul', '2027-12-31T21:00:00');
  await expect(page.locator(label)).toHaveText('Yayımlanmış son günün vakitleri doldu');
  await expect(page.locator('.vakit[data-vakit="aksam"] .time')).toHaveText('17:52');
  await expect(page.locator(count)).toBeHidden();
  await expect(page.locator('#open-table-mode')).toBeHidden();
  await expect(page.locator('#official-link')).toBeVisible();
});

test.describe('visitors abroad', () => {
  test.use({ timezoneId: 'America/Los_Angeles' });

  test('see Türkiye time and the right day', async ({ page }) => {
    await openAt(page, '/istanbul', '2027-02-20T20:00:00');
    await expect(page.locator('#count-target')).toHaveText('Sahur bitişi 06:19');
    await expect(page.locator('#today-date')).toHaveText('20 Şubat Cumartesi');
    await expect(page.locator('#hero-note')).toHaveText('Bütün saatler Türkiye saatidir.');
  });
});

test('opening the page does not scroll it and does not ask for the location', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = () => { (window as never as { asked: boolean }).asked = true; };
  });
  await openAt(page, '/istanbul', '2027-02-20T12:00:00');
  await page.clock.runFor(3000);
  expect(await page.evaluate(() => [scrollY, (window as never as { asked?: boolean }).asked])).toEqual([0, undefined]);
});

test('the tab title shows the countdown only in the background', async ({ page }) => {
  await openAt(page, '/istanbul', '2027-02-20T17:50:00');
  await expect(page).toHaveTitle(/^İstanbul İftar Saati 2027/);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page).toHaveTitle('1 sa · Akşam · İstanbul');
});
