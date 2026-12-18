import { test, expect } from '@playwright/test';
import { DirectoryPage } from './pages/directory.page';
import { MapPage } from './pages/map.page';

test.describe('Trail Filtering & Itinerary Navigation', () => {
  test('Directory page: Filter breweries by regional beer trail', async ({ page }) => {
    const directory = new DirectoryPage(page);
    await directory.goto();

    const initialCount = await directory.breweryCards.count();

    // Select the Hyattsville trail from trail dropdown
    await directory.selectTrail('hyattsville-beer-trail');

    // URL parameter sync
    await expect(page).toHaveURL(/trail=hyattsville-beer-trail/);

    // Filtered count should match trail stops (3 stops) with auto-retry
    await expect(directory.breweryCards).toHaveCount(3);

    const cardsText = (await directory.breweryCards.allInnerTexts()).join(' ');
    expect(cardsText).toContain('Streetcar 82');
    expect(cardsText).toContain("Franklin's");
    expect(cardsText).toContain('Denizens Brewing');

    // Reset filters
    await directory.resetFilters();
    await expect(page).not.toHaveURL(/trail=/);
    await expect(directory.breweryCards).toHaveCount(initialCount);
  });

  test('Directory page: new Western and Eastern Shore trails filter to their stops', async ({ page }) => {
    const directory = new DirectoryPage(page);
    await directory.goto();

    await directory.selectTrail('western-maryland-canal-mountain-trail');
    await expect(page).toHaveURL(/trail=western-maryland-canal-mountain-trail/);
    await expect(directory.breweryCards).toHaveCount(4);

    const westernCards = (await directory.breweryCards.allInnerTexts()).join(' ');
    expect(westernCards).toContain('Cushwa Brewing Company');
    expect(westernCards).toContain('Antietam Brewery');
    expect(westernCards).toContain('Upper Stem Brewery');
    expect(westernCards).toContain('1812 Brewery');

    await directory.selectTrail('eastern-shore-farm-coast-trail');
    await expect(page).toHaveURL(/trail=eastern-shore-farm-coast-trail/);
    await expect(directory.breweryCards).toHaveCount(4);

    const easternCards = (await directory.breweryCards.allInnerTexts()).join(' ');
    expect(easternCards).toContain('RAR Brewing');
    expect(easternCards).toContain('Evolution Craft Brewing Company');
    expect(easternCards).toContain('Sinepuxent Brewing Company');
    expect(easternCards).toContain('Burley Oak Brewing Company');
  });

  test('Interactive Map page: Toggle trail layer and filter visible breweries', async ({ page }) => {
    const mapPage = new MapPage(page);
    await mapPage.goto();

    // Select trail layer from dropdown
    await mapPage.selectTrail('downtown-frederick-taproom-walk');

    // Matching breweries list should show Frederick trail stops
    await expect(mapPage.matchingBreweryItems.filter({ hasText: 'Idiom Brewing' })).toBeVisible();
    await expect(mapPage.matchingBreweryItems.filter({ hasText: 'Monocacy Brewing' })).toBeVisible();

    // Click Clear All Filters - the full result set returns (paginated list)
    await mapPage.clearAllFiltersButton.click();
    await expect(
      page.getByRole('navigation', { name: 'Map results pagination' })
    ).toContainText('Showing 1–12 of 125 breweries');
  });

  test('Trails directory and detail page: Explore itinerary metrics and sequential stops', async ({ page }) => {
    // Visit trails directory
    await page.goto('/trails');
    await expect(page).toHaveURL('/trails');

    // Ensure trail cards are displayed
    const trailCards = page.locator('div:has(a[aria-label^="Explore "])');
    await expect(trailCards.first()).toBeVisible();
    await expect(page.getByText('Downtown Frederick Taproom Walk')).toBeVisible();

    // Click the trail card link via its accessible name
    await page.getByRole('link', { name: /Explore Itinerary for/i }).first().click();

    // Verify trail detail page
    await expect(page).toHaveURL(/\/trails\/[a-z0-9-]+/);
    await expect(page.locator('h1')).toBeVisible();

    // Verify Trip Overview card metrics
    await expect(page.getByText('Trip Overview & Key Details')).toBeVisible();
    await expect(page.getByText('Total Distance')).toBeVisible();
    await expect(page.getByText('Brewery Stops')).toBeVisible();

    // Verify timeline stop numbers exist
    await expect(page.getByText('Stop #1')).toBeVisible();
    await expect(page.getByText('Stop #2')).toBeVisible();
  });
});
