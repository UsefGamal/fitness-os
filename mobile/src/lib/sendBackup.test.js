import assert from 'node:assert/strict';
import test from 'node:test';

import { exportWithFallback, markSent, offPhoneAt, offPhoneDays, sendFileName, sentOff } from './sendBackup.js';

const DAY = 86400000;
const now = Date.UTC(2026, 11, 8, 10);

test('offPhoneAt: a Documents save alone is not a copy off the phone', () => {
  assert.equal(offPhoneAt({ settings: { last_backup_at: now - DAY } }), null);
  assert.equal(offPhoneAt({ settings: {} }), null);
  assert.equal(offPhoneAt({}), null);
  assert.equal(offPhoneAt({ settings: { last_sent_at: 'x' } }), null, 'a bad value reads as never');
});

test('offPhoneAt: a sent copy or a checked automatic backup counts, the newer wins', () => {
  assert.equal(offPhoneAt({ settings: { last_sent_at: now - 2 * DAY } }), now - 2 * DAY);
  const auto = (a) => ({ settings: { last_sent_at: now - 5 * DAY, auto_backup: a } });
  assert.equal(offPhoneAt(auto({ on: true, last_checked_at: now - DAY })), now - DAY);
  assert.equal(offPhoneAt(auto({ on: true, last_checked_at: now - DAY, last_error: 'no_space' })), now - 5 * DAY, 'a failing backup does not count');
  assert.equal(offPhoneAt(auto({ on: false, last_checked_at: now - DAY })), now - 5 * DAY, 'nor one that is off');
});

test('offPhoneDays: whole days, never below zero', () => {
  assert.equal(offPhoneDays({ settings: {} }, now), null);
  assert.equal(offPhoneDays({ settings: { last_sent_at: now - 3 * DAY - 1 } }, now), 3);
  assert.equal(offPhoneDays({ settings: { last_sent_at: now + DAY } }, now), 0);
});

test('markSent keeps the other settings and the old export time', () => {
  const d = markSent({ workouts: [], settings: { last_backup_at: 5, units: 'kg' } }, now);
  assert.deepEqual(d.settings, { last_backup_at: 5, units: 'kg', last_sent_at: now });
});

test('sendFileName says when the file is encrypted', () => {
  assert.equal(sendFileName('2026-12-08', false), 'fitness-os-backup-2026-12-08.json');
  assert.equal(sendFileName('2026-12-08', true), 'fitness-os-backup-2026-12-08.json.enc');
});

test('exportWithFallback: a save to Documents does not open the share sheet by itself', async () => {
  let sends = 0;
  const send = async () => { sends += 1; return 'shared'; };
  assert.deepEqual(await exportWithFallback({ save: async () => 'file:///Documents/x.json', send, native: true }), { saved: 'documents', sent: null });
  assert.deepEqual(await exportWithFallback({ save: async () => null, send, native: false }), { saved: 'downloaded', sent: null });
  assert.equal(sends, 0);
});

test('exportWithFallback: when Documents refuses on a phone, the share sheet opens instead', async () => {
  const save = async () => { throw new Error('Missing the following permissions in AndroidManifest.xml'); };
  assert.deepEqual(await exportWithFallback({ save, send: async () => 'shared', native: true }), { saved: null, sent: 'shared' });
  assert.deepEqual(await exportWithFallback({ save, send: async () => 'cancelled', native: true }), { saved: null, sent: 'cancelled' });
  assert.deepEqual(await exportWithFallback({ save, send: async () => { throw new Error('boom'); }, native: true }), { saved: null, sent: 'failed' });
  let sends = 0;
  assert.deepEqual(await exportWithFallback({ save, send: async () => { sends += 1; return 'shared'; }, native: false }), { saved: null, sent: 'failed' });
  assert.equal(sends, 0, 'no share sheet in a browser');
});

test('sentOff: only a pick in the share sheet', () => {
  assert.equal(sentOff('shared'), true);
  for (const r of ['cancelled', 'failed', 'downloaded', null, undefined]) assert.equal(sentOff(r), false);
});
