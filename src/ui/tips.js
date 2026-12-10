// First-game tips: a small bubble pointing at something new players miss. Each shows once per
// phone, for about 4 seconds; any tap closes it, and it never takes the tap (pointer-events: none).

export const TIP_MS = 4000;

export const TIPS = [
  {
    id: 'hand-row', text: 'Tap a hand to see the points', target: '[data-action="hand"]', anchor: 'start',
    when: ({ ui, derived }) => ui.screen === 'scoreboard' && derived?.status === 'active' && derived.rows.some((r) => r.kind === 'hand'),
  },
  {
    id: 'renege', text: 'Tap to call a renege', target: '.hdr [data-action="penalties"]', anchor: 'center',
    when: ({ ui, game }) => ui.screen === 'tricks' && !ui.form?.editing && !!game?.draft?.bids,
  },
];

/** The first tip this phone hasn't shown that fits the screen; none while a sheet is open. */
export function pickTip(ctx, seen) {
  if (ctx.ui.sheet) return null;
  return TIPS.find((t) => !seen.has(t.id) && t.when(ctx)) ?? null;
}

/** Show `tip` just under `target`; onClose runs once when it goes away. */
export function showTip(doc, target, tip, onClose = () => {}, ms = TIP_MS) {
  const win = doc.defaultView;
  const el = doc.createElement('div');
  el.className = 'tip';
  el.dataset.testid = 'tip';
  el.setAttribute('role', 'status');
  el.textContent = tip.text;
  doc.body.append(el);
  const r = target.getBoundingClientRect();
  const w = el.offsetWidth;
  const point = tip.anchor === 'start' ? r.left + 24 : r.left + r.width / 2; // where the arrow points
  const left = Math.max(10, Math.min(tip.anchor === 'start' ? point - 18 : point - w / 2, win.innerWidth - w - 10));
  el.style.left = `${left}px`;
  el.style.top = `${r.bottom + 10}px`;
  el.style.setProperty('--ax', `${point - left - 7}px`);
  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    win.clearTimeout(timer);
    doc.removeEventListener('pointerdown', close, true);
    el.classList.add('out');
    win.setTimeout(() => el.remove(), 250);
    onClose();
  };
  const timer = win.setTimeout(close, ms);
  doc.addEventListener('pointerdown', close, true);
}
