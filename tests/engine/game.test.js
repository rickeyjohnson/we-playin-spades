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
it('a renege counts in the set stat when it costs points', () => {
  const d = replay(G([H(1, null, [7, 6], { renege: [true, false] }), H(2, [team(5), team(4)], [8, 5], { renege: [false, true] })]));
  expect(d.totals).toEqual([53, 20]); expect(d.stats.sets).toEqual([0, 1]);   // hand 1 renege scores 0, not a set
});
