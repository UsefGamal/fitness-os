import assert from 'node:assert/strict';
import test from 'node:test';

import { exportOffer, exportWithFallback, markSent, offPhoneAt, offPhoneDays, onceAtATime, sendFileName, sentOff, shareOutcome } from './sendBackup.js';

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

test('shareOutcome: only a named target counts as sent', () => {
  assert.equal(shareOutcome({ activityType: 'com.google.android.gm/.ComposeActivityGmailExternal' }), 'shared');
  for (const r of [{ activityType: '' }, { activityType: '  ' }, {}, null, undefined, { activityType: 5 }]) assert.equal(shareOutcome(r), 'cancelled');
});

test('onceAtATime: a second tap while the first runs does not start another', async () => {
  let calls = 0;
  let open;
  const send = onceAtATime(() => { calls += 1; return new Promise((r) => { open = r; }); });
  const a = send();
  const b = send();
  await Promise.resolve();
  assert.equal(calls, 1);
  open('shared');
  assert.deepEqual(await Promise.all([a, b]), ['shared', 'shared']);
  const c = send();
  await Promise.resolve();
  assert.equal(calls, 2, 'once it is done, the next tap runs again');
  open('cancelled');
  assert.equal(await c, 'cancelled');
});

test('onceAtATime: a throw frees it for the next tap', async () => {
  let calls = 0;
  const send = onceAtATime(async () => { calls += 1; if (calls === 1) throw new Error('boom'); return 'shared'; });
  await assert.rejects(send());
  assert.equal(await send(), 'shared');
});

test('exportOffer: what shows after Export backup', () => {
  assert.deepEqual(exportOffer({ saved: 'documents', sent: null }, { native: true }), { keys: ['send.offerSaved', 'send.offerWhy'], done: false });
  assert.deepEqual(exportOffer({ saved: 'downloaded', sent: null }, { native: false }), { keys: ['send.offerDownloaded', 'send.offerWhy'], done: false });
  assert.deepEqual(exportOffer({ saved: null, sent: 'shared' }, { native: true }), { keys: ['send.done'], done: true });
  assert.deepEqual(exportOffer({ saved: null, sent: 'cancelled' }, { native: true }), { keys: ['send.saveFailed', 'send.offerWhy'], done: false });
  assert.deepEqual(exportOffer({ saved: null, sent: 'failed' }, { native: false }), { keys: ['send.exportFailed'], done: false });
  assert.deepEqual(exportOffer({ saved: 'documents', sent: null }, { native: true, why: false }), { keys: ['send.offerSaved'], done: false }, 'the Delete everything sheet has no Send row to point at');
});
