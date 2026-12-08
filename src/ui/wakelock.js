// Keep the phone's screen on while the app is open (it sits on the table).

export async function keepScreenAwake(nav = navigator, doc = document) {
  if (!nav.wakeLock) return;
  const request = async () => {
    try {
      await nav.wakeLock.request('screen');
    } catch {
      // Low battery mode or a hidden page can refuse the lock; try again later.
    }
  };
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState === 'visible') request();
  });
  await request();
}
