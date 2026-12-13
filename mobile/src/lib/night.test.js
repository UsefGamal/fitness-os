import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auroraMood, nightState, tomorrowOf, windDownAt } from './night.js';

test('night: wind-down follows an early session, never later than 21:00', () => {
  assert.equal(windDownAt('07:00'), '21:00');
  assert.equal(windDownAt('05:00'), '20:00');
  assert.equal(windDownAt('18:00'), '21:00');
  assert.equal(windDownAt(null), '21:00');
});

test('night: evening and small hours are night, the day is not', () => {
  const t = { label: 'Full body A', time: '07:00' };
  assert.equal(nightState(20 * 60 + 59, t).night, false);
  assert.equal(nightState(21 * 60, t).night, true);
  assert.equal(nightState(2 * 60, t).night, true);
  assert.equal(nightState(4 * 60, t).night, false);
  assert.equal(nightState(13 * 60, t).night, false);
  assert.equal(nightState(21 * 60, t).bed, '22:30');
  assert.equal(nightState(21 * 60, null).bed, null);
  assert.equal(nightState(21 * 60, { label: 'x', time: '18:00' }).bed, null);
});

test('night: after midnight tomorrow is today', () => {
  assert.equal(tomorrowOf('2026-11-08', 23 * 60), '2026-11-09');
  assert.equal(tomorrowOf('2026-11-08', 60), '2026-11-08');
});

test('aurora mood: night, done, train, rest', () => {
  assert.equal(auroraMood({ night: true, doneToday: true }), 'night');
  assert.equal(auroraMood({ doneToday: true, trainingDay: true }), 'done');
  assert.equal(auroraMood({ trainingDay: true }), 'train');
  assert.equal(auroraMood({}), 'rest');
});

test('night waits for today and hides a bed time that has passed', () => {
  const t = { label: 'A', time: '07:00' };
  assert.equal(nightState(21 * 60 + 30, t, true).night, false);
  assert.equal(nightState(60, t, true).night, true);
  assert.equal(nightState(21 * 60 + 30, t).bed, '22:30');
  assert.equal(nightState(23 * 60, t).bed, null);
  assert.equal(nightState(60, t).bed, null);
});
