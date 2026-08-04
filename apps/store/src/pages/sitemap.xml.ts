import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

/**
 * Hand-rolled rather than @astrojs/sitemap, for two reasons: it lands on
 * /sitemap.xml instead of a sitemap-index, and every app entry already carries
 * a real `updatedAt`, so lastmod is accurate instead of "the day of the build".
 *
 * /404 and /offline are deliberately absent.
 */
export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('`site` must be set in astro.config.mjs to build a sitemap.');

  const apps = await getCollection('apps');
  const day = (d: Date) => d.toISOString().slice(0, 10);

  // The homepage is as fresh as the most recently touched app on it. With an
  // empty catalogue there is nothing to date it by, so use the build date
  // rather than letting the epoch seed leak out as 1970-01-01.
  const newest = apps.length
    ? apps.reduce((latest, app) => (app.data.updatedAt > latest ? app.data.updatedAt : latest), new Date(0))
    : new Date();

  const pages = [
    { path: '/', lastmod: newest, changefreq: 'weekly', priority: '1.0' },
    ...apps.map((app) => ({
      path: `/apps/${app.id}/`,
      lastmod: app.data.updatedAt,
      changefreq: 'monthly',
      priority: '0.8',
    })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(
    (page) => `  <url>
    <loc>${new URL(page.path, site).href}</loc>
    <lastmod>${day(page.lastmod)}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
