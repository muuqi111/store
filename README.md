# muuqi store

`store.muuqi.dev` is a catalogue of small, open-source web apps. Launch one in the
browser or go read its source. No accounts, no server, no tracking.

## Running it

pnpm workspaces, so install once at the root. The scripts below are root
shortcuts onto `@muuqi/store`; you can also `cd apps/store` and run them there.

```bash
pnpm install
pnpm dev       # http://localhost:4321
pnpm build     # → apps/store/dist/, fully static
pnpm preview   # serve the built output
pnpm check     # astro check: types + content schema
pnpm icons     # regenerate the inlined Tabler glyph set
```

`pnpm icons:pwa` (inside `apps/store`) re-rasterises the install icons. Its
outputs are committed, so a normal build never rasterises anything.

## Monorepo layout

```
apps/
  store/       store.muuqi.dev, the Astro site (everything below lives here)
packages/
  ui/          shared design system components. Empty, see its README
  storage/     shared local-first persistence. Empty, see its README
```

The two packages are declared workspace members with no code in them yet. They
exist so the boundary is decided now and the store can grow into it, rather than
being retrofitted once a second app appears.

## Stack

**Astro, static output.** The handoff left the framework open and recommended a
static generator for a catalogue of six apps plus detail pages. Nothing here needs
a server or a client framework: every page is prerendered at build time, and the
only client JavaScript on the site is the ~50-line filter script on the homepage.

## Inside apps/store

```
src/
  content.config.ts    the Zod schema for the catalogue
  content/apps/*.md    one file per app: frontmatter + the description as body
  sw.js                the service worker (edit here, not in dist)
  lib/
    catalogue.ts       categories, statuses, sort order, formatting
  data/
    site.js            wordmark, footer links, year
  styles/
    tokens/*.css       the design system tokens; do not retype these values
    global.css         everything else; every value resolves to a token
  components/
    Icon.astro         inline Tabler outline glyph
    icons.js           GENERATED, see scripts/build-icons.mjs
    Navbar.astro       glass navbar, variant (a) from the design file
    Footer.astro       AppCard.astro  Badge.astro
  layouts/Base.astro   html shell, ambient glow, navbar + footer
  pages/
    index.astro        homepage + the filter script
    apps/[slug].astro  one detail page per entry in apps.js
    404.astro
scripts/build-icons.mjs
```

### Adding an app

Drop a markdown file in `apps/store/src/content/apps/`. **The filename is the
slug**: `grind.md` serves `/apps/grind/`. Frontmatter carries the structured
fields; the body is the description shown on the detail page. The card, the
detail page, the category filter and the search index all follow from it.

If the app needs a glyph that isn't bundled yet, add the name to `NAMES` in
`apps/store/scripts/build-icons.mjs` and run `pnpm icons`.

### The schema

`src/content.config.ts` validates every entry with Zod at build time, so a bad
catalogue never reaches a page. **An invalid entry fails `pnpm build` with exit 1**,
naming the file, the field and the reason. Beyond the obvious per-field rules
(enums, semver, URLs) it enforces four things worth knowing about:

- **`icon` must be one of the inlined glyphs.** A typo fails here with the list of
  available names, rather than throwing inside `<Icon>` halfway through a render.
- **`tags` is capped at 3.** The card draws them on one row; a fourth wraps and
  pushes the action row out of line with its neighbours.
- **`doesnt` is required and non-empty.** An app that claims to do everything is
  the one thing this store is not for.
- **`appUrl` and `status` must agree.** A `live` or `beta` app is launchable and
  needs a URL; a `wip` app shows no launch affordance anywhere, so a URL on one
  would be dead config. Either mismatch is an error.

Grid order is derived, not hand-maintained: `live` first, then `beta`, then `wip`,
oldest `addedAt` first within each. That reproduces the order the catalogue was
drawn in without anyone having to keep a list in sync.

`pnpm check` runs `astro check` over the whole app. Every component is typed
against `CollectionEntry<'apps'>`; there are no `any`s left in the catalogue path.

## Notes on the implementation

**Tokens are the source of truth.** `src/styles/tokens/` carries the values from
`design_system/tokens/` in the handoff. Nothing in `global.css` hardcodes a
colour, radius, shadow or spacing value, so changing a token moves both pages.

**Icons are inlined, not a webfont.** The prototype loads `@tabler/icons-webfont`
from a CDN; the handoff asks for this to be self-hosted or swapped for the
codebase's own pack. Shipping a ~400 kB font for 22 glyphs isn't worth it, so
`scripts/build-icons.mjs` extracts those 22 outline SVGs from the `@tabler/icons`
package into `src/components/icons.js` at authoring time. `<Icon>` renders them
with `stroke="currentColor"`, so colour still inherits from the parent. Never set
an icon colour.

**Fonts are self-hosted.** Outfit and JetBrains Mono ship as variable woff2 from
the `@fontsource-variable` packages, emitted hashed into `/_astro/` by the build.
Two files, 72 kB total, and **no third-party request anywhere on the site**.

`tokens/fonts.css` writes the `@font-face` rules out by hand instead of importing
the packages' own stylesheets. Two reasons, both worth keeping in mind if you
touch this:

- Fontsource names its variable families **`Outfit Variable`** and **`JetBrains
  Mono Variable`**. Importing those would force `--ds-font` to be rewritten, and
  a mismatch between the token and the declared family fails *silently* the
  page simply renders in `system-ui` and nothing errors. Declaring the faces
  locally keeps the design system's token values byte-identical to the handoff.
