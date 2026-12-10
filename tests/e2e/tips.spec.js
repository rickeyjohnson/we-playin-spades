import { test, expect } from '@playwright/test';
import { seed, dataWith, startGame, saveHand, SETUP, look } from './helpers.js';

const oneHand = () => dataWith(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }));

test('first-game tips: each shows once, closes on any tap, and never takes the tap', async ({ page }) => {
  await seed(page, oneHand());                                   // boots to the scoreboard with hand 1 saved
  const tip = page.getByTestId('tip');
  await expect(tip).toHaveText('Tap a hand to see the points');
  await page.getByTestId('row-1').click();                       // the tap reaches the row under the tip
  await expect(page.getByTestId('why-1')).toBeVisible(); await expect(tip).toHaveCount(0);
  await page.reload(); await look(page); await expect(tip).toHaveCount(0);
  await page.getByTestId('main-cta').click(); await look(page); await page.getByTestId('lock').click();   // lock hand 2's bids
  await look(page); await page.getByTestId('main-cta').click();                         // Enter tricks
  await expect(tip).toHaveText('Tap to call a renege');
  await look(page); await page.getByTestId('back').click(); await expect(tip).toHaveCount(0);
  await page.getByTestId('main-cta').click(); await look(page); await expect(tip).toHaveCount(0);
});
test('a tip goes away by itself after about 4 seconds', async ({ page }) => {
  await page.clock.install();
  await seed(page, oneHand());
  await expect(page.getByTestId('tip')).toBeVisible();
  await page.clock.runFor(4600);
  await expect(page.getByTestId('tip')).toHaveCount(0);
});
test('the scoreboard header shows the logo with red and blue blocks', async ({ page }) => {
  await seed(page, oneHand());
  const bg = (sel) => page.locator(sel).evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(await bg('.hdr .t .p')).toBe('rgb(238, 59, 43)'); expect(await bg('.hdr .t .s')).toBe('rgb(51, 109, 255)');
  await expect(page.getByTestId('header-title')).toHaveText("WePlaynin'Spades");
});
