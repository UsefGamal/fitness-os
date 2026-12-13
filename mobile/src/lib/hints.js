// Hints that fade once learned (Dec 2026, trendy round 2): a gesture tip
// shows at the moment it helps, until the person has used the gesture
// three times, then never again. Counts live on this phone only (not in
// the backup). Pure helpers + a tiny storage wrapper; hints.test.js.

export const HINT_LIMIT = 3;
const KEY = 'tafra-hints';

/** True while `key` has been used fewer than `limit` times. */
export const hintDue = (counts, key, limit = HINT_LIMIT) => ((counts && counts[key]) || 0) < limit;

/** The counts with one more use of `key`. */
export const bumpHint = (counts, key) => ({ ...(counts || {}), [key]: ((counts && counts[key]) || 0) + 1 });

/** Reads the counts from `store` (localStorage); a broken or missing store is no counts. */
export function readHints(store = globalThis.localStorage) {
  try {
    const v = JSON.parse(store?.getItem(KEY) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

/** Counts one use of `key` and saves it (up to `limit`). Returns the new counts. */
export function noteHintUsed(key, store = globalThis.localStorage, limit = 6) {
  const now = readHints(store);
  if (!hintDue(now, key, limit)) return now; // retired: no more writes
  const next = bumpHint(now, key);
  try { store?.setItem(KEY, JSON.stringify(next)); } catch { /* no storage: the hint just keeps showing */ }
  return next;
}

/** The one gesture hint Home shows, or null: swipe between tabs first, then
 * (on the phone app) holding the app icon. Each shows on at most 6 launches. */
export function homeHint(counts, { native = false } = {}) {
  if (hintDue(counts, 'swipe-tabs') && hintDue(counts, 'swipe-tabs-shown', 6)) return 'swipe-tabs';
  if (native && hintDue(counts, 'icon-shortcuts', 1) && hintDue(counts, 'icon-shortcuts-shown', 6)) return 'icon-shortcuts';
  return null;
}
