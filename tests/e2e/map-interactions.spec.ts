import { test, expect } from '@playwright/test';
import { MapPage } from './pages/map.page';

test.describe('Interactive Map Pin & Inspector Interactions', () => {
  test('Map Page: Clicking matching brewery item updates RHS sidebar inspector details', async ({ page }) => {
    const mapPage = new MapPage(page);
    await mapPage.goto();

    // Verify initial inspector state when no brewery is selected
    await expect(page.getByRole('heading', { name: /Matching Breweries/ })).toBeVisible();

    // Search for Flying Dog
    await mapPage.search('Flying Dog');

    // Click Flying Dog in matching breweries list
    await mapPage.clickMatchingBrewery('Flying Dog Brewery');

    // RHS Sidebar Inspector should now display Flying Dog details
    await expect(mapPage.inspectorHeader).toHaveText('Flying Dog Brewery');
    await expect(mapPage.inspectorPanel).toContainText('4607 Wedgewood Blvd');
    await expect(mapPage.inspectorPanel).toContainText('Central Region');
    await expect(mapPage.inspectorPanel.getByText(/Open Now|Closed Now|Opening Soon|Temporarily Closed|Permanently Closed/i).first()).toBeVisible();

    // Taproom profile link should be active and valid
    const profileLink = mapPage.inspectorPanel.getByRole('link', { name: 'View Taproom Profile' });
    await expect(profileLink).toBeVisible();
    await expect(profileLink).toHaveAttribute('href', '/breweries/flying-dog-brewery');
  });

  test('Map Page: Clicking map pin marker opens popup with directions and detail link', async ({ page, browserName }) => {
    test.skip(
      browserName !== 'chromium',
      'Headless Firefox/WebKit do not render MapLibre GL markers reliably in CI'
    );
    const mapPage = new MapPage(page);
    await mapPage.goto();

    // Filter to one brewery so the marker is not rendered as a cluster
    await mapPage.search('Flying Dog');

    const markers = mapPage.mapMarkers;
    await expect(markers).toHaveCount(1);
    await expect(markers.first()).toBeVisible();

    // Click the map pin marker
    await markers.first().click();

    // Popup content should appear
    const popup = mapPage.mapPopups;
    await expect(popup).toBeVisible();

    // Popup should contain directions shortcuts
    await expect(popup.getByText('Directions')).toBeVisible();
    await expect(popup.getByText('+ Add to Trail')).toBeVisible();

    // Click View Full Profile link inside popup via evaluate to handle canvas absolute position
    const profileLink = popup.locator('a[href^="/breweries/"]').first();
    await expect(profileLink).toBeVisible();
    await profileLink.evaluate((el: HTMLElement) => el.click());

    // Should navigate to brewery detail page. Allow extra time for the first
    // dev-server compile of the detail route in CI.
    await expect(page).toHaveURL(/\/breweries\/[a-z0-9-]+/, { timeout: 15000 });
  });
});

test('Map Page: adds a brewery to the custom trail from the map list', async ({ page }) => {
  const mapPage = new MapPage(page);
  await mapPage.goto();

  await mapPage.search('Flying Dog');
  await page
    .getByRole('button', { name: 'Add: Flying Dog Brewery' })
    .first()
    .click();

  await page
    .getByRole('button', { name: /My Trail 1 stop saved/ })
    .click();

  const panel = page.getByRole('region', { name: 'Custom trail planner' });
  await expect(panel).toContainText('Flying Dog Brewery');
  await expect(
    panel.getByRole('link', { name: 'Open 1-stop trail in Google Maps' })
  ).toBeVisible();
});
