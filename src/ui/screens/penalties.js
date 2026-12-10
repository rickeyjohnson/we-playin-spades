// The ⚑ sheet: renege, table talk, false renege call, misdeal/redeal (spec §8.7).
// A sheet module: opened with set({ sheet: 'penalties' }) over the Scoreboard or Tricks.

import { esc, sheet, TEAM_CLASS } from '../components.js';
import { addPenalty, redeal } from '../../store/actions.js';
import { teamName, playerName } from '../format.js';

function teamButtons(game, action, testid, { disabled = false, on = [false, false], warned = [false, false] } = {}) {
  return [0, 1].map((t) => `<button class="tbtn ${TEAM_CLASS[t]}${on[t] ? ' on' : ''}" data-action="${action}" data-arg="${t}"
    data-testid="${testid}-${t}"${disabled ? ' disabled' : ''} aria-pressed="${on[t]}"><span>${esc(teamName(game, t))}</span>${warned[t] ? '<i class="w" aria-label="warned">!</i>' : ''}</button>`).join('');
}

export function render({ game, derived }) {
  const { draft } = game;
  const dealer = draft ? draft.dealer : derived.nextDealer;
  return sheet(`<div class="headline">Penalties</div>
    <div class="card">
      <div class="pen"><div class="tx"><b>Renege</b><small>${draft ? "That team's bids don't score this hand" : 'Only while a hand is in play'}</small></div>
        ${teamButtons(game, 'renege', 'pen-renege', { disabled: !draft, on: draft ? draft.renege : [false, false] })}</div>
      <div class="pen"><div class="tx"><b>Table talk</b><small>1st time warning, then −10</small></div>
        ${teamButtons(game, 'talk', 'pen-talk', { warned: derived.warned })}</div>
      <div class="pen"><div class="tx"><b>False renege call</b><small>Calling team −30</small></div>
        ${teamButtons(game, 'false-call', 'pen-false')}</div>
      <div class="pen"><div class="tx"><b>Misdeal / no spades</b><small>Void the hand · ${esc(playerName(game, dealer))} deals again</small></div>
        <button class="tbtn k" data-action="redeal" data-testid="pen-redeal"${draft ? '' : ' disabled'}>Redeal</button></div>
    </div>
    <button class="cta" data-action="done" data-testid="pen-done">Done</button>`);
}

const penalty = (type) => (ctx, el) => {
  ctx.commit(addPenalty(ctx.game, { type, team: Number(el.dataset.arg) }));
  ctx.set({ toast: null }); // the toast's Undo was for the saved hand; it no longer is the last thing
};

export const actions = {
  renege: penalty('renege'),
  talk: penalty('tableTalk'),
  'false-call': penalty('falseRenege'),
  redeal(ctx) {
    ctx.commit(redeal(ctx.game));
    ctx.go('scoreboard');
  },
  done: (ctx) => ctx.set({ sheet: null }),
  'close-sheet': (ctx) => ctx.set({ sheet: null }),
};
