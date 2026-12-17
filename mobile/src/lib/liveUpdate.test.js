import test from 'node:test';
import assert from 'node:assert/strict';
import { liveUpdateState, deviceLine } from './liveUpdate.js';

test('nothing to say without the native readout', () => {
  assert.equal(liveUpdateState(null), null);
  assert.equal(liveUpdateState({}), null);
  assert.equal(liveUpdateState({ tier: 'X' }), null);
});

test('tier A: live once Android promoted it, else ready or not promoted', () => {
  assert.deepEqual(liveUpdateState({ tier: 'A', sdk: 36, lastPromoted: 1 }), { state: 'live', button: null });
  assert.deepEqual(liveUpdateState({ tier: 'A', sdk: 36, lastPromoted: -1 }), { state: 'ready', button: null });
  assert.deepEqual(liveUpdateState({ tier: 'A', sdk: 36, lastPromoted: 0 }), { state: 'notPromoted', button: 'live' });
});

test('tier B: Live Updates switched off on Android 16, standard before it', () => {
  assert.deepEqual(liveUpdateState({ tier: 'B', sdk: 36 }), { state: 'notAllowed', button: 'live' });
  assert.deepEqual(liveUpdateState({ tier: 'B', sdk: 34 }), { state: 'standard', button: null });
});

test('compact and off point to the notification settings', () => {
  assert.deepEqual(liveUpdateState({ tier: 'C', sdk: 36 }), { state: 'compact', button: 'notifications' });
  assert.deepEqual(liveUpdateState({ tier: 'NONE', sdk: 30 }), { state: 'off', button: 'notifications' });
});

test('device line names the phone, Android and One UI', () => {
  assert.equal(deviceLine({ manufacturer: 'samsung', model: 'SM-A556E', release: '16', oneUi: 80000 }), 'Samsung SM-A556E · Android 16 · One UI 8.0');
  assert.equal(deviceLine({ manufacturer: 'Google', model: 'Pixel 9', release: '16', oneUi: 0 }), 'Google Pixel 9 · Android 16');
  assert.equal(deviceLine({ manufacturer: 'samsung', model: 'SM-S931B', release: '16', oneUi: 80500 }), 'Samsung SM-S931B · Android 16 · One UI 8.5');
  assert.equal(deviceLine(null), '');
});
