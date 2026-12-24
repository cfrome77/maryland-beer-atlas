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

  test('keeps the shared header and footer aligned with the rest of the site', async ({ page }) => {
    const chromeBox = async () => ({
      header: await page.locator('header > div').nth(1).boundingBox(),
      footer: await page.locator('footer > div').nth(1).boundingBox(),
    });

    await page.goto('/breweries');
    const directory = await chromeBox();

    await page.goto('/studio');
    const studio = await chromeBox();

    for (const area of ['header', 'footer'] as const) {
      expect(studio[area]?.x).toBeCloseTo(directory[area]!.x, 0);
      expect(studio[area]?.width).toBeCloseTo(directory[area]!.width, 0);
    }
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
