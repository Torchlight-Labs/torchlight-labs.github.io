import { getCollection, type CollectionEntry } from 'astro:content';

/**
 * Case studies visible in this build: drafts show in `npm run dev` for
 * review and never in a production build. Newest first.
 */
export async function getWork(): Promise<CollectionEntry<'work'>[]> {
  const entries = await getCollection('work', ({ data }) =>
    import.meta.env.PROD ? data.draft !== true : true
  );
  return entries.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** Badge text for `status`. A demo always says so. */
export const statusLabel: Record<CollectionEntry<'work'>['data']['status'], string> = {
  production: 'In production',
  pilot: 'Pilot',
  'reference-build': 'Reference build · simulated data',
};
