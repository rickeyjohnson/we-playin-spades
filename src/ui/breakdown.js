// How a hand's points add up, line by line, for both teams: on the tricks screen while a hand
// is entered, and under a saved hand in the scoreboard history.

import { esc } from './components.js';
import { lineLabel, signed, teamName } from './format.js';

export function pointsBreakdown(game, result, { testid = 'breakdown', card = true } = {}) {
  const col = (t) => {
    const r = result.teams[t];
    const lines = r.lines.map((l) =>
      `<div class="l"><span>${esc(lineLabel(l, game))}</span><span${l.points < 0 ? ' class="neg"' : ''}>${signed(l.points)}</span></div>`).join('');
    return `<div class="t${t}"><div class="h"><small>${esc(teamName(game, t))}</small>${signed(r.points)}</div>${lines}</div>`;
  };
  return `<div class="${card ? 'card ' : ''}bd" data-testid="${testid}">${col(0)}${col(1)}</div>`;
}
