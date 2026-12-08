// Pure game transitions. Each returns a new game and never changes its input.

import { replay } from '../engine/game.js';
import { validateBid } from '../engine/bids.js';

const NO_RENEGE = () => [false, false];

/** A new game, waiting on hand 1 (no bidding), dealt by the first dealer. */
export function startGame(setup, { id = crypto.randomUUID(), now = Date.now() } = {}) {
  return {
    version: 1,
    id,
    createdAt: now,
    seats: [...setup.seats],
    teamNames: [...setup.teamNames],
    target: setup.target,
    firstDealer: setup.firstDealer,
    bidMode: 'team',
    events: [],
    draft: { number: 1, dealer: setup.firstDealer, bids: null, renege: NO_RENEGE() },
  };
}

/** Lock both teams' bids for the next hand. */
export function lockBids(game, bids) {
  if (!bids.every((b) => validateBid(b).ok)) throw new Error('Invalid bid');
  const d = replay(game);
  const keepRenege = game.draft && game.draft.number === d.nextHand ? [...game.draft.renege] : NO_RENEGE();
  return { ...game, draft: { number: d.nextHand, dealer: d.nextDealer, bids, renege: keepRenege } };
}

/** Record the hand in play. With no hand in play (a second tap on Save), nothing changes. */
export function saveHand(game, { tricks, nilResults }) {
  const { draft } = game;
  if (!draft) return game;
  const event = {
    type: 'hand', number: draft.number, dealer: draft.dealer, bids: draft.bids,
    tricks: [...tricks], nilResults: { ...nilResults }, renege: [...draft.renege],
  };
  return { ...game, events: [...game.events, event], draft: null };
}

/** Take back the last event. A hand comes back as the hand in play, with its tricks filled in. */
export function undo(game) {
  const last = game.events.at(-1);
  if (!last) return game;
  const events = game.events.slice(0, -1);
  if (last.type !== 'hand') return { ...game, events };
  const { number, dealer, bids, renege, tricks, nilResults } = last;
  return { ...game, events, draft: { number, dealer, bids, renege: [...renege], tricks: [...tricks], nilResults: { ...nilResults } } };
}

/** Misdeal or no spades: throw away the hand in play; the same dealer deals again. */
export function redeal(game) {
  if (!game.draft) return game;
  if (game.draft.number === 1) return { ...game, draft: { number: 1, dealer: game.draft.dealer, bids: null, renege: NO_RENEGE() } };
  return { ...game, draft: null };
}

/** Renege toggles a flag on the hand in play; table talk and false calls go in the timeline. */
export function addPenalty(game, { type, team }) {
  if (type === 'renege') {
    if (!game.draft) return game;
    const renege = [...game.draft.renege];
    renege[team] = !renege[team];
    return { ...game, draft: { ...game.draft, renege } };
  }
  return { ...game, events: [...game.events, { type, team, afterHand: replay(game).lastHand }] };
}

/** Edit a past hand; replay recomputes everything after it. */
export function replaceHand(game, number, { bids, tricks, nilResults, renege }) {
  const events = game.events.map((e) =>
    e.type === 'hand' && e.number === number
      ? { ...e, bids, tricks: [...tricks], nilResults: { ...nilResults }, renege: [...renege] }
      : e);
  return { ...game, events };
}

export function setBidMode(game, mode) {
  return { ...game, bidMode: mode };
}

/** Same seats, names, target and first dealer, for Setup to prefill. */
export function rematchSetup(game) {
  return { seats: [...game.seats], teamNames: [...game.teamNames], target: game.target, firstDealer: game.firstDealer };
}
