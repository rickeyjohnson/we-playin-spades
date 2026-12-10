// Mount the app: holds the saved data and the screen state, renders the
// current screen, and routes clicks on [data-action] to the screen's actions.

import { loadData, saveData } from '../store/storage.js';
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
  penalties: (ctx) => ctx.set({ sheet: 'penalties' }),
  'close-sheet': (ctx) => ctx.set({ sheet: null }),
};

/** Open on the game in progress: its scoreboard, or its result if it just ended. */
function bootScreen({ game, derived }) {
  if (!game) return 'home';
  return derived.status === 'over' ? 'gameover' : 'scoreboard';
}

export function mountApp(root, { storage = localStorage } = {}) {
  let data = loadData(storage);
  let ui = { screen: 'home', sheet: null, form: {}, toast: null };

  const activeGame = () => data.games.find((g) => g.id === data.activeId) ?? null;

  function ctx() {
    const game = activeGame();
    return { data, game, derived: game ? replay(game) : null, ui, go, set, commit, openGame };
  }
  function save() {
    saveData(data, storage);
  }
  function go(screen, form = {}) {
    ui = { ...ui, screen, form, sheet: null, toast: screen === 'scoreboard' ? ui.toast : null };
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
  }

  function handlerFor(name) {
    const sheet = ui.sheet && SHEETS[ui.sheet];
    return sheet?.actions?.[name] ?? SCREENS[ui.screen]?.actions?.[name] ?? GLOBAL_ACTIONS[name];
  }

  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || !root.contains(el) || el.disabled) return;
    const fn = handlerFor(el.dataset.action);
    if (!fn) return;
    e.preventDefault();
    fn(ctx(), el);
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
