// Do this again (UX-14): start today's workout from a past session. Today's
// planned session is replaced for today only (the plan and the week are not
// changed), and swaps made that time come along. Pure; doAgain.test.js.
import { programDay } from './schedule.js';

/** The session a past workout can be started again from, or null: a
 * finished gym session whose session is still in the running plan. */
export function againKey(workout, training) {
  if (!workout || (workout.workout_type || 'gym') !== 'gym' || !workout.finished_at) return null;
  const key = workout.session_key;
  return key && key !== 'rest' && programDay(key, training) ? key : null;
}

/** The link that opens Start with that session today. */
export function againPath(workout, training) {
  const key = againKey(workout, training);
  return key ? `/workout?session=${encodeURIComponent(key)}&again=${workout.id}` : null;
}

/** The latest finished workout that can be started again, as { path, label },
 * or null (Start menu, Dec 2026). */
/** @param {any[]} workouts @param {any} training @param {{ today?: string, exclude?: string|null }} [opts] */
export function lastAgain(workouts, training, { today = '9999-12-31', exclude = null } = {}) {
  let best = null;
  for (const w of workouts || []) {
    if (!againKey(w, training) || w.log_date > today) continue;
    if (!best || w.log_date > best.log_date || (w.log_date === best.log_date && w.id > best.id)) best = w;
  }
  if (!best || best.session_key === exclude) return null;
  return { path: againPath(best, training), label: programDay(best.session_key, training)?.label || '' };
}

/** Swaps from the past workout that are safe to bring to today's session.
 * Tweaks keep swaps by the exercise's place in the plan day ({ [orig]: name },
 * lib/tweaks.js), so a swap is only kept when it is the same session
 * (`past.session_key === day.key`), its place is still in the day, the
 * swapped-in exercise was really logged that time (`doneNames`), and it is
 * not one the safety check now rules out (`unsafe(name)`, audit TRN-8). */
/** @param {any} past @param {any} day @param {{ doneNames?: Set<string>, unsafe?: (name: string) => boolean }} [opts] */
export function againSwaps(past, day, { doneNames = new Set(), unsafe = (_name) => false } = {}) {
  const swaps = past?.tweaks?.swaps;
  const n = day?.exercises?.length || 0;
  if (!swaps || typeof swaps !== 'object' || !n || past.session_key !== day.key) return {};
  return Object.fromEntries(Object.entries(swaps).filter(([orig, to]) => /^\d+$/.test(orig) && Number(orig) < n && typeof to === 'string' && to && doneNames.has(to) && !unsafe(to)));
}
