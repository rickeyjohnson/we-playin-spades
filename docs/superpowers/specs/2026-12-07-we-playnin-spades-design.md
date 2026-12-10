# WE PLAYNIN' SPADES: Design

Date: 2026-12-07 · Status: draft, waiting for approval

## 1. What it is, and why

A phone-first scorekeeper website for one regular group of four who play Spades by their own written rulebook, *The Constitution of Spades* (source: `~/Downloads/Official Spades Rulebook.md`; clause numbers below refer to it). One person keeps score on their phone, and the phone sits on the table where everyone can see it (Clause 10.1.4).

The table mostly plays team bids and wants it **simple to use**. The app earns its place by doing three things well:

1. A normal hand takes only a handful of taps.
2. Every rule in the rulebook is applied correctly, including Board, Ten, blind, nil, double nil, bags, Boston and penalties.
3. The table can see why the score changed, so nobody argues about the math.

## 2. Goals

- A normal hand (team bids, nothing special) takes about six taps: set two bids, Lock, set one trick count, Save.
- Every scoring rule in Articles 5, 7, 8, 9 and 10, plus the table's rulings in §9.7, is applied automatically.
- The point breakdown shows before saving. Undo works after saving, and any past hand can be edited.
- A game in progress is never lost (refresh, closed tab, locked phone, dead battery between hands).
- Works offline after the first visit, and can be added to the home screen.
- Readable at arm's length on a table.

## 3. Non-goals

- No shared or live scoreboard on other phones, no syncing, no accounts, no backend (user declined: "no scoreboard").
- No native iOS/Android app.
- No card-by-card tracking and no enforcement of play rules. People call reneges and table talk; the app only records the outcome.
- No stats or history across games beyond the game-over summary and Rematch.

## 4. Anti-goals (would make it a failure even if it works)

- Anything that adds taps or screens to a normal hand.
- A score change the table can't see the reason for.
- Losing or corrupting a game in progress.

## 5. Constraints

- Website, built for phones in portrait (about 360–430 px wide). On a desktop it shows as a centered phone-width column.
- All data stays on the device. The site is static and hosted for free.
- Must work offline once loaded, so fonts are bundled with the app rather than loaded from Google at runtime.

## 6. Approaches considered

| | Approach | Trade-off | Outcome |
|---|---|---|---|
| **A** | Phone-only web app: one website that saves the game on the scorekeeper's phone, works offline and installs to the home screen | Others read the one phone on the table, which matches Clause 10.1.4. Nothing to sign up for, nothing to go down. | **Chosen** |
| B | A, plus a shared live scoreboard: others open a link and watch scores update, history synced across devices | Needs internet at the table, an online database and account setup, and more parts that can break | Rejected by user |
| C | Native iOS/Android app | User asked for a website. App stores add cost and review. | Rejected |

The scoring engine is a separate pure module, so B could be added later without rewriting it.

## 7. Look and feel (decided)

The theme is **"Broadcast"**, picked from nine options. The mockups are the visual spec, and the build should match them:

- `.superpowers/brainstorm/16180-1796693134/content/rules-flow.html`: the full flow plus every special-bid state
- `.superpowers/brainstorm/16180-1796693134/content/name-home.html`: home screen and header with the name

Design tokens:

- **Colors ("Night game", chosen 2026-12-09 over the original light page):** dark page `#121217`, black header and bars `#050507`, cards `#1c1c24` with radius 12, controls on cards `#272730`, text `#ededf2` with secondary `#c4c4cf` / `#9a9aa8` / `#7c7c8a`, lines `#2c2c36`. Primary buttons and selected states are white with black text.
- **Teams:** team 1 red `#ee3b2b` (seats 1 and 3), team 2 blue `#336dff` (seats 2 and 4). Team blocks are full-width color panels with white text. The mockups show the original light page; their layout still applies.
- **Type:** Anton (scores, counters, headings, buttons, uppercase) and Barlow Condensed 500/600/700 (everything else).
- **Sizes:** scoreboard scores about 74 px, bid/trick counters about 62 px. Primary buttons are full-width, black, 56 px tall, Anton uppercase.
- **Header:** black bar on every in-game screen showing "WE PLAYNIN' SPADES" (with "SPADES" in red), plus target score and ⚑ (penalties) on the right.
- **Home logo:** "WE" on its own line, "PLAYNIN'" on a red block, "SPADES" on a blue block, tagline "Keep score. Settle arguments."

