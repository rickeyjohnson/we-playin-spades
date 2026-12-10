// The ⚑ sheet: renege, table talk, false renege call, misdeal/redeal (spec §8.7).
// A sheet module: opened with set({ sheet: 'penalties' }) over the Scoreboard or Tricks.

import { esc, sheet, TEAM_CLASS } from '../components.js';
import { addPenalty, redeal, undoPenalty } from '../../store/actions.js';
import { teamName, playerName } from '../format.js';

function teamButtons(game, action, testid, { disabled = false, on = [false, false], warned = [false, false] } = {}) {
  return [0, 1].map((t) => `<button class="tbtn ${TEAM_CLASS[t]}${on[t] ? ' on' : ''}" data-action="${action}" data-arg="${t}"
    data-testid="${testid}-${t}"${disabled ? ' disabled' : ''} aria-pressed="${on[t]}"><span>${esc(teamName(game, t))}</span>${warned[t] ? '<i class="w" aria-label="warned">!</i>' : ''}</button>`).join('');
}

export function render({ game, derived, ui }) {
  const { draft } = game;
  const dealer = draft ? draft.dealer : derived.nextDealer;
  const note = ui.penaltyNote
    ? `<div class="card pennote" data-testid="pen-note"><span>${esc(ui.penaltyNote)}</span>
        <button data-action="pen-undo" data-testid="pen-undo">Undo</button></div>`
    : '';
  return sheet(`<div class="headline">Penalties</div>${note}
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

// Any penalty clears the Scoreboard toast: its Undo was for the saved hand, no longer the last thing.
const penalty = (type) => (ctx, el) => {
  const team = Number(el.dataset.arg);
  const what = type === 'falseRenege' ? 'false renege call \u00b7 \u221230'
    : ctx.derived.warned[team] ? 'table talk \u00b7 \u221210' : 'table talk \u00b7 warning';
  ctx.commit(addPenalty(ctx.game, { type, team }));
  ctx.set({ toast: null, penaltyNote: `${teamName(ctx.game, team)} ${what}` });
};

export const actions = {
  renege(ctx, el) { // a flag on the hand in play; tapping again clears it
    ctx.commit(addPenalty(ctx.game, { type: 'renege', team: Number(el.dataset.arg) }));
    ctx.set({ toast: null });
  },
  talk: penalty('tableTalk'),
  'false-call': penalty('falseRenege'),
  'pen-undo'(ctx) {
    ctx.commit(undoPenalty(ctx.game));
    ctx.set({ penaltyNote: null });
  },
  redeal(ctx) {
    ctx.commit(redeal(ctx.game));
    ctx.go('scoreboard');
  },
  done: (ctx) => ctx.set({ sheet: null, penaltyNote: null }),
  'close-sheet': (ctx) => ctx.set({ sheet: null, penaltyNote: null }),
};
