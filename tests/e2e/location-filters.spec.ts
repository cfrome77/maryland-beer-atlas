import { test, expect } from '@playwright/test';
import { DirectoryPage } from './pages/directory.page';

test.describe('Directory location filters', () => {
  test('county chips filter in place instead of leaving the directory', async ({ page }) => {
    const directory = new DirectoryPage(page);
    await directory.goto();

    await page.getByRole('button', { name: /^Frederick \d+ — filter by county$/ }).click();

    await expect(page).toHaveURL(/\/breweries\?county=Frederick$/);
    await expect(directory.resultsCountBanner).toContainText('of 16 breweries');
    await expect(
      page.getByRole('button', { name: /^Frederick \d+ — remove county filter$/ })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  test('city chips filter in place and replace an active county', async ({ page }) => {
    const directory = new DirectoryPage(page);
    await page.goto('/breweries?county=Frederick');

    await page.getByRole('button', { name: /^Baltimore \d+ — filter by city$/ }).click();

    await expect(page).toHaveURL(/\/breweries\?city=Baltimore$/);
    await expect(directory.resultsCountBanner).toContainText('of 21 breweries');
    await expect(
      page.getByRole('button', { name: /^Baltimore \d+ — remove city filter$/ })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  test('active filters are named above the results and can be removed', async ({ page }) => {
    await page.goto('/breweries?county=Frederick');

    const summary = page.getByRole('group', { name: 'Active filters' });
    await expect(summary).toBeVisible();
    await expect(summary).toContainText('County: Frederick County');
    await expect(summary.getByRole('link', { name: /Read the Frederick County guide/i })).toHaveAttribute(
      'href',
      '/breweries/county/frederick'
    );

    await summary.getByRole('button', { name: 'Remove filter County: Frederick County' }).click();

    await expect(page).toHaveURL(/\/breweries$/);
    await expect(summary).toBeHidden();
  });

  test('county chips keep the other filters', async ({ page }) => {
    await page.goto('/breweries?type=Brewpub');

    await page.getByRole('button', { name: /^Frederick \d+ — filter by county$/ }).click();

    await expect(page).toHaveURL(/\/breweries\?type=Brewpub&county=Frederick$/);
  });

  test('choosing a location scrolls the results into view', async ({ page }) => {
    const directory = new DirectoryPage(page);
    await directory.goto();
    await page.evaluate(() => window.scrollTo(0, 0));

    await page.getByRole('button', { name: /^Frederick \d+ — filter by county$/ }).click();

    await expect(page.getByRole('group', { name: 'Active filters' })).toBeInViewport();
    await expect(directory.breweryCards.first()).toBeInViewport();
  });
});
