import { keepScreenAwake } from '../../src/ui/wakelock.js';

it('requests a screen lock and re-requests on return', async () => {
  const request = vi.fn().mockResolvedValue({}); const nav = { wakeLock: { request } };
  await keepScreenAwake(nav, document); expect(request).toHaveBeenCalledWith('screen');
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
  document.dispatchEvent(new Event('visibilitychange')); expect(request).toHaveBeenCalledTimes(2);
});
it('no wakeLock support is fine', async () => { await expect(keepScreenAwake({}, document)).resolves.toBeUndefined(); });
