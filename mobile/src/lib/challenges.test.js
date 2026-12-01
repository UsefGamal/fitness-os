import assert from 'node:assert/strict';
import test from 'node:test';

import { emptyData } from './data.js';
import { activeChallenge, asksOn, challengeList, challengeState, endChallenge, keepableHabits, noteFor, startChallenge } from './challenges.js';
import { toggleDaily } from './quests.js';
import { content } from './testContent.js';

const Q = content.quests;
const base = () => emptyData(content);
const START = '2026-11-29';
const day = (i) => {
  const d = new Date(`${START}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + i);
  return d.toISOString().slice(0, 10);
};
const tickDays = (d, key, idx) => idx.reduce((acc, i) => toggleDaily(acc, day(i), key, Q), d);

test('the catalogue has seven, and the Ramadan one only shows in Ramadan mode', () => {
  const ids = challengeList(base(), content, START).map((c) => c.id);
  assert.ok(ids.includes('first_thing') && ids.includes('show_up'));
  assert.ok(!ids.includes('fast_and_strong'));
  assert.equal(content.challenges.length, 7);
});

test('one at a time; a pick-one challenge needs its pick; bad values read as none', () => {
  let d = startChallenge(base(), content, 'thirty_of_one', START);
  assert.equal(activeChallenge(d, content), null, 'no pick, no start');
  d = startChallenge(d, content, 'thirty_of_one', START, 'mobility');
  assert.equal(activeChallenge(d, content).pick, 'mobility');
  assert.equal(activeChallenge(d, content).end, day(29));
  assert.equal(startChallenge(d, content, 'senecas_week', START), d, 'one at a time');
  const bad = { ...d, settings: { ...d.settings, challenge: { id: 'nope', start: 'x' } } };
  assert.equal(activeChallenge(bad, content), null);
});

test('Four Steady Weeks adds one habit a week', () => {
  const d = startChallenge(base(), content, 'four_steady_weeks', START);
  const ch = activeChallenge(d, content);
  assert.deepEqual(asksOn(ch, day(0)), ['hydration']);
  assert.deepEqual(asksOn(ch, day(7)), ['hydration', 'sleep']);
  assert.deepEqual(asksOn(ch, day(27)), ['hydration', 'sleep', 'extra_walk', 'mobility']);
});

test('bend, dont break: one free miss per week, never a reset, the end date stays', () => {
  let d = startChallenge(base(), content, 'senecas_week', START);
  d = tickDays(d, 'small_discomfort', [0, 1, 3, 5, 6]);
  const ch = activeChallenge(d, content);
  const st = challengeState(d, ch, day(6), null);
  assert.deepEqual(st.statuses, ['kept', 'kept', 'free', 'kept', 'missed', 'kept', 'kept']);
  assert.equal(st.kept, 5);
  assert.equal(st.days, 7);
  assert.ok(st.ended, 'the last day kept ends it');
  assert.equal(ch.end, day(6));
});

test('today stays open until done; rest days count as kept for training', () => {
  let d = startChallenge(base(), content, 'show_up', START);
  const ch = activeChallenge(d, content);
  const training = { trainer_plan: { schedule: [{ day: 'sunday', session: 'rest' }] } };
  let st = challengeState(d, ch, day(0), training);
  assert.equal(st.statuses[0], 'rest', 'nothing asked on a rest day');
  st = challengeState(d, ch, day(1), null);
  assert.equal(st.statuses[1], 'open');
  d = { ...d, workouts: [{ id: 1, log_date: day(1), workout_type: 'gym', finished_at: `${day(1)}T08:00:00`, sets: [] }] };
  st = challengeState(d, ch, day(1), null);
  assert.equal(st.statuses[1], 'kept');
  assert.equal(st.dayNumber, 2);
  assert.ok(!st.ended);
});

test('notes on the first, middle and last day only', () => {
  const ch = activeChallenge(startChallenge(base(), content, 'first_thing', START), content);
  assert.ok(noteFor(ch, 1));
  assert.ok(noteFor(ch, 11));
  assert.ok(noteFor(ch, 21));
  assert.equal(noteFor(ch, 5), null);
});

test('ending records the kept days and frees the slot', () => {
  let d = startChallenge(base(), content, 'evening_ledger', START);
  d = tickDays(d, 'day_review', [0, 1, 2]);
  d = endChallenge(d, content, day(2), null);
  assert.equal(activeChallenge(d, content), null);
  assert.deepEqual(d.settings.challenges_done, [{ id: 'evening_ledger', start: START, end: day(2), kept: 3, days: 21, stopped: true }]);
  assert.ok(startChallenge(d, content, 'senecas_week', day(3), null).settings.challenge);
});

test('a finished challenge offers its hand-ticked asks as habits', () => {
  const ch = activeChallenge(startChallenge(base(), content, 'first_thing', START), content);
  assert.deepEqual(keepableHabits(ch), ['make_bed']);
  const pick = activeChallenge(startChallenge(base(), content, 'thirty_of_one', START, 'sleep'), content);
  assert.deepEqual(keepableHabits(pick), ['sleep']);
});

test('stopping before the start date leaves no record', () => {
  let d = startChallenge(base(), content, 'senecas_week', day(7), null, START);
  d = endChallenge(d, content, START, null);
  assert.equal(activeChallenge(d, content), null);
  assert.equal(d.settings.challenges_done, undefined);
});

test('a stopped challenge says so; a pick must be a real habit, not a food rule', () => {
  let d = startChallenge(base(), content, 'evening_ledger', START);
  d = endChallenge(d, content, day(1), null);
  assert.equal(d.settings.challenges_done[0].stopped, true);
  assert.equal(activeChallenge(startChallenge(base(), content, 'thirty_of_one', START, 'constructor'), content), null);
  assert.equal(activeChallenge(startChallenge(base(), content, 'thirty_of_one', START, 'no_processed'), content), null);
});
