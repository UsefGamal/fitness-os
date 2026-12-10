// The mirror can't be read and there is no other copy (red-team 10): the
// recovery screen, never Setup, and nothing is written.
import assert from 'node:assert/strict';
import test from 'node:test';

const FS = 'fitness-os-fake-fs';
const FILE = JSON.stringify({ schemaVersion: 3, saved_at: 200, workouts: [] });
localStorage.clear();
localStorage.setItem(FS, JSON.stringify({ 'fitness-os-data.json': FILE }));
localStorage.setItem(`${FS}-fail`, JSON.stringify(['fitness-os-data.json']));
const { useData } = await import('./useData.js');
const { mirrorIdle } = await import('./mirror.js');

test('only copy unreadable: recovery screen, file untouched, also after a restore', async () => {
  await useData.getState().hydrate();
  assert.equal(useData.getState().startError, 'unreadable');
  useData.getState().update((d) => ({ ...d, workouts: [] }));
  assert.deepEqual(JSON.parse(localStorage.getItem(FS)), { 'fitness-os-data.json': FILE });
  assert.equal(localStorage.getItem('fitness-os-data-v1'), null);
  // Restoring a snapshot from the recovery screen doesn't write over it either.
  await useData.getState().recoverFrom(JSON.stringify({ schemaVersion: 3, saved_at: 5, workouts: [] }));
  await mirrorIdle();
  assert.equal(JSON.parse(localStorage.getItem(FS))['fitness-os-data.json'], FILE, 'the unreadable file is still there, unchanged');
  assert.ok(localStorage.getItem('fitness-os-data-v1'), 'the restored copy is in the main store');
});
