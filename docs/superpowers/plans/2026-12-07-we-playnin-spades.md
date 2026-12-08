# WE PLAYNIN' SPADES Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the phone-first, offline Spades scorekeeper website described in the spec, scoring every rule of the table's rulebook.

**Architecture:** A pure scoring engine (`src/engine/`) computes everything by replaying a game's event list. A small store (`src/store/`) holds pure state transitions plus `localStorage` persistence. The UI (`src/ui/`) is plain-JS screens that render HTML strings from state, with one delegated click handler routing `data-action` attributes. Vite builds it, and vite-plugin-pwa makes it installable and offline.

**Tech Stack:** Node ≥ 20, Vite, plain JavaScript ES modules (`"type": "module"`), vite-plugin-pwa, @fontsource/anton, @fontsource/barlow-condensed, marked, Vitest + jsdom, Playwright (Chromium).

**Spec:** `docs/superpowers/specs/2026-12-07-we-playnin-spades-design.md` (clause numbers like "7.4.5" refer to the rulebook it cites). **Visual spec:** `docs/design/mockups/rules-flow.html` and `docs/design/mockups/name-home.html` (copied in Task 1). Port their CSS and markup.

## Global Constraints

- App name, exact everywhere: `WE PLAYNIN' SPADES`. Home tagline: `Keep score. Settle arguments.`
- Targets `[200, 250, 300, 400, 500]`, default `500`.
- Seats 0–3 run clockwise (top, right, bottom, left on the setup table). Team 0 = seats 0 and 2 = red `#e1251b`. Team 1 = seats 1 and 3 = blue `#1b4fd8`.
- Tokens: page `#f3f3f5`, ink/header `#0b0b0e`, text `#50505c`/`#70707c`/`#8a8a96`, card `#fff` radius 12 with shadow `0 1px 0 rgba(0,0,0,.05),0 4px 14px rgba(0,0,0,.06)`. Fonts: Anton (numbers, headings, buttons) and Barlow Condensed 500/600/700.
- No network at runtime: fonts come from `@fontsource`, never a CDN.
- All state lives in `localStorage` under key `wps:v1` and is written after every change.
- Layout is phone-first: one column, `max-width: 430px`, centered. Tap targets at least 44 px.
- User text (names) always goes through `esc()` before entering HTML.
- Negative numbers display with U+2212 (`−`), positives with `+`.
- Plain JavaScript, no UI framework.

## Shared data shapes

Every task uses these names. Task 4 produces `Derived`.

```js
// Setup: what the Setup screen produces
{ seats: [s0, s1, s2, s3], teamNames: [t0, t1], target: 500, firstDealer: 0..3 }
// Game: stored in AppData.games
{ version: 1, id, createdAt, ...Setup, bidMode: 'team' | 'individual', events: Event[], draft: Draft | null }
// TeamBid
{ mode: 'team', amount: 4..13 | null /* null only for double nil */, blind: bool, nils: [{ seat, blind }] }
{ mode: 'individual', players: [{ seat, amount /* 0 when nil */, blind, nil }] }   // both partners, any order
// Draft: the hand in play. tricks/nilResults exist only when restored by Undo
{ number, dealer, bids: [TeamBid, TeamBid] | null /* hand 1 */, renege: [bool, bool], tricks?, nilResults? }
// Events
{ type: 'hand', number, dealer, bids, tricks: [t0, t1], nilResults: { [seat]: 'made' | 'broken' }, renege: [bool, bool] }
{ type: 'tableTalk' | 'falseRenege', team: 0 | 1, afterHand }
// AppData: the value stored at 'wps:v1'
{ games: Game[], activeId: string | null }
// Derived = replay(game)
{ totals: [n, n], bags: [n, n], warned: [bool, bool],
  rows: [{ kind: 'hand', number, deltas: [n, n], totals: [n, n], result } |
         { kind: 'penalty', type, team, delta, warning: bool, totals: [n, n] }],
  lastHand, nextHand, nextDealer,
  status: 'active' | 'over', winner: 0 | 1 | null, endedBy: 'target' | 'boston' | null, tied: bool,
  stats: { hands, sets: [n, n], bestHand: { team, points, number } | null } }
```

## Review Focus

1. **Reload in the middle of a hand** (bids locked, tricks not entered) → the app reopens on the Scoreboard with the locked bids and "Enter tricks". Test in Task 10.
2. **Corrupt or missing saved data** (bad JSON under `wps:v1`) → the app starts fresh instead of crashing, and keeps the raw text under `wps:corrupt`. Test in Task 5.
3. **The hand that ended the game was entered wrong** → "Undo last hand" on the Game over screen reopens the game on that hand's Tricks screen. Tests in Tasks 5 and 12.
4. **Double-tap on Save** → the hand is recorded once. Test in Task 5.
5. **Long or HTML-looking names** (`<b>Jay</b>`, 20 characters) → shown as literal text, inputs capped at 12 characters, no horizontal scroll. Test in Task 7.

## File map

| Path | Responsibility |
|---|---|
| `src/engine/rules.js` | Target-derived values, dealer rotation, bidding order, seat ↔ team |
| `src/engine/bids.js` | Normalize, validate and range-limit bids |
| `src/engine/scoring.js` | `scoreHand`: one hand, spec §9.3 |
| `src/engine/game.js` | `replay`, `checkEnd`: totals, bags, penalties, end of game, stats |
| `src/store/storage.js` | Load/save `AppData` |
| `src/store/actions.js` | Pure game transitions (start, lock, save, undo, redeal, penalty, edit, rematch) |
| `src/ui/app.js` | Mount, ui state, router, delegated events, commit and save |
| `src/ui/components.js` | `esc`, `header`, `stepper`, `toast`, `sheet` |
| `src/ui/format.js` | Names, labels, breakdown lines, toast text |
| `src/ui/wakelock.js` | Keep the screen on |
| `src/ui/screens/*.js` | `home`, `setup`, `scoreboard`, `tricks`, `bids`, `penalties`, `gameover`, `rulebook` |
| `src/styles/tokens.css`, `src/styles/components.css` | Theme, ported from the mockups |
| `src/main.js`, `index.html` | Boot |
| `src/rulebook.md` | The table's rulebook (copied) |
| `tests/helpers.js` | `team`, `ind`, `p`, `nil` bid builders |
| `tests/engine/*.test.js`, `tests/store/*.test.js`, `tests/ui/*.test.js` | Vitest |
| `tests/e2e/*.spec.js`, `tests/e2e/helpers.js` | Playwright |

---

### Task 1: Scaffold + rules helpers

**Files:**
- Create: `package.json`, `vite.config.js`, `.gitignore`, `src/engine/rules.js`, `tests/engine/rules.test.js`
- Copy: `.superpowers/brainstorm/16180-1796693134/content/rules-flow.html` and `name-home.html` → `docs/design/mockups/`

**Interfaces:**
- Produces: `TARGETS`, `DEFAULT_TARGET`, `targetSettings(target) → { nil, blindNil, bagLimit, bagPenalty }`, `dealerFor(handNumber, firstDealer) → seat`, `biddingOrder(dealer) → seat[4]`, `teamOfSeat(seat) → 0|1`, `seatsOfTeam(team) → [seat, seat]`

