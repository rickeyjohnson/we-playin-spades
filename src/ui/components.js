// Small HTML builders shared by every screen. All user text goes through esc().

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

export const APP_NAME = "WE PLAYNIN' SPADES";
export const TEAM_CLASS = ['red', 'blue'];

/** Black header bar. The default title is the logo: PLAYNIN' on red, SPADES on blue, as on Home. */
export function header({ title = APP_NAME, meta = '', flag = false, flagLabel = '⚑', back = false } = {}) {
  const t = title === APP_NAME ? `We<b class="p">Playnin'</b><b class="s">Spades</b>` : esc(title);
  const backBtn = back ? '<button class="back" data-action="back" data-testid="back" aria-label="Back">←</button>' : '';
  const flagBtn = flag
    ? `<button class="flag${flagLabel === '⚑' ? '' : ' wide'}" data-action="penalties" aria-label="Penalties">${esc(flagLabel)}</button>`
    : '';
  return `<header class="hdr">${backBtn}<button class="t" data-action="home" data-testid="header-title">${t}</button>`
    + `<span class="m">${meta}${flagBtn}</span></header>`;
}

/** − value + counter. Buttons carry data-action/data-arg/data-delta and are disabled at their limits. */
export function stepper({ value, min, max, action, arg = '', id, valueId = id, size = 'big', auto = false }) {
  const cls = size === 'big' ? 'bigstep' : 'stp';
  const btn = (delta, sign, testid, off) =>
    `<button data-action="${action}" data-arg="${esc(arg)}" data-delta="${delta}" data-testid="${testid}-${id}"`
    + ` aria-label="${delta < 0 ? 'Less' : 'More'}"${off ? ' disabled' : ''}>${sign}</button>`;
  return `<div class="${cls}${auto ? ' auto' : ''}">${btn(-1, '−', 'dec', value <= min)}`
    + `<b data-testid="${valueId}">${value}</b>${btn(1, '+', 'inc', value >= max)}</div>`;
}

export function toast({ text, undo = false }) {
  return `<div class="toast" data-testid="toast"><div><span>${esc(text)}</span>`
    + (undo ? '<button class="u" data-action="undo" data-testid="toast-undo">Undo</button>' : '')
    + '</div></div>';
}

export function sheet(inner) {
  return `<div class="scrim" data-action="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${inner}</div>`;
}
