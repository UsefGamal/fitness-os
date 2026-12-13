import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_TILT, tiltFromPhone, tiltFromPoint } from './tilt.js';

test('tilt: centre is flat, corners lean the most, never past the cap', () => {
  assert.deepEqual(tiltFromPoint(0.5, 0.5), { rx: 0, ry: 0, shine: 50 });
  assert.deepEqual(tiltFromPoint(1, 0), { rx: MAX_TILT, ry: MAX_TILT, shine: 100 });
  assert.deepEqual(tiltFromPoint(-3, 9), { rx: -MAX_TILT, ry: -MAX_TILT, shine: 0 });
});

test('tilt: the phone held at reading angle is flat; no reading is null', () => {
  assert.deepEqual(tiltFromPhone(45, 0), { rx: 0, ry: 0, shine: 50 });
  assert.equal(tiltFromPhone(90, 60).ry, MAX_TILT);
  assert.equal(tiltFromPhone(null, 3), null);
});
