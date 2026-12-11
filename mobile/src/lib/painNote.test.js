import assert from 'node:assert/strict';
import { test } from 'node:test';

import { painBefore, painTwice } from './painNote.js';

const w = (id, date, key, pain = null) => ({ id, log_date: date, session_key: key, finished_at: `${date}T08:00:00Z`, pain_note: pain, sets: [] });

test('the next run of the same session shows the last note', () => {
  const data = { workouts: [w(1, '2027-01-04', 'upper', 'left shoulder clicks'), w(2, '2027-01-05', 'lower')] };
  assert.deepEqual(painBefore(data, 'upper'), { note: 'left shoulder clicks', date: '2027-01-04', twice: false });
  assert.equal(painBefore(data, 'lower'), null);
  assert.equal(painBefore(data, null), null);
});

test('shown once: after the next run of that session it is gone', () => {
  const data = { workouts: [w(1, '2027-01-04', 'upper', 'shoulder'), w(2, '2027-01-08', 'upper')] };
  assert.equal(painBefore(data, 'upper'), null);
});

test('blank notes and unfinished workouts do not count', () => {
  assert.equal(painBefore({ workouts: [w(1, '2027-01-04', 'upper', '   ')] }, 'upper'), null);
  assert.equal(painBefore({ workouts: [{ ...w(1, '2027-01-04', 'upper', 'knee'), finished_at: null }] }, 'upper'), null);
});

test('two finished sessions in a row with a note: see a doctor or physio', () => {
  const two = { workouts: [w(1, '2027-01-04', 'upper', 'knee'), w(2, '2027-01-05', 'lower', 'knee again')] };
  assert.equal(painTwice(two), true);
  assert.equal(painTwice(two, 2), true);
  assert.equal(painTwice(two, 1), false); // nothing before the first
  assert.equal(painBefore(two, 'lower').twice, true);
  const gap = { workouts: [w(1, '2027-01-04', 'upper', 'knee'), w(2, '2027-01-05', 'lower'), w(3, '2027-01-06', 'push', 'knee')] };
  assert.equal(painTwice(gap), false);
  assert.equal(painTwice({ workouts: [] }), false);
  assert.equal(painTwice(two, 99), false);
});

test('order is by date, then finish time', () => {
  const a = { ...w(1, '2027-01-05', 'upper', 'knee'), finished_at: '2027-01-05T07:00:00Z' };
  const b = { ...w(2, '2027-01-05', 'core'), finished_at: '2027-01-05T20:00:00Z' };
  assert.equal(painTwice({ workouts: [a, b, w(3, '2027-01-04', 'lower', 'knee')] }), false);
  assert.equal(painTwice({ workouts: [b, a, w(3, '2027-01-04', 'lower', 'knee')] }, 1), true);
});
