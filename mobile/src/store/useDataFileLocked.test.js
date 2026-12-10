// The mirror file is there but can't be read (red-team 10): it is never
// taken for "no file". It moves into Snapshots, and the older copy in
// localStorage is used without writing over it.
import assert from 'node:assert/strict';
import test from 'node:test';

const KEY = 'fitness-os-data-v1';
const FS = 'fitness-os-fake-fs';
const NEWER = JSON.stringify({ schemaVersion: 3, saved_at: 200, workouts: [], note: 'newer file' });
localStorage.clear();
localStorage.setItem(FS, JSON.stringify({ 'fitness-os-data.json': NEWER }));
localStorage.setItem(`${FS}-fail`, JSON.stringify(['fitness-os-data.json']));
localStorage.setItem(KEY, JSON.stringify({ schemaVersion: 3, saved_at: 100, workouts: [] }));
const { useData } = await import('./useData.js');
const { mirrorIdle } = await import('./mirror.js');

test('a file that fails to read is kept as a snapshot, never written over', async () => {
  await useData.getState().hydrate();
  assert.equal(useData.getState().startError, null, 'starts from the readable copy');
  await mirrorIdle();
  const files = JSON.parse(localStorage.getItem(FS));
  const kept = Object.keys(files).find((k) => /^snapshots\/\d+-unreadable\.json$/.test(k));
  assert.ok(kept, 'moved into Snapshots as data that could not be read');
  assert.equal(files[kept], NEWER, 'byte for byte');
});
