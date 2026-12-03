import type { APIRoute } from 'astro';

export const prerender = true;

// Withdrawn directory URLs are not advertised while their dataset is absent.
export const GET: APIRoute = ({ site }) => {
  const url = new URL('/about/', site ?? 'https://gsocorganizations.xyz').href;
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}</loc></url></urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