- [ ] **Step 1: Scaffold.** In `~/Documents/spades-scorekeeper`: `git init`, then `npm init -y` and set `"type": "module"`, then `npm i @fontsource/anton @fontsource/barlow-condensed marked` and `npm i -D vite vitest jsdom @playwright/test vite-plugin-pwa @vite-pwa/assets-generator`. Scripts: `dev: vite`, `build: vite build`, `preview: vite preview`, `test: vitest run`, `e2e: playwright test`. `vite.config.js` sets `test: { environment: 'jsdom', globals: true, include: ['tests/**/*.test.js'] }` (test code blocks in this plan omit `vitest` and `@playwright/test` imports). `.gitignore`: `node_modules dist .superpowers/ test-results playwright-report`. Copy the two mockups.
- [ ] **Step 2: Write the failing test**

```js
import { describe, it, expect } from 'vitest';
import { TARGETS, DEFAULT_TARGET, targetSettings, dealerFor, biddingOrder, teamOfSeat, seatsOfTeam } from '../../src/engine/rules.js';

describe('rules', () => {
  it.each([[200, 50, 100, 4, -40], [250, 50, 100, 5, -50], [300, 50, 100, 6, -60], [400, 100, 200, 8, -80], [500, 100, 200, 10, -100]])
  ('target %i', (t, nil, blindNil, bagLimit, bagPenalty) => expect(targetSettings(t)).toEqual({ nil, blindNil, bagLimit, bagPenalty }));
  it('targets', () => { expect(TARGETS).toEqual([200, 250, 300, 400, 500]); expect(DEFAULT_TARGET).toBe(500); });
  it('deal passes clockwise', () => { expect(dealerFor(1, 1)).toBe(1); expect(dealerFor(6, 1)).toBe(2); expect(dealerFor(7, 1)).toBe(3); });
  it('dealer bids first', () => expect(biddingOrder(2)).toEqual([2, 3, 0, 1]));
  it('teams', () => { expect([0, 1, 2, 3].map(teamOfSeat)).toEqual([0, 1, 0, 1]); expect(seatsOfTeam(1)).toEqual([1, 3]); });
});
```

- [ ] **Step 3: Run `npx vitest run tests/engine/rules.test.js`.** Expected: FAIL (module not found).
- [ ] **Step 4: Implement `src/engine/rules.js`.** Nil is 50 below target 400 and 100 at or above it. `bagLimit = target / 50`, `bagPenalty = −10 × bagLimit`. `dealerFor = (firstDealer + n − 1) mod 4`.
- [ ] **Step 5: Run the test.** Expected: PASS.
- [ ] **Step 6: Commit** (including the spec, plan and mockups): `git add -A && git commit -m "chore: scaffold project; feat: rules helpers"`

### Task 2: Bids: normalize, validate, ranges

**Files:** Create `src/engine/bids.js`, `tests/helpers.js`, `tests/engine/bids.test.js`

**Interfaces:**
- Consumes: `teamOfSeat`, `seatsOfTeam` (Task 1)
- Produces:
  - `normalizeBid(teamBid) → { B, Bb, Br, nils: [{ seat, blind }], doubleNil }`
  - `validateBid(teamBid) → { ok, error }`
  - `playerRange(teamBid, seat, order) → { min, max }`
  - test helpers `team(amount, {blind, nils})`, `ind(...players)`, `p(seat, amount, {blind, nil})`, `nil(seat, blind = false)`

- [ ] **Step 1: Write `tests/helpers.js`**

```js
export const nil = (seat, blind = false) => ({ seat, blind });
export const team = (amount, o = {}) => ({ mode: 'team', amount, blind: !!o.blind, nils: o.nils ?? [] });
export const p = (seat, amount, o = {}) => ({ seat, amount: o.nil ? 0 : amount, blind: !!o.blind, nil: !!o.nil });
export const ind = (...players) => ({ mode: 'individual', players });
```

- [ ] **Step 2: Write the failing tests**

```js
import { normalizeBid, validateBid, playerRange } from '../../src/engine/bids.js';
import { team, ind, p, nil } from '../helpers.js';
const BOARD = 'Board: a team must bid at least 4', OVER = "A team can't bid more than 13", NILP = "The nil bidder's partner must bid at least 4";

it('normalizes', () => {
  expect(normalizeBid(team(7))).toEqual({ B: 7, Bb: 0, Br: 7, nils: [], doubleNil: false });
  expect(normalizeBid(team(6, { blind: true }))).toMatchObject({ B: 6, Bb: 6, Br: 0 });
  expect(normalizeBid(team(null, { nils: [nil(1), nil(3, true)] }))).toMatchObject({ B: 0, doubleNil: true });
  expect(normalizeBid(ind(p(0, 3, { blind: true }), p(2, 2)))).toMatchObject({ B: 5, Bb: 3, Br: 2 });
  expect(normalizeBid(ind(p(1, 6), p(3, 0, { nil: true })))).toMatchObject({ B: 6, nils: [{ seat: 3, blind: false }] });
});
it.each([
  [team(3), BOARD], [team(4), null], [team(13), null], [team(14), OVER],
  [team(3, { nils: [nil(3)] }), NILP], [team(null, { nils: [nil(1), nil(3)] }), null],
  [ind(p(0, 2), p(2, 1)), BOARD], [ind(p(0, 2), p(2, 2)), null], [ind(p(0, 7), p(2, 7)), OVER],
  [ind(p(1, 3), p(3, 0, { nil: true })), NILP], [ind(p(1, 0, { nil: true }), p(3, 0, { nil: true })), null],
])('validates %#', (bid, error) => expect(validateBid(bid)).toEqual({ ok: error === null, error }));
it('ranges follow bidding order and Board', () => {
  const order = [2, 3, 0, 1];
  expect(playerRange(ind(p(0, 3), p(2, 2)), 2, order)).toEqual({ min: 1, max: 13 });
  expect(playerRange(ind(p(0, 3), p(2, 2)), 0, order)).toEqual({ min: 2, max: 11 });
  expect(playerRange(ind(p(1, 5), p(3, 0, { nil: true })), 1, order)).toEqual({ min: 4, max: 13 });
});
```

- [ ] **Step 3: Run `npx vitest run tests/engine/bids.test.js`.** Expected: FAIL.
- [ ] **Step 4: Implement `src/engine/bids.js`.** Validation order: over 13, then nil partner, then Board. Ranges in individual mode:
  - partner bid nil → `{4, 13}`
  - this seat bids second for its team (per `order`) → `{max(1, 4 − first), 13 − first}`
  - otherwise → `{1, 13}`
- [ ] **Step 5: Run the test.** Expected: PASS.
- [ ] **Step 6: Commit** `feat(engine): bid normalization and validation`

### Task 3: Score one hand

**Files:** Create `src/engine/scoring.js`, `tests/engine/scoring.test.js`

