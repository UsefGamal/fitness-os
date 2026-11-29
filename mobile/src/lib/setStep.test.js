import assert from 'node:assert/strict';
import test from 'node:test';

import { stepCount, stepKg } from './setStep.js';

test('kg steps by the exercise step', () => {
  assert.equal(stepKg(50, 1, { step: 2.5, max: 300 }), 52.5);
  assert.equal(stepKg(50, -1, { step: 2.5, max: 300 }), 47.5);
  assert.equal(stepKg(12, 1, { step: 2, max: 300 }), 14);
});

test('an off-grid weight snaps to the next step that way', () => {
  assert.equal(stepKg(52.3, 1, { step: 2.5, max: 300 }), 52.5);
  assert.equal(stepKg(52.3, -1, { step: 2.5, max: 300 }), 50);
  assert.equal(stepKg(7.5, 1, { step: 2, max: 300 }), 8);
});

test('a loaded barbell stops at the empty bar, then never below 0', () => {
  assert.equal(stepKg(22.5, -1, { step: 2.5, max: 300, barKg: 20 }), 20);
  assert.equal(stepKg(20, -1, { step: 2.5, max: 300, barKg: 20 }), 20);
  assert.equal(stepKg(10, -1, { step: 2.5, max: 300, barKg: 20 }), 7.5);
  assert.equal(stepKg(0, -1, { step: 2.5, max: 300 }), 0);
});

test('kg stops at the ruler limit', () => {
  assert.equal(stepKg(300, 1, { step: 2.5, max: 300 }), 300);
  assert.equal(stepKg(299, 1, { step: 2.5, max: 300 }), 300);
});

test('reps and seconds stay inside their limits', () => {
  assert.equal(stepCount(8, 1, { step: 1, min: 1, max: 100 }), 9);
  assert.equal(stepCount(1, -1, { step: 1, min: 1, max: 100 }), 1);
  assert.equal(stepCount(100, 1, { step: 1, min: 1, max: 100 }), 100);
  assert.equal(stepCount(5, -1, { step: 5, min: 5, max: 600 }), 5);
  assert.equal(stepCount(60, 1, { step: 5, min: 5, max: 600 }), 65);
});
