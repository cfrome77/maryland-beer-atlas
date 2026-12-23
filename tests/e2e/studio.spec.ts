import { test, expect } from '@playwright/test';

test.describe('Studio isolation', () => {
  test('renders the Studio without the public site chrome', async ({ request }) => {
    const response = await request.get('/studio');
    expect(response.status()).toBe(200);

    const html = await response.text();
    expect(html).not.toContain('<header');
    expect(html).not.toContain('<footer');
    expect(html).toContain('Back to Maryland Beer Atlas');
  });

  test('keeps the public site chrome on directory pages', async ({ request }) => {
    const response = await request.get('/breweries');
    const html = await response.text();

    expect(html).toContain('<header');
    expect(html).toContain('<footer');
    expect(html).toContain('id="browse-by-category"');
    expect(html).toContain('id="browse-by-county-or-city"');
  });
});
