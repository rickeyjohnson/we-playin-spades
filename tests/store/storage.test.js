import { loadData, saveData, STORAGE_KEY } from '../../src/store/storage.js';
beforeEach(() => localStorage.clear());
it('empty → default', () => expect(loadData()).toEqual({ games: [], activeId: null }));
it('round trip', () => { const d = { games: [{ id: 'a' }], activeId: 'a' }; saveData(d); expect(loadData()).toEqual(d); });
it('corrupt → default, raw kept', () => {
  localStorage.setItem(STORAGE_KEY, '{nope'); expect(loadData()).toEqual({ games: [], activeId: null });
  expect(localStorage.getItem('wps:corrupt')).toBe('{nope');
});
