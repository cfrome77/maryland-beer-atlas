import { test, expect } from '@playwright/test';

test.describe('Not found pages', () => {
  test('an unmatched URL renders one set of site chrome', async ({ page }) => {
    const response = await page.goto('/this-page-does-not-exist');

    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: /taken a detour/i })).toBeVisible();
    await expect(page.locator('header')).toHaveCount(1);
    await expect(page.locator('footer')).toHaveCount(1);
    await expect(page.locator('#main-content')).toHaveCount(1);
  });

  test('notFound() inside a route keeps one set of site chrome', async ({ page }) => {
    await page.goto('/breweries/county/not-a-real-county');

    await expect(page.getByRole('heading', { name: /taken a detour/i })).toBeVisible();
    await expect(page.locator('header')).toHaveCount(1);
    await expect(page.locator('footer')).toHaveCount(1);
    await expect(page.locator('#main-content')).toHaveCount(1);
  });
});
