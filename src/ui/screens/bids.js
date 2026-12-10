// Bids for hand 2 onward: team mode (default) or individual mode, with nil,
// blind nil, double nil, Board and Ten (spec §8.4).

import { esc, header, stepper, sheet, TEAM_CLASS } from '../components.js';
import { biddingOrder, seatsOfTeam, teamOfSeat, targetSettings } from '../../engine/rules.js';
import { normalizeBid, validateBid, playerRange } from '../../engine/bids.js';
import { lockBids, setBidMode } from '../../store/actions.js';
import { teamName, playerName, partners } from '../format.js';

const ORDINAL = ['1st', '2nd', '3rd', '4th'];
const clampTo = (v, { min, max }) => Math.max(min, Math.min(v, max));

const teamDefault = () => ({ mode: 'team', amount: 4, blind: false, nils: [] });
const indDefault = (t) => ({ mode: 'individual', players: seatsOfTeam(t).map((seat) => ({ seat, amount: 2, blind: false, nil: false })) });
const defaults = (mode) => ({ mode, bids: [0, 1].map((t) => (mode === 'team' ? teamDefault() : indDefault(t))), picker: null });

/** Which hand is being bid, and who deals it: the next hand, or a past hand being edited. */
export function handToBid(game, derived, ui) {
  const n = ui?.form?.editing;
  if (n) {
    const e = game.events.find((x) => x.type === 'hand' && x.number === n);
    return { number: n, dealer: e.dealer, bids: e.bids };
  }
  return { number: derived.nextHand, dealer: derived.nextDealer, bids: null };
}

/** Form state from bids already recorded (editing a past hand). */
function fromRecorded(bids) {
  const copy = structuredClone(bids).map((b) => (b.mode === 'team' && b.amount === null ? { ...b, amount: 4 } : b));
  return { mode: copy[0].mode, bids: copy, picker: null };
}

/** The form lives on ui.form.bids; it opens in the game's last-used mode. */
function formOf(ui, game) {
  if (!ui.form.bidForm) {
    const recorded = ui.form.editing && handToBid(game, null, ui).bids;
    ui.form.bidForm = recorded ? fromRecorded(recorded) : defaults(game.bidMode ?? 'team');
  }
  return ui.form.bidForm;
}

/** The bids as they'd be locked (double nil → amount null). */
function finalBids(form) {
  return form.bids.map((b) => (b.mode === 'team' && b.nils.length === 2 ? { ...b, amount: null } : b));
}

/** Keep every non-nil player's bid inside the range the rules allow. */
function clampIndividual(bid, order) {
  for (const pl of bid.players) if (!pl.nil) pl.amount = clampTo(pl.amount, playerRange(bid, pl.seat, order));
}

function badgeFor(bid, n) {
  if (n.doubleNil) return 'Double nil';
  if (bid.mode === 'team' && bid.blind) return 'Blind';
  if (n.B === 10) return 'Ten';
  if (n.B === 4 && n.nils.length === 0) return 'Board';
  return '';
}

function teamNote(game, bid, n, t) {
  if (n.doubleNil) return "No team bid · Board doesn't apply";
  if (n.nils.length === 1) {
    const partner = seatsOfTeam(t).find((s) => s !== n.nils[0].seat);
    return `${playerName(game, partner)}'s bid · at least 4`;
  }
  if (bid.blind) return n.B === 10 ? 'Exactly 10 = 400 · miss = −200, no bags' : `Exactly ${n.B} = +${20 * n.B} · miss = −${20 * n.B}, no bags`;
  if (n.B === 10) return 'Exactly 10 = 200 · 11+ scores normally';
  if (n.B === 4) return 'Lowest a team can bid';
  return '';
}

function nilPill(game, x, settings) {
  const value = x.blind ? settings.blindNil : settings.nil;
  return `<div class="nilpill" data-testid="nilpill-${x.seat}">${esc(playerName(game, x.seat))}
    <small>${x.blind ? 'Blind nil' : 'Nil'} · ±${value}</small>
    <button data-action="unnil" data-arg="${x.seat}" data-testid="unnil-${x.seat}" aria-label="Remove nil">✕</button></div>`;
}

function teamBlock(game, form, t, first, settings) {
  const bid = form.bids[t];
  const n = normalizeBid(finalBids(form)[t]);
  const badge = badgeFor(bid, n);
  const pills = n.nils.map((x) => nilPill(game, x, settings)).join('');
  const counter = n.doubleNil ? '' : stepper({ value: bid.amount, min: 4, max: 13, action: 'amount', arg: t, id: `bid-${t}`, valueId: `bid-${t}` });
  const note = teamNote(game, bid, n, t);
  return `<div class="tk ${TEAM_CLASS[t]}" data-testid="team-block-${t}">
    <div class="tkhead"><span>${esc(teamName(game, t))} bid${badge ? `<i class="badge" data-testid="badge-${t}">${badge}</i>` : ''}</span>
      <small>${first ? 'Bids first' : esc(partners(game, t))}</small></div>
    ${pills}${counter}
    ${note ? `<div class="tknote">${esc(note)}</div>` : ''}
    <div class="chips">
      ${n.doubleNil ? '' : `<button class="chip${bid.blind ? ' on' : ''}" data-action="blind" data-arg="${t}" data-testid="blind-${t}" aria-pressed="${bid.blind}">Blind</button>`}
      <button class="chip${n.nils.length ? ' on' : ''}" data-action="nil" data-arg="${t}" data-testid="nil-${t}">Nil</button>
    </div>
  </div>`;
}

