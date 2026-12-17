import { test, expect } from '@playwright/test';

const TRAIL_NAME = 'Downtown Frederick Taproom Walk';
const TRAIL_PATH = '/trails/downtown-frederick-taproom-walk';
const BREWERY_NAME = 'Monocacy Brewing Company';
const BREWERY_PATH = '/breweries/monocacy-brewing-company';
// First alphabetical brewery, so it is always on page 1 of the paginated directory.
const DIRECTORY_BREWERY_NAME = '1623 Brewing';

// A phone-sized viewport without isMobile so the suite can run in any engine.
test.use({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  hasTouch: true,
});

test.describe('Offline PWA caching @offline', () => {
  test.setTimeout(180_000);

  test('serves saved brewery and trail pages after the network drops', async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(
      browserName === 'firefox',
      'Firefox does not apply offline emulation to service-worker requests on localhost.'
    );

    await page.goto('/trails');
    await expect(
      page.getByRole('heading', { name: 'Maryland Beer Trails', level: 1 })
    ).toBeVisible();

    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await expect
      .poll(() =>
        page.evaluate(() => Boolean(navigator.serviceWorker.controller))
      )
      .toBe(true);

    // Warm the runtime caches the way a traveler would before losing signal.
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Maryland Beer Trails', level: 1 })
    ).toBeVisible();

    await page
      .getByRole('link', { name: `Explore Itinerary for ${TRAIL_NAME}` })
      .click();
    await expect(
      page.getByRole('heading', { name: TRAIL_NAME, level: 1 })
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Trail Stops & Itinerary' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Save trail for offline' }).click();
    await expect(
      page.getByRole('button', { name: 'Saved for offline' })
    ).toBeVisible();

    await page.goto('/breweries');
    await expect(
      page.getByRole('heading', { name: 'Maryland Brewery Directory', level: 1 })
    ).toBeVisible();
    await page.reload();

    await context.setOffline(true);

    await page.goto('/trails');
    await expect(
      page.getByRole('heading', { name: 'Maryland Beer Trails', level: 1 })
    ).toBeVisible();

    await page.goto(TRAIL_PATH);
    await expect(
      page.getByRole('heading', { name: TRAIL_NAME, level: 1 })
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Trail Stops & Itinerary' })
    ).toBeVisible();

    await page.goto('/breweries');
    await expect(
      page.getByRole('heading', { name: 'Maryland Brewery Directory', level: 1 })
    ).toBeVisible();
    await expect(page.getByText(DIRECTORY_BREWERY_NAME).first()).toBeVisible();

    await page.goto(BREWERY_PATH);
    await expect(
      page.getByRole('heading', { name: BREWERY_NAME, level: 1 })
    ).toBeVisible();

    await page.goto('/contact');
    await expect(
      page.getByRole('heading', { name: /You are off the grid/i })
    ).toBeVisible();
    await expect(
      page.getByRole('status').filter({ hasText: /You are offline/i })
    ).toBeVisible();

    await context.setOffline(false);
  });
});
