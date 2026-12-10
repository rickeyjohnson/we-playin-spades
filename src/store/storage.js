// Everything lives in localStorage under one key, written after every change (spec §10).

export const STORAGE_KEY = 'wps:v1';
const CORRUPT_KEY = 'wps:corrupt';
const empty = () => ({ games: [], activeId: null });

/** Saved data, or a fresh start. Unreadable data is kept under wps:corrupt, never thrown away. */
export function loadData(storage = localStorage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return empty();
  try {
    const data = JSON.parse(raw);
    if (data && Array.isArray(data.games)) return { games: data.games, activeId: data.activeId ?? null };
  } catch {
    // fall through
  }
  storage.setItem(CORRUPT_KEY, raw);
  return empty();
}

export function saveData(data, storage = localStorage) {
  storage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// First-game tips this phone has shown, kept apart from game data.
const TIPS_KEY = 'wps:tips';

/** Ids of the tips already shown. Unreadable data counts as none shown. */
export function loadTips(storage = localStorage) {
  try {
    const ids = JSON.parse(storage.getItem(TIPS_KEY) ?? '[]');
    return new Set(Array.isArray(ids) ? ids : []);
  } catch {
    return new Set();
  }
}

export function saveTip(id, storage = localStorage) {
  const seen = loadTips(storage);
  seen.add(id);
  storage.setItem(TIPS_KEY, JSON.stringify([...seen]));
}
