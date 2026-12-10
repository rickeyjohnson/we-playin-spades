// Game over: the winner's color fills the screen, final score, a few stats,
// Rematch / New game / See every hand / Undo last hand (spec §8.8).

import { esc, TEAM_CLASS } from '../components.js';
import { undo, rematchSetup } from '../../store/actions.js';
import { num, signed, partners, teamName } from '../format.js';

/** Ended early: no winner, neutral colors, and Keep playing takes the ending back. */
function renderEarly(game, d) {
  const best = d.stats.bestHand;
  const final = (t) => `<div><span>${esc(teamName(game, t))}</span><b data-testid="final-${t}">${num(d.totals[t])}</b></div>`;
  return `<div class="screen win none">
    <div class="go">
      <div class="gol" data-testid="gol">${d.lastHand ? `Hand ${d.lastHand} · ended early` : 'Ended early'}</div>
      <div class="gow" data-testid="winner">${esc("Doesn't count".toUpperCase())}</div>
      <div class="gop">No winner</div>
      <div class="final">${final(0)}<div class="dash">–</div>${final(1)}</div>
      <div class="stats two">
        <div><b data-testid="stat-hands">${d.stats.hands}</b><span>Hands</span></div>
        <div><b data-testid="stat-best">${best ? signed(best.points) : '0'}</b><span>Best hand${best ? ` · ${esc(teamName(game, best.team))}` : ''}</span></div>
      </div>
    </div>
    <div class="gobtns">
      <button class="w1" data-action="rematch" data-testid="rematch">Rematch</button>
      <button class="w2" data-action="new-game" data-testid="new-game">New game</button>
      <button class="w3" data-action="every-hand" data-testid="every-hand">See every hand</button>
      <button class="w3" data-action="keep-playing" data-testid="keep-playing">Keep playing</button>
    </div>
  </div>`;
}

export function render({ game, derived: d }) {
  if (!game || d.status !== 'over') return '<p class="todo">No finished game</p>';
  if (d.endedBy === 'early') return renderEarly(game, d);
  const w = d.winner;
  const l = 1 - w;
  const boston = d.endedBy === 'boston';
  const how = boston ? 'took all 13' : `reached ${game.target}`;
  const best = d.stats.bestHand;
  const final = (t) => `<div${t === l ? ' class="lose"' : ''}><span>${esc(teamName(game, t))}</span><b data-testid="final-${t}">${num(d.totals[t])}</b></div>`;
  return `<div class="screen win ${TEAM_CLASS[w]}">
    <div class="go">
      <div class="gol" data-testid="gol">Hand ${d.lastHand} · ${how}</div>
      ${boston ? '<div class="bostonbadge" data-testid="boston-badge">Boston</div>' : ''}
      <div class="gow" data-testid="winner">${esc(`${teamName(game, w)} win`.toUpperCase())}</div>
      <div class="gop">${esc(partners(game, w))}</div>
      <div class="final">${final(0)}<div class="dash">–</div>${final(1)}</div>
      ${boston ? '<div class="gonote">A Boston wins on the spot, even from behind. The only thing that stops it is a double nil made by the other team.</div>' : ''}
      <div class="stats">
        <div><b data-testid="stat-hands">${d.stats.hands}</b><span>Hands</span></div>
        <div><b data-testid="stat-sets">${d.stats.sets[l]}×</b><span>${esc(teamName(game, l))} set</span></div>
        <div><b data-testid="stat-best">${best ? signed(best.points) : '0'}</b><span>Best hand${best ? ` · ${esc(teamName(game, best.team))}` : ''}</span></div>
      </div>
    </div>
    <div class="gobtns">
      <button class="w1" data-action="rematch" data-testid="rematch">Rematch</button>
      <button class="w2" data-action="new-game" data-testid="new-game">New game</button>
      <button class="w3" data-action="every-hand" data-testid="every-hand">See every hand</button>
      <button class="w3" data-action="undo-last" data-testid="undo-last">Undo last hand</button>
    </div>
  </div>`;
}

export const actions = {
  rematch: (ctx) => ctx.go('setup', { prefill: rematchSetup(ctx.game) }),
  'new-game': (ctx) => ctx.go('setup'),
  'every-hand': (ctx) => ctx.go('scoreboard'),
  'keep-playing'(ctx) {
    ctx.commit(undo(ctx.game));
    ctx.go('scoreboard');
  },
  'undo-last'(ctx) {
    const g = undo(ctx.game);
    ctx.commit(g);
    ctx.go(g.draft ? 'tricks' : 'scoreboard');
  },
};
