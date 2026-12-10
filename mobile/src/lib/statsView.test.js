import assert from 'node:assert/strict';
import test from 'node:test';

import { activeDays, badgeCounts, badgeGroups, badgeSections, badgeState, daysSince, firstLoadDates, groupStatus, groupVolume, latestBadge, recordSummary, seriesChange, sessionsLast7, SPECIAL_BADGES, statsTabs } from './statsView.js';

const rows = [
  { key: 'chest', group: 'Chest', done: 6, planned: 6 },
  { key: 'lats', group: 'Back', done: 4, planned: 8 },
  { key: 'middle back', group: 'Back', done: 10.5, planned: 6 },
  { key: 'biceps', group: 'Arms', done: 0, planned: 4 },
];

test('groupVolume adds muscles per group, in body order, and counts muscles in range', () => {
  const g = groupVolume(rows);
  assert.deepEqual(g.map((x) => x.group), ['Chest', 'Back', 'Arms']);
  const back = g.find((x) => x.group === 'Back');
  assert.equal(back.done, 14.5);
  assert.equal(back.planned, 14);
  assert.equal(back.inRange, 1);
  assert.equal(back.muscles.length, 2);
});

test('groupStatus is none without any training', () => {
  assert.equal(groupStatus('untrained', null), 'none');
  assert.equal(groupStatus('untrained', '2026-10-01'), 'untrained');
  assert.equal(groupStatus('ready', '2026-11-08'), 'ready');
});

test('daysSince and the 7-day and 6-month counts', () => {
  assert.equal(daysSince('2026-11-08', '2026-11-10'), 2);
  assert.equal(daysSince(null, '2026-11-10'), null);
  const w = [{ log_date: '2026-11-10' }, { log_date: '2026-11-10' }, { log_date: '2026-11-04' }, { log_date: '2026-11-03' }, { log_date: '2026-03-01' }, { log_date: '2026-12-01' }];
  assert.equal(sessionsLast7(w, '2026-11-10'), 2); // days, not workouts (CHART-1)
  assert.equal(activeDays(w, '2026-11-10'), 3);
});

test('badgeGroups sorts badges into categories and keeps unknown ones', () => {
  const g = badgeGroups([{ id: 'w10' }, { id: 'pr1' }, { id: 'meals7' }, { id: 'brand_new' }]);
  assert.deepEqual(g.map((x) => x.key), ['consistency', 'strength', 'milestones', 'nutrition']);
  assert.equal(g.find((x) => x.key === 'milestones').badges[0].id, 'brand_new');
});

test('latestBadge, recordSummary and seriesChange', () => {
  assert.equal(latestBadge([{ earned: true, date: '2026-10-01', id: 'a' }, { earned: true, date: '2026-11-01', id: 'b' }, { earned: false, id: 'c' }]).id, 'b');
  assert.equal(latestBadge([]), null);
  assert.deepEqual(recordSummary([{ log_date: '2026-11-01' }, { log_date: '2026-08-01' }], '2026-11-10'), { total: 2, recent: 1 });
  // CHART-1: a best from the exercise's first session isn't new.
  const first = new Map([[1, '2026-11-01'], [2, '2026-09-01']]);
  assert.deepEqual(recordSummary([{ exercise_id: 1, log_date: '2026-11-01' }, { exercise_id: 2, log_date: '2026-11-05' }], '2026-11-10', 30, first), { total: 2, recent: 1 });
  assert.deepEqual(seriesChange([{ value: 65 }, { value: 70 }]), { now: 70, change: 5 });
  assert.equal(seriesChange([]), null);
});

test('Stats tabs start with Overview and hide Body when weight is off (UX-21)', () => {
  assert.deepEqual(statsTabs(true), ['overview', 'muscles', 'strength', 'body', 'badges']);
  assert.deepEqual(statsTabs(false), ['overview', 'muscles', 'strength', 'badges']);
  assert.deepEqual(statsTabs(true, false), ['overview', 'muscles', 'strength', 'body'], 'Quests off: no Badges tab');
});

test('a group reads Low, On track or High from what the plan gives its muscles (UX-22)', async () => {
  const { groupState } = await import('./statsView.js');
  const m = (...planned) => planned.map((p) => ({ planned: p }));
  assert.equal(groupState(m(12, 14)), 'on_track');
  assert.equal(groupState(m(12, 4)), 'on_track'); // half in range is enough
  assert.equal(groupState(m(4, 0, 12)), 'low');
  assert.equal(groupState(m(0)), 'low');
  assert.equal(groupState(m(24, 26, 12)), 'high');
  assert.equal(groupState(m(24, 4, 3)), 'low'); // more under than over
  assert.equal(groupState([]), 'low');
});

test('firstLoadDates skips warm-ups, holds and unloaded sets (CHART-1)', () => {
  const w = [
    { log_date: '2026-11-05', sets: [{ exercise_id: 1, weight_kg: 40, reps: 8 }] },
    { log_date: '2026-11-01', sets: [{ exercise_id: 1, weight_kg: 20, reps: 10, is_warmup: true }, { exercise_id: 2, weight_kg: 20, reps: 60, track: 'time' }, { exercise_id: 3, weight_kg: 0, reps: 10 }] },
  ];
  assert.deepEqual([...firstLoadDates(w)], [[1, '2026-11-05']]);
});

test('badge states, counts and filtered sections', () => {
  const all = [
    { id: 'first', earned: true, fraction: 1, date: '2026-11-01' },
    { id: 'w10', earned: false, fraction: 0.3 },
    { id: 'w50', earned: false, fraction: 0.06 },
    { id: 'w100', earned: false, fraction: 0 },
    { id: 'streak4', earned: true, fraction: 1, date: '2026-11-20' },
    { id: 'pr1', earned: false, fraction: 0 },
    { id: 'meals7', earned: false, fraction: 0 },
  ];
  assert.equal(badgeState(all[0]), 'earned');
  assert.equal(badgeState(all[1]), 'progress');
  assert.equal(badgeState(all[3]), 'locked');
  assert.deepEqual(badgeCounts(all), { all: 7, earned: 2, progress: 2, locked: 3 });
  assert.ok(SPECIAL_BADGES.has('w100'));

  const s = badgeSections(all, 'all');
  const cons = s.find((g) => g.key === 'consistency');
  assert.deepEqual(cons.badges.map((b) => b.id), ['streak4', 'first', 'w10', 'w50', 'w100'], 'earned newest first, then closest, then locked');
  assert.equal(cons.earned, 2);
  assert.equal(cons.total, 5);
  assert.equal(cons.open, true);
  assert.equal(s.find((g) => g.key === 'strength').open, false, 'nothing started: starts closed');

  const prog = badgeSections(all, 'progress');
  assert.deepEqual(prog.map((g) => g.key), ['consistency']);
  assert.deepEqual(prog[0].badges.map((b) => b.id), ['w10', 'w50']);
  assert.equal(prog[0].total, 5, 'counts stay the whole category');
  assert.deepEqual(badgeSections(all, 'earned')[0].badges.map((b) => b.id), ['streak4', 'first']);
  assert.deepEqual(badgeSections([], 'all'), []);
});

test('badgeSections keeps the list order for ties', () => {
  const all = [
    { id: 'first', earned: true, fraction: 1, date: null },
    { id: 'w10', earned: true, fraction: 1, date: null },
    { id: 'w50', earned: false, fraction: 0.5 },
    { id: 'w100', earned: false, fraction: 0.5 },
  ];
  assert.deepEqual(badgeSections(all, 'all')[0].badges.map((b) => b.id), ['first', 'w10', 'w50', 'w100']);
});
