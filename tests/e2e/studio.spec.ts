import { test, expect } from '@playwright/test';

test.describe('Studio page', () => {
  test('renders the Studio inside the public site chrome', async ({ request }) => {
    const response = await request.get('/studio');
    expect(response.status()).toBe(200);

    const html = await response.text();
    expect(html).toContain('<header');
    expect(html).toContain('<footer');
    expect(html).not.toContain('Back to Maryland Beer Atlas');
    expect(html).toContain('Content Studio');
  });

  test('keeps the public site chrome on directory pages', async ({ request }) => {
    const response = await request.get('/breweries');
    const html = await response.text();

    expect(html).toContain('<header');
    expect(html).toContain('<footer');
    expect(html).toContain('id="browse-by-category"');
    expect(html).toContain('id="browse-by-county-or-city"');
  });

  test('keeps the site layout when returning from the Studio', async ({ page }) => {
    await page.goto('/');
    await page.goto('/studio');
    await expect(page.locator('header')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Content Studio' })).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 1, name: /Explore Maryland's Craft Beer Scene/ })
    ).toBeVisible();
  });
});
