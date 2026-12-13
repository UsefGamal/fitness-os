import { test } from 'node:test';
import assert from 'node:assert/strict';

import { nextLight } from './nextLight.js';

const meals = { on: true, times: ['08:00', '13:00', '19:00'], done: [true, false, false] };
const water = { on: true, ml: 0, goal: 2500 };

test('the workout leads while it is due; nothing at night or mid-workout', () => {
  assert.equal(nextLight({ nowMin: 15 * 60, sessionDue: true, meals, water }), 'workout');
  assert.equal(nextLight({ nowMin: 15 * 60, sessionDue: true, active: true, meals, water }), null);
  assert.equal(nextLight({ nowMin: 15 * 60, night: true, meals, water }), null);
});

test('Ramadan keeps only the workout light', () => {
  assert.equal(nextLight({ nowMin: 15 * 60, ramadan: true, meals, water }), null);
  assert.equal(nextLight({ nowMin: 15 * 60, ramadan: true, sessionDue: true, meals, water }), 'workout');
});

test('then a meal past its time, then water behind pace', () => {
  assert.equal(nextLight({ nowMin: 13 * 60 + 29, meals, water: { ...water, ml: 2500 } }), null);
  assert.equal(nextLight({ nowMin: 13 * 60 + 30, meals, water }), 'meals');
  const fed = { ...meals, done: [true, true, true] };
  assert.equal(nextLight({ nowMin: 14 * 60, meals: fed, water }), 'water');
  assert.equal(nextLight({ nowMin: 14 * 60, meals: fed, water: { ...water, ml: 1200 } }), null);
  assert.equal(nextLight({ nowMin: 6 * 60, meals: fed, water }), null);
  assert.equal(nextLight({ nowMin: 14 * 60, meals: { ...meals, on: false }, water: { ...water, on: false } }), null);
});