- The packages ship every subset. JetBrains Mono alone has twelve files, with
  cyrillic, greek and italics this site never uses. `unicode-range` means a
  browser would not download them, but they would all still sit in the deploy.
  Latin covers English and French, which is all this site is written in.

Both faces are variable across the weight axis, so one file per family serves
400, 500 and 600. The layout preloads both: they are needed above the fold and
would otherwise only be discovered once the stylesheet has parsed. The old
`preconnect` hints to `fonts.googleapis.com` are gone with the requests they
were warming up.

**Filtering is progressive enhancement.** All six cards are server-rendered. The
script filters the existing DOM by category AND query (name + tagline + category
+ tags, case-insensitive) and swaps in the empty state at zero results. Without
JavaScript every app is still listed, and the controls hide themselves rather
than sit there dead.

**One DOM, two card layouts.** `.app-card` is a grid whose items are explicitly
placed; the mobile rules re-place the same elements as a horizontal row rather
than duplicating markup.

## PWA, and what the crawlers see

The store is installable and survives losing the network.

**Manifest** at `/manifest.webmanifest`, standalone display, `#0e0e10` on both
theme and background so the splash screen matches the page it opens.

**Icons** in `public/icons/`, rasterised from `assets/logo-mark.svg` by
`scripts/build-pwa-icons.mjs`: 192 and 512 for `any`, a third 512 for
`maskable`, plus a 180 apple-touch-icon. The maskable one is not optional
padding: Android crops an icon to a device-chosen shape and would otherwise eat
the mark's edges, so it is redrawn at 62% over a full-bleed background. The mark
draws its letterforms as `<text>` in Courier New, so the script needs that font
on the machine and refuses to write an icon it could not draw. **The PNGs are
committed** the build never rasterises.

**Service worker**, three strategies chosen per request:

| Request | Strategy | Why |
| --- | --- | --- |
| navigation (HTML) | network-first, then cache, then `/offline/` | the catalogue changes on deploy; a stale page is worse than a slow one |
| `/_astro/*` | cache-first, permanent | content-hashed by the build, so a URL can never change meaning |
| `/icons/`, `/assets/`, manifest | stale-while-revalidate | stable filenames across deploys, so serve fast and refresh behind |
| cross-origin | not intercepted | caching a third party's response opaquely hides its failures |

Source lives in `src/sw.js`; `src/pages/sw.js.ts` serves it with the build id
stamped in. That id names the shell cache, so each deploy retires the previous
one, while the asset cache survives, because hashed entries stay valid. The
endpoint throws if the token ever goes missing, since a silent miss would mean
one cache name forever and a shell that never updates.

Registration is skipped in dev: a worker caching an HMR build is a debugging
trap, not a feature.

**`/sitemap.xml` and `/robots.txt`** are endpoints, not static files, so both
derive their URLs from `site` in `astro.config.mjs` and cannot drift if the
domain changes. The sitemap is hand-rolled rather than `@astrojs/sitemap`: it
lands on `/sitemap.xml` instead of a sitemap-index, and every entry already
carries a real `updatedAt`, so `lastmod` is the truth rather than the build
date. `/404` and `/offline/` are excluded, and both carry `noindex`.

> **One caveat for deployment.** In a static build Astro writes the endpoint's
> body to a file and **discards its response headers**. The `Cache-Control:
> no-cache` on `/sw.js` is therefore only real if you later add an SSR adapter.
> On a static host, set it there a cached service worker is a site that cannot
> be updated.

## Deliberate deviations from the prototype

Three, all noted because the design is otherwise reproduced as drawn:

1. **`auto-fill` instead of `auto-fit`** on the app grid. Identical while the
   catalogue fills the row, but `auto-fit` collapses empty tracks, so filtering
   down to one result stretched that card across the full 1216px. The design was
   only ever drawn with all six apps showing.
2. **Hairlines fall back to 1px below 2dppx.** `height: 0.5px` is blended away to
   nothing on a 1× or 1.25× display, and the accent divider under the hero simply
   did not paint. Above 2dppx it stays a true half-pixel line. "Always 0.5px"
   reads as *the thinnest line the display can draw*, which is what this does.
3. **One footer spacing.** The prototype uses `margin-top: 56px` on the homepage
   and `48px` on the detail page for the same footer; both now use 56px.

Two additions the handoff explicitly asked for but did not draw: a visible
keyboard **focus ring** (silver, `:focus-visible`) and a `prefers-reduced-motion`
guard. Card **hover** lifts the surface to `--ds-surface-3` per the interaction
table, with no translation and no scale.

## Still to supply

- **Screenshots.** Every detail page renders the dashed placeholder frames. Drop
  real captures into `public/screenshots/<slug>/` and add `src` next to `caption`
  in `apps.js`; the frame keeps its ratio and radius and loses the dashed border.
- **Detail copy for five of the six apps.** Only Grind's description, does/doesn't
  lists, dates, version and size come from the handoff. Focus, Tasks, Split,
  Palette and Dice are written in the same voice as plausible placeholders, so
  review them before launch. The homepage content (names, taglines, categories,
  statuses, tags) is all from the handoff and is final.
- **Real URLs.** `appUrl` and `repoUrl` in `apps.js` assume
  `<slug>.muuqi.dev` and `github.com/muuqi111/<slug>`.
