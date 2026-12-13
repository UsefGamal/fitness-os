import assert from 'node:assert/strict';
import test from 'node:test';

import { emptyData } from './data.js';
import { routineById, routinesOf } from './routines.js';
import { bestWhy, byShelf, routineMinutes, shelfOf, SHELVES } from './routineCards.js';
import { content } from './testContent.js';

const today = '2026-11-20';

test('every routine sits on one shelf, in Gym, Home, Sport, Cardio order', () => {
  const groups = byShelf(routinesOf(content));
  assert.deepEqual(groups.map((g) => g.shelf), SHELVES);
  assert.equal(groups.reduce((n, g) => n + g.list.length, 0), routinesOf(content).length);
  assert.equal(shelfOf(routineById(content, 'padel-2')), 'sport');
  assert.equal(shelfOf(routineById(content, 'walk-to-run-3')), 'cardio');
  assert.equal(shelfOf({ place: 'home' }), 'home');
  assert.equal(shelfOf({ place: 'gym', shelf: 'nonsense' }), 'gym');
  assert.deepEqual(byShelf([]), []);
});

test('minutes are the middle session, rounded to 5, never under 10', () => {
  for (const r of routinesOf(content)) {
    const m = routineMinutes(r);
    assert.ok(m >= 10 && m <= 150 && m % 5 === 0, `${r.id} ${m}`);
  }
  assert.ok(routineMinutes(routineById(content, 'circuit-20')) < routineMinutes(routineById(content, 'body-part-5')));
  assert.equal(routineMinutes({ program: [] }), null);
});

test('Best fit says why: new, days, or a safety answer', () => {
  const fresh = emptyData(content);
  assert.equal(bestWhy(fresh, today), 'new');
  const trained = { ...fresh, setup: { experience: 'some' } };
  assert.equal(bestWhy(trained, today), 'days');
  // Home on 5 days: the home plan is 3 days, so the reason is home, not days.
  assert.equal(bestWhy(trained, today, routineById(content, 'home-3'), 5), 'home');
  assert.equal(bestWhy(trained, today, routineById(content, 'home-3'), 3), 'days');
  assert.equal(bestWhy(trained, today, routineById(content, 'upper-lower-4'), 4), 'days');
  assert.equal(bestWhy({ ...trained, safety: { gates: { beginner_only: true } } }, today), 'safety');
  // Someone new and gated is already on beginner plans: "new" says enough.
  assert.equal(bestWhy({ ...fresh, safety: { gates: { needs_clearance: true } } }, today), 'new');
});

test('carousel: best fit first, then same days, capped; one alone is no carousel', async () => {
  const { carouselPicks } = await import('./routineCards.js');
  const list = [{ id: 'a', days: 3 }, { id: 'b', days: 4 }, { id: 'c', days: 3 }, { id: 'd', days: 3 }];
  assert.deepEqual(carouselPicks(list, 'b', 3).map((r) => r.id), ['b', 'a', 'c', 'd']);
  assert.deepEqual(carouselPicks(list, 'b', 3, 2).map((r) => r.id), ['b', 'a']);
  assert.deepEqual(carouselPicks(list, 'b', 5), []);
});
