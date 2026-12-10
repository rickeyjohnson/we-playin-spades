// The Constitution of Spades, bundled and read-only (spec §12). Opened from Home.

import { marked } from 'marked';
import md from '../../rulebook.md?raw';
import { header } from '../components.js';

let html = null; // parsed once, on first open

/** Rulebook HTML; each table sits in its own horizontally scrolling box. */
export function rulebookHtml() {
  if (html === null) {
    html = marked.parse(md)
      .replaceAll('<table>', '<div class="tablewrap"><table>')
      .replaceAll('</table>', '</table></div>');
  }
  return html;
}

export function render() {
  return `<div class="screen">
    ${header({ title: 'Rulebook', back: true })}
    <article class="doc" data-testid="rulebook-doc">${rulebookHtml()}</article>
  </div>`;
}

export const actions = {
  back: (ctx) => ctx.go(ctx.ui.form.from ?? 'home'),
};
