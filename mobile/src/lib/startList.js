// Start's session list (S-JRN-6, decided 10 Dec 2026): each session of the
// plan says whether it is done this week or not done yet, a small first
// step before any rotation. Pure; startList.test.js.
import { addDays, weekStart } from './dates.js';

/** The plan's session keys finished this week (the week start setting),
 * up to today: a Set. */
export function doneThisWeek(data, today) {
  const from = weekStart(today, data);
  const to = addDays(from, 6);
  const done = new Set();
  for (const w of data?.workouts || []) {
    if (!w.finished_at || !w.session_key || (w.workout_type || 'gym') !== 'gym') continue;
    if (w.log_date >= from && w.log_date <= to && w.log_date <= today) done.add(w.session_key);
  }
  return done;
}
