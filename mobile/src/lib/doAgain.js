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

/** Swaps from the past workout that still fit today's session: tweaks
 * keep swaps by the exercise's place in the plan day ({ [orig]: name },
 * lib/tweaks.js), so a place past today's last exercise is dropped. */
export function againSwaps(past, day) {
  const swaps = past?.tweaks?.swaps;
  const n = day?.exercises?.length || 0;
  if (!swaps || typeof swaps !== 'object' || !n) return {};
  return Object.fromEntries(Object.entries(swaps).filter(([orig, to]) => /^\d+$/.test(orig) && Number(orig) < n && typeof to === 'string' && to));
}