## 8. Screens and flow

**Normal loop:** Home → Setup → Hand 1 tricks → Scoreboard → [Bids → Scoreboard → Tricks → Scoreboard] repeated → Game over.

### 8.1 Home
- **Continue** card with a mini red/blue score and the hand number (only when a game is in progress).
- **New game**.
- **Rematch · same teams**: opens Setup prefilled with the last game's seats, names and target, so starting it is one tap.
- **Rulebook** (§12).

### 8.2 Setup ("Seat the table")
- Table drawing with four seat chips: top and bottom are red, left and right are blue. Clockwise order is top → right → bottom → left, which shows that partners sit across from each other (4.1).
- Tap a seat to type a name. Tap a seat's **D** to choose the first dealer (4.4.2).
- Team names are editable (defaults "Us" / "Them") and show the partners' names.
- Target score: 200 / 250 / 300 / 400 / **500** (default). Below it, a derived line such as "Nil ±100 · 10 bags = −100".
- There are no rule switches, because the rules are fixed.
- **Start game** is enabled once all four names are filled in.

### 8.3 Hand 1 (no bidding, 5.1.3)
- Goes straight to the tricks screen. A note reads "No bidding in hand 1 · each team scores 10 per trick. No bags, no sets."
- Enter one team's tricks and the other team gets 13 minus that. Save.

### 8.4 Bids (hand 2 onward)
- Header shows "Hand N · Bids" and "X deals".
- **Team / Individual** switch under the header. Team is the default, and the app remembers the last mode used.
- **Team mode:** one block per team, with the **dealing team's block on top** because it bids first (5.1).
  - Counter range is 4–13. The label reads **Board** at 4 and **Ten** at 10, the latter with the note "Exactly 10 = 200 · 11+ scores normally".
  - Chips: **Blind** means every non-nil bid on that team is blind. **Nil** opens a small picker: who is going nil (either partner, or **Both · double nil**) and a **Blind nil** switch.
  - With a nil, a removable pill appears ("Kim · Nil · ±100") and the counter becomes the partner's bid, still 4–13 (5.6.2).
  - With a double nil, the counter disappears and the panel shows both nil pills (5.9.2).
- **Individual mode:** totals strip at the top, then four rows **in bidding order** (dealer first, then clockwise, 5.1.2). Each row has a counter plus Blind and Nil chips.
  - Non-nil counters run 1–13. A bid of 0 is a nil (2.2.4), so 0 is reached only through the Nil chip.
  - Board: if neither partner bids nil, the team total must be at least 4. If one partner bids nil, the other must bid at least 4. With two nils, there is no minimum.
- Both modes: each team's total is capped at 13, while both teams together may go over 13 (5.2.3). **Lock bids** is disabled until both teams are valid.
- A bottom line shows the totals, for example "Us 5 · Them 6 + nil".

