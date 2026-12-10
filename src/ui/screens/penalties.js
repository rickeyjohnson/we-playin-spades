// The ⚑ sheet: renege (on the hand in play or any saved hand), table talk, false renege call,
// misdeal/redeal, end game early (spec §8.7; 2026-12-09 design).
// A sheet module: opened with set({ sheet: 'penalties' }) over the Scoreboard or Tricks.

import { esc, sheet, TEAM_CLASS } from '../components.js';
import { addPenalty, redeal, undoPenalty, endEarly, toggleHandRenege } from '../../store/actions.js';
import { replay } from '../../engine/game.js';
import { num, teamName, playerName } from '../format.js';

/** Which hand the Renege row is on: ui.renegeHand, else the hand in play, else the last saved hand. */
function renegePick(game, derived, ui) {
  const max = game.draft ? game.draft.number : derived.lastHand;
  const n = Math.min(Math.max(ui.renegeHand ?? max, 1), Math.max(max, 1));
  const inPlay = !!game.draft && n === game.draft.number;
  const saved = game.events.find((e) => e.type === 'hand' && e.number === n);
  return { n, max, inPlay, flags: inPlay ? game.draft.renege : saved?.renege ?? [false, false] };
}

function confirmEnd(game, d) {
  const score = `${teamName(game, 0)} ${num(d.totals[0])} – ${teamName(game, 1)} ${num(d.totals[1])}`;
  const after = d.lastHand ? `After hand ${d.lastHand} · to ${game.target}` : `No hands played · to ${game.target}`;
  const dropped = game.draft?.bids ? ` Hand ${game.draft.number}'s bids are dropped.` : '';
  return sheet(`<div class="headline">End this game?</div>
    <div class="card confirm" data-testid="end-confirm"><b>${esc(score)}</b><small>${esc(after)}</small>
      <p>${esc(`It won't count, and nobody wins.${dropped} Changed your mind? Tap Keep playing on the final screen.`)}</p></div>
    <button class="cta tight" data-action="end-game" data-testid="end-game">End game</button>
    <button class="cta alt" data-action="end-cancel" data-testid="end-cancel">Keep playing</button>`);
}

function teamButtons(game, action, testid, { disabled = false, on = [false, false], warned = [false, false] } = {}) {
  return [0, 1].map((t) => `<button class="tbtn ${TEAM_CLASS[t]}${on[t] ? ' on' : ''}" data-action="${action}" data-arg="${t}"
    data-testid="${testid}-${t}"${disabled ? ' disabled' : ''} aria-pressed="${on[t]}"><span>${esc(teamName(game, t))}</span>${warned[t] ? '<i class="w" aria-label="warned">!</i>' : ''}</button>`).join('');
}

export function render({ game, derived, ui }) {
  if (ui.confirmEnd) return confirmEnd(game, derived);
  const { draft } = game;
  const r = renegePick(game, derived, ui);
  const dealer = draft ? draft.dealer : derived.nextDealer;
  const note = ui.penaltyNote
    ? `<div class="card pennote" data-testid="pen-note"><span>${esc(ui.penaltyNote)}</span>
        <button data-action="pen-undo" data-testid="pen-undo">Undo</button></div>`
    : '';
  return sheet(`<div class="headline">Penalties</div>${note}
    <div class="card">
      <div class="pen"><div class="tx"><b>Renege</b>
          <div class="hpick"><button data-action="renege-hand" data-delta="-1" data-testid="pen-hand-prev" aria-label="Earlier hand"${r.n <= 1 ? ' disabled' : ''}>‹</button>
            <span data-testid="pen-hand">Hand ${r.n}</span>
            <button data-action="renege-hand" data-delta="1" data-testid="pen-hand-next" aria-label="Later hand"${r.n >= r.max ? ' disabled' : ''}>›</button></div>
          <small data-testid="sheet-renege-note">${r.inPlay ? "That team's bids don't score this hand" : 'Already saved · scores after it update'}</small></div>
        ${teamButtons(game, 'renege', 'pen-renege', { disabled: r.max < 1, on: r.flags })}</div>
      <div class="pen"><div class="tx"><b>Table talk</b><small>1st time warning, then −10</small></div>
        ${teamButtons(game, 'talk', 'pen-talk', { warned: derived.warned })}</div>
      <div class="pen"><div class="tx"><b>False renege call</b><small>Calling team −30</small></div>
        ${teamButtons(game, 'false-call', 'pen-false')}</div>
      <div class="pen"><div class="tx"><b>Misdeal / no spades</b><small>Void the hand · ${esc(playerName(game, dealer))} deals again</small></div>
        <button class="tbtn k" data-action="redeal" data-testid="pen-redeal"${draft ? '' : ' disabled'}>Redeal</button></div>
      <div class="pen"><div class="tx"><b>End game early</b><small>Doesn't count · no winner</small></div>
        <button class="tbtn k" data-action="end-ask" data-testid="pen-end">End</button></div>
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
  'renege-hand'(ctx, el) {
    const r = renegePick(ctx.game, ctx.derived, ctx.ui);
    ctx.set({ renegeHand: Math.min(Math.max(r.n + Number(el.dataset.delta), 1), r.max) });
  },
  renege(ctx, el) { // a flag on the picked hand; tapping again clears it
    const team = Number(el.dataset.arg);
    const r = renegePick(ctx.game, ctx.derived, ctx.ui);
    if (r.inPlay) {
      ctx.commit(addPenalty(ctx.game, { type: 'renege', team }));
      ctx.set({ toast: null });
      return;
    }
    const g = toggleHandRenege(ctx.game, r.n, team);
    ctx.commit(g);
    if (replay(g).status === 'over') ctx.go('gameover'); // a renege cancels a negative hand too (8.2.4), so a later hand can now reach the target
    else ctx.set({ toast: null, renegeHand: r.n });
  },
  'end-ask': (ctx) => ctx.set({ confirmEnd: true }),
  'end-cancel': (ctx) => ctx.set({ confirmEnd: false }),
  'end-game'(ctx) {
    ctx.commit(endEarly(ctx.game));
    ctx.go('gameover');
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
  done: (ctx) => ctx.set({ sheet: null, penaltyNote: null, confirmEnd: false, renegeHand: null }),
  'close-sheet': (ctx) => ctx.set({ sheet: null, penaltyNote: null, confirmEnd: false, renegeHand: null }),
};
