import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isLowPower, watchLowPower } from './lowPower.js';

test('low power: only when low and not charging', () => {
  assert.equal(isLowPower({ level: 0.15, charging: false }), true);
  assert.equal(isLowPower({ level: 0.2, charging: false }), true);
  assert.equal(isLowPower({ level: 0.21, charging: false }), false);
  assert.equal(isLowPower({ level: 0.05, charging: true }), false);
  assert.equal(isLowPower(null), false);
  assert.equal(isLowPower({}), false);
});

test('low power: the root class follows the battery and stops cleanly', async () => {
  const cls = new Set();
  const root = { classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) } };
  const handlers = {};
  const bat = { level: 0.1, charging: false, addEventListener: (e, f) => { handlers[e] = f; }, removeEventListener: (e) => { delete handlers[e]; } };
  const stop = watchLowPower(root, { getBattery: () => Promise.resolve(bat) });
  await new Promise((r) => setTimeout(r, 0));
  assert.ok(cls.has('low-power'));
  bat.charging = true; handlers.chargingchange();
  assert.ok(!cls.has('low-power'));
  stop();
  assert.deepEqual(Object.keys(handlers), []);
  assert.doesNotThrow(() => watchLowPower(root, {})());
});
