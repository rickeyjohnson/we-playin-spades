// Enter tricks: one number per team (the other fills to 13), nil Made/Broken,
// a live points breakdown, Boston banner, Save (spec §8.3, §8.6).

import { esc, header, stepper, TEAM_CLASS } from '../components.js';
import { scoreHand } from '../../engine/scoring.js';
import { normalizeBid } from '../../engine/bids.js';
import { replay } from '../../engine/game.js';
import { saveHand, replaceHand } from '../../store/actions.js';
import { lineLabel, toastText, signed, partners, teamName, playerName, bidSummary } from '../format.js';

const clamp = (n) => Math.max(0, Math.min(13, n));

/** The hand being entered: the draft, or a past hand being edited (ui.form.editing). */
export function handInPlay(game, ui) {
  const n = ui?.form?.editing;
  if (!n) return game.draft;
  const e = game.events.find((x) => x.type === 'hand' && x.number === n);
  if (!e) return null;
  return { number: e.number, dealer: e.dealer, bids: ui.form.bids ?? e.bids, renege: ui.form.renege ?? e.renege, tricks: e.tricks, nilResults: e.nilResults };
}

/** Bags each team carried into hand `number`. */
export function bagsBefore(game, number) {
  const events = [];
  for (const e of game.events) {
    if (e.type === 'hand' && e.number >= number) break;
    events.push(e);
  }
  return replay({ ...game, events }).bags;
}

/** The form (tricks, nil results, which side was filled in) lives on ui.form.tricks. */
function formOf(ui, hand) {
  if (!ui.form.tricks) {
    let tricks = hand.tricks;
    if (!tricks) {
      const first = hand.bids ? clamp(normalizeBid(hand.bids[0]).B) : 7;
      tricks = [first, 13 - first];
    }
    const nilResults = {};
    for (const bid of hand.bids ?? []) for (const n of normalizeBid(bid).nils) nilResults[n.seat] = hand.nilResults?.[n.seat] ?? 'made';
    ui.form.tricks = { tricks: [...tricks], nilResults, auto: 1 };
  }
  return ui.form.tricks;
}

/** Everything the screen shows, computed from the form. */
export function evaluate(game, hand, form) {
  const norms = hand.bids ? hand.bids.map(normalizeBid) : [null, null];
  const nilResults = { ...form.nilResults };
  let error = null;
  norms.forEach((n, t) => {
    if (!n) return;
    if (form.tricks[t] === 0) for (const x of n.nils) nilResults[x.seat] = 'made'; // took nothing: every nil made
    if (n.doubleNil && form.tricks[t] > 0 && n.nils.every((x) => nilResults[x.seat] === 'made')) error = 'One of the nils must be broken';
  });
  const result = scoreHand(
    { number: hand.number, bids: hand.bids, tricks: form.tricks, nilResults, renege: hand.renege },
    { target: game.target, bagsBefore: bagsBefore(game, hand.number) },
  );
  return { norms, nilResults, result, error };
}

function teamBlock(game, hand, form, ev, t, editing) {
  const n = ev.norms[t];
  const T = form.tricks[t];
  const sub = hand.bids ? `bid ${bidSummary(game, hand.bids[t])}` : partners(game, t);
  const renege = hand.renege[t] && !editing ? '<i class="tag" data-testid="renege-tag">Renege</i>' : '';
  const renegeChip = editing // a past hand's renege flag is corrected here; the ⚑ sheet is for the hand in play
    ? `<div class="chips"><button class="chip${hand.renege[t] ? ' on' : ''}" data-action="renege" data-arg="${t}"
        data-testid="edit-renege-${t}" aria-pressed="${hand.renege[t]}">Renege</button></div>` : '';
  const boston = ev.result.boston?.team === t
    ? `<div class="bostonbar" data-testid="boston">${ev.result.boston.blocked ? 'Boston, but blocked' : 'Boston'}</div>` : '';
  const nils = (n?.nils ?? []).map((x) => {
    const value = ev.nilResults[x.seat];
    const locked = T === 0;
    const opt = (v, label) => `<button class="${value === v ? 'on' : ''}" data-action="nil" data-arg="${x.seat}:${v}"
      data-testid="nil-${x.seat}-${v}"${locked ? ' disabled' : ''} aria-pressed="${value === v}">${label}</button>`;
    return `<div class="niltog"><span class="l">${esc(playerName(game, x.seat))}'s ${x.blind ? 'blind nil' : 'nil'}</span>
      <span class="sw">${opt('made', 'Made')}${opt('broken', 'Broken')}</span></div>`;
  }).join('');
  const points = ev.result.teams[t].points;
  return `<div class="tk ${TEAM_CLASS[t]}">
    <div class="tkhead"><span>${esc(teamName(game, t))} took${renege}</span><small>${esc(sub)}</small></div>
    ${stepper({ value: T, min: 0, max: 13, action: 'tricks', arg: t, id: String(t), valueId: `tricks-${t}` })}
    ${boston}${nils}${renegeChip}
    <div class="tknote" data-testid="points-${t}">${form.auto === t ? 'Filled in · ' : ''}${signed(points)}</div>
  </div>`;
}

