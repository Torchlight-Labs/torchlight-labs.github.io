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
 *   src/assets/brand/torchlight-logo-horizontal.svg           secondary lockup:
 *   src/assets/brand/torchlight-logo-horizontal-inverted.svg  LABS beside the
 *                          wordmark at x-height, for the site header (below)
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

// ------------------------------------------------- horizontal lockup (B2)
//
// Secondary lockup for tight spaces, currently the site header. LABS moves
// beside the wordmark and scales so its box spans the wordmark's x-height:
// top of the lowercase letters to the baseline. Torch and wordmark are
// untouched. The stacked logo stays primary (hero, og.png, email signature).
//
// Why it exists: the stacked logo's height is set by the torch, not by LABS
// sitting underneath, so in a 52px header LABS renders ~5px tall. Here it is
// ~9px. Dan chose this (B2) on 2026-12-12 over a 96px header with the stacked
// logo (A) and a cap-height LABS box (B1).
//
// Positions are measured from a render of the cleaned stacked logo, not
// typed in, so they follow the source if it ever changes.

const MEASURE_K = 10; // px per viewBox unit

async function pixelMap(svg) {
  const [vx, vy, vw, vh] = viewBox(svg);
  const W = Math.round(vw * MEASURE_K);
  const H = Math.round(vh * MEASURE_K);
  const { data } = await sharp(Buffer.from(sizeRoot(svg, W, H)), { limitInputPixels: false })
    .flatten({ background: '#ffffff' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const at = (x, y) => data.subarray((y * W + x) * 3, (y * W + x) * 3 + 3);
  const ink = (x, y) => { const [r, g, b] = at(x, y); return r < 120 && g < 120 && b < 120; };
  const blue = (x, y) => { const [r, , b] = at(x, y); return b > 150 && r < 80; };
  const ux = (px) => vx + (px * vw) / W;
  const uy = (py) => vy + (py * vh) / H;
  return { W, H, ink, blue, ux, uy };
}

async function measure(svg) {
  const { W, H, ink, blue, ux, uy } = await pixelMap(svg);
  const any = (x, y) => ink(x, y) || blue(x, y);
  const colHas = (x, test, y0 = 0, y1 = H) => { for (let y = y0; y < y1; y++) if (test(x, y)) return true; return false; };

  // Columns: torch, a clear gap, then the wordmark (LABS sits inside its span).
  let x = 0;
  while (!colHas(x, any)) x++;
  while (colHas(x, any)) x++;
  const torchRightPx = x - 1;
  while (!colHas(x, any)) x++;
  const wordLeftPx = x;
  let wordRightPx = W - 1;
  while (!colHas(wordRightPx, ink)) wordRightPx--;

  // Stacked LABS box: the blue pixels right of the torch.
  let labs = [W, H, -1, -1];
  for (let y = 0; y < H; y++) for (let x = wordLeftPx; x < W; x++) if (blue(x, y)) {
    labs = [Math.min(labs[0], x), Math.min(labs[1], y), Math.max(labs[2], x), Math.max(labs[3], y)];
  }

  // x-height and baseline from the wordmark's row profile, above LABS. The
  // lowercase bodies all start on one row (largest rise in ink count) and
  // end on one row (largest fall; only the g's descender continues).
  const rows = [];
  for (let y = 0; y < labs[1]; y++) {
    let n = 0;
    for (let x = wordLeftPx; x <= wordRightPx; x++) if (ink(x, y)) n++;
    rows.push(n);
  }
  let rise = [0, 0], fall = [0, 0];
  for (let y = 1; y < rows.length; y++) {
    const d = rows[y] - rows[y - 1];
    if (d > rise[0]) rise = [d, y];
    if (-d > fall[0]) fall = [-d, y];
  }

  return {
    torchRight: ux(torchRightPx + 1),
    wordLeft: ux(wordLeftPx),
    wordRight: ux(wordRightPx + 1),
    xTop: uy(rise[1]),
    baseline: uy(fall[1]),
    labs: { left: ux(labs[0]), top: uy(labs[1]), right: ux(labs[2] + 1), bottom: uy(labs[3] + 1) },
  };
}

const LABS_TAG = /<g\b[^>]*mask="url\(#labs-knockout\)"[^>]*>/;

function horizontal(svg, M) {
  const box = svg.match(new RegExp(LABS_TAG.source + String.raw`\s*<path d="M0 0h([\d.]+)v([\d.]+)H0z"`));
  if (!box) throw new Error('LABS group not found in cleaned logo');
  const [bw, bh] = [parseFloat(box[1]), parseFloat(box[2])];
  const k = (M.baseline - M.xTop) / bh;
  const x0 = M.wordRight + (M.wordLeft - M.torchRight); // same air as torch → wordmark
  const [vx, vy, vw, vh] = viewBox(svg);
  const rightMargin = vx + vw - M.wordRight; // the stacked logo's own right margin
  const width = x0 + bw * k + rightMargin - vx;
  const r = (n, d = 3) => +n.toFixed(d);
  return {
    x0, k,
    svg: svg
      .replace(LABS_TAG, (tag) =>
        tag.replace(/\stransform="[^"]*"/, ` transform="translate(${r(x0)} ${r(M.xTop)}) scale(${r(k, 5)})"`)
      )
      .replace(/viewBox="[^"]*"/, `viewBox="${vx} ${vy} ${r(width)} ${vh}"`),
  };
}

/**
 * Torch and wordmark must render exactly as in the stacked logo, and the old
 * LABS position must be empty. Compared in the stacked logo's own viewBox,
 * which crops away the relocated LABS.
 */
async function assertHorizontalKeepsLogo(label, stacked, horiz, M, background) {
  const cropped = horiz.replace(/viewBox="[^"]*"/, `viewBox="${viewBox(stacked).join(' ')}"`);
  const a = await rasterize(stacked, COMPARE_WIDTH, background);
  const b = await rasterize(cropped, COMPARE_WIDTH, background);
  const [vx, vy, vw, vh] = viewBox(stacked);
  const px = (u, o, span, n) => ((u - o) * n) / span;
  const pad = 0.5; // viewBox units around the old LABS box
  const L = px(M.labs.left - pad, vx, vw, a.info.width), R = px(M.labs.right + pad, vx, vw, a.info.width);
  const T = px(M.labs.top - pad, vy, vh, a.info.height), B = px(M.labs.bottom + pad, vy, vh, a.info.height);
  const bg = (await sharp({ create: { width: 1, height: 1, channels: 3, background } }).raw().toBuffer());
  let over = 0;
  for (let y = 0; y < a.info.height; y++) for (let x = 0; x < a.info.width; x++) {
    const i = (y * a.info.width + x) * 3;
    const inOldLabs = x >= L && x <= R && y >= T && y <= B;
    for (let c = 0; c < 3; c++) {
      const want = inOldLabs ? bg[c] : a.data[i + c];
      if (Math.abs(b.data[i + c] - want) > 24) over++;
    }
  }
  const frac = over / a.data.length;
  const verdict = `${label}: torch + wordmark unchanged, old LABS spot empty (${(frac * 100).toFixed(3)}% of channels > 24)`;
  if (frac > MAX_DIFF_CHANNELS) throw new Error(`${verdict}: horizontal lockup altered the logo`);
  console.log(`  ✓ ${verdict}`);
}

const M = await measure(logo);
const H1 = horizontal(logo, M);
const H1inv = horizontal(logoInverted, M);

console.log('Horizontal lockup:');
console.log(`  measured: torch→wordmark gap ${(M.wordLeft - M.torchRight).toFixed(2)}, x-height top ${M.xTop.toFixed(2)}, baseline ${M.baseline.toFixed(2)}, LABS scale ×${H1.k.toFixed(3)}`);
await assertHorizontalKeepsLogo('logo-horizontal', logo, H1.svg, M, '#ffffff');
await assertHorizontalKeepsLogo('logo-horizontal-inverted', logoInverted, H1inv.svg, M, INK);

// And LABS landed where intended: box from x-height to baseline, one gap
// to the right of the wordmark. Measured on the output, not trusted.
{
  const got = (await measure(H1.svg)).labs;
  const want = { left: H1.x0, top: M.xTop, bottom: M.baseline };
  for (const k of ['left', 'top', 'bottom']) {
    if (Math.abs(got[k] - want[k]) > 0.25) {
      throw new Error(`logo-horizontal: LABS ${k} at ${got[k].toFixed(2)}, expected ${want[k].toFixed(2)}`);
    }
  }
  console.log(`  ✓ LABS box spans ${got.top.toFixed(2)}→${got.bottom.toFixed(2)} (x-height→baseline), starts ${got.left.toFixed(2)}`);
}

write('src/assets/brand/torchlight-logo-horizontal.svg', H1.svg);
write('src/assets/brand/torchlight-logo-horizontal-inverted.svg', H1inv.svg);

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
