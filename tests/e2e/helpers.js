export { startGame, saveHand, lockBids } from '../../src/store/actions.js';
export { team, nil } from '../helpers.js';
export const SETUP = { seats: ['Jay', 'Dre', 'Mo', 'Kim'], teamNames: ['Us', 'Them'], target: 500, firstDealer: 1 };
export const dataWith = (game) => ({ games: [game], activeId: game.id });
export async function seed(page, data) {          // seeds once (not an init script), so a later reload sees what the app saved
  await page.goto('/');
  await page.evaluate(d => localStorage.setItem('wps:v1', JSON.stringify(d)), data);
  await page.reload();
}
// A person looks at a new screen before tapping the same spot again; the app drops a second tap
// there within 300 ms (a double tap), so tests that do this pause first.
export const look = (page) => page.waitForTimeout(400);
