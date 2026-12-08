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
