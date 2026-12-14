import type { APIRoute } from 'astro';

/**
 * Everything is crawlable: pages that shouldn't be indexed (404, drafts,
 * an empty /solutions/) say so with a noindex meta tag, which crawlers only see
 * if robots.txt lets them fetch the page. Disallowing them here would hide
 * the noindex and could leave a bare URL in the index.
 *
 * Built from `site` so the sitemap URL can't drift from the domain.
 */
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nDisallow:\n\nSitemap: ${new URL('/sitemap.xml', site).href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
