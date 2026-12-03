// A daily supplement tick (UX compare, with the barcode item): the person's
// own short list (creatine, vitamin D...) and which were taken each day.
// data.supplements = { list: [name], days: { 'YYYY-MM-DD': [name] } }.
// Nothing here gives advice or doses beyond what the person types. Pure;
// supplements.test.js.
export const MAX_SUPPLEMENTS = 8;
export const MAX_SUPP_NAME = 40;
const KEEP_DAYS = 400;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const clean = (name) => String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_SUPP_NAME);

/** The list, de-duplicated, from whatever the file holds. */
export function supplementList(data) {
  const list = Array.isArray(data?.supplements?.list) ? data.supplements.list : [];
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    const n = clean(raw);
    if (n && !seen.has(n.toLowerCase()) && out.length < MAX_SUPPLEMENTS) { seen.add(n.toLowerCase()); out.push(n); }
  }
  return out;
}

/** Names taken on `iso` that are still on the list. */
export function takenOn(data, iso) {
  const day = data?.supplements?.days?.[iso];
  const list = new Set(supplementList(data));
  return Array.isArray(day) ? day.filter((n) => list.has(n)) : [];
}

function write(data, list, days) {
  return { ...data, supplements: { list, days } };
}

function daysOf(data) {
  const days = data?.supplements?.days;
  return days && typeof days === 'object' && !Array.isArray(days) ? days : {};
}

export function addSupplement(data, name) {
  const n = clean(name);
  const list = supplementList(data);
  if (!n || list.length >= MAX_SUPPLEMENTS || list.some((x) => x.toLowerCase() === n.toLowerCase())) return data;
  // Re-added after a remove, in any case: its old ticks come back under the new spelling.
  const days = Object.fromEntries(Object.entries(daysOf(data)).map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => (typeof x === 'string' && x.toLowerCase() === n.toLowerCase() ? n : x)) : v]));
  return write(data, [...list, n], days);
}

/** Off the list; past ticks of it stay in the file but no longer show. */
export function removeSupplement(data, name) {
  const list = supplementList(data);
  return list.includes(name) ? write(data, list.filter((x) => x !== name), daysOf(data)) : data;
}

/** Tick or untick one for a day. Days older than about a year are dropped. */
export function toggleTaken(data, iso, name) {
  if (!ISO.test(iso) || !supplementList(data).includes(name)) return data;
  const days = { ...daysOf(data) };
  const was = takenOn(data, iso);
  days[iso] = was.includes(name) ? was.filter((n) => n !== name) : [...was, name];
  if (!days[iso].length) delete days[iso];
  const keys = Object.keys(days).filter((k) => ISO.test(k)).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - KEEP_DAYS))) delete days[k];
  return write(data, supplementList(data), days);
}
