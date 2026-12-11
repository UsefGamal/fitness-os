import assert from 'node:assert/strict';
import test from 'node:test';

import en from '../i18n/en.js';
import { DELETE_WORD, deleteConfirmed, HELP_KEYS, helpAnswerKey, healthIdsToDelete, PRIVACY_KEYS, privacyKeys, privacyState } from './privacy.js';

test('fourteen help answers, each with a question and an answer', () => {
  assert.equal(HELP_KEYS.length, 14);
  for (const k of HELP_KEYS) {
    assert.ok(en[`help.${k}.q`], k);
    assert.ok(en[helpAnswerKey(k)], k);
    assert.ok(en[helpAnswerKey(k, { autoBackup: true })], k);
  }
});

test('help only mentions automatic backup where the build has it (Q175)', () => {
  assert.doesNotMatch(en[helpAnswerKey('backup')], /Automatic backup/);
  assert.match(en[helpAnswerKey('backup', { autoBackup: true })], /Automatic backup/);
  for (const k of HELP_KEYS) assert.doesNotMatch(en[helpAnswerKey(k)], /Automatic backup/, k);
  assert.match(en['help.backup.a'], /Send backup/);
  assert.match(en['help.newPhone.a'], /Send backup/);
  const lost = en[helpAnswerKey('lost')];
  for (const must of [/Send backup/, /Photos aren't in backups/, /Import backup/]) assert.match(lost, must);
  assert.ok(lost.split(/\s+/).length <= 40, 'a short answer');
});

test('every privacy row has a title, a line and a state', () => {
  const st = privacyState({ workouts: [], body_logs: [], settings: {} });
  for (const k of PRIVACY_KEYS) {
    assert.ok(en[`privacy.${k}.title`] && en[`privacy.${k}.line`], k);
    assert.ok(k in st, k);
  }
});

test('privacyState shows what is on now', () => {
  const st = privacyState({
    workouts: [{ id: 1 }, { id: 2 }], body_logs: [{}], progress_photos: [{}, {}, {}],
    settings: { auto_backup: { on: true }, health: { enabled: true }, notifications: true, photo_lock: false },
  });
  assert.deepEqual([st.phone.workouts, st.phone.weighIns], [2, 1]);
  assert.deepEqual(st.photos, { state: 'on', count: 3, locked: false });
  assert.equal(st.backup.state, 'on');
  assert.equal(st.health.state, 'on');
  assert.equal(st.reminders.state, 'on');
  const none = privacyState({ settings: {} });
  assert.deepEqual([none.backup.state, none.health.state, none.reminders.state, none.photos.state], ['off', 'off', 'off', 'off']);
  assert.equal(none.photos.locked, true);
});

test('Delete everything needs the word typed', () => {
  assert.equal(DELETE_WORD, 'DELETE');
  assert.equal(deleteConfirmed('DELETE'), true);
  assert.equal(deleteConfirmed('  delete '), true);
  for (const bad of ['', 'DELET', 'DELETE!', null, undefined, 'yes']) assert.equal(deleteConfirmed(bad), false);
});

test('Health Connect ids: every workout and every pending delete, once', () => {
  const data = { workouts: [{ id: 3 }, { id: 5 }, { id: 'x' }], settings: { health: { deleted_workouts: [5, 9, -1, 'y'] } } };
  assert.deepEqual(healthIdsToDelete(data).sort((a, b) => a - b), [3, 5, 9]);
  assert.deepEqual(healthIdsToDelete({}), []);
});

test('the privacy page matches the build: a Google backup row, Automatic backup only where it exists (T-07)', () => {
  assert.ok(privacyKeys().includes('google'));
  assert.ok(!privacyKeys({ autoBackup: false }).includes('backup'));
  assert.ok(privacyKeys({ autoBackup: true }).includes('backup'));
  assert.match(en['privacy.google.line'], /screen lock/);
});

test('backup honesty: plain files said plainly, no passphrase in Help (T-06)', () => {
  assert.match(en['send.plain'], /Not encrypted/);
  assert.match(en['send.done'], /Check it arrived/);
  assert.match(en['help.newPhone.a'], /Progress photos stay on the old phone/);
  for (const k of HELP_KEYS) assert.doesNotMatch(en[helpAnswerKey(k)], /passphrase/i, k);
});
