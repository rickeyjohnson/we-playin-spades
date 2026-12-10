# End early, late renege, hand points, tips, header logo: design

Approved 2026-12-09 ("A, build all five"). A small change on top of `2026-12-07-we-playnin-spades-design.md`.

## Why

The table often tallies scores after the fact, so a renege is sometimes remembered after its hand is saved. Games sometimes get cut short. When a hand's net points look wrong ("why is it negative?"), the table wants to see the pieces: the nil was lost here, the team bid was made. New players miss that hands can be tapped and that ⚑ is where reneges go.

## Goals

1. **End game early.** A game can be stopped at any point. It doesn't count: there is no winner. It can be taken back.
2. **Renege on a saved hand.** From the ⚑ sheet, any saved hand can be marked (or unmarked) as reneged by either team; every later score updates.
3. **Hand points.** Tapping a hand in the scoreboard history shows how each team's points for that hand add up, item by item.
4. **First-game tips.** Two short tips, each shown once per phone: "Tap a hand to see the points" and "Tap to call a renege".
5. **Header logo.** The in-game header shows the logo like the home screen: PLAYNIN' on red, SPADES on blue.

## Non-goals and anti-goals

- No win record across games, so "doesn't count" only means no winner on the final screen.
- The rulebook text is not changed (it is the user's document). Ending early is a table rule on top of Clause 10.6.1.
- Tips must never block a tap or show twice.

## Approaches

- **Where end-early and late renege live.** Picked: the ⚑ sheet, reachable from the scoreboard and the tricks screen. Rejected: a link under the history (falls off-screen as hands pile up); making hand editing easier (a renege would still be three screens deep).
- **How hand points show.** Picked by the user: **A, open in place** (tap a row, it opens under itself; tap again to close). Rejected: B, a sheet sliding up (covers the list); always-on lines under every hand (a 15-hand game becomes screens of scrolling).

## Design

### End game early
- ⚑ sheet, last row: "End game early · Doesn't count · no winner" with an **End** button. It asks first: the score, "after hand N", that it won't count, and, if bids are locked for the next hand, that they are dropped. **End game** / **Keep playing**.
- Stored as an event `{ type: 'end', afterHand, draft }`; the hand in play (if any) is kept inside it so it can come back. Replay stops there: status over, no winner, `endedBy: 'early'`.
- Final screen: neutral dark (no team color). "Hand N · ended early", **DOESN'T COUNT**, "No winner", both scores at full strength, stats Hands and Best hand. Buttons: Rematch, New game, See every hand, **Keep playing** (removes the end event, restores the hand in play, opens the scoreboard).
- Home treats it like any finished game: no Continue card; Rematch works.

### Renege on a saved hand
- The ⚑ sheet's Renege row gets a hand picker `‹ Hand N ›`. It starts on the hand in play, or the last saved hand when none is in play, and steps back to hand 1.
- Us/Them toggle the renege flag on the picked hand. On the hand in play the note says its bids don't score this hand; on a saved hand, "Already saved · scores after it update".
- If changing a saved hand ends the game (rare: fewer bags means no bag penalty later), the app goes to the final screen, as editing a hand already does.

### Hand points (option A)
- Every hand row in the history shows a small › and opens on tap; one row open at a time; tapping it again closes it.
- The open row shows the bids and tricks taken ("Bids · Us 4 · Them 6 + Kim nil · took 5–8", or "No bidding · took 7–6" for hand 1), each team's lines (the same lines the tricks screen shows: bid made/set, blind made/missed, each nil made/broken, bags, bag penalty, renege, Ten, Boston blocked), and an **Edit hand N** button, which opens the existing edit flow.
- Table talk and false renege rows are unchanged (they already say what happened).

### First-game tips
- "Tap a hand to see the points": the first time the scoreboard shows a saved hand, pointing at the first hand row.
- "Tap to call a renege": the first time the tricks screen opens for a hand with bids (hand 2), pointing at ⚑ Penalty.
- A small white bubble with an arrow, about 4 seconds, then it fades. Any tap closes it. It ignores taps (they reach the button under it). Shown once per phone; the phone remembers under its own storage key, apart from game data. Not shown while a sheet is open.

### Header logo
- The scoreboard header reads WE, then PLAYNIN' on a red block, then SPADES on a blue block. Other screens keep their own titles.

## Left to the builder
Exact spacing and type sizes, test names, and module layout, following the existing code.
