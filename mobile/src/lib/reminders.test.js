import assert from 'node:assert/strict';
import test from 'node:test';

import * as D from './data.js';
import { setEvening } from './evening.js';
import { plannedReminders } from './reminders.js';
import { ulPplContent as content } from './testContent.js';

test('workout reminder 30 min before the session on training days only, plus meal times', async () => {
  const { defaultTimes } = await import('./times.js');
  const now = new Date(2026, 10, 3, 5, 0); // Tue 3 Nov 05:00, a rest day
  const r = plannedReminders('2026-11-03', content, now, [], {}, { ...defaultTimes(content), remind_meals: true });
  const workouts = r.filter((x) => x.id < 2000);
  assert.equal(workouts[0].title, 'Push at 07:00');
  assert.equal(workouts[0].at.getDate(), 4);
  assert.equal(workouts[0].at.getHours(), 6);
  assert.equal(workouts[0].at.getMinutes(), 30);
  const tuesdayMeals = r.filter((x) => x.id >= 2000 && x.at.getDate() === 3);
  assert.equal(tuesdayMeals.length, 5);
  assert.equal(tuesdayMeals[0].at.getHours(), 8);
  assert.equal(new Set(r.map((x) => x.id)).size, r.length);
});

test('nothing in the past is scheduled', () => {
  const now = new Date(2026, 10, 4, 12, 0);
  const r = plannedReminders('2026-11-04', content, now);
  assert.ok(r.every((x) => x.at > now));
  assert.ok(!r.some((x) => x.title.startsWith('Push') && x.at.getDate() === 4));
});

test('an 8 PM session gets a reminder at 19:30', () => {
  const now = new Date(2026, 10, 4, 6, 0);
  const r = plannedReminders('2026-11-04', content, now, [], { wednesday: 'tabata' });
  const night = r.filter((x) => x.id >= 3000 && x.id < 4000);
  assert.ok(night.length >= 1);
  assert.equal(night[0].at.getHours(), 19);
  assert.equal(night[0].at.getMinutes(), 30);
  assert.match(night[0].title, /Tabata at 20:00/);
});

test('custom times: session at 06:00 reminded 15 min early, meals off, evening at 21:00', async () => {
  const { defaultTimes } = await import('./times.js');
  const times = { ...defaultTimes(content), session_time: '06:00', evening_time: '21:00', remind_before: 15, remind_meals: false };
  const now = new Date(2026, 10, 3, 5, 0);
  const r = plannedReminders('2026-11-03', content, now, [], { wednesday: 'tabata' }, times);
  const push = r.find((x) => x.title === 'Push at 06:00');
  assert.equal(push.at.getHours(), 5);
  assert.equal(push.at.getMinutes(), 45);
  assert.ok(!r.some((x) => x.id >= 2000 && x.id < 3000));
  const night = r.find((x) => x.id >= 3000);
  assert.equal(night.title, 'Tabata at 21:00');
  assert.equal(night.at.getHours(), 20);
  assert.equal(night.at.getMinutes(), 45);
});

test('a reminder before a just-after-midnight time lands the evening before', async () => {
  const { defaultTimes } = await import('./times.js');
  const times = { ...defaultTimes(content), session_time: '00:10', remind_before: 30, remind_meals: false };
  const r = plannedReminders('2026-11-03', content, new Date(2026, 10, 3, 1, 0), [], {}, times);
  const push = r.find((x) => x.title === 'Push at 00:10');
  assert.equal(push.at.getDate(), 3);
  assert.equal(push.at.getHours(), 23);
  assert.equal(push.at.getMinutes(), 40);
});

test('every reminder says which screen a tap opens', () => {
  const data = setEvening(D.emptyData(content), 'monday', 'recovery');
  const list = plannedReminders('2026-11-01', content, new Date(2026, 10, 1, 0, 0), [], data.evening_plan);
  assert.ok(list.length > 0);
  for (const r of list) {
    if (r.id >= 3000) assert.equal(r.route, '/session/recovery');
    else if (r.id >= 2000) assert.equal(r.route, '/meals');
    else assert.equal(r.route, '/workout');
  }
  assert.ok(list.some((r) => r.id >= 3000));
});

