// Replay a game's events into everything the screens show (spec §9.4, §9.5, §10).

import { scoreHand } from './scoring.js';
import { dealerFor } from './rules.js';

/** Checked only after a hand: at or above the target, higher score wins; an exact tie plays on. */
export function checkEnd(totals, target) {
  const reached = Math.max(...totals) >= target;
  if (!reached) return { over: false, winner: null, tied: false };
  if (totals[0] === totals[1]) return { over: false, winner: null, tied: true };
  return { over: true, winner: totals[0] > totals[1] ? 0 : 1, tied: false };
}

const PENALTY = { tableTalk: -10, falseRenege: -30 };

/** Derived state: totals, bags, warnings, history rows, next hand, end of game, stats. */
export function replay(game) {
  const totals = [0, 0];
  let bags = [0, 0];
  const warned = [false, false];
  const rows = [];
  const sets = [0, 0];
  let bestHand = null;
  let lastHand = 0;
  let status = 'active', winner = null, endedBy = null, tied = false;

  for (const ev of game.events) {
    if (ev.type === 'hand') {
      const result = scoreHand(ev, { target: game.target, bagsBefore: bags });
      const deltas = result.teams.map((r) => r.points);
      deltas.forEach((d, t) => { totals[t] += d; });
      bags = result.teams.map((r) => r.bagsAfter);
      lastHand = ev.number;
      rows.push({ kind: 'hand', number: ev.number, deltas, totals: [...totals], result });

      result.teams.forEach((r, t) => {
        if (r.lines.some((l) => ((l.kind === 'bid' || l.kind === 'blind') && !l.made) || (l.kind === 'renege' && l.points < 0))) sets[t] += 1;
        if (!bestHand || r.points > bestHand.points) bestHand = { team: t, points: r.points, number: ev.number };
      });

      if (result.boston && !result.boston.blocked) {
        status = 'over'; winner = result.boston.team; endedBy = 'boston'; tied = false;
        break;
      }
      const end = checkEnd(totals, game.target);
      tied = end.tied;
      if (end.over) {
        status = 'over'; winner = end.winner; endedBy = 'target';
        break;
      }
    } else if (ev.type === 'end') { // ended early: the game doesn't count, nobody wins
      status = 'over'; winner = null; endedBy = 'early'; tied = false;
      break;
    } else if (ev.type === 'tableTalk' || ev.type === 'falseRenege') {
      const warning = ev.type === 'tableTalk' && !warned[ev.team];
      if (warning) warned[ev.team] = true;
      const delta = warning ? 0 : PENALTY[ev.type];
      totals[ev.team] += delta;
      rows.push({ kind: 'penalty', type: ev.type, team: ev.team, delta, warning, totals: [...totals] });
    }
  }

  const nextHand = lastHand + 1;
  return {
    totals, bags, warned, rows, lastHand, nextHand,
    nextDealer: dealerFor(nextHand, game.firstDealer),
    status, winner, endedBy, tied,
    stats: { hands: rows.filter((r) => r.kind === 'hand').length, sets, bestHand },
  };
}
