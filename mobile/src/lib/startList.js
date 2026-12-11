// Start's session list (S-JRN-6, decided 10 Dec 2026): each session of the
// plan says whether it is done this week or not done yet, a small first
// step before any rotation. Pure; startList.test.js.
import { addDays, weekStart } from './dates.js';

/** The plan's session keys finished this week (the week start setting),
 * up to today, as the keys whose every planned time this week is done: a
 * Set. `schedule` is the plan's week ({ session } per day), so a session
 * planned twice (5x5's A) counts as done only after the second. */
export function doneThisWeek(data, today, schedule = []) {
  const from = weekStart(today, data);
  const to = addDays(from, 6);
  const count = new Map();
  for (const w of data?.workouts || []) {
    if (!w.finished_at || !w.session_key || (w.workout_type || 'gym') !== 'gym') continue;
    if (w.log_date >= from && w.log_date <= to && w.log_date <= today) count.set(w.session_key, (count.get(w.session_key) || 0) + 1);
  }
  const planned = new Map();
  for (const d of schedule) if (d?.session && d.session !== 'rest') planned.set(d.session, (planned.get(d.session) || 0) + 1);
  return new Set([...count].filter(([k, n]) => n >= (planned.get(k) || 1)).map(([k]) => k));
}
