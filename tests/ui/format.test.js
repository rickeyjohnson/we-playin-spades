import { signed, lineLabel, toastText } from '../../src/ui/format.js';
import { startGame, SETUP } from '../e2e/helpers.js';
const GAME = startGame(SETUP);

it('labels and toasts', () => {
  expect(signed(51)).toBe('+51'); expect(signed(-39)).toBe('−39');
  expect(lineLabel({ kind: 'nil', seat: 3, blind: false, made: false, points: -100 }, GAME)).toBe("Kim's nil broken");
  expect(lineLabel({ kind: 'bags', count: 1, points: 1 }, GAME)).toBe('1 bag');
  expect(toastText({ boston: null, teams: [{ lines: [] }, { lines: [{ kind: 'nil', seat: 3, made: false }] }] }, GAME, 6)).toBe("Kim's nil broken");
});
