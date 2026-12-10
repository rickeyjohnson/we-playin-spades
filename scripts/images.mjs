// Draws the brand images into public/ (or the folder given): the share card (the link preview
// when someone texts the site's address) and the app icons, all the stacked logo over the app
// icon's spade. The browser-tab icon (favicon.ico, icon.svg) stays the plain spade: text can't
// be read at tab size. Run: npm run images
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = process.argv[2] ?? `${root}public`;
const font = (pkg, file) => // inlined: a page set from a string can't load local files
  `data:font/woff2;base64,${readFileSync(`${root}node_modules/@fontsource/${pkg}/files/${file}`).toString('base64')}`;
const SPADE = 'M256 84C208 150 116 204 116 286c0 56 46 92 96 84 19-3 33-12 40-21-4 38-18 58-46 74h100c-28-16-42-36-46-74 7 9 21 18 40 21 50 8 96-28 96-84 0-82-92-136-140-202z'; // public/icon.svg

const page = (css) => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Anton; src: url(${font('anton', 'anton-latin-400-normal.woff2')}); }
* { margin: 0; box-sizing: border-box; }
body { overflow: hidden; color: #fff; }
svg { position: absolute; fill: #fff; }
h1 { position: absolute; display: flex; flex-direction: column; align-items: flex-start; font-family: Anton; font-weight: 400; line-height: 1; text-transform: uppercase; }
h1 span { display: block; }
.w2 { background: #ee3b2b; letter-spacing: .01em; }  /* --red */
.w3 { background: #336dff; letter-spacing: .02em; }  /* --blue */
.w1 { letter-spacing: .04em; }
${css}
</style>
<svg viewBox="116 84 280 300"><path d="${SPADE}"/></svg>
<h1><span class="w1">We</span><span class="w2">Playnin'</span><span class="w3">Spades</span></h1>`;

const glow = (x) => `background: radial-gradient(120% 140% at ${x} 45%, #1c1c24 0%, #121217 45%, #050507 100%);`;

// Share card, 1200×630: logo on the left, the spade large on the right.
const CARD = page(`
body { width: 1200px; height: 630px; ${glow('78%')} }
svg { width: 720px; height: 720px; right: -150px; top: -40px; opacity: .13; }
h1 { left: 84px; top: 0; bottom: 0; justify-content: center; }
.w1 { font-size: 92px; }
.w2, .w3 { font-size: 140px; padding: 10px 26px 4px; margin-left: -6px; }
.w2 { margin-top: 14px; margin-bottom: 14px; }`);

// App icon, drawn at 512 and scaled: the same logo, the spade behind it on the right.
// A maskable icon is cut to a circle on Android, so its logo shrinks to fit inside one.
const ICON = page(`
body { width: 512px; height: 512px; ${glow('70%')} }
svg { width: 560px; height: 560px; right: -190px; top: -14px; opacity: .14; }
h1 { left: 50%; top: 50%; transform: translate(-50%, -50%) scale(var(--k, 1)); }
.w1 { font-size: 72px; }
.w2, .w3 { font-size: 112px; padding: 8px 18px 3px; margin-left: -4px; }
.w2 { margin-top: 10px; margin-bottom: 10px; }`);

const IMAGES = [ // [file, html, design size, output width, maskable]
  ['og-image.png', CARD, [1200, 630], 1200],
  ['pwa-64x64.png', ICON, [512, 512], 64],
  ['pwa-192x192.png', ICON, [512, 512], 192],
  ['pwa-512x512.png', ICON, [512, 512], 512],
  ['apple-touch-icon-180x180.png', ICON, [512, 512], 180],
  ['maskable-icon-512x512.png', ICON, [512, 512], 512, true],
];

const browser = await chromium.launch();
for (const [file, html, [width, height], size, maskable] of IMAGES) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: size / width });
  const p = await ctx.newPage();
  await p.setContent(html);
  const ok = await p.evaluate(async (maskable) => {
    await document.fonts.ready;
    if (maskable) { // fit the logo's box inside the safe circle: 40% of the width, from the center
      const r = document.querySelector('h1').getBoundingClientRect();
      document.body.style.setProperty('--k', String(0.4 * innerWidth / Math.hypot(r.width / 2, r.height / 2)));
    }
    return document.fonts.check('112px Anton');
  }, !!maskable);
  if (!ok) throw new Error('the Anton font did not load');
  await p.screenshot({ path: `${out}/${file}` });
  await ctx.close();
  console.log(`wrote ${file}`);
}
await browser.close();
