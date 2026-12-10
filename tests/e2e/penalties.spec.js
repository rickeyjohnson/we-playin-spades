import { test, expect } from '@playwright/test';
import { seed, dataWith, startGame, saveHand, lockBids, team, SETUP, look } from './helpers.js';

test('table talk warning then −10, false call −30, redeal', async ({ page }) => {
  const g = lockBids(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }), [team(5), team(6)]);
  await seed(page, dataWith(g)); await page.goto('/');
  await page.getByText('⚑').click(); await page.getByTestId('pen-talk-0').click();
  await expect(page.getByTestId('pen-talk-0')).toContainText('!');
  await page.getByTestId('pen-talk-0').click(); await page.getByTestId('pen-false-1').click(); await page.getByTestId('pen-done').click();
  await expect(page.getByTestId('score-0')).toHaveText('60'); await expect(page.getByTestId('score-1')).toHaveText('30');
  await page.getByText('⚑').click(); await page.getByTestId('pen-redeal').click();
  await expect(page.getByTestId('main-cta')).toHaveText('Enter bids');
});
test('renege zeroes that team', async ({ page }) => {
  const g = lockBids(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }), [team(5), team(4)]);
  await seed(page, dataWith(g)); await page.goto('/'); await page.getByTestId('main-cta').click();
  await page.getByText('⚑').click(); await page.getByTestId('pen-renege-0').click(); await page.getByTestId('pen-done').click();
  await expect(page.getByTestId('points-0')).toContainText('0'); await look(page); await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('score-0')).toHaveText('70');
});
