import { test, expect } from '@playwright/test';
import { seed, dataWith, startGame, saveHand, SETUP } from './helpers.js';

test('after hand 1', async ({ page }) => {
  await seed(page, dataWith(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} })));
  await page.goto('/');
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'scoreboard');
  await expect(page.getByTestId('score-0')).toHaveText('70'); await expect(page.getByTestId('bags-1')).toHaveText('0 of 10 bags');
  await expect(page.getByTestId('next')).toContainText('Mo deals · Us bid first');
  await expect(page.getByTestId('main-cta')).toHaveText('Enter bids');
});
