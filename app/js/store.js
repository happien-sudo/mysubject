const STATE_KEY = 'subject-planner:v1';
const CACHE_PREFIX = 'subject-planner:cache:';

const defaultStorage = () => globalThis.localStorage;

/** @typedef {{ year: string|null, programIds: string[], selection: Record<string,string[]>, student: { id: string, name: string } }} AppState */

/** @returns {AppState|null} */
export function loadState(storage = defaultStorage()) {
  try {
    const raw = storage?.getItem(STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveState(state, storage = defaultStorage()) {
  try { storage?.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* storage full or blocked: keep working in memory */ }
}

export function clearState(storage = defaultStorage()) {
  try { storage?.removeItem(STATE_KEY); } catch { /* ignore */ }
}

export function cacheData(key, text, storage = defaultStorage()) {
  try { storage?.setItem(CACHE_PREFIX + key, text); } catch { /* ignore quota errors */ }
}

/** @returns {string|null} */
export function readCache(key, storage = defaultStorage()) {
  try { return storage?.getItem(CACHE_PREFIX + key) ?? null; } catch { return null; }
}
