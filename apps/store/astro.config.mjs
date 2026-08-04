// @ts-check
import { defineConfig } from 'astro/config';

// store.muuqi.dev, fully static. No islands, no client framework:
// the only client JS is the small filter script on the homepage.
export default defineConfig({
  site: 'https://store.muuqi.dev',
  build: { format: 'directory' },
});
