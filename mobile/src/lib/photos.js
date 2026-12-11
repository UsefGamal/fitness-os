// Progress photos: the list kept in data.progress_photos = [{ id, date,
// pose, file }]. The images themselves stay in the app's private storage on
// the phone (store/photos.js), never in backups or anywhere else. Pure
// helpers, tested in photos.test.js.
import { addDays } from './dates.js';
import { moduleOn, nextId } from './data.js';

export const POSES = [['front', 'Front'], ['side', 'Side'], ['back', 'Back']];

export function photoList(data) {
  return data.progress_photos || [];
}

export function addPhoto(data, { date, pose, file }) {
  const list = photoList(data);
  return { ...data, progress_photos: [...list, { id: nextId(list), date, pose, file }] };
}

export function removePhoto(data, id) {
  return { ...data, progress_photos: photoList(data).filter((p) => p.id !== id) };
}

/** Photos grouped by date, newest first: [{ date, photos: { pose: photo } }]. */
export function timeline(data) {
  const byDate = new Map();
  for (const p of photoList(data)) {
    if (!byDate.has(p.date)) byDate.set(p.date, {});
    byDate.get(p.date)[p.pose] = p; // the latest of a pose that day wins
  }
  return [...byDate].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([date, photos]) => ({ date, photos }));
}

/** The first and latest photo of a pose, for before/after, or null. */
export function beforeAfter(data, pose) {
  const list = photoList(data).filter((p) => p.pose === pose).sort((a, b) => (a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1));
  return list.length >= 2 ? { before: list[0], after: list[list.length - 1] } : null;
}

/** Size to scale an image to so its long side is at most `max`. */
export function fitSize(w, h, max = 1280) {
  const s = Math.min(1, max / Math.max(w, h));
  return { width: Math.round(w * s), height: Math.round(h * s) };
}

/** Photos kept decoded in memory at once (FEEL-1: 3 GB phones). */
export const PHOTO_CACHE_MAX = 6;

/** Read from a small most-recently-used cache: a hit moves to the newest
 * end. Returns undefined on a miss. */
export function cacheGet(cache, key) {
  if (!cache.has(key)) return undefined;
  const value = cache.get(key);
  cache.delete(key);
  cache.set(key, value);
  return value;
}

/** Add to the cache, dropping the oldest entries past `max`. */
export function cachePut(cache, key, value, max = PHOTO_CACHE_MAX) {
  cache.delete(key);
  cache.set(key, value);
  while (cache.size > max) cache.delete(cache.keys().next().value);
  return cache;
}

/** The latest photo of a pose (the ghost to line up with), or null. */
export function lastOfPose(data, pose) {
  const list = photoList(data).filter((p) => p.pose === pose);
  let best = null;
  for (const p of list) if (!best || p.date > best.date || (p.date === best.date && p.id > best.id)) best = p;
  return best;
}

/** Photos every 4 weeks: Home asks once the newest photo is this old. */
export const PHOTO_EVERY_DAYS = 28;
/** "Not now" hides the ask for a week. */
export const PHOTO_LATER_DAYS = 7;

/** True when someone who takes photos is due again: at least one photo,
 * the newest 28+ days old, and no "Not now" in the last week. Never while
 * weight is hidden or the Weight module is off (T-03): a body photo is a
 * body-size prompt too. */
export function photosDue(data, today) {
  if (data?.safety?.hide_weight === true || !moduleOn(data, 'weight')) return false;
  const list = photoList(data);
  if (!list.length) return false;
  const newest = list.reduce((m, p) => (p.date > m ? p.date : m), '');
  if (newest > addDays(today, -PHOTO_EVERY_DAYS)) return false;
  const later = data.settings?.photos_later;
  return !(later && later > addDays(today, -PHOTO_LATER_DAYS));
}

export function photosLater(data, today) {
  return { ...data, settings: { ...data.settings, photos_later: today } };
}
