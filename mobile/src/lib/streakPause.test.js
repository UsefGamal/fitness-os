import assert from 'node:assert/strict';
import test from 'node:test';

import { weekStreaks } from './insights.js';
import { PAUSES_PER_YEAR, pauseChoices, pauseWeek, pausedWeeks, pausesLeft, unpauseWeek } from './streakPause.js';

const w = (id, d) => ({ id, log_date: d, sets: [] });
// Sunday-start weeks: 5 Oct, 12 Oct, 19 Oct, 26 Oct, 2 Nov, 9 Nov.
const base = (dates, pauses) => ({ exercises: [], workouts: dates.map((d, i) => w(i + 1, d)), settings: pauses ? { streak_pauses: pauses } : {} });

test('a missed paused week keeps the run going but adds nothing', () => {
  const dates = ['2026-10-05', '2026-10-12', '2026-10-27', '2026-11-03'];
  assert.equal(weekStreaks(base(dates), '2026-11-04').current, 2);
  const s = weekStreaks(base(dates, ['2026-10-21']), '2026-11-04');
  assert.equal(s.current, 4);
  assert.equal(s.longest, 4);
});

test('a kept paused week still counts', () => {
  const s = weekStreaks(base(['2026-10-05', '2026-10-12'], ['2026-10-13']), '2026-10-14');
  assert.equal(s.current, 2);
  assert.equal(s.week.paused, true);
});

test('pausing this week holds last week\'s run before anything is done', () => {
  const data = base(['2026-10-05', '2026-10-12'], ['2026-10-20']);
  assert.equal(weekStreaks(data, '2026-10-21').current, 2);
  // Next week, with nothing done this week either, the run still stands.
  assert.equal(weekStreaks(data, '2026-10-28').current, 2);
  assert.equal(weekStreaks(data, '2026-11-04').current, 0);
});

test('pause only this week or next, 4 in any 365 days, undo until it ends', () => {
  let d = base([]);
  const today = '2026-12-03';
  assert.equal(pauseWeek(d, '2026-12-20', today), d, 'two weeks ahead is refused');
  d = pauseWeek(d, today, today);
  d = pauseWeek(d, '2026-12-08', today);
  assert.deepEqual([...pausedWeeks(d)], ['2026-11-29', '2026-12-06']);
  assert.equal(pausesLeft(d, today), PAUSES_PER_YEAR - 2);
  assert.equal(pauseWeek(d, today, today), d, 'already paused');
  d = unpauseWeek(d, '2026-12-07', today);
  assert.deepEqual([...pausedWeeks(d)], ['2026-11-29']);
  // Past pauses can't be undone, and fill the limit for a year.
  const full = base([], ['2026-02-02', '2026-05-05', '2026-08-08', '2026-11-11']);
  assert.equal(pausesLeft(full, today), 0);
  assert.equal(pauseChoices(full, today)[0].canPause, false);
  assert.equal(unpauseWeek(full, '2026-11-11', today), full);
  assert.equal(pausesLeft(full, '2027-02-10'), 1, 'a pause over a year old frees up');
});

test('bad entries are ignored', () => {
  assert.equal(pausedWeeks({ settings: { streak_pauses: [3, 'x', null] } }).size, 0);
  assert.equal(pausedWeeks({}).size, 0);
});
