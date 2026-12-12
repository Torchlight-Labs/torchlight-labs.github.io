/**
 * Builds every logo, favicon and share image the site uses from the two
 * Logo.ai exports in brand/source/. Run after changing either source:
 *
 *   node scripts/make-brand.mjs
 *
 * SOURCES (originals, never edited by hand)
 *   brand/source/main-logo.svg   "Torchlight Main Logo Transparent bg.svg"
 *   brand/source/symbol.svg      "Torchlight Logo Symbol Transparent bg.svg"
 *   brand/source/favicon.ico     from Logo.ai's favicon pack (16 + 32 px)
 *
 * WHY THE CLEANUP IS HAND-ROLLED
 * Logo.ai wraps the torch in two nested <svg> elements: one sized in the
 * parent's units, one carrying the torch's own viewBox. Plain svgo rewrites
 * the inner sizing and measurably moves the torch (max channel diff 234/255
 * across ~5% of pixels at 1200px). So the nesting is flattened here into a
 * single equivalent transform first, using the SVG viewBox mapping
 * (xMidYMid meet), and svgo only runs on the flattened result.
 *
 * Every output SVG is rasterized and compared against its source at 1200px.
 * The script throws instead of writing anything that drifts, so the files in
 * src/ are provably the logo Dan has, not an approximation of it.
 *
 * OUTPUTS
 *   src/assets/brand/torchlight-logo.svg           ink #333 on light grounds
 *   src/assets/brand/torchlight-logo-inverted.svg  white ink on dark grounds
 *                                                  (matches the Logo.ai PDF)
 *   src/assets/brand/torchlight-mark.svg           torch only
 *   public/favicon.svg     torch in a square viewBox; browsers rasterize it
 *   public/favicon.ico     Logo.ai's, copied: /favicon.ico is requested
 *                          implicitly by browsers and crawlers
 *   public/favicon-32.png  fallback for browsers without SVG icons
 *   public/favicon-180.png apple-touch-icon; opaque, iOS has no alpha here
 *   public/og.png          1200x630 share image, inverted logo on #333
 *
 * The LABS letters are a mask knockout (transparent, showing whatever is
 * behind the blue box). That is the brand's own construction, visible in the
 * PDF where they read dark on dark, and it is kept as-is.
 */
import fs from 'node:fs';
import sharp from 'sharp';
import { optimize } from 'svgo';

const INK = '#333333';
const INVERTED_INK = '#ffffff';
const COMPARE_WIDTH = 1200;
// Anti-aliasing differences only. A real geometry change produces
// differences in the hundreds across thousands of channels.
const MAX_DIFF_CHANNELS = 0.002; // fraction of all channels allowed to differ by > 24

const read = (p) => fs.readFileSync(p, 'utf8');
const write = (p, data) => {
  fs.writeFileSync(p, data);
  console.log(`${p.padEnd(48)} ${fs.statSync(p).size} bytes`);
};

// ---------------------------------------------------------------- cleanup

const num = (s, name) => {
  const m = s.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? m[1] : undefined;
};

/**
 * Replace the two nested <svg> wrappers around the torch with one <g> whose
 * transform reproduces the same viewport mapping.
 */
function flattenNestedSvg(src) {
  const outerRe = /<svg (x="[^"]*" y="[^"]*" width="[^"]*" height="[^"]*"[^>]*class="image-svg-svg[^"]*"[^>]*)>/;
  const innerRe = /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="([^"]*)">/;
  const outer = src.match(outerRe);
  const inner = src.match(innerRe);
  if (!outer || !inner) throw new Error('Logo.ai nesting not found: has the export format changed?');

  const x = parseFloat(num(' ' + outer[1], 'x'));
  const y = parseFloat(num(' ' + outer[1], 'y'));
  const w = parseFloat(num(' ' + outer[1], 'width'));
  const h = parseFloat(num(' ' + outer[1], 'height'));
  const [vx, vy, vw, vh] = inner[1].trim().split(/[\s,]+/).map(Number);

  // xMidYMid meet: uniform scale, content centred in the spare axis.
  const s = Math.min(w / vw, h / vh);
  const tx = x + (w - vw * s) / 2 - vx * s;
  const ty = y + (h - vh * s) / 2 - vy * s;

  let out = src
    .replace(outerRe, '<g>')
    .replace(innerRe, `<g transform="translate(${tx} ${ty}) scale(${s})">`);
  // The two wrappers close back to back.
  const close = out.indexOf('</svg></svg>');
  if (close < 0) throw new Error('Nested </svg> pair not found');
  out = out.slice(0, close) + '</g></g>' + out.slice(close + '</svg></svg>'.length);
  return out;
}

function clean(src, { ink }) {
  // Flatten first: it locates the wrappers by the class names stripped below.
  let s = flattenNestedSvg(src)
    .replace(/<linearGradient[\s\S]*?<\/linearGradient>/g, '') // 13 unused palette gradients
    .replace(/<rect[^>]*class="image-rect"[^>]*><\/rect>/g, '') // invisible (fill-opacity 0) sizing box
    .replace(/\s(class|filtersec|v-gra|color-interpolation-filters)="[^"]*"/g, '')
    .replace(/\sfill-rule=""/g, '') // empty, invalid
    .replace(/\sstyle="overflow: visible;"/g, '');

  // Mask id is a random UUID per export; give it a stable, readable one.
  const maskId = s.match(/<mask id="([^"]+)"/)?.[1];
  if (maskId) s = s.split(maskId).join('labs-knockout');

  // Root: drop the 2400px export size so the viewBox alone sets the aspect.
  s = s.replace(/<svg ([^>]*?)\swidth="[^"]*" height="[^"]*"/, '<svg $1');

  if (ink !== INK) s = s.split(INK).join(ink);

  return optimize(s, {
    multipass: true,
    plugins: [
      {
        name: 'preset-default',
        params: { overrides: { cleanupIds: false } }, // keep "labs-knockout" readable
      },
    ],
  }).data;
}