**Interfaces:**
- Consumes: `targetSettings` (Task 1), `normalizeBid` (Task 2)
- Produces: `scoreHand(hand, ctx) → { teams: [TeamResult, TeamResult], boston: { team, blocked } | null }`
  - `hand = { number, bids, tricks, nilResults, renege }`, `ctx = { target, bagsBefore: [n, n] }`
  - `TeamResult = { points, bagsAfter, lines }`, where `points` is the sum of `lines[].points`
  - Lines, in this order:
    - `{kind:'hand1', tricks, points}`
    - `{kind:'renege', points:0}`
    - `{kind:'boston', points:130}`
    - `{kind:'ten', blind, points}` (200, or 400 when every non-nil bid is blind)
    - `{kind:'blind', amount, made, points}` (±20 × amount)
    - `{kind:'bid', amount, made, points}` (±10 × amount)
    - `{kind:'nil', seat, blind, made, points}`
    - `{kind:'bags', count, points}` (only when count > 0)
    - `{kind:'bagPenalty', points}`

- [ ] **Step 1: Write the failing tests** (spec §9.6 row numbers in the names)

```js
import { scoreHand } from '../../src/engine/scoring.js';
import { team, ind, p, nil } from '../helpers.js';
const s = (bids, tricks, o = {}) => scoreHand(
  { number: o.number ?? 2, bids, tricks, nilResults: o.nilResults ?? {}, renege: o.renege ?? [false, false] },
  { target: o.target ?? 500, bagsBefore: o.bagsBefore ?? [0, 0] });
const F = team(4); // filler for the side not under test
const K = { 3: 'made' }, KB = { 3: 'broken' };

it.each([ // [name, bids, tricks, opts, team, points, bagsAfter]
  ['#3 made + bags', [team(7), F], [9, 4], {}, 0, 72, 2],
  ['#4 set', [team(7), F], [5, 8], {}, 0, -70, 0],
  ['#5 board', [team(4), F], [4, 9], {}, 0, 40, 0],
  ['#6 ten exact', [team(10), F], [10, 3], {}, 0, 200, 0],
  ['#6 ten over', [team(10), F], [11, 2], {}, 0, 101, 1],
  ['#7 blind exact', [team(6, { blind: true }), F], [6, 7], {}, 0, 120, 0],
  ['#7 blind over', [team(6, { blind: true }), F], [7, 6], {}, 0, -120, 0],
  ['#7 blind under', [team(6, { blind: true }), F], [5, 8], {}, 0, -120, 0],
  ['#8 blind ten', [team(10, { blind: true }), F], [10, 3], {}, 0, 400, 0],
  ['#9 one blind exact', [ind(p(0, 3, { blind: true }), p(2, 2)), F], [5, 8], {}, 0, 80, 0],
  ['#9 one blind over', [ind(p(0, 3, { blind: true }), p(2, 2)), F], [6, 7], {}, 0, -39, 1],
  ['#9 one blind under', [ind(p(0, 3, { blind: true }), p(2, 2)), F], [4, 9], {}, 0, -80, 0],
  ['#10 one blind ten', [ind(p(0, 4, { blind: true }), p(2, 6)), F], [10, 3], {}, 0, 200, 0],
  ['#11 nil made', [F, team(6, { nils: [nil(3)] })], [7, 6], { nilResults: K }, 1, 160, 0],
  ['#12 nil broken', [F, team(6, { nils: [nil(3)] })], [6, 7], { nilResults: KB }, 1, -39, 1],
  ['#13 nil + ten', [F, team(10, { nils: [nil(3)] })], [3, 10], { nilResults: K }, 1, 300, 0],
  ['#14 blind nil', [F, team(5, { nils: [nil(3, true)] })], [8, 5], { nilResults: K }, 1, 250, 0],
  ['#15 double nil, tricks not bags', [F, team(null, { nils: [nil(1), nil(3)] })], [11, 2], { nilResults: { 1: 'broken', 3: 'made' } }, 1, 0, 0],
  ['#17 bag penalty', [F, team(4)], [4, 9], { bagsBefore: [0, 7] }, 1, -55, 2],
  ['#18 low target', [team(4), F], [12, 1], { target: 200, bagsBefore: [3, 0] }, 0, 8, 7],
  ['#18 penalty next hand', [team(4), F], [4, 9], { target: 200, bagsBefore: [7, 0] }, 0, 0, 3],
  ['#19 renege scores 0', [team(5), F], [8, 5], { renege: [true, false] }, 0, 0, 0],
  ['#19 other side normal', [team(5), F], [8, 5], { renege: [true, false] }, 1, 41, 1],
  ['#20 target 300 nil', [F, team(4, { nils: [nil(3)] })], [8, 5], { target: 300, nilResults: KB }, 1, -9, 1],
  ['hand-1 renege scores 0 (spec §12)', null, [7, 6], { number: 1, renege: [true, false] }, 0, 0, 0],
])('%s', (_, bids, tricks, o, t, points, bagsAfter) => {
  expect(s(bids, tricks, o).teams[t]).toMatchObject({ points, bagsAfter });
});
it('#1 hand 1', () => {
  const r = s(null, [7, 6], { number: 1 });
  expect(r.teams.map(x => [x.points, x.bagsAfter])).toEqual([[70, 0], [60, 0]]);
});
it('#2 hand-1 Boston', () => expect(s(null, [13, 0], { number: 1 }).boston).toEqual({ team: 0, blocked: false }));
it('#15/#16 double nil blocks Boston', () => {
  const r = s([team(6), team(null, { nils: [nil(1), nil(3)] })], [13, 0], { nilResults: { 1: 'made', 3: 'made' } });
  expect(r.boston).toEqual({ team: 0, blocked: true });
  expect(r.teams.map(x => [x.points, x.bagsAfter])).toEqual([[130, 0], [200, 0]]);
});
it('single opposing nil or own nil does not block Boston', () => {
  expect(s([team(6), team(4, { nils: [nil(3)] })], [13, 0], { nilResults: K }).boston).toEqual({ team: 0, blocked: false });
  expect(s([F, team(5, { nils: [nil(3)] })], [0, 13], { nilResults: K }).boston).toEqual({ team: 1, blocked: false });
});
it('reneging team cannot Boston', () => expect(s([team(5), F], [13, 0], { renege: [true, false] }).boston).toBeNull());
it('lines', () => expect(s([F, team(6, { nils: [nil(3)] })], [6, 7], { nilResults: KB }).teams[1].lines).toEqual([
  { kind: 'bid', amount: 6, made: true, points: 60 },
  { kind: 'nil', seat: 3, blind: false, made: false, points: -100 },
  { kind: 'bags', count: 1, points: 1 },
]));
```

- [ ] **Step 2: Run `npx vitest run tests/engine/scoring.test.js`.** Expected: FAIL.
- [ ] **Step 3: Implement `scoreHand` as spec §9.3 steps 0–6, in that order.** An unblocked Boston still scores the hand normally and only sets `boston`. A blocked Boston gives the Boston team the single `boston` line, and the other team's nils score as usual. The bid step, with `T` as team tricks, works like this:

```
if B === 0: no bid lines, no bags                                    // double nil (or nothing to score)
else if Bb === 0:  T===10 && B===10 → ten 200 | T>=B → bid +10B, bags T−B | bid −10B
else if Br === 0:  T===B → (B===10 ? ten 400 : blind +20B) | blind −20B, no bags
else (mixed):      T===B → (B===10 ? ten 200 : blind +20Bb, bid +10Br)
                   T>B   → blind −20Bb, bid +10Br, bags T−B
                   T<B   → blind −20Bb, bid −10Br
```

  The bag penalty applies when `bagsBefore + added ≥ bagLimit`, at most once per hand.
