// Body scores at two moments (Arise PR 7): the finish card says which score
// a session raised ("Strength 61 → 62"), and the welcome-back line says
// where a score stands after a break ("Away 23 days. Strength held at 58.").
// Both only read lib/bodyScores.js; nothing is stored. Recovery is a state
// that goes up and down, so neither moment uses it. Pure;
// scoreMoments.test.js.
import { addDays } from './dates.js';
import { scoreAt } from './bodyScores.js';
import { awayDays } from './comeback.js';

/** The scores a session can raise, in the order they are said. */
export const MOMENT_KEYS = ['strength', 'stamina', 'mobility'];

/**
 * The scores this workout raised on its day: [{ key, from, to }], or [].
 * A score that had no value before is left out: "from nothing" is not a
 * rise, and the Stats card already says when a first score appears.
 * @param {any} data @param {number} workoutId @param {any} [training]
 */
export function scoreRises(data, workoutId, training = null) {
  const w = (data?.workouts || []).find((x) => x.id === workoutId);
  if (!w) return [];
  const before = { ...data, workouts: data.workouts.filter((x) => x.id !== workoutId) };
  const out = [];
  for (const key of MOMENT_KEYS) {
    const from = scoreAt(key, before, w.log_date, training).value;
    const to = scoreAt(key, data, w.log_date, training).value;
    if (from != null && to != null && to > from) out.push({ key, from, to });
  }
  return out;
}

/**
 * The welcome-back line's facts: { days, key, now, then } after a break,
 * where `then` is the score on the last session day and `now` today's
 * (the same when it held). `key` is null when neither Strength nor Stamina
 * has a score, and the line says only the days. null when not away.
 * @param {any} data @param {string} today @param {any} [training]
 */
export function awayScore(data, today, training = null) {
  const days = awayDays(data, today);
  if (days == null || days <= 0) return null;
  const last = addDays(today, -days);
  for (const key of ['strength', 'stamina']) {
    const then = scoreAt(key, data, last, training).value;
    const now = scoreAt(key, data, today, training).value;
    if (then != null && now != null) return { days, key, now, then };
  }
  return { days, key: null, now: null, then: null };
}
