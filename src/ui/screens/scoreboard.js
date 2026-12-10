// Home base during a game: both scores, bags, what's next, history (spec §8.5).

import { esc, header, toast, TEAM_CLASS } from '../components.js';
import { pointsBreakdown } from '../breakdown.js';
import { targetSettings } from '../../engine/rules.js';
import { undo } from '../../store/actions.js';
import { num, signed, partners, teamName, playerName, bidSummary, dealerLine } from '../format.js';

function teamBlock(game, d, t, deltas) {
  const { bagLimit } = targetSettings(game.target);
  const bags = d.bags[t];
  const lead = d.totals[t] - d.totals[1 - t];
  const segs = Array.from({ length: bagLimit }, (_, i) => `<i${i < Math.min(bags, bagLimit) ? ' class="on"' : ''}></i>`).join('');
  return `<div class="team ${TEAM_CLASS[t]}">
    ${lead > 0 ? `<span class="leadtag" data-testid="lead">+${lead}</span>` : ''}
    <div class="tname">${esc(teamName(game, t))}${deltas ? `<span class="delta" data-testid="delta-${t}">${signed(deltas[t])}</span>` : ''}</div>
    <div class="players">${esc(partners(game, t))}</div>
    <div class="score" data-testid="score-${t}">${num(d.totals[t])}</div>
    <div class="bags" aria-hidden="true">${segs}</div>
    <div class="baglabel" data-testid="bags-${t}">${bags > bagLimit ? `${bags} bags` : `${bags} of ${bagLimit} bags`}</div>
  </div>`;
}

function nextCard(game, d) {
  const { draft } = game;
  let body;
  if (!draft) {
    body = `<div class="lbl">Hand ${d.nextHand}</div><p>${esc(dealerLine(game, d.nextDealer))}</p>`;
  } else if (!draft.bids) {
    body = `<div class="lbl">Hand ${draft.number}</div><p>${esc(playerName(game, draft.dealer))} deals · no bidding</p>`;
  } else {
    const flags = [0, 1].filter((t) => draft.renege[t]).map((t) => `${teamName(game, t)} reneged`);
    body = `<div class="lbl">Hand ${draft.number} · ${esc(playerName(game, draft.dealer))} deals · bids locked</div>
      <div class="bidline">${[0, 1].map((t) =>
        `<span class="${TEAM_CLASS[t]}">${esc(teamName(game, t))} ${esc(bidSummary(game, draft.bids[t]))}</span>`).join('')}</div>
      ${flags.length ? `<p>${esc(flags.join(' · '))}</p>` : ''}`;
  }
  return `<section class="card next" data-testid="next">${body}</section>`;
}

/** Under an open hand: the bids and tricks, each team's points line by line, and Edit. */
function handDetail(game, r) {
  const ev = game.events.find((e) => e.type === 'hand' && e.number === r.number);
  const bids = ev.bids
    ? `Bids · ${teamName(game, 0)} ${bidSummary(game, ev.bids[0])} · ${teamName(game, 1)} ${bidSummary(game, ev.bids[1])}`
    : 'No bidding';
  return `<div class="hx card" data-testid="why-${r.number}">
    <div class="hxbids">${esc(`${bids} · took ${ev.tricks[0]}–${ev.tricks[1]}`)}</div>
    ${pointsBreakdown(game, r.result, { testid: `bd-${r.number}`, card: false })}
    <button class="hxedit" data-action="edit" data-arg="${r.number}" data-testid="edit-${r.number}">Edit hand ${r.number}</button>
  </div>`;
}

function historyRows(game, d, openHand) {
  const rows = d.rows.map((r) => {
    if (r.kind === 'hand') {
      const open = r.number === openHand;
      const cell = (t) => `<span><i${r.deltas[t] < 0 ? ' class="neg"' : ''}>${signed(r.deltas[t])}</i><b>${num(r.totals[t])}</b></span>`;
      return `<button class="hrow${open ? ' open' : ''}" data-action="hand" data-arg="${r.number}" data-testid="row-${r.number}"
        aria-expanded="${open}" aria-label="Hand ${r.number} points"><span>${r.number}</span>${cell(0)}${cell(1)}</button>${open ? handDetail(game, r) : ''}`;
    }
    const what = r.type === 'tableTalk' ? 'table talk' : 'false renege call';
    const amount = r.warning ? 'warning' : signed(r.delta);
    return `<div class="hrow pen" data-testid="penalty-row"><span>!</span><span style="grid-column: span 2">${esc(teamName(game, r.team))} ${what} · ${amount}</span></div>`;
  }).join('');
  if (!rows) return '';
  return `<section class="history">
    <div class="hrow head"><span>#</span><span>${esc(teamName(game, 0))}</span><span>${esc(teamName(game, 1))}</span></div>
    ${rows}</section>`;
}

export function render({ game, derived: d, ui }) {
  if (!game) return '<p class="todo">No game in progress</p>';
  const lastHandRow = [...d.rows].reverse().find((r) => r.kind === 'hand');
  let note = '';
  if (ui.toast) note = toast(ui.toast);
  else if (d.tied && d.status === 'active') note = toast({ text: `Tied at ${num(d.totals[0])}. Play another hand.` });
  const over = d.status === 'over';
  const cta = over
    ? '<button class="cta sticky" data-action="see-result" data-testid="main-cta">See result</button>'
    : `<button class="cta sticky" data-action="main" data-testid="main-cta">${game.draft ? 'Enter tricks' : 'Enter bids'}</button>`;
  return `<div class="screen">
    ${header({ meta: `To ${game.target}`, flag: !over })}
    ${note}
    <section class="teams">${teamBlock(game, d, 0, lastHandRow?.deltas)}${teamBlock(game, d, 1, lastHandRow?.deltas)}</section>
    ${over ? '' : nextCard(game, d)}
    ${historyRows(game, d, ui.openHand)}
    <div class="spacer"></div>
    ${cta}
  </div>`;
}

export const actions = {
  main: (ctx) => ctx.go(ctx.game.draft ? 'tricks' : 'bids'),
  hand(ctx, el) { // open a hand to see its points; tap again to close; one open at a time
    const n = Number(el.dataset.arg);
    ctx.set({ openHand: ctx.ui.openHand === n ? null : n });
  },
  edit(ctx, el) {
    const n = Number(el.dataset.arg);
    ctx.go(n === 1 ? 'tricks' : 'bids', { editing: n });
  },
  'see-result': (ctx) => ctx.go('gameover'),
  undo(ctx) {
    const g = undo(ctx.game);
    ctx.commit(g);
    if (g.draft) ctx.go('tricks');
    else ctx.set({ toast: null });
  },
};