- [ ] **Step 4: Run the test.** Expected: PASS (all rows).
- [ ] **Step 5: Commit** `feat(engine): score a hand per rulebook §7`

### Task 4: Replay a game

**Files:** Create `src/engine/game.js`, `tests/engine/game.test.js`

**Interfaces:**
- Consumes: `scoreHand` (Task 3), `dealerFor`, `targetSettings` (Task 1)
- Produces:
  - `replay(game) → Derived` (shape above)
  - `checkEnd(totals, target) → { over, winner, tied }`

- [ ] **Step 1: Write the failing tests**

```js
import { replay, checkEnd } from '../../src/engine/game.js';
import { team } from '../helpers.js';
const G = (events, o = {}) => ({ version: 1, id: 'g', seats: ['Jay', 'Dre', 'Mo', 'Kim'], teamNames: ['Us', 'Them'],
  target: o.target ?? 500, firstDealer: 1, bidMode: 'team', events, draft: null });
const H = (number, bids, tricks, o = {}) => ({ type: 'hand', number, dealer: 0, bids, tricks, nilResults: o.nilResults ?? {}, renege: o.renege ?? [false, false] });

it('checkEnd', () => {
  expect(checkEnd([558, 510], 500)).toEqual({ over: true, winner: 0, tied: false });
  expect(checkEnd([520, 520], 500)).toEqual({ over: false, winner: null, tied: true });
  expect(checkEnd([480, 499], 500)).toEqual({ over: false, winner: null, tied: false });
});
it('totals, rows, bags carry, next dealer', () => {
  const d = replay(G([H(1, null, [7, 6]), H(2, [team(5), team(4)], [7, 6])]));
  expect(d.totals).toEqual([122, 102]); expect(d.bags).toEqual([2, 2]);
  expect(d.rows.map(r => r.deltas)).toEqual([[70, 60], [52, 42]]);
  expect([d.lastHand, d.nextHand, d.nextDealer]).toEqual([2, 3, 3]);
});
it('editing an earlier hand changes a later bag penalty', () => {
  const later = H(3, [team(4), team(4)], [5, 8]);
  const before = replay(G([H(1, null, [7, 6]), H(2, [team(4), team(4)], [7, 6]), later], { target: 200 }));
  const after = replay(G([H(1, null, [7, 6]), H(2, [team(4), team(4)], [6, 7]), later], { target: 200 }));
  expect(before.rows[2].deltas[0]).toBe(1);   // 41 − 40 penalty
  expect(after.rows[2].deltas[0]).toBe(41);
});
it('penalties: warning, then −10; false call −30', () => {
  const d = replay(G([H(1, null, [7, 6]), { type: 'tableTalk', team: 0, afterHand: 1 }, { type: 'tableTalk', team: 0, afterHand: 1 }, { type: 'falseRenege', team: 1, afterHand: 1 }]));
  expect(d.rows.slice(1).map(r => [r.delta, r.warning])).toEqual([[0, true], [-10, false], [-30, false]]);
  expect(d.totals).toEqual([60, 30]); expect(d.warned).toEqual([true, false]);
});
it('Boston wins from behind and stops the replay', () => {   // Us 59 vs Them 80 after hand 2, still win
  const d = replay(G([H(1, null, [1, 12]), H(2, [team(4), team(4)], [13, 0]), H(3, [team(4), team(4)], [4, 9])]));
  expect(d).toMatchObject({ status: 'over', winner: 0, endedBy: 'boston', lastHand: 2 });
  expect(d.totals).toEqual([59, 80]); expect(d.rows).toHaveLength(2);
});
it('reaching the target ends; stats', () => {
  const d = replay(G([H(1, null, [9, 4]), H(2, [team(10), team(4)], [10, 3])], { target: 200 }));
  expect(d).toMatchObject({ status: 'over', winner: 0, endedBy: 'target', totals: [290, 0] });
  expect(d.stats.sets).toEqual([0, 1]); expect(d.stats.bestHand).toEqual({ team: 0, points: 200, number: 2 });
});
```

- [ ] **Step 2: Run `npx vitest run tests/engine/game.test.js`.** Expected: FAIL.
- [ ] **Step 3: Implement `replay` and `checkEnd`.**
  - Walk the events. For hands, call `scoreHand` with the running `bags`.
  - Penalties: `tableTalk` is a warning the first time for each team (delta 0), then −10. `falseRenege` is −30. Penalties never end the game.
  - After each hand, an unblocked Boston ends the game (`endedBy: 'boston'`). Otherwise apply `checkEnd`. Stop at the first end.
  - `stats.sets[t]` counts hands where team t has a `bid` or `blind` line with `made: false`.
  - `nextDealer = dealerFor(nextHand, firstDealer)`.
- [ ] **Step 4: Run the test.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(engine): replay games, end of game, stats`

### Task 5: Store: persistence and transitions

**Files:** Create `src/store/storage.js`, `src/store/actions.js`, `tests/store/storage.test.js`, `tests/store/actions.test.js`

**Interfaces:**
- Consumes: `replay` (Task 4), `validateBid` (Task 2), `dealerFor` (Task 1)
- Produces:
  - `STORAGE_KEY = 'wps:v1'`, `loadData(storage = localStorage) → AppData`, `saveData(data, storage = localStorage)`
  - `startGame(setup, { id = crypto.randomUUID(), now = Date.now() } = {}) → Game` (draft = hand 1, dealer = `firstDealer`)
  - `lockBids(game, bids) → Game` (throws `Error('Invalid bid')`)
  - `saveHand(game, { tricks, nilResults }) → Game` (no draft: returns the same object)
  - `undo(game) → Game`
  - `redeal(game) → Game`
  - `addPenalty(game, { type: 'renege' | 'tableTalk' | 'falseRenege', team }) → Game`
  - `replaceHand(game, number, { bids, tricks, nilResults, renege }) → Game`
  - `setBidMode(game, mode) → Game`
  - `rematchSetup(game) → Setup`

  All transitions return new objects and never mutate their input.

- [ ] **Step 1: Write the failing tests**

```js
// storage.test.js
import { loadData, saveData, STORAGE_KEY } from '../../src/store/storage.js';
beforeEach(() => localStorage.clear());
it('empty → default', () => expect(loadData()).toEqual({ games: [], activeId: null }));
it('round trip', () => { const d = { games: [{ id: 'a' }], activeId: 'a' }; saveData(d); expect(loadData()).toEqual(d); });
it('corrupt → default, raw kept', () => {
  localStorage.setItem(STORAGE_KEY, '{nope'); expect(loadData()).toEqual({ games: [], activeId: null });
  expect(localStorage.getItem('wps:corrupt')).toBe('{nope');
});