function playerRow(game, form, seat, i, order, dealer) {
  const t = teamOfSeat(seat);
  const bid = form.bids[t];
  const pl = bid.players.find((x) => x.seat === seat);
  const range = pl.nil ? { min: 0, max: 0 } : playerRange(bid, seat, order);
  const sub = [ORDINAL[i], pl.nil ? (pl.blind ? 'blind nil' : 'nil') : pl.blind ? 'blind' : '', !pl.nil && range.min > 1 ? `min ${range.min}` : '']
    .filter(Boolean).join(' · ');
  const counter = pl.nil
    ? `<div class="stp off"><button disabled aria-hidden="true">−</button><b data-testid="pbid-${seat}">0</b><button disabled aria-hidden="true">+</button></div>`
    : stepper({ value: pl.amount, min: range.min, max: range.max, action: 'pamount', arg: seat, id: String(seat), valueId: `pbid-${seat}`, size: 'small' });
  return `<div class="card brow ${TEAM_CLASS[t]}" data-testid="row-${seat}">
    <div class="who"><b>${esc(playerName(game, seat))}${seat === dealer ? '<i class="d">D</i>' : ''}${pl.blind && !pl.nil ? '<span class="x2">×2</span>' : ''}</b><small>${sub}</small></div>
    <div class="chipcol">
      <button class="mini${pl.blind ? ' on' : ''}" data-action="pblind" data-arg="${seat}" data-testid="blindchip-${seat}" aria-pressed="${pl.blind}">Blind</button>
      <button class="mini${pl.nil ? ' on' : ''}" data-action="pnil" data-arg="${seat}" data-testid="nilchip-${seat}" aria-pressed="${pl.nil}">Nil</button>
    </div>
    ${counter}
  </div>`;
}

function totalText(game, form) {
  return finalBids(form).map((b, t) => {
    const n = normalizeBid(b);
    if (n.doubleNil) return `${teamName(game, t)} double nil`;
    return `${teamName(game, t)} ${n.B}${n.nils.length ? ' + nil' : ''}`;
  }).join(' · ');
}

function pickerSheet(game, form, settings) {
  const { team, choice, blind } = form.picker;
  const [a, b] = seatsOfTeam(team);
  const opt = (seat) => `<button class="${choice === seat ? 'on' : ''}" data-action="pick" data-arg="${seat}" data-testid="pick-${seat}">${esc(playerName(game, seat))}</button>`;
  return sheet(`<div class="headline">Who's going nil?</div>
    <div class="pick ${TEAM_CLASS[team]}">${opt(a)}${opt(b)}
      <button class="wide${choice === 'both' ? ' on' : ''}" data-action="pick" data-arg="both" data-testid="pick-both">Both · double nil</button></div>
    <button class="card rule ${TEAM_CLASS[team]}" data-action="pick-blind" data-testid="pick-blind" aria-pressed="${blind}">
      <span>Blind nil <small>±${settings.blindNil}</small></span><i class="tog${blind ? ' on' : ''}"></i></button>
    <button class="cta" data-action="pick-done" data-testid="pick-done">Done</button>`);
}

export function render(ctx) {
  const { game, derived, ui } = ctx;
  if (!game) return '<p class="todo">No game in progress</p>';
  const hand = handToBid(game, derived, ui);
  const form = formOf(ui, game);
  const settings = targetSettings(game.target);
  const order = biddingOrder(hand.dealer);
  const firstTeam = teamOfSeat(hand.dealer);
  const checks = finalBids(form).map(validateBid);
  const badTeam = checks.findIndex((c) => !c.ok);
  const body = form.mode === 'team'
    ? `${teamBlock(game, form, firstTeam, true, settings)}${teamBlock(game, form, 1 - firstTeam, false, settings)}`
    : `<div class="totals">${finalBids(form).map((b, t) => {
        const n = normalizeBid(b);
        return `<div class="${TEAM_CLASS[t]}"><span>${esc(teamName(game, t))}</span>${n.nils.length ? `<em>${n.doubleNil ? 'double nil' : '+nil'}</em>` : ''}<b>${n.B}</b></div>`;
      }).join('')}</div>
      <div class="pad"><div class="lbl sp"><span>Dealer bids first</span><span class="r">↻ clockwise</span></div>
        <div class="bidlist">${order.map((seat, i) => playerRow(game, form, seat, i, order, hand.dealer)).join('')}</div></div>`;
  return `<div class="screen">
    ${header({ title: ui.form.editing ? `Edit hand ${hand.number}` : `Hand ${hand.number} · Bids`, meta: `${esc(playerName(game, hand.dealer))} deals`, back: true })}
    <div class="modebar"><div class="mode">
      <button class="${form.mode === 'team' ? 'on' : ''}" data-action="mode" data-arg="team" data-testid="mode-team">Team</button>
      <button class="${form.mode === 'individual' ? 'on' : ''}" data-action="mode" data-arg="individual" data-testid="mode-individual">Individual</button>
    </div></div>
    ${body}
    <div class="pad"><div class="check" data-testid="totals">${esc(totalText(game, form))}</div></div>
    ${badTeam >= 0 ? `<p class="err" data-testid="bid-error">${esc(teamName(game, badTeam))}: ${esc(checks[badTeam].error)}</p>` : ''}
    <div class="spacer"></div>
    <button class="cta" data-action="lock" data-testid="lock"${badTeam >= 0 ? ' disabled' : ''}>${ui.form.editing ? 'Next' : 'Lock bids'}</button>
  </div>${form.picker ? pickerSheet(game, form, settings) : ''}`;
}

