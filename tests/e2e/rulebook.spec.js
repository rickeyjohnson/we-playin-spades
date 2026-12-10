import { test, expect } from '@playwright/test';

test('rulebook opens from home', async ({ page }) => {
  await page.goto('/'); await page.getByTestId('rulebook').click();
  await expect(page.getByRole('heading', { name: 'Article 7 - Scoring' })).toBeVisible();
  await page.getByTestId('back').click(); await expect(page.locator('#app')).toHaveAttribute('data-screen', 'home');
});