// actions.test.js
import * as A from '../../src/store/actions.js';
import { replay } from '../../src/engine/game.js';
import { team } from '../helpers.js';
const setup = { seats: ['Jay', 'Dre', 'Mo', 'Kim'], teamNames: ['Us', 'Them'], target: 500, firstDealer: 1 };
const g0 = A.startGame(setup, { id: 'g', now: 1 });
it('starts on hand 1 with no bids', () => expect(g0.draft).toEqual({ number: 1, dealer: 1, bids: null, renege: [false, false] }));
it('save, double-tap safe', () => {
  const g1 = A.saveHand(g0, { tricks: [7, 6], nilResults: {} });
  expect(g1.events).toHaveLength(1); expect(g1.draft).toBeNull();
  expect(A.saveHand(g1, { tricks: [7, 6], nilResults: {} })).toBe(g1);
});
it('lock validates and sets the next hand', () => {
  const g1 = A.saveHand(g0, { tricks: [7, 6], nilResults: {} });
  expect(() => A.lockBids(g1, [team(3), team(4)])).toThrow('Invalid bid');
  expect(A.lockBids(g1, [team(5), team(4)]).draft).toMatchObject({ number: 2, dealer: 2 });
});
it('undo restores the hand as a prefilled draft; redeal clears bids', () => {
  const g1 = A.saveHand(A.lockBids(A.saveHand(g0, { tricks: [7, 6], nilResults: {} }), [team(5), team(4)]), { tricks: [6, 7], nilResults: {} });
  const u = A.undo(g1);
  expect(u.events).toHaveLength(1); expect(u.draft).toMatchObject({ number: 2, tricks: [6, 7], bids: [team(5), team(4)] });
  expect(A.redeal(u).draft).toBeNull();                       // hand 2+: back to "Enter bids", same dealer via replay
  expect(A.redeal(A.addPenalty(g0, { type: 'renege', team: 0 })).draft).toEqual({ number: 1, dealer: 1, bids: null, renege: [false, false] });
});
it('penalties', () => {
  expect(A.addPenalty(g0, { type: 'renege', team: 1 }).draft.renege).toEqual([false, true]);
  expect(A.addPenalty(g0, { type: 'tableTalk', team: 0 }).events.at(-1)).toEqual({ type: 'tableTalk', team: 0, afterHand: 0 });
});
it('undo after the winning hand reopens the game', () => {
  const won = A.saveHand(A.startGame({ ...setup, target: 200 }, { id: 'w' }), { tricks: [13, 0], nilResults: {} });
  expect(replay(won).status).toBe('over'); expect(replay(A.undo(won)).status).toBe('active');
});
it('replaceHand and rematch', () => {
  const g1 = A.saveHand(g0, { tricks: [7, 6], nilResults: {} });
  expect(replay(A.replaceHand(g1, 1, { bids: null, tricks: [8, 5], nilResults: {}, renege: [false, false] })).totals).toEqual([80, 50]);
  expect(A.rematchSetup(g1)).toEqual(setup);
});
```

- [ ] **Step 2: Run `npx vitest run tests/store`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `lockBids` sets `draft.number = replay(game).nextHand` and `dealer = nextDealer`.
  - `saveHand` builds the event from the draft plus its arguments.
  - `undo` pops the last event: a hand becomes the draft (with `tricks` and `nilResults`); a penalty is simply removed.
  - `redeal` in hand 1 resets the draft to `{ number: 1, dealer, bids: null, renege: [false, false] }`. In later hands it sets `draft = null`; `replay` already gives the same hand number and dealer.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(store): persistence and game transitions`

### Task 6: App shell, theme, Home

**Files:** Create `index.html`, `src/main.js`, `src/ui/app.js`, `src/ui/components.js`, `src/ui/wakelock.js`, `src/ui/screens/home.js`, `src/styles/tokens.css`, `src/styles/components.css`, `playwright.config.js`, `tests/e2e/helpers.js`, `tests/e2e/home.spec.js`, `tests/ui/wakelock.test.js`

**Interfaces:**
- Consumes: `loadData`, `saveData`, all of `actions` (Task 5), `replay` (Task 4)
- Produces:
  - `mountApp(root, { storage } = {})`. The ui state is `{ screen, sheet, form, toast }`. Root gets `data-screen="<screen>"`.
  - Screen module contract: `export function render(ctx) → string` and `export const actions = { name(ctx, el) {} }`.
    - `ctx = { data, game, derived, ui, go(screen, form = {}), set(uiPatch), commit(game), openGame(game) }`
    - `commit` replaces the active game, saves and re-renders. `openGame` adds a game, makes it active and saves.
    - A click on any `[data-action]` calls the open sheet's action, or else the screen's. An `input` event on `[data-input]` calls `actions.input(ctx, el)`.
    - An unregistered screen renders `<p class="todo">Not built yet</p>`.
  - Components: `esc(s)`, `header({ title = "WE PLAYNIN' SPADES", meta = '', flag = false })` (title has `data-action="home"`; `flag` adds `⚑` with `data-action="penalties"`), `toast({ text, undo })`, `sheet(inner)`.
  - `stepper({ value, min, max, action, arg, id, valueId, size: 'big' | 'small', auto = false })`. The buttons get `data-testid="dec-{id}"` / `"inc-{id}"` and are `disabled` at their limits. The number gets `data-testid="{valueId}"`. `auto` hides the buttons.
  - `keepScreenAwake(nav = navigator, doc = document)` requests `'screen'` and re-requests when the page becomes visible again. It is a no-op without `nav.wakeLock`.
  - e2e helpers: `seed(page, data)`, `SETUP`, `dataWith(game)`.

- [ ] **Step 1: Write the failing tests**

```js
// tests/ui/wakelock.test.js
it('requests a screen lock and re-requests on return', async () => {
  const request = vi.fn().mockResolvedValue({}); const nav = { wakeLock: { request } };
  await keepScreenAwake(nav, document); expect(request).toHaveBeenCalledWith('screen');
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
  document.dispatchEvent(new Event('visibilitychange')); expect(request).toHaveBeenCalledTimes(2);
});
it('no wakeLock support is fine', async () => { await expect(keepScreenAwake({}, document)).resolves.toBeUndefined(); });

// tests/e2e/helpers.js
export { startGame, saveHand, lockBids } from '../../src/store/actions.js';
export { team, nil } from '../helpers.js';
export const SETUP = { seats: ['Jay', 'Dre', 'Mo', 'Kim'], teamNames: ['Us', 'Them'], target: 500, firstDealer: 1 };
export const dataWith = (game) => ({ games: [game], activeId: game.id });
export async function seed(page, data) {          // seeds once (not an init script), so a later reload sees what the app saved
  await page.goto('/');
  await page.evaluate(d => localStorage.setItem('wps:v1', JSON.stringify(d)), data);
  await page.reload();
}

// tests/e2e/home.spec.js
test('home shows the name and actions', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText("PLAYNIN'")).toBeVisible();
  await expect(page.getByText('Keep score. Settle arguments.')).toBeVisible();
  await expect(page.getByTestId('continue')).toHaveCount(0);
  await page.getByTestId('new-game').click();
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'setup');
});
test('continue card shows the running score', async ({ page }) => {
  await seed(page, dataWith(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} })));
  if (await page.getByTestId('header-title').count()) await page.getByTestId('header-title').click();   // after Task 8, boot lands on the scoreboard
  await expect(page.getByTestId('continue')).toContainText('70'); await expect(page.getByTestId('continue')).toContainText('60');
});
```

  `playwright.config.js`: `webServer: { command: 'npm run dev -- --port 5199 --strictPort', port: 5199, reuseExistingServer: true }`, `use: { baseURL: 'http://localhost:5199', viewport: { width: 390, height: 844 } }`, `testDir: 'tests/e2e'`. Run `npx playwright install chromium` once.

