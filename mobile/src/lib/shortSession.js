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
  // A superset stays whole: its partner comes along. If that runs past
  // the minutes, stop before the superset instead (never under 2).
  const whole = (k) => {
    let n = k;
    while (n < ex.length && ex[n - 1]?.pair && ex[n]?.pair && ex[n].pair[0] === ex[n - 1].pair[0]) n += 1;
    return n;
  };
  let n = whole(keep);
  if (n > keep && sessionMinutes(plain(n)) > minutes) {
    let k = keep;
    while (k > 2 && whole(k) !== k) k -= 1;
    n = whole(k) === k ? k : whole(k);
  }
  return n < ex.length ? n : null;
}

/** The short session's own minutes (no cardio after). */
export function shortMinutes(day, keep) {
  return sessionMinutes({ ...day, cardio_after: null, exercises: (day?.exercises || []).slice(0, keep) });
}
