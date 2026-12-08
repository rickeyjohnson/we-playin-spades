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
