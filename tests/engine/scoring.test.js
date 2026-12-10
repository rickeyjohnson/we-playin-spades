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
  ['#19 renege = set (Appendix A: S = −10B), no bags', [team(5), F], [8, 5], { renege: [true, false] }, 0, -50, 0],
  ['renege on a blind bid = blind missed', [team(6, { blind: true }), F], [6, 7], { renege: [true, false] }, 0, -120, 0],
  ['renege on one blind, one not', [ind(p(0, 3, { blind: true }), p(2, 2)), F], [5, 8], { renege: [true, false] }, 0, -80, 0],
  ['renege on a Ten = set on 10', [team(10), F], [10, 3], { renege: [true, false] }, 0, -100, 0],
  ['renege with a nil: the bid is set, the nil counts for nothing', [F, team(6, { nils: [nil(3)] })], [6, 7], { renege: [false, true], nilResults: K }, 1, -60, 0],
  ['renege on a double nil scores 0', [F, team(null, { nils: [nil(1), nil(3)] })], [13, 0], { renege: [false, true], nilResults: { 1: 'made', 3: 'made' } }, 1, 0, 0],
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
it('renege line', () => expect(s([team(5), F], [8, 5], { renege: [true, false], bagsBefore: [9, 0] }).teams[0].lines).toEqual([
  { kind: 'renege', amount: 5, points: -50 },
]));
it('reneging team cannot Boston', () => expect(s([team(5), F], [13, 0], { renege: [true, false] }).boston).toBeNull());
it('lines', () => expect(s([F, team(6, { nils: [nil(3)] })], [6, 7], { nilResults: KB }).teams[1].lines).toEqual([
  { kind: 'bid', amount: 6, made: true, points: 60 },
  { kind: 'nil', seat: 3, blind: false, made: false, points: -100 },
  { kind: 'bags', count: 1, points: 1 },
]));
