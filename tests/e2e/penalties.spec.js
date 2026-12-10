import { test, expect } from '@playwright/test';
import { seed, dataWith, startGame, saveHand, lockBids, team, SETUP, look } from './helpers.js';
import { addPenalty } from '../../src/store/actions.js';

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
test('renege sets that team', async ({ page }) => {
  const g = lockBids(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }), [team(5), team(4)]);
  await seed(page, dataWith(g)); await page.goto('/'); await page.getByTestId('main-cta').click();
  await page.getByText('⚑').click(); await page.getByTestId('pen-renege-0').click(); await page.getByTestId('pen-done').click();
  await expect(page.getByTestId('points-0')).toContainText('−50'); await look(page); await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('score-0')).toHaveText('20');      // 70, then set on 5
});
test('renege on a saved hand from ⚑ (the table tallies later)', async ({ page }) => {
  const g = saveHand(lockBids(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }), [team(5), team(4)]), { tricks: [6, 7], nilResults: {} });
  await seed(page, dataWith(g)); await page.goto('/');            // Us 121, Them 103, no hand in play
  await page.getByText('⚑').click();
  await expect(page.getByTestId('pen-hand')).toHaveText('Hand 2'); await expect(page.getByTestId('pen-hand-next')).toBeDisabled();
  await expect(page.getByTestId('sheet-renege-note')).toContainText('Already saved');
  await page.getByTestId('pen-renege-0').click();
  await expect(page.getByTestId('pen-renege-0')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('pen-done').click();
  await expect(page.getByTestId('score-0')).toHaveText('20');      // hand 2's +51 for Us is now −50, set on 5
  await page.getByText('⚑').click(); await page.getByTestId('pen-hand-prev').click();
  await expect(page.getByTestId('pen-hand')).toHaveText('Hand 1'); await expect(page.getByTestId('pen-hand-prev')).toBeDisabled();
  await expect(page.getByTestId('pen-renege-0')).toHaveAttribute('aria-pressed', 'false');
});
test('a late renege that breaks a tie at the target ends the game (Review Focus 2)', async ({ page }) => {
  let g = saveHand(startGame({ ...SETUP, target: 300 }, { id: 'g' }), { tricks: [7, 6], nilResults: {} });
  g = saveHand(lockBids(g, [team(6), team(7)]), { tricks: [6, 7], nilResults: {} });
  g = saveHand(lockBids(g, [team(6), team(6)]), { tricks: [7, 6], nilResults: {} });
  g = saveHand(lockBids(g, [team(6), team(6)]), { tricks: [6, 7], nilResults: {} });              // 251–251
  g = addPenalty(addPenalty(g, { type: 'tableTalk', team: 0 }), { type: 'tableTalk', team: 0 });  // warning, then Us −10
  g = saveHand(lockBids(g, [team(7), team(6)]), { tricks: [7, 6], nilResults: {} });              // 311–311: a tie plays on
  await seed(page, dataWith(g)); await page.goto('/');
  await expect(page.getByTestId('score-0')).toHaveText('311'); await expect(page.getByTestId('score-1')).toHaveText('311');
  await page.getByText('⚑').click(); await page.getByTestId('pen-hand-prev').click();
  await expect(page.getByTestId('pen-hand')).toHaveText('Hand 4');
  await page.getByTestId('pen-renege-1').click();                 // Them's +61 becomes −60, set on 6
  await expect(page.getByTestId('winner')).toHaveText('US WIN');
  await expect(page.getByTestId('final-0')).toHaveText('311'); await expect(page.getByTestId('final-1')).toHaveText('190');
});
