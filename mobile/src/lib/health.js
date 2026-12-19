// Health Connect, as plain data (health.test.js); the native calls are in
// store/native.js.
import { fromISO, toISO } from './dates.js';
import * as D from './data.js';

// How each session type is written to Health Connect.
// The session type as other apps see it (SEC-15). Health Connect is read
// by other apps, so only the type and the plan's session name go there,
// never what the person typed about the session.
const TYPE_TITLE = { gym: 'Gym', home: 'Home workout', recovery: 'Recovery', cardio: 'Cardio', padel: 'Padel', yoga: 'Yoga', boxing: 'Shadow boxing', core: 'Core', rope: 'Jump rope', sweat: 'Sweat 20', wake: 'Wake-up', sport: 'Sport' };
const MAX_LABEL = 40;

/** "Gym: Upper" from a workout. `notes` holds the session name, and for a
 * logged session "name · typed notes": only the name is used. */
export function healthTitle(w) {
  const type = TYPE_TITLE[w.workout_type] || 'Workout';
  const label = String(w.notes || '').split(' · ')[0].trim().slice(0, MAX_LABEL);
  return label && label.toLowerCase() !== type.toLowerCase() ? `${type}: ${label}` : type;
}

/** Ids of deleted workouts whose Health Connect records are still to be
 * removed (lib/data.js deleteWorkout). */
export function pendingHealthDeletes(data) {
  const list = data.settings?.health?.deleted_workouts;
  return Array.isArray(list) ? list.filter((id) => Number.isInteger(id) && id > 0) : [];
}

/** Forget the deletes that were sent. */
export function clearHealthDeletes(data, sent) {
  const gone = new Set(sent);
  const health = data.settings?.health;
  if (!health?.deleted_workouts) return data;
  return { ...data, settings: { ...data.settings, health: { ...health, deleted_workouts: health.deleted_workouts.filter((id) => !gone.has(id)) } } };
}

// Health Connect keys each record on a clientRecordId. Workout ids start
// at 1 again after Delete everything or a reinstall, so a bare id would
// overwrite an older session's record (audit AND-3). Each data set gets its
// own record key: a restored backup carries it, a fresh start makes a new
// one. Copies that shared workouts before this keep the old form ('').
const RECORD_PREFIX = 'fitness-os-workout-';

function randomKey() {
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(36).padStart(2, '0').slice(-2)).join('');
}

/** The record key for Health Connect settings `h`: kept once set; '' (the
 * old form) when this copy already shared workouts; otherwise a new one. */
export function recordKeyFor(h, random = randomKey) {
  if (typeof h?.record_key === 'string' && /^[a-z0-9]{0,16}$/.test(h.record_key)) return h.record_key;
  return h?.enabled || h?.workouts_since > 0 ? '' : random();
}

/** The Health Connect clientRecordId of workout `id`. */
export function healthRecordId(data, id) {
  const key = recordKeyFor(data.settings?.health || {}, () => '');
  return `${RECORD_PREFIX}${key ? `${key}-` : ''}${id}`;
}

// Raised when what is written for a workout changes, so a full resync
// replaces records written before (AND-04: titles from before SEC-15 could
// hold typed notes). Health Connect only updates a record whose version is
// higher. Doubled in the version so a moved session (+1) of one generation
// never equals an unmoved one of the next.
export const RECORD_GEN = 2;

const KIND = { gym: 'strength', home: 'calisthenics', recovery: 'stretching', cardio: 'walking', padel: 'other', yoga: 'stretching', wake: 'stretching', boxing: 'calisthenics', core: 'calisthenics', sweat: 'calisthenics', rope: 'other', sport: 'other' };

/** Add weigh-ins from Health Connect for dates the app has none for (the
 * app's own entries always win). Uses the last reading of each day. A
 * day that came from Health Connect and was not changed in the app since
 * (`hc_kg` still equals its weight) follows a correction made in Health
 * Connect (T-35); `updated` counts those. */
export function mergeWeighIns(data, weights) {
  const have = new Map(data.body_logs.map((b) => [b.log_date, b]));
  const byDate = new Map();
  for (const w of [...weights].sort((a, b) => a.time - b.time)) {
    if (!(w.kg > 20 && w.kg < 400)) continue;
    byDate.set(toISO(new Date(w.time)), Math.round(w.kg * 10) / 10);
  }
  let out = data;
  let added = 0;
  let updated = 0;
  for (const [log_date, weight_kg] of byDate) {
    const row = have.get(log_date);
    if (!row) {
      out = D.logBody(out, { log_date, weight_kg, notes: 'From Health Connect', hc_kg: weight_kg });
      added += 1;
    } else if (row.hc_kg != null && row.hc_kg === row.weight_kg && row.hc_kg !== weight_kg) {
      out = D.logBody(out, { log_date, weight_kg, hc_kg: weight_kg });
      updated += 1;
    }
  }
  return { data: out, added, updated };
}

/** Finished workouts as Health Connect exercise sessions. */
export function healthWorkouts(data, sessionTime = '07:00', eveningTime = '20:00') {
  const at = (iso, hm) => {
    const [h, m] = String(hm).split(':').map(Number);
    const d = fromISO(iso);
    d.setHours(h || 0, m || 0, 0, 0);
    return d.getTime();
  };
  const durationOf = (w) => (w.duration_min || 60) * 60000;
  const kept = data.workouts
    // Imported history (Strong, Hevy) came from apps that write their own.
    .filter((w) => !w.imported && (w.finished_at || w.sets.length || w.checklist_items?.length || w.duration_min));
  // Sessions with real times hold their place; a logged one without a start
  // goes at the session time, else the evening time, else after the day's
  // last one, so two sessions of a day never overlap (logic test H1).
  const taken = new Map();
  const hold = (iso, start, end) => taken.set(iso, [...(taken.get(iso) || []), [start, end]]);
  const free = (iso, start, end) => (taken.get(iso) || []).every(([a, b]) => end <= a || start >= b);
  for (const w of kept) if (w.started_at) hold(w.log_date, w.started_at, w.finished_at > w.started_at ? w.finished_at : w.started_at + durationOf(w));
  const startOf = new Map();
  for (const w of kept) {
    if (w.started_at) continue;
    const len = durationOf(w);
    let start = [at(w.log_date, sessionTime), at(w.log_date, eveningTime)].find((s) => free(w.log_date, s, s + len));
    if (start == null) start = Math.max(...(taken.get(w.log_date) || []).map(([, b]) => b));
    hold(w.log_date, start, start + len);
    startOf.set(w.id, start);
  }
  return kept
    .map((w) => {
      const start = w.started_at || startOf.get(w.id);
      // Only a guided workout has real start and end times; a logged session's
      // finished_at is when it was saved, so it gets its duration instead.
      const end = w.started_at && w.finished_at > start ? w.finished_at : start + durationOf(w);
      const n = w.sets.length;
      const sets = n ? `${n} set${n === 1 ? '' : 's'}` : '';
      return { id: w.id, key: healthRecordId(data, w.id), start, end, title: healthTitle(w), kind: KIND[w.workout_type] || 'other', notes: sets, // A session moved off the session time (logic test H1) gets a version one
      // higher, so a full resync replaces the copy written at the old time.
      version: (w.finished_at || end) + 2 * RECORD_GEN + (!w.started_at && start !== at(w.log_date, sessionTime) ? 1 : 0) };
    });
}
