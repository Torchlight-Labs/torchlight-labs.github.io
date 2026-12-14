import { getCollection, type CollectionEntry } from 'astro:content';
import { booking } from '../config/booking';

/**
 * Solution pages visible in this build: drafts show in `npm run dev` for
 * review and never in a production build. Sorted by `order`, then title.
 */
export async function getSolutions(): Promise<CollectionEntry<'solutions'>[]> {
  const entries = await getCollection('solutions', ({ data }) =>
    import.meta.env.PROD ? data.draft !== true : true
  );
  return entries.sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title));
}

/**
 * Where "see the demo" buttons go: straight to booking once a Calendly
 * link is configured, otherwise the contact page.
 */
export const demoCta = booking.url
  ? { href: booking.url, label: 'Book a live demo' }
  : { href: '/contact/', label: 'Request a live demo' };
