// Fixes from the whole-branch review.
import { test, expect } from '@playwright/test';
import { seed, dataWith, startGame, saveHand, lockBids, team, SETUP, look } from './helpers.js';
import { addPenalty, replaceHand } from '../../src/store/actions.js';

async function doubleTap(page, testid) {          // two clicks on one spot, as a quick double tap sends
  const b = await page.getByTestId(testid).boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.click(x, y); await page.mouse.click(x, y);
}

test('#1 a double tap on Enter tricks does not also tap Save hand', async ({ page }) => {
  await seed(page, dataWith(startGame(SETUP, { id: 'g' })));
  await doubleTap(page, 'main-cta');
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'tricks');
});
test('#1 a double tap on the winning Save does not also tap Undo last hand', async ({ page }) => {
  await seed(page, dataWith(startGame({ ...SETUP, target: 200 }, { id: 'g' })));
  await page.getByTestId('main-cta').click();
  for (let i = 0; i < 6; i++) await page.getByTestId('inc-0').click();
  await doubleTap(page, 'save-hand');
  await expect(page.getByTestId('winner')).toHaveText('US WIN');
});
test('#2 an edit that ends the game early, then Undo last hand, reopens the hand that ended it', async ({ page }) => {
  let g = saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} });
  for (let i = 0; i < 3; i++) g = saveHand(lockBids(g, [team(5), team(4)]), { tricks: [5, 8], nilResults: {} });
  await seed(page, dataWith(replaceHand(g, 2, { bids: [team(5), team(4)], tricks: [13, 0], nilResults: {}, renege: [false, false] })));
  await expect(page.getByTestId('winner')).toHaveText('US WIN');
  await page.getByTestId('undo-last').click();
  await expect(page.getByText('Hand 2 · Tricks')).toBeVisible();
  await page.getByTestId('dec-0').click(); await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('score-0')).toHaveText('127');      // 70 + 57 (bid 5, took 12 → 7 bags)
});
test('#3 a mistaken false renege call can be undone from the sheet', async ({ page }) => {
  await seed(page, dataWith(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} })));
  await page.getByText('⚑').click(); await page.getByTestId('pen-false-0').click();
  await expect(page.getByTestId('pen-note')).toContainText('−30');
  await page.getByTestId('pen-undo').click(); await page.getByTestId('pen-done').click();
  await expect(page.getByTestId('score-0')).toHaveText('70'); await expect(page.getByTestId('penalty-row')).toHaveCount(0);
});
test('#4 a renege flag on a past hand can be cleared by editing it', async ({ page }) => {
  let g = saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} });
  g = saveHand(addPenalty(lockBids(g, [team(5), team(4)]), { type: 'renege', team: 0 }), { tricks: [6, 7], nilResults: {} });
  await seed(page, dataWith(g));
  await expect(page.getByTestId('score-0')).toHaveText('20');      // 70, then set on 5 for the renege
  await page.getByTestId('row-2').click(); await page.getByTestId('edit-2').click(); await page.getByTestId('lock').click();
  await page.getByTestId('edit-renege-0').click(); await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('score-0')).toHaveText('121');
});
test('#5 starting a new game while one is in progress asks first', async ({ page }) => {
  await seed(page, dataWith(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} })));
  await page.getByTestId('header-title').click(); await page.getByTestId('rematch').click(); await page.getByTestId('start').click();
  await expect(page.getByTestId('confirm-end')).toContainText('70');
  await look(page); await page.getByTestId('keep-playing').click();
  await expect(page.getByTestId('score-0')).toHaveText('70');
  await page.getByTestId('header-title').click(); await page.getByTestId('rematch').click(); await page.getByTestId('start').click();
  await look(page); await page.getByTestId('start-anyway').click();
  await expect(page.getByText('Hand 1 · Tricks')).toBeVisible();
});