- [ ] **Step 2: Run `npx vitest run tests/ui && npx playwright test home`.** Expected: FAIL.
- [ ] **Step 3: Implement the shell, tokens/components CSS ported from the mockups, and Home.**
  - Home markup: `name-home.html`, step 0.
  - Test IDs: `continue` (only when the active game is `active`), `new-game` → `go('setup')`, `rematch` (only when a previous game exists) → `go('setup', { prefill: rematchSetup(last) })`, `rulebook` → `go('rulebook')`.
  - The header title carries `data-testid="header-title"`.
  - `main.js` imports the fonts (`@fontsource/anton`, `@fontsource/barlow-condensed/{500,600,700}.css`) and CSS, calls `mountApp(document.getElementById('app'))`, and calls `keepScreenAwake()`.
  - `index.html`: viewport `width=device-width, initial-scale=1, viewport-fit=cover`, `theme-color #0b0b0e`, title `WE PLAYNIN' SPADES`.
- [ ] **Step 4: Run both test commands.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): app shell, theme, home`

### Task 7: Setup

**Files:** Create `src/ui/screens/setup.js`, `tests/e2e/setup.spec.js`

**Interfaces:**
- Consumes: `startGame` (Task 5), `TARGETS`, `DEFAULT_TARGET`, `targetSettings` (Task 1), ctx contract (Task 6)
- Produces: test IDs:
  - `seat-0..3`: `<input maxlength="12">` chips placed top/right/bottom/left
  - `dealer-0..3`: the D badge buttons
  - `team-name-0/1`
  - `target-<n>`
  - `derived`, with text `Nil ±{nil} · {bagLimit} bags = −{|bagPenalty|}`
  - `start`: disabled until all 4 names are non-blank after trimming; calls `openGame(startGame(...))` → `go('tricks')`
  - `form.prefill` fills everything for Rematch

- [ ] **Step 1: Write the failing test**

```js
test('seat the table and start', async ({ page }) => {
  await page.goto('/'); await page.getByTestId('new-game').click();
  await expect(page.getByTestId('start')).toBeDisabled();
  for (const [i, n] of ['Jay', 'Dre', 'Mo', 'Kim'].entries()) await page.getByTestId(`seat-${i}`).fill(n);
  await page.getByTestId('dealer-1').click(); await page.getByTestId('target-300').click();
  await expect(page.getByTestId('derived')).toHaveText('Nil ±50 · 6 bags = −60');
  await page.getByTestId('start').click();
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'tricks');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('wps:v1')));
  expect(saved.games[0]).toMatchObject({ seats: ['Jay', 'Dre', 'Mo', 'Kim'], target: 300, firstDealer: 1 });
});
test('names are literal and capped (Review Focus 5)', async ({ page }) => {
  await page.goto('/'); await page.getByTestId('new-game').click();
  await page.getByTestId('seat-0').fill('<b>Jay</b>OverTwelveChars');
  await expect(page.getByTestId('seat-0')).toHaveValue('<b>Jay</b>Ov');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
```

- [ ] **Step 2: Run `npx playwright test setup`.** Expected: FAIL.
- [ ] **Step 3: Implement the screen** from the mockup's step 1. Typing in an input must not re-render the screen (only the Start enabled state and the team subtitle update), so focus is kept.
- [ ] **Step 4: Run the test.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): setup screen`

### Task 8: Scoreboard + formatting

**Files:** Create `src/ui/format.js`, `src/ui/screens/scoreboard.js`, `tests/ui/format.test.js`, `tests/e2e/scoreboard.spec.js`. Modify `src/ui/app.js` (boot routing).

**Interfaces:**
- Consumes: `replay`, `targetSettings`, `undo`, ctx contract
- Produces:
  - `playerName(game, seat)`, `teamName(game, team)`, `signed(n) → '+51' | '−39'`
  - `lineLabel(line, game) → string`:
    - `hand1` → `Took {tricks}`
    - `renege` → `Renege · bid doesn't count`
    - `boston` → `Boston (blocked)`
    - `ten` → `Ten`, or `Blind ten`
    - `blind` → `Blind {amount} made|missed`
    - `bid` → `Bid {amount} made|set`
    - `nil` → `{Name}'s nil|blind nil` (with ` broken` when not made)
    - `bags` → `{count} bag|bags`
    - `bagPenalty` → `Bag penalty`
  - `toastText(result, game, number) → string`, first match wins:
    1. `Boston!`
    2. `{Team} hit {L} bags · −{P} · {left} carry over`
    3. `{Name}'s nil broken`
    4. `{Team} got set`
    5. `Hand {n} saved`
  - Boot: an active game whose status is `active` → `scoreboard`; status `over` → `gameover`; otherwise → `home`.
  - Scoreboard test IDs: `score-0/1`, `delta-0/1`, `bags-0/1` (text `{n} of {L} bags`, or `{n} bags` when n > L), `lead` (`+{diff}`), `next`, `row-<n>` (`data-action="edit"`), `penalty-row`, `main-cta`, `toast`, `toast-undo`.
  - The bag bar renders exactly `bagLimit` segments, filled up to `min(bags, bagLimit)`. `signed(0)` is `0`.
  - Next card text, by state:
    - no draft → `Hand {n}` / `{Dealer} deals · {Team} bid first`
    - hand-1 draft → `{Dealer} deals · no bidding`
    - draft with bids → the locked bids, mockup style
  - `main-cta` text: `Enter bids` (no draft) → `go('bids')`; `Enter tricks` (draft) → `go('tricks')`.
  - `derived.tied` → toast `Tied at {score}. Play another hand.`
  - Undo → `commit(undo(game))` and `go('tricks')`.

- [ ] **Step 1: Write the failing tests**

```js
// format.test.js
it('labels and toasts', () => {
  expect(signed(51)).toBe('+51'); expect(signed(-39)).toBe('−39');
  expect(lineLabel({ kind: 'nil', seat: 3, blind: false, made: false, points: -100 }, GAME)).toBe("Kim's nil broken");
  expect(lineLabel({ kind: 'bags', count: 1, points: 1 }, GAME)).toBe('1 bag');
  expect(toastText({ boston: null, teams: [{ lines: [] }, { lines: [{ kind: 'nil', seat: 3, made: false }] }] }, GAME, 6)).toBe("Kim's nil broken");
});
// scoreboard.spec.js
test('after hand 1', async ({ page }) => {
  await seed(page, dataWith(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} })));
  await page.goto('/');
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'scoreboard');
  await expect(page.getByTestId('score-0')).toHaveText('70'); await expect(page.getByTestId('bags-1')).toHaveText('0 of 10 bags');
  await expect(page.getByTestId('next')).toContainText('Mo deals · Us bid first');
  await expect(page.getByTestId('main-cta')).toHaveText('Enter bids');
});
```

  `GAME` in format.test is `startGame(SETUP)` from the e2e helpers' `SETUP`.

- [ ] **Step 2: Run `npx vitest run tests/ui && npx playwright test scoreboard home`.** Expected: FAIL (format), then PASS for home.
- [ ] **Step 3: Implement** `format.js`, the screen (mockup step 5) and boot routing.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): scoreboard and formatting`

### Task 9: Tricks

**Files:** Create `src/ui/screens/tricks.js`, `tests/e2e/tricks.spec.js`

**Interfaces:**
- Consumes: `scoreHand`, `normalizeBid`, `saveHand`, `replay`, `lineLabel`, `toastText`, `stepper`
- Produces: test IDs:
  - `tricks-0/1`, `inc-0/1`, `dec-0/1`: editing one team sets the other to 13 − T
  - `nil-<seat>-made` / `nil-<seat>-broken`
  - `points-0/1`, `boston` (`Boston` or `Boston, but blocked`)
  - `save-hand`, `save-error`

  Rules:
  - Defaults: `draft.tricks` if present. Otherwise hand 1 → `[7, 6]`; else team 0 = its `B`, clamped to 0–13.
  - Nil results default to `made`.
  - A team with T = 0 has its nils forced to `made` and the switch disabled.
  - A double-nil team with T > 0 and both nils `made` → Save disabled, and `save-error` reads `One of the nils must be broken`.
  - Hand 1 shows the notice card `No bidding in hand 1` / `Each team scores 10 per trick. No bags, no sets.`
  - Save → `commit(saveHand(...))`, `set({ toast: { text: toastText(...), undo: true } })`, then `go(replay(...).status === 'over' ? 'gameover' : 'scoreboard')`.

- [ ] **Step 1: Write the failing test**

```js
test('hand 1: one number, other fills, save', async ({ page }) => {
  await seed(page, dataWith(startGame(SETUP, { id: 'g' }))); await page.goto('/'); await page.getByTestId('main-cta').click();
  await page.getByTestId('inc-0').click();
  await expect(page.getByTestId('tricks-1')).toHaveText('5');
  await expect(page.getByTestId('points-0')).toContainText('+80');
  await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('score-0')).toHaveText('80'); await expect(page.getByTestId('toast')).toContainText('Hand 1 saved');
});
test('nil switch, forced made at 0, Boston banner', async ({ page }) => {
  const g = lockBids(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }), [team(5), team(6, { nils: [nil(3)] })]);
  await seed(page, dataWith(g)); await page.goto('/'); await page.getByTestId('main-cta').click();
  await page.getByTestId('nil-3-broken').click(); await expect(page.getByTestId('points-1')).toContainText('−');
  for (let i = 0; i < 13; i++) await page.getByTestId('inc-0').click();
  await expect(page.getByTestId('boston')).toHaveText('Boston');
  await expect(page.getByTestId('nil-3-broken')).toBeDisabled();
});
```

- [ ] **Step 2: Run `npx playwright test tricks`.** Expected: FAIL.
- [ ] **Step 3: Implement** from mockup step 4 (and step 2 for hand 1). The breakdown shows `lineLabel` and `signed(points)` for each line.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): tricks screen`