test('P14-12: by default at most 2 reminders a day (meals are opt-in)', () => {
  const r = plannedReminders('2026-11-03', content, new Date(2026, 10, 3, 5, 0), [], { wednesday: 'tabata' });
  const perDay = new Map();
  for (const x of r) perDay.set(x.at.toDateString(), (perDay.get(x.at.toDateString()) || 0) + 1);
  assert.ok(Math.max(...perDay.values()) <= 2, JSON.stringify([...perDay]));
  assert.ok(!r.some((x) => x.id >= 2000 && x.id < 3000));
});

test('P14-12: a day already logged gets no reminder', async () => {
  const { defaultTimes } = await import('./times.js');
  const { doneFrom } = await import('./reminders.js');
  const times = { ...defaultTimes(content), remind_meals: true };
  const now = new Date(2026, 10, 4, 5, 0); // Wed 4 Nov, Push day
  const before = plannedReminders('2026-11-04', content, now, [], {}, times);
  assert.ok(before.some((x) => x.id === 1000));
  const slot = content.nutrition.meal_slots[1];
  const data = {
    workouts: [{ id: 1, log_date: '2026-11-04', started_at: 'x', finished_at: 'y', sets: [] }, { id: 2, log_date: '2026-11-05', started_at: 'x', finished_at: null, sets: [] }],
    meal_logs: [{ id: 1, log_date: '2026-11-04', meal_slot: slot, completed: true }],
  };
  const after = plannedReminders('2026-11-04', content, now, [], {}, times, doneFrom(data));
  assert.ok(!after.some((x) => x.id === 1000), 'the logged workout day');
  assert.ok(!after.some((x) => x.id === 2001), 'the logged meal');
  assert.ok(after.some((x) => x.id === 2000), 'other meals stay');
  assert.ok(after.some((x) => x.id === 1001) === before.some((x) => x.id === 1001), 'an unfinished workout does not count');
});

test('reminders become notifications on the channel, with the route to open', async () => {
  const { toNotifications } = await import('./reminders.js');
  const at = new Date('2026-11-07T05:00:00Z');
  const out = toNotifications([{ id: 7, title: 'Upper', body: 'At 7:00', route: '/workout', at }], 'reminders');
  assert.deepEqual(out, [{ id: 7, title: 'Upper', body: 'At 7:00', channelId: 'reminders', smallIcon: 'ic_stat_bolt', iconColor: '#30d158', extra: { route: '/workout' }, schedule: { at, allowWhileIdle: true } }]);
  assert.deepEqual(toNotifications([], 'reminders'), []);
});

test('BeFit 7: a day with its own time, a day turned off, and days set while the time varies', async () => {
  const { defaultTimes } = await import('./times.js');
  const now = new Date(2026, 10, 3, 5, 0); // Tue 3 Nov
  const base = defaultTimes(content);
  // Wednesday 4 Nov (Push) at 18:30, Thursday 5 Nov (Pull) off.
  const r = plannedReminders('2026-11-03', content, now, [], {}, { ...base, day_times: { wednesday: '18:30', thursday: 'off' } }).filter((x) => x.id < 2000);
  const wed = r.find((x) => x.at.getDate() === 4);
  assert.equal(wed.title, 'Push at 18:30');
  assert.equal(wed.at.getHours(), 18);
  assert.ok(!r.some((x) => x.at.getDate() === 5));
  assert.ok(r.some((x) => x.at.getDate() === 6 && x.title.endsWith('07:00')));
  // "It varies": only days given their own time are reminded.
  const v = plannedReminders('2026-11-03', content, now, [], {}, { ...base, session_varies: true, day_times: { wednesday: '18:30' } }).filter((x) => x.id < 2000);
  assert.deepEqual(v.map((x) => x.at.getDate()), [4, 11]);
});

test('bedtime reminder: off at first, then 9 h before a morning session, the night before', async () => {
  const { defaultTimes } = await import('./times.js');
  const now = new Date(2026, 10, 3, 5, 0); // Tue 3 Nov 05:00, a rest day; Wed is Push at 07:00
  const base = defaultTimes(content);
  assert.equal(base.remind_bedtime, false);
  assert.equal(plannedReminders('2026-11-03', content, now, [], {}, base).filter((x) => x.id >= 4000).length, 0);
  const r = plannedReminders('2026-11-03', content, now, [], {}, { ...base, remind_bedtime: true }).filter((x) => x.id >= 4000);
  assert.equal(r[0].title, 'Time to wind down');
  assert.equal(r[0].at.getDate(), 3);
  assert.equal(r[0].at.getHours(), 22);
  assert.equal(r[0].at.getMinutes(), 0);
  assert.match(r[0].body, /In bed by 22:30 .* Push at 07:00/);
  // Never the night before a rest day: no bedtime lands on a training day's eve unless one follows.
  const workouts = plannedReminders('2026-11-03', content, now, [], {}, base).filter((x) => x.id < 2000);
  assert.equal(r.length, workouts.length);
});