function withForm(fn) {
  return (ctx, el) => {
    const form = formOf(ctx.ui, ctx.game);
    fn(form, ctx, el);
    ctx.set({});
  };
}
const orderFor = (ctx) => biddingOrder(handToBid(ctx.game, ctx.derived, ctx.ui).dealer);
const playerOf = (form, seat) => form.bids[teamOfSeat(seat)].players.find((x) => x.seat === seat);

export const actions = {
  back: (ctx) => ctx.go('scoreboard'),
  mode(ctx, el) {
    const mode = el.dataset.arg;
    ctx.ui.form.bidForm = defaults(mode);
    if (ctx.game.bidMode !== mode) ctx.commit(setBidMode(ctx.game, mode));
    else ctx.set({});
  },
  amount: withForm((form, ctx, el) => {
    const bid = form.bids[Number(el.dataset.arg)];
    bid.amount = clampTo(bid.amount + Number(el.dataset.delta), { min: 4, max: 13 });
  }),
  blind: withForm((form, ctx, el) => {
    const bid = form.bids[Number(el.dataset.arg)];
    bid.blind = !bid.blind;
  }),
  nil: withForm((form, ctx, el) => {
    const team = Number(el.dataset.arg);
    const nils = form.bids[team].nils;
    form.picker = {
      team,
      choice: nils.length === 2 ? 'both' : nils.length === 1 ? nils[0].seat : null,
      blind: nils.some((x) => x.blind),
    };
  }),
  pick: withForm((form, ctx, el) => {
    const v = el.dataset.arg === 'both' ? 'both' : Number(el.dataset.arg);
    form.picker.choice = form.picker.choice === v ? null : v;
  }),
  'pick-blind': withForm((form) => {
    form.picker.blind = !form.picker.blind;
  }),
  'pick-done': withForm((form) => {
    const { team, choice, blind } = form.picker;
    const seats = choice === 'both' ? seatsOfTeam(team) : choice === null ? [] : [choice];
    form.bids[team].nils = seats.map((seat) => ({ seat, blind }));
    form.picker = null;
  }),
  'close-sheet': withForm((form) => {
    form.picker = null;
  }),
  unnil: withForm((form, ctx, el) => {
    const seat = Number(el.dataset.arg);
    const bid = form.bids[teamOfSeat(seat)];
    bid.nils = bid.nils.filter((x) => x.seat !== seat);
  }),
  pamount: withForm((form, ctx, el) => {
    const seat = Number(el.dataset.arg);
    const order = orderFor(ctx);
    const bid = form.bids[teamOfSeat(seat)];
    const pl = playerOf(form, seat);
    pl.amount = clampTo(pl.amount + Number(el.dataset.delta), playerRange(bid, seat, order));
    clampIndividual(bid, order);
  }),
  pblind: withForm((form, ctx, el) => {
    const pl = playerOf(form, Number(el.dataset.arg));
    pl.blind = !pl.blind;
  }),
  pnil: withForm((form, ctx, el) => {
    const seat = Number(el.dataset.arg);
    const bid = form.bids[teamOfSeat(seat)];
    const pl = playerOf(form, seat);
    pl.nil = !pl.nil;
    pl.amount = pl.nil ? 0 : 2;
    clampIndividual(bid, orderFor(ctx));
  }),
  lock(ctx) {
    const form = formOf(ctx.ui, ctx.game);
    const bids = finalBids(form);
    if (!bids.every((b) => validateBid(b).ok)) return;
    if (ctx.ui.form.editing) return ctx.go('tricks', { editing: ctx.ui.form.editing, bids: structuredClone(bids) });
    ctx.commit(lockBids(ctx.game, structuredClone(bids)));
    ctx.go('scoreboard');
  },
};
