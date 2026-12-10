import { loadData, saveData, STORAGE_KEY, loadTips, saveTip } from '../../src/store/storage.js';
beforeEach(() => localStorage.clear());
it('empty → default', () => expect(loadData()).toEqual({ games: [], activeId: null }));
it('round trip', () => { const d = { games: [{ id: 'a' }], activeId: 'a' }; saveData(d); expect(loadData()).toEqual(d); });
it('corrupt → default, raw kept', () => {
  localStorage.setItem(STORAGE_KEY, '{nope'); expect(loadData()).toEqual({ games: [], activeId: null });
  expect(localStorage.getItem('wps:corrupt')).toBe('{nope');
});
it('first-game tips are remembered apart from game data; bad data counts as none shown', () => {
  expect(loadTips()).toEqual(new Set());
  saveTip('hand-row'); saveTip('hand-row'); saveTip('renege');
  expect(loadTips()).toEqual(new Set(['hand-row', 'renege'])); expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  localStorage.setItem('wps:tips', '{nope'); expect(loadTips()).toEqual(new Set());
});