### 8.5 Scoreboard (home base during a game)
- Two full-width team blocks showing name, players, a large score, the change from the last hand (for example "+51"), a lead tag ("+13") on the leader, and a **bag bar with as many segments as the bag limit** (10 at 500, 6 at 300…).
- After a save, a toast under the header names what happened (for example "Hand 6 saved · Kim's nil broken" or "Them hit 10 bags · −100 · 2 carry over") and offers **Undo**.
- A card shows what's next: "Hand 7 · Kim deals · Them bid first". While a hand is being played, the card shows the locked bids instead.
- History list with one row per hand (each team's change plus the running total) and rows for penalties. **Tap a row to edit that hand.**
- The main button says Enter bids, Enter tricks or Enter tricks (hand 1), depending on the state.

### 8.6 Tricks
- One block per team. Set one team's tricks and the other fills in automatically (13 − T).
- Each nil gets a **Made / Broken** switch, because the nil bidder's tricks already count toward the team (7.6.5).
  - If the team took 0 tricks, its nils are forced to Made.
  - On a double-nil team with T > 0, at least one nil must be Broken.
- Live **points breakdown** card with one line per component: bid made or set, Ten, blind, each nil, bags, bag penalty.
- T = 13 shows a **Boston** banner ("Boston, but blocked" when the other team made a double nil).
- ⚑ in the header opens Penalties. **Save hand** returns to the Scoreboard, or to Game over.

### 8.7 Penalties (⚑ sheet, reachable from the Scoreboard and Tricks screens)
- **Renege** → Us / Them. Attaches to the hand being played, and both teams may be flagged.
- **Table talk** → Us / Them. The first one for a team in a game is a recorded warning, and each one after costs −10 (9.1.5). Buttons show a "!" once that team has used its warning.
- **False renege call** → Us / Them: −30 to the calling team (8.6.2).
- **Misdeal / no spades → Redeal**: throws away the current hand's bids. The same dealer redeals and the hand number stays the same (4.4.3, 4.4.4, 6.7).

### 8.8 Game over
- The winner's color fills the screen, with "{TEAM} WIN", the players, the final score, a few stats (hands played, times set, best hand), **Rematch**, **New game** and **See every hand**.
- A Boston shows a **BOSTON** badge and the note that it wins even from behind.
- A tie at or above the target shows a "Tied, play another hand" toast on the Scoreboard instead of ending the game.

### 8.9 Editing a past hand
- Tapping a history row reopens that hand's bids and tricks for editing. Saving recalculates every later hand, including bags, bag penalties and whether the game has ended. An edit can reopen a finished game.

## 9. Rules the app applies

### 9.1 Values set by the target score (7.4, 7.6, 7.8.4)

| Target | Nil N | Blind nil | Bag limit L | Bag penalty |
|---|---|---|---|---|
| 200 | 50 | 100 | 4 | −40 |
| 250 | 50 | 100 | 5 | −50 |
| 300 | 50 | 100 | 6 | −60 |
| 400 | 100 | 200 | 8 | −80 |
| 500 | 100 | 200 | 10 | −100 |

### 9.2 Seats, dealer, bidding order
- Seats 0–3 are clockwise. Team 1 is seats 0 and 2, team 2 is seats 1 and 3.
- The dealer of hand *n* is `(firstDealer + n − 1) mod 4`. A redeal does not advance the deal.
- From hand 2 on, the bidding order is dealer first, then clockwise (5.1).

### 9.3 Scoring one hand

Score each team in the rulebook's order (7.10.1). Notation: **B** is the sum of the team's non-nil bids (0 for a double nil), **T** is the team's tricks, **N** is the nil value.

0. **Hand 1:** +10·T, no bags, no set. T = 13 is a Boston (§9.7).
1. **Renege:** if the team reneged, it is **set**: its bid scores as missed (−10 per trick bid, −20 per blind trick, a Ten −100, a blind Ten −200), its nils count for nothing, and it gains no bags. It cannot claim a Boston. The other team scores normally. *(Decided 2026-12-09, see §9.7.)*
2. **Boston** (T = 13, team did not renege):
   - If the other team bid **double nil** (necessarily made): the Boston team scores **+130** (flat, no bags) and the other team scores its two nils. The game continues.
   - Otherwise the Boston team **wins the game now**, whatever the score (7.7.4). The hand is recorded with normal scoring for the history.
3. **Bid** (skipped when B = 0):
   - **No blind bids:**
     - B = 10 and T = 10 → **+200**, no bags (Ten).
     - Otherwise T ≥ B → +10B + (T−B), and bags increase by T−B.
     - T < B → −10B.
   - **All non-nil bids blind:**
     - T = B → **+20B**, no bags (B = 10 gives 400).
     - T ≠ B → **−20B**, no bags (7.8.6).
   - **One partner blind, one not** (blind part Bb, regular part Br):
     - T = B → +20·Bb + 10·Br, except **B = 10 gives exactly +200** (7.5.4). No bags.
     - T > B → −20·Bb + 10·Br + (T−B), and **bags increase by T−B** (user ruling).
     - T < B → −20·Bb − 10·Br (Claude's call).
   - A nil bidder's tricks count in T (7.6.5).
   - **Double nil** (B = 0): the team's tricks score nothing and are **not bags** (user ruling).
4. **Nil:** each nil scores +N if made and −N if broken. A blind nil scores ±2N.
5. **Bags:** add them to the team's running count.
6. **Bag penalty:** if the count is at least L, apply −10·L and subtract L from the count. **At most once per hand.** If the count is still at least L, the next penalty comes in a later hand (7.4.5).

Scores can go below zero (7.4.6).

### 9.4 Penalties outside the hand
- Table talk: first per team per game is a warning (0), each later one is −10.
- False renege call: −30.
- These are entries in the game timeline. They change totals but do not trigger the end of the game.

### 9.5 End of game (10.1.3, 10.1.5, 10.5)
Checked only after a hand is fully scored, including the bag penalty:
- A Boston (outside the double-nil case) means that team wins.
- Otherwise, if either team is at or above the target: if the totals differ, the higher one wins. If they are exactly tied, keep playing.

### 9.6 Worked examples (these become the scoring tests; target 500 unless noted)

| # | Situation | Result |
|---|---|---|
| 1 | Hand 1: Us T=7, Them T=6 | Us +70, Them +60, no bags |
| 2 | Hand 1: Us T=13 | Us win the game (Boston) |
| 3 | B=7, T=9 | +72, 2 bags |
| 4 | B=7, T=5 | −70 |
| 5 | B=4 (Board), T=4 | +40 |
| 6 | B=10, T=10 / B=10, T=11 | +200, 0 bags / +101, 1 bag |
| 7 | Team blind B=6: T=6 / T=7 / T=5 | +120 / −120, 0 bags / −120 |
| 8 | Both blind B=10, T=10 | +400 |
| 9 | Jay blind 3 + Mo 2: T=5 / T=6 / T=4 | +80 / −39 and 1 bag / −80 |
| 10 | Jay blind 4 + Mo 6, T=10 | +200 |
| 11 | Kim nil (made) + Dre 6, T=6 | +160 |
| 12 | Kim nil (broken) + Dre 6, T=7 | +61 − 100 = −39, 1 bag |
| 13 | Kim nil (made) + Dre 10, T=10 | +300 |
| 14 | Kim blind nil (made) + Dre 5, T=5 | +250 |
| 15 | Double nil: T=0 / T=2 with one broken | +200 / 0, no bags |
| 16 | Us B=6, T=13; Them double nil | Us +130, Them +200, game continues |
| 17 | Them bags 7; B=4, T=9 | +45, bags 12 → −100, bags 2 (net −55) |
| 18 | Target 200, bags 3; B=4, T=12 | +48, bags 11 → one −40 → bags 7. The next hand applies another −40 even with no new bags |
| 19 | Us reneged; B=5, T=8 | Us −50 (set), no bags; Them scored normally |
| 20 | Target 300, nil broken | −50; bag limit 6, penalty −60 |
| 21 | After a hand, Us 558 and Them 510 / both 520 | Us win / keep playing |
| 22 | Table talk ×2 for Us | Warning, then −10 |
| 23 | False renege call by Them | Them −30 |

### 9.7 The table's rulings (they fill gaps in the rulebook)

| Topic | Ruling | Source |
|---|---|---|
| One partner blind, team takes more than its bid | Blind part −20 per trick, partner's part scored as a regular bid, **extra tricks count as bags** | User |
| Double nil, team takes tricks | Those tricks are **not bags** and score nothing | User |
| Boston in hand 1 | **Wins the game** | User |
| Renege penalty (8.2.4 says "score nothing", Appendix A says −10B) | **Set: S = −10B (−20 per blind trick), nils count for nothing, no bags.** Hand 1 has no bid, so a renege there scores 0 | Decided by the user 2026-12-09: "renege = being set" (Appendix A). Clause 8.2.4's wording still says otherwise |
| One partner blind, team takes fewer than its bid | Blind part −20 per trick, partner's part set (−10 per trick) | Claude's call |
| Both partners blind and miss | No bags, per 7.8.6 | Claude's call |

## 10. Data and storage

- **Each game is a list of events** (hands and penalties) plus its setup. Totals, bags, table-talk warnings and the winner are always **recomputed by replaying the list**. This makes Undo (drop the last event) and past-hand edits (replace one, replay) simple and reliable.
- The hand in progress (locked bids not yet scored) is saved too, so a refresh mid-hand resumes in the right place.
- Everything goes to `localStorage` on every change. Data has a `version` field for future changes. Finished games are kept (they're small) for Rematch and "See every hand".
- Suggested shape (the builder may refine it):

```
Game   { version, id, createdAt, target, seats[4], teamNames[2], firstDealer,
         bidMode, events[], draft|null, status: active|over, winner, endedBy }
Hand   { type:'hand', number, dealer, bids: [TeamBid, TeamBid] | null (hand 1),
         tricks:[t0,t1], nilResults:{seat: made|broken}, renege:[bool,bool] }
TeamBid  team mode:       { mode:'team', amount, blind, nils:[{seat, blind}] }
         individual mode: { mode:'individual', players:[{seat, amount, blind, nil}] }
Penalty { type:'tableTalk'|'falseRenege', team, afterHand }
```

## 11. Testing

- **The scoring engine is a pure module** (data in, scores out). Every row in §9.6 and every ruling in §9.7 becomes a unit test, and these are written before the engine.
- A few end-to-end checks in a real browser: play a short game to the target, Undo a hand, edit a past hand, redeal, reload mid-hand and confirm nothing is lost.

## 12. Claude's calls (can be changed)

- **Tech:** Vite + plain JavaScript (ES modules), no UI framework. Each screen is a function that renders from the game state. `vite-plugin-pwa` for offline use and installing, `@fontsource` to bundle Anton and Barlow Condensed, Vitest for the scoring tests, Playwright for the browser checks. Plain JS matches what the user already writes.
- **Keep the screen awake** while a game is open (Screen Wake Lock API, where supported), since the phone sits on the table.
- **The recap screen was dropped** to save a tap. The breakdown shows on Tricks before saving, and the Scoreboard toast has Undo.
- **Rematch** opens Setup prefilled rather than starting immediately, so the first dealer can be chosen (4.4.2).
- **Undo** of a saved hand returns to that hand's Tricks screen with its bids kept.
- **Rulebook screen:** the Constitution bundled into the app, read-only, opened from Home. It's cheap and settles disputes at the table (1.1.1). Lowest priority; build it last.
- **The app enforces bid limits** (Board, 13 per team, nil partner at least 4) so typos can't produce impossible scores. It does not police play rules.
- Hand-1 Boston and the both-blind case follow §9.7.
- **A renege in hand 1** means that team scores 0 for the hand.
- **If the bag count is still above the limit** after a penalty (possible at low targets), the bag bar shows full and the label gives the real count ("7 bags").

## 13. Left to the builder

File layout, state management details, animations, icons and splash screen, exact wording, how switching between Team and Individual mode carries over the numbers already entered, and the hosting provider (any free static host; GitHub Pages or Netlify are both fine). The project folder is `~/Documents/spades-scorekeeper`.
