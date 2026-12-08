import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import redirects from '../../data/taxonomy-page-redirects.json';
import { onRequest } from '../../functions/_middleware.js';
import { buildTaxonomyHubs } from '../../src/lib/hubs';
import { filterOrganizations } from '../../src/lib/filter';
import { parseFilterState } from '../../src/lib/url-state';
import type { Organization } from '../../src/types';

const organizations: Organization[] = JSON.parse(
  readFileSync('src/data/organizations.json', 'utf8'),
);

describe('retired taxonomy URLs', () => {
  it('redirects the 358 retired URLs to equivalent filtered results', async () => {
    const hubs = new Map(
      (['technology', 'topic', 'category'] as const).flatMap((kind) =>
        buildTaxonomyHubs(organizations, kind).map(
          (hub) => [`/${kind}/${hub.slug}/`, hub] as const,
        ),
      ),
    );
    expect(Object.keys(redirects)).toHaveLength(358);
    const next = vi.fn(async () => new Response('stale taxonomy HTML'));
    for (const [path, target] of Object.entries(redirects)) {
      const response = await onRequest({
        request: new Request(`https://gsocorganizations.xyz${path}`),
        next,
      });
      expect(response.status).toBe(301);
      expect(response.headers.get('Location')).toBe(
        `https://gsocorganizations.xyz${target}`,
      );
      const url = new URL(target, 'https://gsocorganizations.xyz');
      expect(url.pathname).toBe('/');
      // Archive labels may change in later publications; retain old redirects.
      const hub = hubs.get(path);
      if (hub) {
        const results = filterOrganizations(
          organizations,
          parseFilterState(url.search),
        );
        expect(results.map((org) => org.slug).sort()).toEqual(
          hub.organizations.map((org) => org.slug).sort(),
        );
      }
    }
    expect(next).not.toHaveBeenCalled();
  });

  it('combines canonical-host and taxonomy redirects without trusting incoming filter parameters', async () => {
    const response = await onRequest({
      request: new Request(
        'https://gsoc-organizations-ael.pages.dev/technology/cpp?technology=JavaScript',
      ),
      next: vi.fn(),
    });
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe(
      `https://gsocorganizations.xyz${redirects['/technology/cpp/']}`,
    );
  });

  it('does not serve cached HTML for an unknown retired taxonomy URL', async () => {
    const next = vi.fn(async () => new Response('stale taxonomy HTML'));
    const response = await onRequest({
      request: new Request(
        'https://gsocorganizations.xyz/technology/no-such-label/',
      ),
      next,
    });
    expect(response.status).toBe(404);
    expect(next).not.toHaveBeenCalled();
    expect(await response.text()).not.toContain('stale taxonomy HTML');
  });
});