function breakdown(game, ev) {
  const col = (t) => {
    const r = ev.result.teams[t];
    const lines = r.lines.map((l) =>
      `<div class="l"><span>${esc(lineLabel(l, game))}</span><span${l.points < 0 ? ' class="neg"' : ''}>${signed(l.points)}</span></div>`).join('');
    return `<div class="t${t}"><div class="h"><small>${esc(teamName(game, t))}</small>${signed(r.points)}</div>${lines}</div>`;
  };
  return `<div class="card bd" data-testid="breakdown">${col(0)}${col(1)}</div>`;
}

export function render(ctx) {
  const { game, ui } = ctx;
  const hand = game && handInPlay(game, ui);
  if (!hand) return '<p class="todo">No hand in play</p>';
  const form = formOf(ui, hand);
  const ev = evaluate(game, hand, form);
  const notice = hand.bids
    ? breakdown(game, ev)
    : '<div class="card notice"><b>No bidding in hand 1</b>Each team scores 10 per trick. No bags, no sets.</div>';
  return `<div class="screen">
    ${ui.form.editing
      ? header({ title: `Edit hand ${hand.number}`, back: true })
      : header({ title: `Hand ${hand.number} · Tricks`, flag: true, flagLabel: '⚑ Penalty', back: true })}
    ${teamBlock(game, hand, form, ev, 0, !!ui.form.editing)}
    ${teamBlock(game, hand, form, ev, 1, !!ui.form.editing)}
    <div class="pad">${notice}</div>
    ${ev.error ? `<p class="err" data-testid="save-error">${ev.error}</p>` : ''}
    <div class="spacer"></div>
    <button class="cta" data-action="save" data-testid="save-hand"${ev.error ? ' disabled' : ''}>${ui.form.editing ? 'Save changes' : 'Save hand'}</button>
  </div>`;
}

export const actions = {
  tricks(ctx, el) {
    const form = formOf(ctx.ui, handInPlay(ctx.game, ctx.ui));
    const t = Number(el.dataset.arg);
    const v = clamp(form.tricks[t] + Number(el.dataset.delta));
    form.tricks = t === 0 ? [v, 13 - v] : [13 - v, v];
    form.auto = 1 - t;
    ctx.set({});
  },
  nil(ctx, el) {
    const form = formOf(ctx.ui, handInPlay(ctx.game, ctx.ui));
    const [seat, value] = el.dataset.arg.split(':');
    form.nilResults[seat] = value;
    ctx.set({});
  },
  renege(ctx, el) {
    const hand = handInPlay(ctx.game, ctx.ui);
    const t = Number(el.dataset.arg);
    ctx.ui.form.renege = hand.renege.map((v, i) => (i === t ? !v : v));
    ctx.set({});
  },
  back: (ctx) => ctx.go('scoreboard'),
  save(ctx) {
    const { game } = ctx;
    if (ctx.ui.form.editing) return saveEdit(ctx);
    const hand = game.draft;
    if (!hand) return; // already saved (double tap)
    const ev = evaluate(game, hand, formOf(ctx.ui, hand));
    if (ev.error) return;
    const saved = saveHand(game, { tricks: ctx.ui.form.tricks.tricks, nilResults: ev.nilResults });
    ctx.commit(saved);
    const d = replay(saved);
    const row = d.rows.find((r) => r.kind === 'hand' && r.number === hand.number);
    ctx.set({ toast: row ? { text: toastText(row.result, saved, hand.number), undo: true } : null });
    ctx.go(d.status === 'over' ? 'gameover' : 'scoreboard');
  },
};

/** Replace a past hand; replay recomputes every later hand and whether the game is over. */
function saveEdit(ctx) {
  const { game, ui } = ctx;
  const hand = handInPlay(game, ui);
  const ev = evaluate(game, hand, formOf(ui, hand));
  if (ev.error) return;
  const edited = replaceHand(game, hand.number, { bids: hand.bids, tricks: ui.form.tricks.tricks, nilResults: ev.nilResults, renege: hand.renege });
  ctx.commit(edited);
  const over = replay(edited).status === 'over';
  if (!over) ctx.set({ toast: { text: `Hand ${hand.number} updated` } });
  ctx.go(over ? 'gameover' : 'scoreboard');
}
