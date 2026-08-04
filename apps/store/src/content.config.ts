import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

import { ICONS } from './components/icons.js';
import { CATEGORIES, STATUSES } from './lib/catalogue.ts';

const ICON_NAMES = Object.keys(ICONS);

/** A screenshot frame. Without `src` the detail page draws the dashed
 *  placeholder; with one it renders the real capture in the same frame. */
const screenshot = z.object({
  caption: z.string().min(1),
  src: z.string().startsWith('/').optional(),
});

const apps = defineCollection({
  // One file per app. The filename is the slug: grind.md → /apps/grind/
  loader: glob({ pattern: '**/*.md', base: './src/content/apps' }),
  schema: z
    .object({
      name: z.string().min(1),

      // Checked against the generated glyph set rather than left as a free
      // string, so a typo fails the build here instead of throwing inside
      // <Icon> halfway through rendering.
      icon: z
        .string()
        .refine((v) => ICON_NAMES.includes(v), (v) => ({
          message:
            `"${v}" is not in the inlined icon set. Add it to NAMES in ` +
            `scripts/build-icons.mjs and run \`pnpm icons\`. Available: ${ICON_NAMES.join(', ')}`,
        })),

      category: z.enum(CATEGORIES),
      tagline: z.string().min(1).max(60, 'Taglines are one short sentence; this will wrap the card.'),
      status: z.enum(STATUSES),

      // The card draws 2 to 3 chips on one row; more than that wraps and
      // pushes the action row out of line with its neighbours.
      tags: z.array(z.string().min(1)).min(1).max(3),

      does: z.array(z.string().min(1)).min(1),
      // Never optional. An app that claims to do everything is the one thing
      // this store is not for.
      doesnt: z.array(z.string().min(1)).min(1),

      screenshots: z.array(screenshot).default([]),

      addedAt: z.coerce.date(),
      updatedAt: z.coerce.date(),

      version: z
        .string()
        .regex(/^\d+\.\d+\.\d+$/, 'Version must be semver, e.g. "1.4.0".'),
      size: z
        .string()
        .regex(/^\d+(\.\d+)? (kb|mb)$/, 'Size must be a number and a lowercase unit, e.g. "86 kb".'),

      // wip apps have no launch affordance anywhere, so they need no URL.
      appUrl: z.string().url().nullable().default(null),
      repoUrl: z.string().url(),
    })
    .superRefine((app, ctx) => {
      if (app.status !== 'wip' && app.appUrl === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['appUrl'],
          message:
            `A "${app.status}" app is launchable, so it needs an appUrl. ` +
            `Set one, or set status to "wip".`,
        });
      }
      if (app.status === 'wip' && app.appUrl !== null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['appUrl'],
          message: 'A "wip" app shows no launch affordance, so appUrl would never be used. Remove it.',
        });
      }
      if (app.updatedAt < app.addedAt) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['updatedAt'],
          message: 'updatedAt is before addedAt.',
        });
      }
    }),
});

export const collections = { apps };
