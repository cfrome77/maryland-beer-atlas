import { test, expect } from '@playwright/test';

test.describe('Studio page', () => {
  test('renders the Studio full screen without the public site chrome', async ({ page }) => {
    const response = await page.goto('/studio');
    expect(response?.status()).toBe(200);

    await expect(page.locator('#sanity')).toBeVisible();
    await expect(page.locator('#main-content')).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: 'Maryland Beer Atlas Home' })
    ).toHaveCount(0);
  });

  test('opens the Studio in a new tab from the footer entry point', async ({
    page,
    context,
  }) => {
    await page.goto('/');

    const [studioPage] = await Promise.all([
      context.waitForEvent('page'),
      page
        .getByRole('contentinfo')
        .getByRole('link', { name: /Content Studio/ })
        .click(),
    ]);

    await expect(studioPage).toHaveURL('/studio');
    await expect(studioPage.locator('#sanity')).toBeVisible();
    await expect(studioPage.locator('#main-content')).toHaveCount(0);

    // The original tab keeps the public site open so editors can verify changes.
    await expect(page).toHaveURL('/');
    await expect(
      page.getByRole('heading', { level: 1, name: /Explore Maryland's Craft Beer Scene/ })
    ).toBeVisible();
  });

  test('keeps the public site chrome on directory pages', async ({ request }) => {
    const response = await request.get('/breweries');
    const html = await response.text();

    expect(html).toContain('<header');
    expect(html).toContain('<footer');
    expect(html).toContain('id="browse-by-category"');
    expect(html).toContain('id="browse-by-county-or-city"');
  });

  test('fills the viewport instead of sitting inside a padded panel', async ({ page }) => {
    await page.goto('/studio');
    await expect(page.locator('#sanity')).toBeVisible();

    const viewport = page.viewportSize();
    const studio = await page.locator('#sanity').boundingBox();

    expect(studio).not.toBeNull();
    expect(studio?.x).toBeCloseTo(0, 0);
    expect(studio?.y).toBeCloseTo(0, 0);
    expect(studio?.width).toBeCloseTo(viewport!.width, 0);
    expect(studio?.height).toBeCloseTo(viewport!.height, 0);
  });

  test('keeps the site layout when returning from the Studio', async ({ page }) => {
    await page.goto('/');
    await page.goto('/studio');
    await expect(page.locator('#sanity')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Maryland Beer Atlas Home' })).toHaveCount(0);

    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 1, name: /Explore Maryland's Craft Beer Scene/ })
    ).toBeVisible();
  });
});
