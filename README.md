# WE PLAYNIN' SPADES

A phone scorekeeper for Spades, built on *The Constitution of Spades* (the house rulebook, readable in the app).

**Play it:** https://rickeyjohnson.github.io/we-playnin-spades/

Open it on your phone and use "Add to Home Screen". After the first visit it works offline, and games are saved on the phone.

## What it does

- Team bids by default, or each player's bid
- Nil, blind nil, double nil, bags, sets, Boston, and penalties per the rulebook
- Tap any hand to see how its points add up: bid made or set, nils, bags, bag penalty, renege
- Mark a renege on any saved hand from the ⚑ sheet, for tables that tally later
- End a game early (it doesn't count), with a way to take it back
- Undo the last hand, edit any past hand, rematch with the same teams
- Two quick tips the first time you play on a phone
- Keeps the screen awake during a game

## Run it locally

```bash
npm install
npm run dev
```

## Tests

```bash
npm test            # unit tests (Vitest)
npm run e2e         # browser tests (Playwright)
npm run e2e:pwa     # offline test against a production build
```

## Deploy

Every push to `main` builds the app and publishes it to GitHub Pages (`.github/workflows/pages.yml`).

The link preview (share card, `public/og-image.png`) and the app icons (`public/pwa-*.png`, `apple-touch-icon-180x180.png`, `maskable-icon-512x512.png`) are drawn by `scripts/images.mjs`. After changing the logo, redraw them with `npm run images`. The browser-tab icon (`favicon.ico`, `icon.svg`) stays the plain spade.
