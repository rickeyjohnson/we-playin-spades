import { signed, lineLabel, toastText } from '../../src/ui/format.js';
import { startGame, SETUP } from '../e2e/helpers.js';
const GAME = startGame(SETUP);

it('labels and toasts', () => {
  expect(signed(51)).toBe('+51'); expect(signed(-39)).toBe('−39');
  expect(lineLabel({ kind: 'nil', seat: 3, blind: false, made: false, points: -100 }, GAME)).toBe("Kim's nil broken");
  expect(lineLabel({ kind: 'bags', count: 1, points: 1 }, GAME)).toBe('1 bag');
  expect(lineLabel({ kind: 'renege', amount: 5, points: -50 }, GAME)).toBe('Renege · set on 5');
  expect(lineLabel({ kind: 'renege', points: 0 }, GAME)).toBe('Renege');
  expect(toastText({ boston: null, teams: [{ lines: [{ kind: 'renege', amount: 5, points: -50 }] }, { lines: [] }] }, GAME, 6)).toBe('Us reneged · set');
  expect(toastText({ boston: null, teams: [{ lines: [] }, { lines: [{ kind: 'nil', seat: 3, made: false }] }] }, GAME, 6)).toBe("Kim's nil broken");
});
it('scores use a real minus sign (Global Constraints)', async () => {
  const { num } = await import('../../src/ui/format.js');
  expect(num(-10)).toBe('−10'); expect(num(70)).toBe('70'); expect(num(0)).toBe('0');
});
