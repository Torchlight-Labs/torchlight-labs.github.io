// @ts-check
/**
 * sitemap.xml, built from the finished pages rather than a route list.
 *
 * Every page's <head> comes from Layout.astro, which emits EITHER a
 * canonical link (indexable) OR `<meta name="robots" content="noindex">`.
 * After the build this reads every HTML file in dist/ and lists each
 * canonical URL. A new page is in the sitemap without anyone remembering
 * to add it; a draft, the 404 page or an empty /solutions/ never is.
 *
 * The same pass enforces the invariant and FAILS THE BUILD when a page:
 *   - has both a canonical and noindex, or neither;
 *   - has a canonical on another host, or for a path other than its own;
 *   - shares a canonical with another page.
 *
 * Hand-rolled instead of @astrojs/sitemap: that one lists routes, so it
 * would need a filter kept in step with every noindex decision (drafts,
 * the empty Solutions page), which is exactly the drift this avoids.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @param {string} dir @returns {Promise<string[]>} */
async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (entry.name.endsWith('.html')) out.push(p);
  }
  return out;
}

/** dist/services/index.html → /services/ ; dist/index.html → / */
const pathFor = (/** @type {string} */ rel) =>
  '/' + rel.split(sep).join('/').replace(/(^|\/)index\.html$/, '$1');

const xmlEscape = (/** @type {string} */ s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** @returns {import('astro').AstroIntegration} */
export default function sitemap() {
  /** @type {URL} */
  let site;
  return {
    name: 'torchlight:sitemap',
    hooks: {
      'astro:config:done': ({ config }) => {
        if (!config.site) throw new Error('sitemap: `site` must be set in astro.config.mjs');
        site = new URL(config.site);
      },
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const problems = [];
        /** @type {Map<string, string>} canonical → file */
        const seen = new Map();

        for (const file of (await htmlFiles(root)).sort()) {
          const rel = relative(root, file);
          const html = await readFile(file, 'utf8');
          const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
          const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);

          if (canonical && noindex) problems.push(`${rel}: has both a canonical and noindex`);
          else if (!canonical && !noindex) problems.push(`${rel}: has neither a canonical nor noindex`);
          if (!canonical || noindex) continue;

          const url = new URL(canonical);
          if (url.origin !== site.origin) problems.push(`${rel}: canonical ${canonical} is not on ${site.origin}`);
          if (url.pathname !== pathFor(rel)) problems.push(`${rel}: canonical ${canonical} is not this page's own path`);
          if (seen.has(canonical)) problems.push(`${rel}: canonical ${canonical} also claimed by ${seen.get(canonical)}`);
          seen.set(canonical, rel);
        }

        if (problems.length) {
          throw new Error(`sitemap: page metadata is inconsistent:\n  ${problems.join('\n  ')}`);
        }

        const urls = [...seen.keys()].sort();
        const xml =
          '<?xml version="1.0" encoding="UTF-8"?>\n' +
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          urls.map((u) => `  <url><loc>${xmlEscape(u)}</loc></url>\n`).join('') +
          '</urlset>\n';
        await writeFile(join(root, 'sitemap.xml'), xml);
        logger.info(`sitemap.xml: ${urls.length} URLs`);
      },
    },
  };
}
