import { esc, TEAM_CLASS } from '../components.js';
import { rematchSetup } from '../../store/actions.js';
import { num } from '../format.js';

const lastGame = (data) => [...data.games].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)).at(-1) ?? null;

export function render({ data, game, derived }) {
  const playing = game && derived && derived.status === 'active';
  const resume = playing
    ? `<button class="resume" data-action="continue" data-testid="continue">
        <div class="top"><b>Continue</b><span class="lbl">Hand ${derived.nextHand} · to ${game.target}</span></div>
        <div class="mini2">${[0, 1].map((t) =>
          `<div class="${TEAM_CLASS[t]}"><span>${esc(game.teamNames[t])}</span><b>${num(derived.totals[t])}</b></div>`).join('')}</div>
      </button>`
    : '';
  const rematch = lastGame(data)
    ? '<button class="b2" data-action="rematch" data-testid="rematch">Rematch · same teams</button>'
    : '';
  return `<div class="screen home">
    <div class="logo">
      <div class="suit" aria-hidden="true">♠</div>
      <h1><span class="w w1">We</span><span class="w w2">Playnin'</span><span class="w w3">Spades</span></h1>
      <div class="tagline">Keep score. Settle arguments.</div>
    </div>
    <div class="homesheet">
      ${resume}
      <div class="homebtns">
        <button class="b1" data-action="new-game" data-testid="new-game">New game</button>
        ${rematch}
        <button class="b3" data-action="rulebook" data-testid="rulebook">Rulebook</button>
      </div>
    </div>
  </div>`;
}

export const actions = {
  continue: (ctx) => ctx.go(ctx.derived.status === 'over' ? 'gameover' : 'scoreboard'),
  'new-game': (ctx) => ctx.go('setup'),
  rematch: (ctx) => ctx.go('setup', { prefill: rematchSetup(lastGame(ctx.data)) }),
  rulebook: (ctx) => ctx.go('rulebook', { from: 'home' }),
};
