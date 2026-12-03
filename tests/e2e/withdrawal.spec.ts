import { expect, test } from '@playwright/test';
import { DIRECTORY_AVAILABLE } from '../../src/lib/site-status.js';

test.skip(
  DIRECTORY_AVAILABLE,
  'Withdrawal checks apply while the archive is disabled.',
);

test('shows an accessible unavailable page without directory content', async ({
  page,
}) => {
  await page.goto('/?q=python');
  await expect(page).toHaveTitle('GSoC Organizations');
  await expect(
    page.getByRole('heading', { name: 'Directory temporarily unavailable' }),
  ).toBeVisible();
  await expect(page.locator('.org-card')).toHaveCount(0);
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: 'Read the data withdrawal notice' }),
  ).toHaveAttribute('href', '/about/');
  await expect(page.locator('.site-loading')).toBeHidden();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
});

test('acknowledges the original source and extent of reuse', async ({
  page,
}) => {
  await page.goto('/about/');
  await expect(
    page.getByRole('heading', { name: 'Data withdrawal and acknowledgment' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', {
      name: 'Nishant Mittal’s gsoc-organizations repository',
    }),
  ).toHaveAttribute('href', 'https://github.com/nishantwrp/gsoc-organizations');
  await expect(
    page.getByText(
      /annual GSoC archive snapshots,\s+organization-rename mappings, and technology\/topic normalization rules/,
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      /Two contributor names and project links were incorrectly changed/,
    ),
  ).toBeVisible();
});

test('does not publish withdrawn profiles or advertise them in discovery files', async ({
  request,
}) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  expect(xml).toContain('https://gsocorganizations.xyz/about/');
  expect(xml).not.toMatch(/\/(org|year|technology|topic|category)\//);
  const summary = await (await request.get('/llms.txt')).text();
  expect(summary).toContain('temporarily unavailable');
  expect(summary).not.toContain('519');
  expect((await request.get('/org/python-software-foundation/')).status()).toBe(
    404,
  );
  expect(
    (
      await request.get('/organization-logos/python-software-foundation.png')
    ).status(),
  ).toBe(404);
  expect((await request.get('/new-in-2026/')).status()).toBe(404);
});
