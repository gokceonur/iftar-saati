import { expect, type Page } from '@playwright/test';

/** Opens a page as if the clock in Türkiye showed `local`, for example "2027-02-20T18:00:00". */
export async function openAt(page: Page, path: string, local: string): Promise<void> {
  await page.clock.install({ time: new Date(`${local}+03:00`) });
  await page.goto(path);
  await expect(page.locator('#count-label')).not.toHaveText('Geri sayım hazırlanıyor');
}
