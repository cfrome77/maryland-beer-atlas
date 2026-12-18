import { test, expect } from '@playwright/test';
import { DirectoryPage } from './pages/directory.page';

test.describe('Pagination', () => {
  test('Directory: numbered pages update the URL and the result range', async ({ page }) => {
    const directory = new DirectoryPage(page);
    await directory.goto();

    const nav = page.getByRole('navigation', { name: 'Brewery directory pagination' });
    await expect(nav).toBeVisible();
    await expect(directory.resultsCountBanner).toContainText('1–24');

    await nav.getByRole('button', { name: 'Page 2' }).click();

    await expect(page).toHaveURL(/page=2/);
    await expect(directory.resultsCountBanner).toContainText('25–48');
    await expect(nav.getByRole('button', { name: 'Page 2' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  test('Map: results panel paginates twelve breweries at a time', async ({ page }) => {
    await page.goto('/map');

    const nav = page.getByRole('navigation', { name: 'Map results pagination' });
    await expect(nav).toBeVisible();
    await expect(nav).toContainText('Showing 1–12 of');
    await expect(nav).toContainText('Page 1 of');

    await nav.getByRole('button', { name: 'Next page' }).click();

    await expect(nav).toContainText('Showing 13–24 of');
    await expect(nav).toContainText('Page 2 of');
  });

  test('Map: paginating keeps the page position and restarts the list at the top', async ({
    page,
  }) => {
    await page.goto('/map');

    const nav = page.getByRole('navigation', { name: 'Map results pagination' });
    await expect(nav).toBeVisible();
    await nav.scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const list = document.getElementById('map-results-list');
      if (list) list.scrollTop = 200;
    });
    const scrollYBefore = await page.evaluate(() => window.scrollY);

    await nav.getByRole('button', { name: 'Next page' }).click();

    await expect(nav).toContainText('Page 2 of');
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollYBefore);
    expect(
      await page.evaluate(() => document.getElementById('map-results-list')?.scrollTop)
    ).toBe(0);
  });

  test('Guide: nearby beverage stops paginate instead of running long', async ({ page }) => {
    await page.goto('/guides/frederick-historic-brews');

    const section = page.getByTestId('guide-nearby-breweries-section');
    await expect(section).toBeVisible();

    const nav = section.getByRole('navigation', { name: 'Nearby beverage stops pagination' });
    await expect(nav).toBeVisible();
    await expect(section.locator('article')).toHaveCount(6);

    await nav.getByRole('button', { name: 'Page 2' }).click();

    await expect(nav.getByRole('button', { name: 'Page 2' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    await expect(section.locator('article').first()).toBeVisible();
  });

  test('Category page: paginates once a category passes the page size', async ({ page }) => {
    await page.goto('/breweries/category/food');

    const nav = page.getByRole('navigation', { name: 'Food & Food Trucks breweries pagination' });
    await expect(nav).toBeVisible();
    await expect(nav).toContainText('Showing 1–24 of');
  });

  test('County page: small counties stay on a single page', async ({ page }) => {
    await page.goto('/breweries/county/calvert');

    await expect(page.getByRole('heading', { name: /Best Breweries in Calvert/i })).toBeVisible();
    await expect(
      page.getByRole('navigation', { name: /breweries pagination$/ })
    ).toHaveCount(0);
  });
});
