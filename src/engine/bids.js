// Bids: turn either bid form into one shape, check it against the rulebook,
// and limit what each player can bid in individual mode (spec §8.4).

import { seatsOfTeam } from './rules.js';

export const BID_ERRORS = {
  over: "A team can't bid more than 13",
  nilPartner: "The nil bidder's partner must bid at least 4",
  board: 'Board: a team must bid at least 4',
};

/**
 * B = sum of non-nil bids (0 for a double nil), Bb = blind part, Br = regular part.
 * In team mode, Blind means every non-nil bid on the team is blind.
 */
export function normalizeBid(bid) {
  if (bid.mode === 'team') {
    const nils = bid.nils.map(({ seat, blind }) => ({ seat, blind: !!blind }));
    const doubleNil = nils.length === 2;
    const B = doubleNil ? 0 : bid.amount ?? 0;
    const Bb = bid.blind ? B : 0;
    return { B, Bb, Br: B - Bb, nils, doubleNil };
  }
  const bidders = bid.players.filter((pl) => !pl.nil);
  const nils = bid.players.filter((pl) => pl.nil).map(({ seat, blind }) => ({ seat, blind: !!blind }));
  const B = bidders.reduce((sum, pl) => sum + pl.amount, 0);
  const Bb = bidders.filter((pl) => pl.blind).reduce((sum, pl) => sum + pl.amount, 0);
  return { B, Bb, Br: B - Bb, nils, doubleNil: nils.length === 2 };
}

/** Over 13 first, then the nil partner's minimum, then Board. */
export function validateBid(bid) {
  const { B, nils } = normalizeBid(bid);
  let error = null;
  if (B > 13) error = BID_ERRORS.over;
  else if (nils.length === 1 && B < 4) error = BID_ERRORS.nilPartner;
  else if (nils.length === 0 && B < 4) error = BID_ERRORS.board;
  return { ok: error === null, error };
}

/** Allowed range for one non-nil player's bid in individual mode. */
export function playerRange(bid, seat, order) {
  const [a, b] = seatsOfTeam(seat % 2);
  const partnerSeat = seat === a ? b : a;
  const partner = bid.players.find((pl) => pl.seat === partnerSeat);
  if (partner?.nil) return { min: 4, max: 13 };
  const bidsSecond = order.indexOf(seat) > order.indexOf(partnerSeat);
  if (bidsSecond && partner) {
    const first = partner.amount;
    return { min: Math.max(1, 4 - first), max: 13 - first };
  }
  return { min: 1, max: 13 };
}
