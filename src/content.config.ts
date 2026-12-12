import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Case studies, one Markdown file each in src/content/work/.
 *
 * HONESTY RULES (PLAN.md §3), enforced by the schema where possible:
 *   - `status` is required and is rendered as a visible badge. A demo is a
 *     "reference-build", never presented as a client deployment.
 *   - `anonymized: true` means no client name, location, or identifying
 *     equipment makes anywhere in the entry. `client` must then be absent.
 *   - Never name the platform product (PLAN.md Q4).
 *
 * DRAFTS: `draft: true` keeps an entry out of production builds. But this
 * repo is public, so a draft committed to git is still readable on GitHub.
 * Unapproved case studies therefore live in `*.local.md` files, which are
 * git-ignored, AND carry `draft: true`. Approving one = rename to `.md`
 * and set `draft: false`. The `.local` suffix is stripped from the URL.
 */
const work = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/work',
    generateId: ({ entry }) => entry.replace(/(\.local)?\.md$/, ''),
  }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        summary: z.string(),
        // Search-result snippet. Optional: falls back to the summary, which
        // is usually longer than the ~160 characters Google shows.
        description: z.string().max(160).optional(),
        industry: z.string(),
        pillars: z.array(z.enum(['Engineering', 'Analytics', 'Platform'])).min(1),
        stack: z.array(z.string()).default([]),
        status: z.enum(['production', 'pilot', 'reference-build']),
        client: z.string().optional(),
        anonymized: z.boolean(),
        draft: z.boolean().default(false),
        date: z.coerce.date(),
        cover: image().optional(),
        outcomes: z.array(z.string()).optional(),
      })
      .refine((d) => !(d.anonymized && d.client), {
        message: 'An anonymized entry must not name a client',
        path: ['client'],
      }),
});

export const collections = { work };
