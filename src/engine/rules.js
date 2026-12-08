// Values and seating rules that come straight from the rulebook (spec §9.1, §9.2).

export const TARGETS = [200, 250, 300, 400, 500];
export const DEFAULT_TARGET = 500;

/** Nil value, blind nil value, bag limit and bag penalty for a target score. */
export function targetSettings(target) {
  const nil = target < 400 ? 50 : 100;
  const bagLimit = target / 50;
  return { nil, blindNil: nil * 2, bagLimit, bagPenalty: -10 * bagLimit };
}

/** Dealer of hand n: the deal passes clockwise, one seat per hand. */
export function dealerFor(handNumber, firstDealer) {
  return (firstDealer + handNumber - 1) % 4;
}

/** Dealer bids first, then clockwise. */
export function biddingOrder(dealer) {
  return [0, 1, 2, 3].map((i) => (dealer + i) % 4);
}

/** Seats 0 and 2 are team 0; seats 1 and 3 are team 1. */
export function teamOfSeat(seat) {
  return seat % 2;
}

export function seatsOfTeam(team) {
  return [team, team + 2];
}