### Task 10: Bids (team + individual + nil picker)

**Files:** Create `src/ui/screens/bids.js`, `tests/e2e/bids.spec.js`

**Interfaces:**
- Consumes: `validateBid`, `normalizeBid`, `playerRange`, `biddingOrder`, `lockBids`, `setBidMode`, `stepper`, `sheet`
- Produces: test IDs:
  - `mode-team`, `mode-individual`: switching resets the form to that mode's defaults and calls `setBidMode`
  - Team mode:
    - `team-block-0/1`: the dealing team's block renders first
    - `bid-0/1`, `inc-bid-0/1`, `dec-bid-0/1`: range 4–13; the counter is hidden for a double nil
    - `badge-0/1`: `Board` at 4, `Ten` at 10, `Blind`, or `Double nil`
    - `blind-0/1`, `nil-0/1` (opens the picker sheet)
    - `nilpill-<seat>`, `unnil-<seat>`
  - Picker sheet: `pick-<seat>`, `pick-both`, `pick-blind` (toggle), `pick-done`
  - Individual mode: `row-<seat>` in `biddingOrder(dealer)`, plus `inc-<seat>`, `dec-<seat>`, `blindchip-<seat>`, `nilchip-<seat>`, clamped by `playerRange`
  - `lock` (disabled unless both teams pass `validateBid`), `bid-error`, `totals` (`Us 5 · Them 6 + nil`)

  Defaults: the form opens in `game.bidMode` (the last mode used). Team mode starts at 4 per team. Individual mode starts each player at 2.

- [ ] **Step 1: Write the failing test**

```js
const afterHand1 = () => saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} });
test('team mode: board floor, ten badge, nil picker, lock', async ({ page }) => {
  await seed(page, dataWith(afterHand1())); await page.getByTestId('main-cta').click();
  await expect(page.locator('[data-testid^="team-block-"]').first()).toHaveAttribute('data-testid', 'team-block-0');   // Mo (seat 2) deals → Us on top
  await expect(page.getByTestId('badge-0')).toHaveText('Board'); await expect(page.getByTestId('dec-bid-0')).toBeDisabled();
  for (let i = 0; i < 6; i++) await page.getByTestId('inc-bid-0').click();
  await expect(page.getByTestId('badge-0')).toHaveText('Ten');
  await page.getByTestId('nil-1').click(); await page.getByTestId('pick-3').click(); await page.getByTestId('pick-done').click();
  await expect(page.getByTestId('nilpill-3')).toContainText('Kim');
  await page.getByTestId('lock').click();
  await expect(page.getByTestId('main-cta')).toHaveText('Enter tricks');
});
test('reload mid-hand keeps the locked bids (Review Focus 1)', async ({ page }) => {
  await seed(page, dataWith(afterHand1())); await page.getByTestId('main-cta').click();
  await page.getByTestId('inc-bid-0').click(); await page.getByTestId('lock').click();   // Us 5, Them 4
  await page.reload();
  await expect(page.getByTestId('next')).toContainText('5'); await expect(page.getByTestId('main-cta')).toHaveText('Enter tricks');
});
test('individual mode lists dealer first', async ({ page }) => {
  await seed(page, dataWith(afterHand1())); await page.getByTestId('main-cta').click();
  await page.getByTestId('mode-individual').click();
  expect(await page.locator('[data-testid^="row-"]').evaluateAll(els => els.map(e => e.dataset.testid))).toEqual(['row-2', 'row-3', 'row-0', 'row-1']);
});
```

