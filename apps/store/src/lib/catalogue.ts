import type { CollectionEntry } from 'astro:content';

export type App = CollectionEntry<'apps'>;

/** The categories an app can belong to. The schema enforces this list, and the
 *  homepage pill row is built from it, so the two can never drift apart. */
export const CATEGORIES = ['Productivity', 'Fitness', 'Utility', 'Fun'] as const;
export type Category = (typeof CATEGORIES)[number];

/** What the pill row actually shows: every category, plus the default. */
export const FILTERS = ['All', ...CATEGORIES] as const;

/** Ordered least to most unfinished. The order is load-bearing: it drives the
 *  grid sort, so `live` apps come first. */
export const STATUSES = ['live', 'beta', 'wip'] as const;
export type Status = (typeof STATUSES)[number];

/** Semantic badge fill at 12%, full colour on text and border. */
export const STATUS_TONE: Record<Status, 'success' | 'warning' | 'default'> = {
  live: 'success',
  beta: 'warning',
  wip: 'default',
};

/** Grid order: live apps first, oldest first within a status. This reproduces
 *  the order the catalogue was drawn in without hardcoding it. */
export function sortApps(apps: App[]): App[] {
  return [...apps].sort(
    (a, b) =>
      STATUSES.indexOf(a.data.status) - STATUSES.indexOf(b.data.status) ||
      a.data.addedAt.getTime() - b.data.addedAt.getTime(),
  );
}

/** Everything the homepage search matches against, lowercased once at build. */
export function haystack(app: App): string {
  const { name, tagline, category, tags } = app.data;
  return [name, tagline, category, ...tags].join(' ').toLowerCase();
}

/** muuqi dates are lowercase and unpadded: "14 feb 2025". Read in UTC, because
 *  YAML parses a bare date to UTC midnight and a negative offset would roll it
 *  back a day. */
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export function formatDate(date: Date): string {
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** "6 apps" / "1 app". */
export function countLabel(n: number): string {
  return n === 1 ? '1 app' : `${n} apps`;
}
