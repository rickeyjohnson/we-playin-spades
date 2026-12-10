// Words and numbers for the screens: names, signed points, breakdown lines, toasts.

import { targetSettings, teamOfSeat } from '../engine/rules.js';
import { normalizeBid } from '../engine/bids.js';

export const playerName = (game, seat) => game.seats[seat];
export const teamName = (game, team) => game.teamNames[team];
export const partners = (game, team) => `${game.seats[team]} & ${game.seats[team + 2]}`;

/** A score or total: negatives use U+2212 (−10), positives stay bare. */
export const num = (n) => (n < 0 ? `−${Math.abs(n)}` : `${n}`);

/** +51, −39 (U+2212), 0. */
export function signed(n) {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return '0';
}

/** One line of the points breakdown. */
export function lineLabel(line, game) {
  switch (line.kind) {
    case 'hand1': return `Took ${line.tricks}`;
    case 'renege': return line.amount ? `Renege · set on ${line.amount}` : 'Renege';
    case 'boston': return 'Boston (blocked)';
    case 'ten': return line.blind ? 'Blind ten' : 'Ten';
    case 'blind': return `Blind ${line.amount} ${line.made ? 'made' : 'missed'}`;
    case 'bid': return `Bid ${line.amount} ${line.made ? 'made' : 'set'}`;
    case 'nil': return `${playerName(game, line.seat)}'s ${line.blind ? 'blind nil' : 'nil'}${line.made ? '' : ' broken'}`;
    case 'bags': return `${line.count} ${line.count === 1 ? 'bag' : 'bags'}`;
    case 'bagPenalty': return 'Bag penalty';
    default: return line.kind;
  }
}

/** What the Scoreboard toast says after a save; the first match wins. */
export function toastText(result, game, number) {
  if (result.boston) return result.boston.blocked ? 'Boston, but blocked' : 'Boston!';
  for (const t of [0, 1]) {
    if (result.teams[t].lines.some((l) => l.kind === 'bagPenalty')) {
      const { bagLimit, bagPenalty } = targetSettings(game.target);
      return `${teamName(game, t)} hit ${bagLimit} bags · −${Math.abs(bagPenalty)} · ${result.teams[t].bagsAfter} carry over`;
    }
  }
  for (const t of [0, 1]) {
    const broken = result.teams[t].lines.find((l) => l.kind === 'nil' && !l.made);
    if (broken) return lineLabel({ ...broken, blind: !!broken.blind }, game);
  }
  for (const t of [0, 1]) {
    const renege = result.teams[t].lines.find((l) => l.kind === 'renege');
    if (renege) return `${teamName(game, t)} reneged${renege.points < 0 ? ' · set' : ''}`;
  }
  for (const t of [0, 1]) {
    if (result.teams[t].lines.some((l) => (l.kind === 'bid' || l.kind === 'blind') && !l.made)) return `${teamName(game, t)} got set`;
  }
  return `Hand ${number} saved`;
}

/** A team's locked bid in a few words: "5", "6 blind", "6 + Kim nil", "Double nil". */
export function bidSummary(game, bid) {
  const n = normalizeBid(bid);
  const nils = n.nils.map((x) => `${playerName(game, x.seat)} ${x.blind ? 'blind nil' : 'nil'}`);
  if (n.doubleNil) return `Double nil (${nils.join(', ')})`;
  let s = `${n.B}`;
  if (n.Bb > 0) s += n.Br === 0 ? ' blind' : ` (${n.Bb} blind)`;
  return [s, ...nils].join(' + ');
}

export const dealerLine = (game, dealer) =>
  `${playerName(game, dealer)} deals · ${teamName(game, teamOfSeat(dealer))} bid first`;
