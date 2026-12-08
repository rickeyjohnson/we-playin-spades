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
