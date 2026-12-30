import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const KEY_PAGES = [
  { name: 'home', path: '/' },
  { name: 'brewery directory', path: '/breweries' },
  { name: 'interactive map', path: '/map' },
  { name: 'brewery detail', path: '/breweries/flying-dog-brewery' },
  { name: 'trails directory', path: '/trails' },
  { name: 'trail detail', path: '/trails/frederick-trail' },
  { name: 'guides directory', path: '/guides' },
  { name: 'guide detail', path: '/guides/frederick-brewery-trail' },
];

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

for (const { name, path } of KEY_PAGES) {
  test(`@a11y ${name} page has no critical or serious axe violations`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1').first()).toBeVisible();

    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    const blocking = results.violations.filter((violation) =>
      ['critical', 'serious'].includes(violation.impact ?? '')
    );

    const summary = blocking.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      targets: violation.nodes.map((node) => node.target.join(' ')),
    }));

    expect(blocking, JSON.stringify(summary, null, 2)).toEqual([]);
  });
}

test('@a11y skip link is the first focusable element and moves focus to main content', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('load');

  const skipLink = page.getByRole('link', { name: /skip to main content/i });
  // A Tab pressed before the fresh tab owns focus is swallowed and leaves focus
  // on <body>, so retry only in that case; any other element means the skip
  // link is no longer first.
  await expect(async () => {
    const focusOnBody = await page.evaluate(() => document.activeElement === document.body);
    if (focusOnBody) await page.keyboard.press('Tab');
    await expect(skipLink).toBeFocused({ timeout: 250 });
  }).toPass({ timeout: 10_000 });

  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
});

test('@a11y map markers, controls, and popups are keyboard operable', async ({ page }) => {
  await page.goto('/map', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('h1').first()).toBeVisible();

  const zoomIn = page.getByRole('button', { name: 'Zoom in', exact: true });
  await expect(zoomIn).toBeVisible();
  await zoomIn.focus();
  await expect(zoomIn).toBeFocused();

  // Cluster markers zoom instead of opening a popup, so target a brewery pin.
  const marker = page
    .locator('.maplibregl-marker[role="button"][aria-label^="View details for"]')
    .first();
  await expect(marker).toBeVisible();
  await expect(marker).toHaveAttribute('tabindex', '0');

  await marker.focus();
  await expect(marker).toBeFocused();
  await page.keyboard.press('Enter');

  const popup = page.locator('.maplibregl-popup-content').first();
  await expect(popup).toBeVisible();

  const popupFocusable = popup.locator('button, a[href], [tabindex="0"]').first();
  await expect(popupFocusable).toBeVisible();
  await expect(popupFocusable).toBeFocused();
});
