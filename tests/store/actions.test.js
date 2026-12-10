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
it('undo on a finished game takes back the hand that ended it, and anything hidden after it (review #2)', () => {
  let g = A.saveHand(A.startGame(setup, { id: 'h' }), { tricks: [7, 6], nilResults: {} });
  g = A.saveHand(A.lockBids(g, [team(5), team(4)]), { tricks: [5, 8], nilResults: {} });
  g = A.saveHand(A.lockBids(g, [team(5), team(4)]), { tricks: [5, 8], nilResults: {} });
  g = A.addPenalty(g, { type: 'falseRenege', team: 1 });
  const edited = A.replaceHand(g, 2, { bids: [team(5), team(4)], tricks: [13, 0], nilResults: {}, renege: [false, false] });   // Boston in hand 2
  expect(replay(edited).status).toBe('over');
  const u = A.undo(edited);
  expect(u.events).toHaveLength(1); expect(u.draft).toMatchObject({ number: 2, tricks: [13, 0] });
  expect(replay(u)).toMatchObject({ status: 'active', lastHand: 1 });
});
it('undoPenalty takes back only a penalty that is the last event (review #3)', () => {
  const g1 = A.saveHand(g0, { tricks: [7, 6], nilResults: {} });
  expect(A.undoPenalty(A.addPenalty(g1, { type: 'falseRenege', team: 0 }))).toEqual(g1);
  expect(A.undoPenalty(g1)).toBe(g1);
});
it('a new game gets an id where crypto.randomUUID is missing, as on a plain-http address (review #6)', () => {
  Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true });
  try {
    const a = A.startGame(setup), b = A.startGame(setup);
    expect(a.id).toMatch(/^[0-9a-f]{32}$/); expect(a.id).not.toBe(b.id);
  } finally { delete crypto.randomUUID; }
});

// 2026-12-09: end early, renege on a saved hand
const twoHands = () => A.saveHand(A.lockBids(A.saveHand(g0, { tricks: [7, 6], nilResults: {} }), [team(5), team(4)]), { tricks: [6, 7], nilResults: {} }); // Us 121, Them 103
it('end early: no winner, totals kept, the hand in play kept inside the end event', () => {
  const g = A.lockBids(twoHands(), [team(4), team(5)]);
  const e = A.endEarly(g);
  expect(e.draft).toBeNull();
  expect(e.events.at(-1)).toEqual({ type: 'end', afterHand: 2, draft: g.draft });
  expect(replay(e)).toMatchObject({ status: 'over', winner: null, endedBy: 'early', totals: [121, 103], lastHand: 2 });
  expect(replay(A.endEarly(g0))).toMatchObject({ status: 'over', winner: null, endedBy: 'early', lastHand: 0 });
});
it('end early is a no-op on a finished game', () => {
  const won = A.saveHand(A.startGame({ ...setup, target: 200 }, { id: 'w' }), { tricks: [13, 0], nilResults: {} });
  expect(A.endEarly(won)).toBe(won);
});
it('keep playing (undo of an early end) restores the events and the hand in play', () => {
  const g = A.lockBids(twoHands(), [team(4), team(5)]);
  expect(A.undo(A.endEarly(g))).toEqual(g);
  expect(A.undo(A.endEarly(twoHands()))).toEqual(twoHands());
});
it('toggle renege on a saved hand rescores; toggling again restores', () => {
  const g = twoHands();
  const r = A.toggleHandRenege(g, 2, 0);
  expect(r.events[1].renege).toEqual([true, false]);
  expect(replay(r).totals).toEqual([20, 103]);  // hand 2's +51 becomes −50: set on 5
  expect(replay(A.toggleHandRenege(r, 2, 0)).totals).toEqual([121, 103]);
  expect(A.toggleHandRenege(g, 9, 0)).toBe(g);
});
