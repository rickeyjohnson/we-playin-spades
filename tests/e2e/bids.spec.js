import { test, expect } from '@playwright/test';
import { seed, dataWith, startGame, saveHand, SETUP, look } from './helpers.js';

const afterHand1 = () => saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} });
test('team mode: board floor, ten badge, nil picker, lock', async ({ page }) => {
  await seed(page, dataWith(afterHand1())); await page.getByTestId('main-cta').click();
  await expect(page.locator('[data-testid^="team-block-"]').first()).toHaveAttribute('data-testid', 'team-block-0');   // Mo (seat 2) deals → Us on top
  await expect(page.getByTestId('badge-0')).toHaveText('Board'); await expect(page.getByTestId('dec-bid-0')).toBeDisabled();
  for (let i = 0; i < 6; i++) await page.getByTestId('inc-bid-0').click();
  await expect(page.getByTestId('badge-0')).toHaveText('Ten');
  await page.getByTestId('nil-1').click(); await page.getByTestId('pick-3').click(); await page.getByTestId('pick-done').click();
  await expect(page.getByTestId('nilpill-3')).toContainText('Kim');
  await look(page); await page.getByTestId('lock').click();
  await expect(page.getByTestId('main-cta')).toHaveText('Enter tricks');
});
test('reload mid-hand keeps the locked bids (Review Focus 1)', async ({ page }) => {
  await seed(page, dataWith(afterHand1())); await page.getByTestId('main-cta').click();
  await page.getByTestId('inc-bid-0').click(); await page.getByTestId('lock').click();   // Us 5, Them 4
  await page.reload();
  await expect(page.getByTestId('next')).toContainText('5'); await expect(page.getByTestId('main-cta')).toHaveText('Enter tricks');
});
test('individual mode lists dealer first', async ({ page }) => {
  await seed(page, dataWith(afterHand1())); await page.getByTestId('main-cta').click();
  await page.getByTestId('mode-individual').click();
  expect(await page.locator('[data-testid^="row-"]').evaluateAll(els => els.map(e => e.dataset.testid))).toEqual(['row-2', 'row-3', 'row-0', 'row-1']);
});
