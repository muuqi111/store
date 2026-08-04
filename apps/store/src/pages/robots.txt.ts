import type { APIRoute } from 'astro';

/**
 * An endpoint rather than a static file so the sitemap URL is derived from
 * `site` and cannot drift if the domain changes.
 */
export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('`site` must be set in astro.config.mjs to build robots.txt.');

  const body = `User-agent: *
Allow: /

# Not content: the offline fallback and the not-found page.
Disallow: /offline/

Sitemap: ${new URL('/sitemap.xml', site).href}
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
