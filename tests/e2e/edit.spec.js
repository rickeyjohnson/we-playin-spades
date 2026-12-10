import { test, expect } from '@playwright/test';
import { seed, dataWith, startGame, saveHand, lockBids, team, SETUP, look } from './helpers.js';

test('fix hand 1 from history', async ({ page }) => {
  await seed(page, dataWith(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }))); await page.goto('/');
  await page.getByTestId('row-1').click(); await page.getByTestId('edit-1').click(); await expect(page.getByText('Edit hand 1')).toBeVisible();
  await page.getByTestId('inc-0').click(); await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('score-0')).toHaveText('80'); await expect(page.getByTestId('score-1')).toHaveText('50');
});
test('fix a later hand: bids then tricks', async ({ page }) => {
  const g = saveHand(lockBids(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }), [team(5), team(4)]), { tricks: [6, 7], nilResults: {} });
  await seed(page, dataWith(g)); await page.goto('/');          // after hand 2: Us 70+51=121, Them 60+43=103
  await page.getByTestId('row-2').click(); await page.getByTestId('edit-2').click(); await expect(page.getByText('Edit hand 2')).toBeVisible();
  await expect(page.getByTestId('bid-0')).toHaveText('5');
  await page.getByTestId('inc-bid-1').click(); await page.getByTestId('lock').click();   // Them bid 5 instead of 4
  await expect(page.getByTestId('tricks-1')).toHaveText('7');
  await look(page); await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('score-1')).toHaveText('112');   // 60 + 52
});