test('bedtime reminder: none before an evening or afternoon session, none for a done day', async () => {
  const { defaultTimes } = await import('./times.js');
  const now = new Date(2026, 10, 3, 5, 0);
  for (const time of ['18:00', '11:30', '09:00', '04:30']) {
    const r = plannedReminders('2026-11-03', content, now, [], {}, { ...defaultTimes(content), session_time: time, remind_bedtime: true });
    assert.equal(r.filter((x) => x.id >= 4000).length, 0, time);
  }
  // The window's edges land at 20:00 and 23:30 the evening before.
  for (const [time, h, m] of [['05:00', 20, 0], ['08:30', 23, 30]]) {
    const r = plannedReminders('2026-11-03', content, now, [], {}, { ...defaultTimes(content), session_time: time, remind_bedtime: true }).filter((x) => x.id >= 4000);
    assert.deepEqual([r[0].at.getDate(), r[0].at.getHours(), r[0].at.getMinutes()], [3, h, m], time);
  }
  const done = { workouts: new Set(['2026-11-04']) };
  const r = plannedReminders('2026-11-03', content, now, [], {}, { ...defaultTimes(content), remind_bedtime: true }, done);
  assert.ok(!r.some((x) => x.id >= 4000 && x.at.getDate() === 3));
});

test('bedFor: lights out 8.5 h before the session, across midnight', async () => {
  const { bedFor } = await import('./reminders.js');
  assert.equal(bedFor('07:00'), '22:30');
  assert.equal(bedFor('05:00'), '20:30');
  assert.equal(bedFor('11:30'), '03:00');
});

test('red-team F1: reminders are planned again on resume when it matters', async () => {
  const { replanOnResume } = await import('./reminders.js');
  const base = { day: '2026-12-10', tz: 'Africa/Cairo', exact: false, at: 0 };
  assert.equal(replanOnResume(null, base), true, 'never planned');
  assert.equal(replanOnResume(base, { ...base, at: 60000 }), false, 'a minute later, nothing changed');
  assert.equal(replanOnResume(base, { ...base, exact: true, at: 60000 }), true, 'exact alarms just allowed');
  assert.equal(replanOnResume(base, { ...base, tz: 'Europe/London', at: 60000 }), true, 'after a flight');
  assert.equal(replanOnResume(base, { ...base, day: '2026-12-11', at: 60000 }), true, 'a new day');
  assert.equal(replanOnResume(base, { ...base, at: 7 * 3600000 }), true, 'over 6 hours');
});

test('T-24: a paused week plans no training reminders, meals still remind', async () => {
  const { defaultTimes } = await import('./times.js');
  const { doneFrom } = await import('./reminders.js');
  const times = { ...defaultTimes(content), remind_meals: true, remind_bedtime: true };
  const now = new Date(2026, 10, 4, 5, 0); // Wed 4 Nov; Sunday weeks 1 Nov and 8 Nov
  const evening = setEvening({}, 'wednesday', 'recovery');
  const data = { settings: { streak_pauses: ['2026-11-04'] } };
  const all = plannedReminders('2026-11-04', content, now, [], evening.evening_plan, times, doneFrom({}));
  const quiet = plannedReminders('2026-11-04', content, now, [], evening.evening_plan, times, doneFrom(data));
  // Day index from the id: 1000/3000/4000 + day, meals 2000 + day x 10 + slot.
  const inPause = (r) => (r.id >= 2000 && r.id < 3000 ? Math.floor((r.id - 2000) / 10) : r.id % 1000) < 4;
  const training = (r) => r.route !== '/meals';
  assert.ok(all.some((r) => inPause(r) && training(r)));
  assert.equal(quiet.filter((r) => inPause(r) && training(r)).length, 0);
  assert.equal(quiet.filter((r) => inPause(r) && !training(r)).length, all.filter((r) => inPause(r) && !training(r)).length);
  // The next week reminds as usual.
  assert.equal(quiet.filter((r) => !inPause(r)).length, all.filter((r) => !inPause(r)).length);
});
