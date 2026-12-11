import assert from 'node:assert/strict';
import test from 'node:test';

import { addPhoto, beforeAfter, cacheGet, cachePut, fitSize, lastOfPose, PHOTO_CACHE_MAX, photosDue, photosLater, removePhoto, timeline } from './photos.js';

test('photos group by date and give a before/after per pose', () => {
  let d = {};
  d = addPhoto(d, { date: '2026-09-01', pose: 'front', file: 'a.jpg' });
  d = addPhoto(d, { date: '2026-11-01', pose: 'front', file: 'b.jpg' });
  d = addPhoto(d, { date: '2026-11-01', pose: 'side', file: 'c.jpg' });
  const t = timeline(d);
  assert.deepEqual(t.map((x) => x.date), ['2026-11-01', '2026-09-01']);
  assert.equal(t[0].photos.side.file, 'c.jpg');
  assert.deepEqual([beforeAfter(d, 'front').before.file, beforeAfter(d, 'front').after.file], ['a.jpg', 'b.jpg']);
  assert.equal(beforeAfter(d, 'side'), null);
  assert.equal(removePhoto(d, 1).progress_photos.length, 2);
});

test('photos are scaled down, never up', () => {
  assert.deepEqual(fitSize(4000, 3000), { width: 1280, height: 960 });
  assert.deepEqual(fitSize(800, 600), { width: 800, height: 600 });
});

test('the photo cache keeps the 6 most recently used and drops the oldest', () => {
  const c = new Map();
  for (let i = 1; i <= PHOTO_CACHE_MAX; i += 1) cachePut(c, `p${i}`, i);
  assert.equal(cacheGet(c, 'p1'), 1); // p1 is now the newest
  cachePut(c, 'p7', 7);
  assert.equal(c.size, PHOTO_CACHE_MAX);
  assert.equal(c.has('p2'), false);
  assert.equal(c.has('p1'), true);
  assert.equal(cacheGet(c, 'p2'), undefined);
  cachePut(c, 'p7', 70); // a second put replaces, never grows
  assert.equal(c.size, PHOTO_CACHE_MAX);
  assert.equal(cacheGet(c, 'p7'), 70);
  assert.equal(cachePut(new Map(), 'a', 1, 0).size, 0);
});

test('the ghost is the latest photo of that pose', () => {
  let d = { progress_photos: [] };
  assert.equal(lastOfPose(d, 'front'), null);
  d = addPhoto(d, { date: '2026-10-01', pose: 'front', file: 'a' });
  d = addPhoto(d, { date: '2026-11-01', pose: 'front', file: 'b' });
  d = addPhoto(d, { date: '2026-11-01', pose: 'front', file: 'c' });
  d = addPhoto(d, { date: '2026-11-20', pose: 'side', file: 'd' });
  assert.equal(lastOfPose(d, 'front').file, 'c');
  assert.equal(lastOfPose(d, 'back'), null);
});

test('photos are due every 4 weeks, only for people who take them, and Not now waits a week', () => {
  assert.equal(photosDue({ settings: {} }, '2026-12-01'), false);
  const d = addPhoto({ settings: {} }, { date: '2026-11-03', pose: 'front', file: 'a' });
  assert.equal(photosDue(d, '2026-11-30'), false); // 27 days
  assert.equal(photosDue(d, '2026-12-01'), true); // 28 days
  const later = photosLater(d, '2026-12-01');
  assert.equal(photosDue(later, '2026-12-07'), false);
  assert.equal(photosDue(later, '2026-12-08'), true);
  // A new photo resets the 4 weeks.
  assert.equal(photosDue(addPhoto(d, { date: '2026-11-30', pose: 'side', file: 'b' }), '2026-12-01'), false);
});

test('no photo nudge while weight is hidden or the Weight module is off (T-03)', () => {
  const d = addPhoto({ settings: {} }, { date: '2026-11-03', pose: 'front', file: 'a' });
  assert.equal(photosDue({ ...d, safety: { hide_weight: true } }, '2026-12-01'), false);
  const off = { ...d, settings: { ...d.settings, modules: { weight: false } } };
  assert.equal(photosDue(off, '2026-12-01'), false);
  // Back on: the 4-week nudge returns and the photos are untouched.
  const back = { ...off, settings: { ...off.settings, modules: { weight: true } } };
  assert.equal(photosDue(back, '2026-12-01'), true);
  assert.equal(back.progress_photos.length, 1);
});
