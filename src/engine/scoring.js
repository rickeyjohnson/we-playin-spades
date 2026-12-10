// Score one hand, in the rulebook's order (spec §9.3, steps 0–6).

import { targetSettings } from './rules.js';
import { normalizeBid } from './bids.js';

const line = (kind, fields) => ({ kind, ...fields });

/** Step 3: the team's bid. Returns the bid lines and the bags they add. */
function bidLines({ B, Bb, Br }, T) {
  if (B === 0) return { lines: [], bags: 0 }; // double nil: tricks score nothing, no bags
  if (Bb === 0) {
    if (B === 10 && T === 10) return { lines: [line('ten', { blind: false, points: 200 })], bags: 0 };
    if (T >= B) return { lines: [line('bid', { amount: B, made: true, points: 10 * B })], bags: T - B };
    return { lines: [line('bid', { amount: B, made: false, points: -10 * B })], bags: 0 };
  }
  if (Br === 0) {
    if (T === B) {
      if (B === 10) return { lines: [line('ten', { blind: true, points: 400 })], bags: 0 };
      return { lines: [line('blind', { amount: B, made: true, points: 20 * B })], bags: 0 };
    }
    return { lines: [line('blind', { amount: B, made: false, points: -20 * B })], bags: 0 }; // 7.8.6: no bags
  }
  // One partner blind, one not.
  if (T === B) {
    if (B === 10) return { lines: [line('ten', { blind: false, points: 200 })], bags: 0 };
    return {
      lines: [line('blind', { amount: Bb, made: true, points: 20 * Bb }), line('bid', { amount: Br, made: true, points: 10 * Br })],
      bags: 0,
    };
  }
  if (T > B) {
    return {
      lines: [line('blind', { amount: Bb, made: false, points: -20 * Bb }), line('bid', { amount: Br, made: true, points: 10 * Br })],
      bags: T - B, // table ruling: extra tricks count as bags
    };
  }
  return {
    lines: [line('blind', { amount: Bb, made: false, points: -20 * Bb }), line('bid', { amount: Br, made: false, points: -10 * Br })],
    bags: 0,
  };
}

/**
 * hand = { number, bids: [TeamBid, TeamBid] | null, tricks: [t0, t1], nilResults, renege: [b, b] }
 * ctx  = { target, bagsBefore: [n, n] }
 * → { teams: [{ points, bagsAfter, lines }, …], boston: { team, blocked } | null }
 */
export function scoreHand(hand, ctx) {
  const settings = targetSettings(ctx.target);
  const handOne = hand.number === 1 || !hand.bids;
  const norm = handOne ? [null, null] : hand.bids.map(normalizeBid);
  const nilResults = hand.nilResults ?? {};

  let boston = null;
  for (const t of [0, 1]) {
    if (hand.tricks[t] === 13 && !hand.renege[t]) {
      const other = norm[1 - t];
      boston = { team: t, blocked: !!other?.doubleNil && !hand.renege[1 - t] };
    }
  }

  const teams = [0, 1].map((t) => {
    const T = hand.tricks[t];
    const lines = [];
    let added = 0;

    if (hand.renege[t]) { // renege = set (Appendix A, S = −10B): every bid scores as missed; nils and bags count for nothing
      if (handOne) lines.push(line('renege', { points: 0 })); // hand 1 has no bid to be set on
      else lines.push(line('renege', { amount: norm[t].B, points: bidLines(norm[t], 0).lines.reduce((sum, l) => sum + l.points, 0) }));
    } else if (handOne) {
      lines.push(line('hand1', { tricks: T, points: 10 * T }));
    } else if (boston?.team === t && boston.blocked) {
      lines.push(line('boston', { points: 130 }));
    } else {
      const bid = bidLines(norm[t], T);
      lines.push(...bid.lines);
      added = bid.bags;
      for (const n of norm[t].nils) {
        const made = nilResults[n.seat] !== 'broken';
        const value = n.blind ? settings.blindNil : settings.nil;
        lines.push(line('nil', { seat: n.seat, blind: n.blind, made, points: made ? value : -value }));
      }
      if (added > 0) lines.push(line('bags', { count: added, points: added }));
    }

    let bags = ctx.bagsBefore[t] + added;
    if (bags >= settings.bagLimit) {
      lines.push(line('bagPenalty', { points: settings.bagPenalty }));
      bags -= settings.bagLimit; // at most once per hand (7.4.5)
    }
    return { points: lines.reduce((sum, l) => sum + l.points, 0), bagsAfter: bags, lines };
  });

  return { teams, boston };
}
