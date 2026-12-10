import { test, expect } from '@playwright/test';
import { seed, dataWith, startGame, saveHand, lockBids, team, nil, SETUP } from './helpers.js';

test('after hand 1', async ({ page }) => {
  await seed(page, dataWith(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} })));
  await page.goto('/');
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'scoreboard');
  await expect(page.getByTestId('score-0')).toHaveText('70'); await expect(page.getByTestId('bags-1')).toHaveText('0 of 10 bags');
  await expect(page.getByTestId('next')).toContainText('Mo deals · Us bid first');
  await expect(page.getByTestId('main-cta')).toHaveText('Enter bids');
});
test('tap a hand: its points item by item; tap again closes; Edit hand opens the editor', async ({ page }) => {
  let g = saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} });
  g = saveHand(lockBids(g, [team(4), team(6, { nils: [nil(3)] })]), { tricks: [5, 8], nilResults: { 3: 'broken' } });
  await seed(page, dataWith(g)); await page.goto('/');
  await page.getByTestId('row-2').click();
  const why = page.getByTestId('why-2');
  await expect(why).toContainText('Bids · Us 4 · Them 6 + Kim nil · took 5–8');
  await expect(why).toContainText('Bid 6 made'); await expect(why).toContainText("Kim's nil broken"); await expect(why).toContainText('−100');
  await expect(page.getByTestId('row-2')).toHaveAttribute('aria-expanded', 'true');
  await page.getByTestId('row-2').click(); await expect(why).toHaveCount(0);
  await page.getByTestId('row-1').click(); await expect(page.getByTestId('why-1')).toContainText('No bidding · took 7–6');
  await page.getByTestId('edit-1').click(); await expect(page.getByText('Edit hand 1')).toBeVisible();
});
