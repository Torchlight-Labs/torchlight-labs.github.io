// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from './integrations/sitemap.mjs';

// https://astro.build/config
export default defineConfig({
  // Custom domain, so NO `base` value: internal links stay root-relative.
  // `site` is what canonical and og:url are built from (see Layout.astro);
  // removing it makes those throw at build time, which is intended.
  //
  // Also never set `build.format: 'file'`. The default directory-per-route
  // output is what keeps the legacy WordPress logo path and every page URL
  // resolving exactly as written.
  site: 'https://torchlightlabs.io',

  // dist/sitemap.xml from every page with a canonical link; also fails the
  // build on inconsistent canonical/noindex metadata. See the file header.
  integrations: [sitemap()],

  // Images through astro:assets (including Markdown images in solution
  // pages) get a srcset of widths, so phones don't download 2000px
  // screenshots. The logos are plain <img src> and unaffected.
  image: {
    layout: 'constrained',
  },

  vite: {
    plugins: [tailwindcss()],
  },
});
