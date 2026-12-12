// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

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

  vite: {
    plugins: [tailwindcss()],
  },
});
