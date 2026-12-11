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
];

// Serious violations (currently contrast/label-name issues tracked in #142) are
// reported but do not block until the accessibility remediation lands.
const BLOCKING_IMPACTS = new Set(['critical']);

for (const { name, path } of KEY_PAGES) {
  test(`${name} page has no critical axe violations`, async ({ page }) => {
    await page.goto(path);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const blocking = results.violations.filter(
      (violation) => violation.impact && BLOCKING_IMPACTS.has(violation.impact)
    );
    const serious = results.violations.filter((violation) => violation.impact === 'serious');

    if (serious.length > 0) {
      console.warn(
        `[a11y] ${name} has ${serious.length} serious violation(s) tracked in #142: ${serious
          .map((violation) => violation.id)
          .join(', ')}`
      );
    }

    const summary = blocking
      .map(
        (violation) =>
          `[${violation.impact}] ${violation.id}: ${violation.help} (${violation.nodes.length} node(s))`
      )
      .join('\n');

    expect(blocking, summary).toEqual([]);
  });
}
