import { test, expect } from '@playwright/test';
import { seed, dataWith, startGame, saveHand, SETUP } from './helpers.js';

test('home shows the name and actions', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText("PLAYNIN'")).toBeVisible();
  await expect(page.getByText('Keep score. Settle arguments.')).toBeVisible();
  await expect(page.getByTestId('continue')).toHaveCount(0);
  await page.getByTestId('new-game').click();
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'setup');
});
test('continue card shows the running score', async ({ page }) => {
  await seed(page, dataWith(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} })));
  if (await page.getByTestId('header-title').count()) await page.getByTestId('header-title').click();   // after Task 8, boot lands on the scoreboard
  await expect(page.getByTestId('continue')).toContainText('70'); await expect(page.getByTestId('continue')).toContainText('60');
});
