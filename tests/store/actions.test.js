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
