// Short on time (T-26): say "about 30 minutes today" before starting, and
// the session keeps the plan's first 2 or 3 exercises at their planned
// sets, reps and weights (after the safety check's changes). The plan
// itself never changes; the rest just waits for next time. Pure;
// shortSession.test.js.
import { sessionMinutes } from './calendar.js';

export const SHORT_MIN = 30;

/** How many of the day's first exercises to keep: 2, or 3 when 3 still fit
 * in about `minutes`, never splitting a superset. Null when the whole
 * session already fits, or there is nothing to leave out. */
export function shortKeep(day, minutes = SHORT_MIN) {
  const ex = day?.exercises || [];
  const plain = (n) => ({ ...day, cardio_after: null, exercises: ex.slice(0, n) });
  if (ex.length <= 2 || sessionMinutes({ ...day, cardio_after: null }) <= minutes) return null;
  let keep = 2;
  if (sessionMinutes(plain(3)) <= minutes) keep = 3;
  // A superset stays whole: its partner comes along.
  while (keep < ex.length && ex[keep - 1]?.pair && ex[keep]?.pair && ex[keep].pair[0] === ex[keep - 1].pair[0]) keep += 1;
  return keep < ex.length ? keep : null;
}

/** The short session's own minutes (no cardio after). */
export function shortMinutes(day, keep) {
  return sessionMinutes({ ...day, cardio_after: null, exercises: (day?.exercises || []).slice(0, keep) });
}
