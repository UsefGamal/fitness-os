import assert from 'node:assert/strict';
import test from 'node:test';

import { doneThisWeek } from './startList.js';

const w = (id, log_date, session_key, extra = {}) => ({ id, log_date, session_key, workout_type: 'gym', finished_at: `${log_date}T08:00:00Z`, ...extra });

test('Start marks sessions done this week; the rest are not done yet (S-JRN-6)', () => {
  // Week from Sunday 8 Nov 2026 (default week start).
  const data = { settings: {}, workouts: [
    w(1, '2026-11-07', 'full_a'), // last week
    w(2, '2026-11-08', 'full_b'),
    w(3, '2026-11-09', 'full_c', { finished_at: null }), // not finished
    w(4, '2026-11-10', 'full_a', { workout_type: 'home' }),
    w(5, '2026-11-10', null),
  ] };
  assert.deepEqual([...doneThisWeek(data, '2026-11-10')], ['full_b']);
  // Monday start: Sunday 8 Nov belongs to last week.
  assert.deepEqual([...doneThisWeek({ ...data, profile: { week_start: 'mon' } }, '2026-11-10')], []);
  assert.equal(doneThisWeek({}, '2026-11-10').size, 0);
});

test('a session planned twice a week is done after the second (5x5)', () => {
  const schedule = [{ session: 'five_a' }, { session: 'rest' }, { session: 'five_b' }, { session: 'rest' }, { session: 'five_a' }, { session: 'rest' }, { session: 'rest' }];
  const one = { settings: {}, workouts: [w(1, '2026-11-08', 'five_a')] };
  assert.equal(doneThisWeek(one, '2026-11-10', schedule).has('five_a'), false);
  const two = { settings: {}, workouts: [w(1, '2026-11-08', 'five_a'), w(2, '2026-11-10', 'five_a')] };
  assert.equal(doneThisWeek(two, '2026-11-10', schedule).has('five_a'), true);
});
