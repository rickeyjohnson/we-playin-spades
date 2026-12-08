import { test, expect } from '@playwright/test';

test('seat the table and start', async ({ page }) => {
  await page.goto('/'); await page.getByTestId('new-game').click();
  await expect(page.getByTestId('start')).toBeDisabled();
  for (const [i, n] of ['Jay', 'Dre', 'Mo', 'Kim'].entries()) await page.getByTestId(`seat-${i}`).fill(n);
  await page.getByTestId('dealer-1').click(); await page.getByTestId('target-300').click();
  await expect(page.getByTestId('derived')).toHaveText('Nil ±50 · 6 bags = −60');
  await page.getByTestId('start').click();
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'tricks');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('wps:v1')));
  expect(saved.games[0]).toMatchObject({ seats: ['Jay', 'Dre', 'Mo', 'Kim'], target: 300, firstDealer: 1 });
});
test('names are literal and capped (Review Focus 5)', async ({ page }) => {
  await page.goto('/'); await page.getByTestId('new-game').click();
  await page.getByTestId('seat-0').fill('<b>Jay</b>OverTwelveChars');
  await expect(page.getByTestId('seat-0')).toHaveValue('<b>Jay</b>Ov');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
