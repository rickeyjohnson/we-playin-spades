import { test, expect } from '@playwright/test';

test('works offline after first load', async ({ page, context }) => {
  await page.goto('/'); await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true); await page.reload();
  await expect(page.getByText("PLAYNIN'")).toBeVisible();
});
