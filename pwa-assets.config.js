import { defineConfig, minimal2023Preset as preset } from '@vite-pwa/assets-generator/config';

// The minimal-2023 preset, but the icon is already a full black square: no see-through
// border on the plain icons, and maskable/apple padding is the icon's own black, not white.
const black = { background: '#0b0b0e', fit: 'contain' };
export default defineConfig({
  preset: {
    ...preset,
    transparent: { ...preset.transparent, padding: 0 },
    maskable: { ...preset.maskable, resizeOptions: black },
    apple: { ...preset.apple, resizeOptions: black },
  },
  images: ['public/icon.svg'],
});
