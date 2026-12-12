# torchlightlabs.io

Source for [torchlightlabs.io](https://torchlightlabs.io): a static [Astro](https://astro.build)
site styled with Tailwind, deployed to GitHub Pages.

## Develop

Requires Node 22.12+ (`.node-version` pins 24.19.0).

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
npm run preview   # serve dist/ locally
```

## Layout

```text
src/
  config/site.ts    site name, email, tagline: edit here, not in templates
  layouts/          page shell and SEO head
  pages/            one file per route
  assets/           images (optimized at build)
  styles/           Tailwind entry and brand tokens
public/             served as-is
```

`public/wp-content/uploads/2025/02/Torchlight-Main-Logo-1.png` is kept at its old
WordPress path on purpose: email signatures load the logo from that URL. Don't move or
re-optimize it.
