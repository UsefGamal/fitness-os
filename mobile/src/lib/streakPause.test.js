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

test('a pause stays in its week when the week start changes to Monday', () => {
  const today = '2026-12-03';
  let d = base(['2026-11-17', '2026-11-24', '2026-12-08']);
  d = pauseWeek(d, today, today); // Sunday week 29 Nov - 5 Dec
  assert.deepEqual(d.settings.streak_pauses, ['2026-12-02']);
  const mon = { ...d, profile: { week_start: 'mon' } };
  assert.deepEqual([...pausedWeeks(mon)], ['2026-11-30']);
  assert.equal(pausesLeft(mon, today), PAUSES_PER_YEAR - 1);
});

test('a pause holds the streak on Home and the widget after a week away', async () => {
  const { pauseHolds } = await import('./streakPause.js');
  const d = base(['2026-11-10', '2026-11-17', '2026-11-24'], ['2026-12-02']);
  assert.equal(pauseHolds(d, '2026-12-04'), true);
  assert.equal(pauseHolds(d, '2026-12-10'), true, 'last week paused still holds');
  assert.equal(pauseHolds(d, '2026-12-17'), false);
  assert.equal(weekStreaks(d, '2026-12-04').current, 3);
});

test('with all 4 used, the sheet says when the next one comes back', async () => {
  const { nextPauseBack } = await import('./streakPause.js');
  const full = base([], ['2026-02-04', '2026-05-06', '2026-08-05', '2026-11-11']);
  assert.equal(nextPauseBack(full, '2026-12-03'), '2027-02-07');
  assert.equal(nextPauseBack(base([]), '2026-12-03'), null);
});

// Edge found by a mutation test (3 Dec 2026).
test('undo on a past pause changes nothing, even with this week paused', () => {
  const today = '2026-12-03';
  const d = pauseWeek(base([], ['2026-11-11']), today, today);
  assert.equal(unpauseWeek(d, '2026-11-11', today), d);
  assert.deepEqual([...pausedWeeks(d)], ['2026-11-08', '2026-11-29']);
});

test('T-24: last week can be paused in the first 3 days of a week, then not', async () => {
  const { pausedDays, weekPaused } = await import('./streakPause.js');
  const d = base([]);
  // Sunday weeks: 6 Dec is a Sunday.
  const tue = '2026-12-08';
  assert.deepEqual(pauseChoices(d, tue).map((c) => c.when), ['last', 'this', 'next']);
  const paused = pauseWeek(d, '2026-12-01', tue);
  assert.deepEqual([...pausedWeeks(paused)], ['2026-11-29']);
  assert.equal(weekPaused(paused, '2026-12-05'), true);
  assert.equal(weekPaused(paused, '2026-12-06'), false);
  assert.equal(pausedDays(paused).size, 7);
  assert.equal(unpauseWeek(paused, '2026-12-01', tue).settings.streak_pauses.length, 0);
  // Wednesday is the 4th day: last week is closed.
  const wed = '2026-12-09';
  assert.deepEqual(pauseChoices(d, wed).map((c) => c.when), ['this', 'next']);
  assert.equal(pauseWeek(d, '2026-12-01', wed), d);
  assert.equal(unpauseWeek(paused, '2026-12-01', wed), paused);
  // Monday weeks: Monday to Wednesday.
  const mon = { ...d, profile: { week_start: 'mon' } };
  assert.equal(pauseChoices(mon, '2026-12-09')[0].when, 'last');
  assert.equal(pauseChoices(mon, '2026-12-10')[0].when, 'this');
});
