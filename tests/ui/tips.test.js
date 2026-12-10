import { pickTip } from '../../src/ui/tips.js';

const hand = { kind: 'hand' };
const board = (o = {}) => ({ ui: { screen: 'scoreboard', form: {}, sheet: null }, derived: { status: 'active', rows: [hand] }, game: { draft: null }, ...o });
const tricks = (o = {}) => ({ ui: { screen: 'tricks', form: {}, sheet: null }, derived: { status: 'active', rows: [hand] }, game: { draft: { bids: [{}, {}] } }, ...o });

it('the hand tip shows on a scoreboard with a saved hand, once', () => {
  expect(pickTip(board(), new Set())?.id).toBe('hand-row');
  expect(pickTip(board(), new Set(['hand-row']))).toBeNull();
  expect(pickTip(board({ derived: { status: 'active', rows: [] } }), new Set())).toBeNull();
  expect(pickTip(board({ derived: { status: 'over', rows: [hand] } }), new Set())).toBeNull();
});
it('the renege tip shows on the tricks screen of a hand with bids, not hand 1 and not while editing', () => {
  expect(pickTip(tricks(), new Set(['hand-row']))?.id).toBe('renege');
  expect(pickTip(tricks({ game: { draft: { bids: null } } }), new Set())).toBeNull();
  expect(pickTip(tricks({ ui: { screen: 'tricks', form: { editing: 2 }, sheet: null } }), new Set())).toBeNull();
});
it('no tip while a sheet is open', () => {
  expect(pickTip(board({ ui: { screen: 'scoreboard', form: {}, sheet: 'penalties' } }), new Set())).toBeNull();
});
