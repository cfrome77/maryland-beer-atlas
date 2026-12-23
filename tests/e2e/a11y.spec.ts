import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const KEY_PAGES = [
  { name: 'home', path: '/' },
  { name: 'directory', path: '/breweries' },
  { name: 'map', path: '/map' },
  { name: 'brewery detail', path: '/breweries/monocacy-brewing-company' },
  { name: 'trails', path: '/trails' },
  { name: 'trail detail', path: '/trails/downtown-frederick-taproom-walk' },
  { name: 'guides', path: '/guides' },
  { name: 'guide detail', path: '/guides/frederick-historic-brews' },
  { name: 'about', path: '/about' },
  { name: 'contact', path: '/contact' },
  { name: 'privacy', path: '/privacy' },
  { name: 'terms', path: '/terms' },
  { name: 'offline', path: '/offline' },
];

const BLOCKING_IMPACTS = new Set(['critical', 'serious']);

for (const { name, path } of KEY_PAGES) {
  test(`${name} page has no critical or serious axe violations @a11y`, async ({ page }) => {
    await page.goto(path);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const blocking = results.violations.filter(
      (violation) => violation.impact && BLOCKING_IMPACTS.has(violation.impact)
    );

    const summary = blocking
      .map(
        (violation) =>
          `[${violation.impact}] ${violation.id}: ${violation.help} (${violation.nodes.length} node(s))`
      )
      .join('\n');

    expect(blocking, summary).toEqual([]);
  });
}