// ------------------------------------------------------------- rasterize

function viewBox(svg) {
  return svg.match(/viewBox="([^"]+)"/)[1].trim().split(/[\s,]+/).map(Number);
}

/**
 * Set the ROOT element's pixel size only. Touching width/height on the nested
 * Logo.ai <svg>s would resize the torch inside the reference render itself,
 * which is exactly the distortion this comparison exists to catch.
 */
function sizeRoot(svg, width, height) {
  return svg.replace(/<svg\b[^>]*>/, (tag) =>
    tag
      .replace(/\s(width|height)="[^"]*"/g, '')
      .replace('<svg', `<svg width="${width}" height="${height}"`)
  );
}

/** Render at an exact pixel width, independent of the file's own size attrs. */
async function rasterize(svg, width, background = '#ffffff') {
  const [, , vw, vh] = viewBox(svg);
  const height = Math.round((width * vh) / vw);
  const sized = sizeRoot(svg, width, height);
  return sharp(Buffer.from(sized), { limitInputPixels: false })
    .flatten({ background })
    .raw()
    .toBuffer({ resolveWithObject: true });
}

async function assertSameRender(label, original, cleaned, background) {
  const a = await rasterize(original, COMPARE_WIDTH, background);
  const b = await rasterize(cleaned, COMPARE_WIDTH, background);
  if (a.info.height !== b.info.height) {
    throw new Error(`${label}: aspect changed (${a.info.height} vs ${b.info.height} px tall)`);
  }
  let max = 0;
  let over = 0;
  for (let i = 0; i < a.data.length; i++) {
    const d = Math.abs(a.data[i] - b.data[i]);
    if (d > max) max = d;
    if (d > 24) over++;
  }
  const frac = over / a.data.length;
  const verdict = `${label}: max channel diff ${max}, ${(frac * 100).toFixed(3)}% of channels > 24`;
  if (frac > MAX_DIFF_CHANNELS) throw new Error(`${verdict}: render drifted from source`);
  console.log(`  ✓ ${verdict}`);
}

// ------------------------------------------------------------------- build

fs.mkdirSync('src/assets/brand', { recursive: true });

const mainSrc = read('brand/source/main-logo.svg');
const symbolSrc = read('brand/source/symbol.svg');

const logo = clean(mainSrc, { ink: INK });
const logoInverted = clean(mainSrc, { ink: INVERTED_INK });
const mark = clean(symbolSrc, { ink: INK });

console.log('Verifying cleaned SVGs against Logo.ai sources:');
await assertSameRender('logo', mainSrc, logo, '#ffffff');
await assertSameRender(
  'logo-inverted',
  mainSrc.split(INK).join(INVERTED_INK), // same recolour applied to the source
  logoInverted,
  INK
);
await assertSameRender('mark', symbolSrc, mark, '#ffffff');

write('src/assets/brand/torchlight-logo.svg', logo);
write('src/assets/brand/torchlight-logo-inverted.svg', logoInverted);
write('src/assets/brand/torchlight-mark.svg', mark);

// Favicon: the torch is ~1:3.4, so square the viewBox around it with a
// little air top and bottom. Same proportions as Logo.ai's own favicon pack.
const [mx, my, mw, mh] = viewBox(mark);
const side = mh * 1.04;
const favicon = mark.replace(
  /viewBox="[^"]*"/,
  `viewBox="${+(mx + mw / 2 - side / 2).toFixed(3)} ${+(my + mh / 2 - side / 2).toFixed(3)} ${+side.toFixed(3)} ${+side.toFixed(3)}"`
);
write('public/favicon.svg', favicon);
fs.copyFileSync('brand/source/favicon.ico', 'public/favicon.ico');
console.log(`${'public/favicon.ico'.padEnd(48)} ${fs.statSync('public/favicon.ico').size} bytes (copied)`);

const png = (svg, size) => sharp(Buffer.from(sizeRoot(svg, size, size))).png();

await png(favicon, 32).toFile('public/favicon-32.png');
console.log(`${'public/favicon-32.png'.padEnd(48)} ${fs.statSync('public/favicon-32.png').size} bytes`);

await sharp({ create: { width: 180, height: 180, channels: 4, background: '#ffffff' } })
  .composite([{ input: await png(favicon, 160).toBuffer(), gravity: 'center' }])
  .flatten({ background: '#ffffff' })
  .png()
  .toFile('public/favicon-180.png');
console.log(`${'public/favicon-180.png'.padEnd(48)} ${fs.statSync('public/favicon-180.png').size} bytes (opaque)`);

// Share image: inverted logo on the brand's dark ground, as in the PDF.
// Dark rather than white because link previews sit on white UIs (Slack,
// LinkedIn, iMessage) where a white card disappears.
const OG = { w: 1200, h: 630, logoW: 760 };
const [, , lw, lh] = viewBox(logoInverted);
const ogLogo = await sharp(
  Buffer.from(sizeRoot(logoInverted, OG.logoW, Math.round((OG.logoW * lh) / lw)))
)
  .png()
  .toBuffer();
await sharp({ create: { width: OG.w, height: OG.h, channels: 3, background: INK } })
  .composite([{ input: ogLogo, gravity: 'center' }])
  .png()
  .toFile('public/og.png');
console.log(`${'public/og.png'.padEnd(48)} ${fs.statSync('public/og.png').size} bytes`);
