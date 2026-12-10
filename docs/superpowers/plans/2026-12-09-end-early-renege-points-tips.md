# End early, late renege, hand points, tips, header logo: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add end-game-early, renege on a saved hand, tap-a-hand points, two first-game tips, and the red/blue header logo.

**Architecture:** Same event-sourced engine: a new `end` event is the only engine change; renege on a saved hand rewrites that hand's flag and replay recomputes. UI stays HTML-string screens with one delegated action router; tips are a small module the app shell calls after each render.

**Tech Stack:** Vite + plain JS, Vitest (jsdom), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-09-end-early-renege-points-tips-design.md`

## Global Constraints

- App name exactly "WE PLAYNIN' SPADES". Negatives use U+2212 (`num`/`signed` in `format.js`).
- All user text goes through `esc()`.
- Tips live under localStorage key `wps:tips`, never inside `wps:v1`.
- Tips use `pointer-events: none` and are never shown while a sheet is open.
- Execution: Native (the user's standing choice). The user said "build all five", so building starts without a separate plan review.

## Review Focus

1. Ending early while bids are locked, then **Keep playing**: the same hand in play comes back with its bids.
2. A renege toggled on a saved hand that pushes a later hand over the target: the app lands on the final screen.
3. **Undo last hand** on a game that ended on target after an earlier early-end was taken back: no stray `end` event remains.
4. Tips on a fresh phone during a normal first game: each appears once, closes on any tap, and never swallows the tap.
5. Long team names in the open hand row and the confirm card stay inside the screen width.

---

### Task 1: Engine and actions

**Files:** Modify `src/engine/game.js`, `src/store/actions.js`. Test `tests/store/actions.test.js`.

**Interfaces (produces):**
- `replay(game)`: an `{type:'end'}` event while active → `status:'over', winner:null, endedBy:'early'`.
- `endEarly(game) → game`: appends `{ type:'end', afterHand, draft }`, sets `draft:null`; no-op when not active.
- `undo(game)`: when `endedBy === 'early'`, drops the `end` event (and anything after) and restores its `draft`.
- `toggleHandRenege(game, number, team) → game`: flips `renege[team]` on saved hand `number`; unknown number → same game.

- [ ] Tests: `end early: no winner, totals kept, draft kept in the event`; `end early is a no-op on a finished game`; `keep playing restores events and the hand in play`; `toggle renege on a saved hand rescores; twice restores`.
- [ ] Implement, run `node node_modules/vitest/vitest.mjs run`, commit.

### Task 2: ⚑ sheet rows and the early final screen

**Files:** Modify `src/ui/screens/penalties.js`, `src/ui/screens/gameover.js`, `src/ui/app.js` (reset `renegeHand`, `confirmEnd` when the sheet opens), `src/styles/components.css`. Test `tests/e2e/penalties.spec.js`, `tests/e2e/gameover.spec.js`.

- Renege row: picker test ids `pen-hand-prev`, `pen-hand`, `pen-hand-next`; team buttons keep `pen-renege-0/1`.
- End row: `pen-end`; confirm: `end-game`, `end-cancel`. Final screen: `winner` reads "DOESN'T COUNT"; `keep-playing`.
- [ ] Tests: `renege on a saved hand from ⚑`, `end early, then keep playing restores the locked bids`.
- [ ] Implement, run browser tests, commit.

### Task 3: Tap a hand to see its points

**Files:** Create `src/ui/breakdown.js` (`pointsBreakdown(game, result, testid?)`, moved from `tricks.js`). Modify `src/ui/screens/scoreboard.js`, `src/ui/screens/tricks.js`, `src/ui/app.js` (`openHand` cleared when leaving the scoreboard), CSS. Update `tests/e2e/edit.spec.js` and `tests/e2e/review.spec.js` (#4) to tap `edit-N` after `row-N`.

- Row action `hand` toggles `ui.openHand`; open panel `why-N`; edit button `edit-N`.
- [ ] Test: `tap a hand: lines add up, tap again closes, Edit opens the editor`.
- [ ] Implement, run browser tests, commit.

### Task 4: Header logo and first-game tips

**Files:** Modify `src/ui/components.js` (`header`), `src/store/storage.js` (`loadTips`, `saveTip`), create `src/ui/tips.js` (`TIPS`, `pickTip(ctx, seen)`, `showTip(doc, el, tip)`), modify `src/ui/app.js`, CSS. Tests `tests/store/storage.test.js`, `tests/ui/tips.test.js`, `tests/e2e/tips.spec.js`.

- [ ] Tests: `tips storage survives bad JSON`; `pickTip picks the row tip on a scoreboard with a hand, the renege tip on tricks with bids, nothing when seen or a sheet is open`; e2e `row tip shows once, closes on tap, does not block the tap`; `header logo has red and blue blocks`.
- [ ] Implement, run all suites, commit, push.
