# WE PLAYNIN' SPADES

A phone scorekeeper for Spades, built on *The Constitution of Spades* (the house rulebook, readable in the app).

**Play it:** https://rickeyjohnson.github.io/we-playnin-spades/

Open it on your phone and use "Add to Home Screen". After the first visit it works offline, and games are saved on the phone.

## What it does

- Team bids by default, or each player's bid
- Nil, blind nil, double nil, bags, sets, Boston, and penalties per the rulebook
- Undo the last hand, edit any past hand, rematch with the same teams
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
