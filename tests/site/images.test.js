// @vitest-environment node
// The share card (the link preview when someone texts the site's address) and the app icons.
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const meta = (attr, name) => html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`))?.[1];

it('index.html has the share card tags, with an absolute image address', () => {
  expect(meta('property', 'og:title')).toBe("WE PLAYNIN' SPADES");
  expect(meta('property', 'og:image')).toBe('https://rickeyjohnson.github.io/we-playnin-spades/og-image.png');
  expect(meta('property', 'og:image:width')).toBe('1200');
  expect(meta('property', 'og:image:height')).toBe('630');
  expect(meta('name', 'twitter:card')).toBe('summary_large_image');
});
it.each([ // the files the page and the app manifest point to, at the sizes they claim
  ['og-image.png', 1200, 630],
  ['pwa-64x64.png', 64, 64], ['pwa-192x192.png', 192, 192], ['pwa-512x512.png', 512, 512],
  ['apple-touch-icon-180x180.png', 180, 180], ['maskable-icon-512x512.png', 512, 512],
])('%s is a %i×%i PNG', (file, w, h) => {
  const png = readFileSync(new URL(`../../public/${file}`, import.meta.url));
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([w, h]);
});
