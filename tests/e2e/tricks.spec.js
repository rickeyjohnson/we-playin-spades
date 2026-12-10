import { test, expect } from '@playwright/test';
import { seed, dataWith, startGame, saveHand, lockBids, team, nil, SETUP } from './helpers.js';

test('hand 1: one number, other fills, save', async ({ page }) => {
  await seed(page, dataWith(startGame(SETUP, { id: 'g' }))); await page.goto('/'); await page.getByTestId('main-cta').click();
  await page.getByTestId('inc-0').click();
  await expect(page.getByTestId('tricks-1')).toHaveText('5');
  await expect(page.getByTestId('points-0')).toContainText('+80');
  await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('score-0')).toHaveText('80'); await expect(page.getByTestId('toast')).toContainText('Hand 1 saved');
});
test('nil switch, forced made at 0, Boston banner', async ({ page }) => {
  const g = lockBids(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }), [team(5), team(6, { nils: [nil(3)] })]);
  await seed(page, dataWith(g)); await page.goto('/'); await page.getByTestId('main-cta').click();
  await page.getByTestId('nil-3-broken').click(); await expect(page.getByTestId('points-1')).toContainText('−');
  // Ruling (ledger, pre-flight): the plan clicked 13 times, but tricks start at Us's bid (5) and + is disabled at 13.
  for (let i = 0; i < 8; i++) await page.getByTestId('inc-0').click();
  await expect(page.getByTestId('boston')).toHaveText('Boston');
  await expect(page.getByTestId('nil-3-broken')).toBeDisabled();
});
