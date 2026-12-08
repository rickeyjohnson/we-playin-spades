// "Seat the table": four names around a table drawing, first dealer, team names, target (spec §8.2).

import { esc, header, TEAM_CLASS } from '../components.js';
import { TARGETS, DEFAULT_TARGET, targetSettings } from '../../engine/rules.js';
import { startGame } from '../../store/actions.js';

const MAX_NAME = 12;
const SEAT_POS = ['s-top', 's-right', 's-bot', 's-left'];
const DEFAULT_TEAMS = ['Us', 'Them'];

/** The form lives on ui.form.setup and is edited in place while typing, so inputs keep focus. */
function formOf(ui) {
  if (!ui.form.setup) {
    const p = ui.form.prefill;
    ui.form.setup = {
      seats: p ? [...p.seats] : ['', '', '', ''],
      teamNames: p ? [...p.teamNames] : [...DEFAULT_TEAMS],
      target: p?.target ?? DEFAULT_TARGET,
      firstDealer: p?.firstDealer ?? 0,
    };
  }
  return ui.form.setup;
}

const ready = (f) => f.seats.every((s) => s.trim() !== '');
const partners = (f, t) => {
  const [a, b] = [f.seats[t].trim(), f.seats[t + 2].trim()];
  return a || b ? `${a || '…'} & ${b || '…'}` : '';
};
export function derivedText(target) {
  const s = targetSettings(target);
  return `Nil ±${s.nil} · ${s.bagLimit} bags = −${Math.abs(s.bagPenalty)}`;
}

export function render({ ui }) {
  const f = formOf(ui);
  const seats = f.seats.map((name, i) => `
    <div class="seat ${TEAM_CLASS[i % 2]} ${SEAT_POS[i]}">
      <input data-input="seat" data-arg="${i}" data-testid="seat-${i}" maxlength="${MAX_NAME}" value="${esc(name)}"
        placeholder="Seat ${i + 1}" autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Seat ${i + 1} name">
      <button class="dd${f.firstDealer === i ? ' on' : ''}" data-action="dealer" data-arg="${i}" data-testid="dealer-${i}"
        aria-label="Seat ${i + 1} deals first" aria-pressed="${f.firstDealer === i}"><span>D</span></button>
    </div>`).join('');
  const teams = [0, 1].map((t) => `
    <label class="tf ${TEAM_CLASS[t]}"><small data-partners="${t}">${esc(partners(f, t))}</small>
      <input data-input="team" data-arg="${t}" data-testid="team-name-${t}" maxlength="${MAX_NAME}" value="${esc(f.teamNames[t])}"
        autocomplete="off" spellcheck="false" aria-label="Team ${t + 1} name"></label>`).join('');
  const targets = TARGETS.map((n) =>
    `<button class="${f.target === n ? 'on' : ''}" data-action="target" data-arg="${n}" data-testid="target-${n}">${n}</button>`).join('');

  return `<div class="screen">
    ${header({ title: 'New game', meta: 'Setup' })}
    <div class="pad">
      <div class="card tablecard">
        <div class="tbl">♠<small>deal goes ↻</small></div>
        ${seats}
      </div>
      <div class="tiny">Tap a seat to name it · tap D for first dealer</div>
      <div class="tfrow">${teams}</div>
      <div class="lbl mt">Play to</div>
      <div class="card seg">${targets}</div>
      <div class="derived" data-testid="derived">${derivedText(f.target)}</div>
    </div>
    <div class="spacer"></div>
    <button class="cta" data-action="start" data-testid="start"${ready(f) ? '' : ' disabled'}>Start game</button>
  </div>`;
}

export const actions = {
  input(ctx, el) {
    const f = formOf(ctx.ui);
    const i = Number(el.dataset.arg);
    const value = el.value.slice(0, MAX_NAME);
    if (value !== el.value) el.value = value;
    if (el.dataset.input === 'seat') f.seats[i] = value;
    else f.teamNames[i] = value;
    // Update only what depends on the names; no re-render, so the keyboard stays up.
    const root = el.closest('#app') ?? document;
    root.querySelector('[data-testid="start"]').disabled = !ready(f);
    for (const t of [0, 1]) root.querySelector(`[data-partners="${t}"]`).textContent = partners(f, t);
  },
  dealer(ctx, el) {
    formOf(ctx.ui).firstDealer = Number(el.dataset.arg);
    ctx.set({});
  },
  target(ctx, el) {
    formOf(ctx.ui).target = Number(el.dataset.arg);
    ctx.set({});
  },
  start(ctx) {
    const f = formOf(ctx.ui);
    if (!ready(f)) return;
    const game = startGame({
      seats: f.seats.map((s) => s.trim()),
      teamNames: f.teamNames.map((n, t) => n.trim() || DEFAULT_TEAMS[t]),
      target: f.target,
      firstDealer: f.firstDealer,
    });
    ctx.openGame(game);
    ctx.go('tricks');
  },
};
