import type { APIRoute } from 'astro';

// Read as text, not imported as a module: this is worker source to hand to the
// browser, not code that runs in the page.
import source from '../sw.js?raw';

/** Changes every build, which is what retires the previous shell cache. */
const BUILD_ID = new Date().toISOString().replace(/[-:.]/g, '').slice(0, 15);

const TOKEN = '__BUILD' + '_ID__';

// Without the stamp every deploy would reuse one cache name and the old shell
// would never be evicted, so a silent miss here is worth failing the build for.
if (!source.includes(TOKEN)) {
  throw new Error(`src/sw.js no longer contains ${TOKEN}; the cache version would never change.`);
}

export const GET: APIRoute = () =>
  new Response(source.replaceAll(TOKEN, BUILD_ID), {
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      // The worker itself must never be served from cache, or a deploy cannot
      // replace it.
      'Cache-Control': 'no-cache',
    },
  });
