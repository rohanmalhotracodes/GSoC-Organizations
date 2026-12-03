import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { DIRECTORY_AVAILABLE } from '../../src/lib/site-status.js';
import { onRequest } from '../../functions/_middleware.js';

describe('withdrawn archive', () => {
  it('contains no annual snapshots, generated organizations, or cached directory assets', () => {
    expect(DIRECTORY_AVAILABLE).toBe(false);
    expect(
      JSON.parse(readFileSync('src/data/organizations.json', 'utf8')),
    ).toEqual([]);
    expect(
      JSON.parse(readFileSync('api/repository-links.json', 'utf8')),
    ).toEqual({});
    expect(JSON.parse(readFileSync('data/logo-assets.json', 'utf8'))).toEqual(
      {},
    );
    expect(
      readdirSync('data/raw').filter((file) => file.endsWith('.json')),
    ).toEqual([]);
    expect(existsSync('public/organization-logos')).toBe(false);
    expect(existsSync('scripts/tag-normalization.mjs')).toBe(false);
    expect(existsSync('scripts/refresh-project-code-urls.mjs')).toBe(false);
    expect(existsSync('docs/images')).toBe(false);
  });

  it.each([
    '/',
    '/?q=python',
    '/org/example/',
    '/organizations/page/2/',
    '/year/2026/',
    '/technology/python/',
    '/topic/web/',
    '/category/data/',
    '/years/',
    '/technologies/',
    '/topics/',
    '/categories/',
    '/shortlist/',
    '/new-in-2026/',
    '/organization-logos/example.png',
  ])('returns a temporary uncached response for %s', async (path) => {
    const response = await onRequest({
      request: new Request('https://gsocorganizations.xyz' + path),
      next: vi.fn(
        async () =>
          new Response('<h1>Directory temporarily unavailable</h1>', {
            headers: {
              'Content-Type': 'text/html',
              'Cache-Control': 'public,max-age=300',
            },
          }),
      ),
    });
    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('3600');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.text()).toContain(
      'Directory temporarily unavailable',
    );
  });

  it('replaces the old-route 404 body with an unavailable notice', async () => {
    const response = await onRequest({
      request: new Request('https://gsocorganizations.xyz/org/removed/'),
      next: async () =>
        new Response('Not found', {
          status: 404,
          headers: {
            'Content-Length': '9',
            'Content-Encoding': 'gzip',
            ETag: 'stale',
            'Last-Modified': 'Tue, 01 Dec 2026 00:00:00 GMT',
          },
        }),
    });
    expect(response.status).toBe(503);
    expect(response.headers.get('Content-Length')).toBeNull();
    expect(response.headers.get('Content-Encoding')).toBeNull();
    expect(response.headers.get('ETag')).toBeNull();
    expect(response.headers.get('Last-Modified')).toBeNull();
    expect(await response.text()).toContain('/about/');
  });

  it.each(['/', '/org/numfocus/', '/organization-logos/numfocus.png'])(
    'does not fetch or forward previously cached content for %s',
    async (path) => {
      const next = vi.fn(
        async () =>
          new Response('<h1>WITHDRAWN-ORGANIZATION-DATA</h1>', { status: 200 }),
      );
      const response = await onRequest({
        request: new Request('https://gsocorganizations.xyz' + path),
        next,
      });
      const body = await response.text();
      expect(response.status).toBe(503);
      expect(body).toContain('Directory temporarily unavailable');
      expect(body).not.toContain('WITHDRAWN-ORGANIZATION-DATA');
      expect(next).not.toHaveBeenCalled();
    },
  );

  it.each([
    '/about/',
    '/privacy/',
    '/sitemap.xml',
    '/robots.txt',
    '/brand/gsoc-organizations-logo.svg',
    '/_astro/example.css',
  ])('keeps %s available', async (path) => {
    const original = new Response('available', { status: 200 });
    const response = await onRequest({
      request: new Request('https://gsocorganizations.xyz' + path),
      next: async () => original,
    });
    expect(response).toBe(original);
  });

  it('preserves canonical host redirects', async () => {
    const next = vi.fn();
    const response = await onRequest({
      request: new Request('https://www.gsocorganizations.xyz/org/example/'),
      next,
    });
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe(
      'https://gsocorganizations.xyz/org/example/',
    );
    expect(next).not.toHaveBeenCalled();
  });
});
