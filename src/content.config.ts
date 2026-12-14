import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Solution pages, one Markdown file each in src/content/solutions/.
 *
 * A solution page describes what ForgeView does for one kind of operation,
 * in the present tense, and offers a live demo. It is NOT a case study:
 * it never claims a customer runs it, names a client, or cites results.
 * If a real deployment exists one day, it gets its own case-study
 * collection with a visible production/pilot status (PLAN.md Q8).
 *
 * DRAFTS: `draft: true` keeps an entry out of production builds. But this
 * repo will be public, so a draft committed to git is still readable on
 * GitHub. Unapproved pages therefore live in `*.local.md` files, which are
 * git-ignored, AND carry `draft: true`. Approving one = rename to `.md` and
 * set `draft: false`. The `.local` suffix is stripped from the URL.
 */
const solutions = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/solutions',
    generateId: ({ entry }) => entry.replace(/(\.local)?\.md$/, ''),
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      // Search-result snippet. Optional: falls back to the summary, which
      // is usually longer than the ~160 characters Google shows.
      description: z.string().max(160).optional(),
      industry: z.string(),
      pillars: z.array(z.enum(['Engineering', 'Analytics', 'Platform'])).min(1),
      stack: z.array(z.string()).default([]),
      // Shows the "Live demo available" badge and demo call to action.
      // Only true while a working demo of this solution can be shown.
      demo: z.boolean().default(false),
      // Listing order on /solutions/, lowest first.
      order: z.number().default(100),
      draft: z.boolean().default(false),
      cover: image().optional(),
      // Product screenshots, shown full width: the first under the title,
      // the rest after the text. Alt describes the image; caption says what
      // it shows and that it comes from the demo.
      screenshots: z
        .array(z.object({ src: image(), alt: z.string(), caption: z.string() }))
        .default([]),
    }),
});

export const collections = { solutions };
