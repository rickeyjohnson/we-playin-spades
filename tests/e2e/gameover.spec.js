import { test, expect } from '@playwright/test';
import { seed, dataWith, startGame, saveHand, lockBids, team, SETUP, look } from './helpers.js';

test('winning hand → game over; undo reopens (Review Focus 3)', async ({ page }) => {
  await seed(page, dataWith(startGame({ ...SETUP, target: 200 }, { id: 'g' }))); await page.goto('/');
  await page.getByTestId('main-cta').click();
  for (let i = 0; i < 6; i++) await page.getByTestId('inc-0').click();   // 13 → Boston in hand 1
  await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('winner')).toHaveText('US WIN'); await expect(page.getByTestId('boston-badge')).toBeVisible();
  await look(page); await page.getByTestId('undo-last').click();
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'tricks');
});
test('end early: it doesn\'t count; Keep playing brings back the locked bids', async ({ page }) => {
  const g = lockBids(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }), [team(5), team(4)]);
  await seed(page, dataWith(g)); await page.goto('/');
  await page.getByText('⚑').click(); await page.getByTestId('pen-end').click();
  await expect(page.getByTestId('end-confirm')).toContainText('Us 70 – Them 60');
  await expect(page.getByTestId('end-confirm')).toContainText("Hand 2's bids are dropped");
  await look(page); await page.getByTestId('end-cancel').click();
  await expect(page.getByTestId('pen-end')).toBeVisible();
  await page.getByTestId('pen-end').click(); await look(page); await page.getByTestId('end-game').click();
  await expect(page.getByTestId('winner')).toHaveText("DOESN'T COUNT");
  await expect(page.getByTestId('gol')).toHaveText('Hand 1 · ended early');
  await expect(page.getByTestId('final-0')).toHaveText('70'); await expect(page.getByTestId('final-1')).toHaveText('60');
  await look(page); await page.getByTestId('keep-playing').click();
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'scoreboard');
  await expect(page.getByTestId('main-cta')).toHaveText('Enter tricks'); await expect(page.getByTestId('next')).toContainText('bids locked');
});
