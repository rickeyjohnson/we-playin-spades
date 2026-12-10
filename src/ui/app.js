// Mount the app: holds the saved data and the screen state, renders the
// current screen, and routes clicks on [data-action] to the screen's actions.

import { loadData, saveData, loadTips, saveTip } from '../store/storage.js';
import { pickTip, showTip } from './tips.js';
import { replay } from '../engine/game.js';
import * as home from './screens/home.js';
import * as setup from './screens/setup.js';
import * as scoreboard from './screens/scoreboard.js';
import * as tricks from './screens/tricks.js';
import * as bids from './screens/bids.js';
import * as penalties from './screens/penalties.js';
import * as gameover from './screens/gameover.js';
import * as rulebook from './screens/rulebook.js';

const SCREENS = { home, setup, scoreboard, tricks, bids, gameover, rulebook };
const SHEETS = { penalties };

const GLOBAL_ACTIONS = {
  home: (ctx) => ctx.go('home'),
  penalties: (ctx) => ctx.set({ sheet: 'penalties', penaltyNote: null, confirmEnd: false, renegeHand: null }),
  'close-sheet': (ctx) => ctx.set({ sheet: null }),
};

const DOUBLE_TAP_MS = 300;
const actionKey = (el) => (el ? `${el.dataset.action}|${el.dataset.arg ?? ''}` : '');

/** Open on the game in progress: its scoreboard, or its result if it just ended. */
function bootScreen({ game, derived }) {
  if (!game) return 'home';
  return derived.status === 'over' ? 'gameover' : 'scoreboard';
}

export function mountApp(root, { storage = localStorage } = {}) {
  let data = loadData(storage);
  let ui = { screen: 'home', sheet: null, form: {}, toast: null };
  const tipsSeen = loadTips(storage);
  let tipShowing = false;

  const activeGame = () => data.games.find((g) => g.id === data.activeId) ?? null;

  function ctx() {
    const game = activeGame();
    return { data, game, derived: game ? replay(game) : null, ui, go, set, commit, openGame };
  }
  function save() {
    saveData(data, storage);
  }
  function go(screen, form = {}) {
    const stay = screen === 'scoreboard'; // the toast and the open hand belong to the scoreboard
    ui = { ...ui, screen, form, sheet: null, penaltyNote: null, toast: stay ? ui.toast : null, openHand: stay ? ui.openHand : null };
    render();
  }
  function set(patch) {
    ui = { ...ui, ...patch };
    render();
  }
  function commit(game) {
    data = { ...data, games: data.games.map((g) => (g.id === game.id ? game : g)) };
    save();
    render();
  }
  function openGame(game) {
    data = { games: [...data.games, game], activeId: game.id };
    save();
    render();
  }

  function render() {
    const c = ctx();
    const screen = SCREENS[ui.screen];
    let html = screen ? screen.render(c) : '<p class="todo">Not built yet</p>';
    const sheet = ui.sheet && SHEETS[ui.sheet];
    if (sheet) html += sheet.render(c);
    root.innerHTML = html;
    root.dataset.screen = ui.screen;
    maybeTip(c);
  }

  /** At most one first-game tip at a time, each once per phone. */
  function maybeTip(c) {
    if (tipShowing) return;
    const tip = pickTip(c, tipsSeen);
    const target = tip && root.querySelector(tip.target);
    if (!target) return;
    tipsSeen.add(tip.id);
    saveTip(tip.id, storage);
    tipShowing = true;
    showTip(root.ownerDocument, target, tip, () => { tipShowing = false; });
  }

  function handlerFor(name) {
    const sheet = ui.sheet && SHEETS[ui.sheet];
    return sheet?.actions?.[name] ?? SCREENS[ui.screen]?.actions?.[name] ?? GLOBAL_ACTIONS[name];
  }

  // A quick double tap sends two clicks. When the first one puts a different button under the
  // finger (Start → Save hand, Save → Undo last hand, Done → Lock bids), the second is dropped.
  let guard = null;
  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || !root.contains(el) || el.disabled) return;
    const fn = handlerFor(el.dataset.action);
    if (!fn) return;
    e.preventDefault();
    const tap = e.detail > 0; // a pointer tap, not a keyboard activation
    if (tap && guard && e.timeStamp - guard.t < DOUBLE_TAP_MS && Math.hypot(e.clientX - guard.x, e.clientY - guard.y) < 30) {
      guard = null;
      return;
    }
    const before = actionKey(el);
    fn(ctx(), el);
    const under = tap ? root.ownerDocument.elementFromPoint?.(e.clientX, e.clientY)?.closest('[data-action]') : null;
    guard = tap && actionKey(under) !== before ? { t: e.timeStamp, x: e.clientX, y: e.clientY } : null;
  });
  root.addEventListener('input', (e) => {
    const el = e.target.closest('[data-input]');
    if (!el) return;
    const fn = handlerFor('input');
    if (fn) fn(ctx(), el);
  });

  ui = { ...ui, screen: bootScreen(ctx()) };
  render();
  return { ctx };
}