- [ ] **Step 2: Run `npx playwright test bids`.** Expected: FAIL.
- [ ] **Step 3: Implement** from mockup steps 3 and 6 and the gallery (Board, Ten, Team blind, Nil picker, Blind nil, Double nil, One partner blind). Lock → `commit(lockBids(game, bids))` → `go('scoreboard')`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): bids screen with nil, blind, board, ten`

### Task 11: Penalties sheet

**Files:** Create `src/ui/screens/penalties.js` (a sheet module with the same contract, opened by `set({ sheet: 'penalties' })`), `tests/e2e/penalties.spec.js`

**Interfaces:**
- Consumes: `addPenalty`, `redeal`, `replay().warned`
- Produces: test IDs:
  - `pen-renege-0/1`: enabled only with a draft
  - `pen-talk-0/1`: shows a `!` badge once that team is warned
  - `pen-false-0/1`
  - `pen-redeal`: draft only. Text `Void the hand · {Dealer} deals again`. Returns to Scoreboard
  - `pen-done`
  - A flagged renege shows the tag `Renege` on that team's Tricks block

- [ ] **Step 1: Write the failing test**

```js
test('table talk warning then −10, false call −30, redeal', async ({ page }) => {
  const g = lockBids(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }), [team(5), team(6)]);
  await seed(page, dataWith(g)); await page.goto('/');
  await page.getByText('⚑').click(); await page.getByTestId('pen-talk-0').click();
  await expect(page.getByTestId('pen-talk-0')).toContainText('!');
  await page.getByTestId('pen-talk-0').click(); await page.getByTestId('pen-false-1').click(); await page.getByTestId('pen-done').click();
  await expect(page.getByTestId('score-0')).toHaveText('60'); await expect(page.getByTestId('score-1')).toHaveText('30');
  await page.getByText('⚑').click(); await page.getByTestId('pen-redeal').click();
  await expect(page.getByTestId('main-cta')).toHaveText('Enter bids');
});
test('renege zeroes that team', async ({ page }) => {
  const g = lockBids(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }), [team(5), team(4)]);
  await seed(page, dataWith(g)); await page.goto('/'); await page.getByTestId('main-cta').click();
  await page.getByText('⚑').click(); await page.getByTestId('pen-renege-0').click(); await page.getByTestId('pen-done').click();
  await expect(page.getByTestId('points-0')).toContainText('0'); await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('score-0')).toHaveText('70');
});
```

- [ ] **Step 2: Run `npx playwright test penalties`.** Expected: FAIL.
- [ ] **Step 3: Implement** from mockup step 7. Each button → `commit(addPenalty(...))`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): penalties and redeal`

### Task 12: Game over, Boston, tie

**Files:** Create `src/ui/screens/gameover.js`, `tests/e2e/gameover.spec.js`

**Interfaces:**
- Consumes: `replay` (`winner`, `endedBy`, `stats`), `undo`, `rematchSetup`
- Produces: test IDs:
  - `winner` (`{TEAM} WIN`), `boston-badge` (only when `endedBy === 'boston'`), `final-0/1`
  - `stat-hands`, `stat-sets` (`{n}×` with label `{Loser} set`), `stat-best` (`+{points}`)
  - `rematch` → `go('setup', { prefill })`; `new-game`; `every-hand` → scoreboard view of rows; `undo-last` → `commit(undo(game))` → `go('tricks')`

  The background is the winner's team color.

- [ ] **Step 1: Write the failing test**

```js
test('winning hand → game over; undo reopens (Review Focus 3)', async ({ page }) => {
  await seed(page, dataWith(startGame({ ...SETUP, target: 200 }, { id: 'g' }))); await page.goto('/');
  await page.getByTestId('main-cta').click();
  for (let i = 0; i < 6; i++) await page.getByTestId('inc-0').click();   // 13 → Boston in hand 1
  await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('winner')).toHaveText('US WIN'); await expect(page.getByTestId('boston-badge')).toBeVisible();
  await page.getByTestId('undo-last').click();
  await expect(page.locator('#app')).toHaveAttribute('data-screen', 'tricks');
});
```

- [ ] **Step 2: Run `npx playwright test gameover`.** Expected: FAIL.
- [ ] **Step 3: Implement** from mockup step 8 and the earlier game-over design.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): game over, boston, undo last hand`

### Task 13: Edit a past hand

**Files:** Modify `src/ui/screens/scoreboard.js`, `bids.js`, `tricks.js`. Create `tests/e2e/edit.spec.js`

**Interfaces:**
- Consumes: `replaceHand` (Task 5)
- Produces:
  - `row-<n>` click → `go(n === 1 ? 'tricks' : 'bids', { editing: n })`
  - With `form.editing`, the header reads `Edit hand {n}`, and the form starts from that event's bids, tricks and nils.
  - Bids → `Next` (instead of Lock) goes to tricks carrying the bids.
  - Tricks → `Save changes` → `commit(replaceHand(...))` → `go(status over ? 'gameover' : 'scoreboard')`.

- [ ] **Step 1: Write the failing test**

```js
test('fix hand 1 from history', async ({ page }) => {
  await seed(page, dataWith(saveHand(startGame(SETUP, { id: 'g' }), { tricks: [7, 6], nilResults: {} }))); await page.goto('/');
  await page.getByTestId('row-1').click(); await expect(page.getByText('Edit hand 1')).toBeVisible();
  await page.getByTestId('inc-0').click(); await page.getByTestId('save-hand').click();
  await expect(page.getByTestId('score-0')).toHaveText('80'); await expect(page.getByTestId('score-1')).toHaveText('50');
});
```

- [ ] **Step 2: Run `npx playwright test edit`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run all tests:** `npm test && npm run e2e`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): edit past hands`

### Task 14: Rulebook screen

**Files:** Copy `~/Downloads/Official Spades Rulebook.md` → `src/rulebook.md`. Create `src/ui/screens/rulebook.js`, `tests/e2e/rulebook.spec.js`

**Interfaces:**
- Consumes: `marked`
- Produces: `rulebook` screen. `import md from '../../rulebook.md?raw'`, rendered once with `marked.parse`. Black header `Rulebook` with a back button (`data-testid="back"`, returns to the previous screen). Readable body type (Barlow Condensed 17 px, tables scroll horizontally inside their own box).

- [ ] **Step 1: Write the failing test**

```js
test('rulebook opens from home', async ({ page }) => {
  await page.goto('/'); await page.getByTestId('rulebook').click();
  await expect(page.getByRole('heading', { name: 'Article 7 - Scoring' })).toBeVisible();
  await page.getByTestId('back').click(); await expect(page.locator('#app')).toHaveAttribute('data-screen', 'home');
});
```

- [ ] **Step 2: Run `npx playwright test rulebook`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): in-app rulebook`

### Task 15: Installable and offline

**Files:** Modify `vite.config.js`. Create `public/icon.svg`, generated icons in `public/`, `playwright.pwa.config.js`, `tests/e2e-pwa/offline.spec.js`

**Interfaces:**
- Produces:
  - `VitePWA({ registerType: 'autoUpdate', workbox: { globPatterns: ['**/*.{js,css,html,woff,woff2,png,svg}'] } })`
  - Manifest: `name: "WE PLAYNIN' SPADES"`, `short_name: "Playnin' Spades"`, `display: 'standalone'`, `theme_color: '#0b0b0e'`, `background_color: '#0b0b0e'`
  - Icons generated with `npx pwa-assets-generator --preset minimal-2023 public/icon.svg` from an SVG: black square, white ♠, a red bar and a blue bar
  - Script `e2e:pwa: playwright test -c playwright.pwa.config.js` (webServer `npm run build && npm run preview -- --port 4173 --strictPort`)

- [ ] **Step 1: Write the failing test**

```js
test('works offline after first load', async ({ page, context }) => {
  await page.goto('/'); await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true); await page.reload();
  await expect(page.getByText("PLAYNIN'")).toBeVisible();
});
```

- [ ] **Step 2: Run `npm run e2e:pwa`.** Expected: FAIL (no service worker).
- [ ] **Step 3: Implement** the PWA config and icons.
- [ ] **Step 4: Run `npm run e2e:pwa && npm test && npm run e2e`.** Expected: all PASS. Then a manual check on a real phone using `npm run dev -- --host`: add to the home screen, confirm the screen stays on during a game, and play one full hand.
- [ ] **Step 5: Commit** `feat: installable offline PWA`

*Deployment (putting it on a public URL) is not in this plan. It needs the user's GitHub or Netlify account and their go-ahead.*
