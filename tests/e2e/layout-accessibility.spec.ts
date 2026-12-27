import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openAt } from './helpers.ts';

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: 'reduce' } });

    for (const [name, time] of [['noon', '2026-12-27T12:00:00'], ['before iftar', '2027-02-20T18:15:00'], ['night', '2027-02-20T23:00:00']]) {
      test(`has no accessibility problems at ${name}`, async ({ page }) => {
        await openAt(page, '/afyonkarahisar', time);
        await expect(page.locator('.wave-list a')).toHaveCount(81);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
      });
    }

    test('dialogs have no accessibility problems', async ({ page }) => {
      await openAt(page, '/istanbul', '2027-02-20T18:15:00');
      for (const [button, dialog] of [['#open-picker', '#picker'], ['#open-calendar', '#calendar'], ['#open-table-mode', '#table-mode']]) {
        await page.locator(button).click();
        const { violations } = await new AxeBuilder({ page }).include(dialog).analyze();
        expect(violations.map((v) => `${dialog} ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(page.locator(dialog)).toBeHidden();
      }
    });
  });
}

test('nothing is wider than the screen, from small phones to desktops', async ({ page }) => {
  await openAt(page, '/afyonkarahisar', '2027-02-20T18:15:00');
  for (const width of [320, 360, 390, 430, 600, 768, 861, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const wide = await page.evaluate(() => {
      const limit = document.documentElement.clientWidth;
      const scrollers = [...document.querySelectorAll('.wave-list')];
      return [...document.querySelectorAll('body *')]
        .filter((e) => !scrollers.some((s) => s !== e && s.contains(e)) && !e.closest('.sun-path, .stars, .sr-only'))
        .filter((e) => e.getBoundingClientRect().right > limit + 1)
        .map((e) => `${e.tagName}.${e.className}`);
    });
    expect(wide, `at ${width}px`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
});

test('unknown pages list the cities', async ({ page }) => {
  await page.goto('/404');
  await expect(page.locator('h1')).toHaveText('Bu sayfa yok');
  await expect(page.locator('.city-index a')).toHaveCount(81);
});

test('every feature works with the keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no keyboard');
  await openAt(page, '/istanbul', '2027-02-20T18:15:00');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await page.locator('#open-picker').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#picker-search')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#open-picker')).toBeFocused();
});
