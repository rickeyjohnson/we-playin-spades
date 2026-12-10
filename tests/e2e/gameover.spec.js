import { test, expect } from '@playwright/test';
import { seed, dataWith, startGame, SETUP, look } from './helpers.js';

test('winning hand → game over; undo reopens (Review Focus 3)', async ({ page }) => {
  await seed(page, dataWith(startGame({ ...SETUP, target: 200 }, { id: 'g' }))); await page.goto('/');
  await page.getByTestId('main-cta').click();
  for (let i = 0; i < 6; i++) await page.getByTestId('inc-0').click();   // 13 → Boston in hand 1
  await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('winner')).toHaveText('US WIN'); await expect(page.getByTestId('boston-badge')).toBeVisible();
  await look(page); await page.getByTestId('undo-last').click();
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'tricks');
});
