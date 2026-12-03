import assert from 'node:assert/strict';
import test from 'node:test';

import { PAGE_NAME, TOUR, finishTour, placeTip, replayTour, stopTarget, tourDue, tourStops } from './tour.js';

const fresh = { setup: { done_on: '2026-11-19' }, settings: {} };

test('plays once after setup, never mid-workout, never on a phone without setup', () => {
  assert.equal(tourDue(fresh), true);
  assert.equal(tourDue(fresh, { workoutActive: true }), false);
  assert.equal(tourDue({ settings: {} }), false, 'Yusuf-style phone: no setup, no tour');
  assert.equal(tourDue(null), false);
  const seen = finishTour(fresh, '2026-11-19');
  assert.equal(tourDue(seen), false);
  assert.equal(finishTour(fresh, '2026-11-19', { skipped: true }).settings.tour.skipped, true);
  assert.equal(seen.settings.tour.skipped, undefined);
});

test('Help plays it again, also on a phone that never ran setup', () => {
  const again = replayTour(finishTour(fresh, '2026-11-19'), '2026-11-20');
  assert.equal(tourDue(again), true);
  assert.equal(again.setup.done_on, '2026-11-19', 'setup date kept');
  const old = replayTour({ settings: { a: 1 }, setup: undefined }, '2026-11-20');
  assert.equal(tourDue(old), true);
  assert.equal(old.settings.a, 1);
});

test('every page gets its stops; switched-off parts are left out', () => {
  assert.equal(tourStops({}, { full: true }).length, TOUR.length);
  assert.equal(new Set(TOUR.map((s) => s.id)).size, TOUR.length, 'ids are unique');
  const pages = new Set(TOUR.map((s) => s.page));
  for (const p of ['/', '/plan', '/workout', '/meals', '/library', '/stats', '/settings']) assert.ok(pages.has(p), p);
  assert.ok(TOUR.every((s) => PAGE_NAME[s.page]), 'every page has a name');
  const off = tourStops({ meals: false, weight: false }, { full: true });
  assert.ok(!off.some((s) => s.page === '/meals' || s.id === 'weight'));
  assert.equal(off[0].id, 'hello');
  assert.equal(off.at(-1).id, 'bye');
});

test('after setup the tour is six stops, one per page; Help plays every stop', () => {
  const short = tourStops();
  assert.deepEqual(short.map((s) => s.id), ['workout', 'plan', 'start', 'meals', 'stats', 'settingsSearch']);
  assert.equal(tourStops({ meals: false }).length, 5);
  const again = replayTour(finishTour({ setup: { done_on: '2026-11-19' }, settings: {} }, '2026-11-19'), '2026-11-20');
  assert.equal(again.settings.tour.full, true);
  assert.equal(tourStops({}, { full: Boolean(again.settings.tour.full) }).length, TOUR.length);
});

test('a stop lights the first control on screen, a tab stop falls back to the middle', () => {
  const by = (id) => TOUR.find((s) => s.id === id);
  assert.equal(stopTarget(by('hello'), []), null);
  assert.equal(stopTarget(by('plan'), ['tab-plan']), 'tab-plan');
  assert.equal(stopTarget(by('plan'), []), null, 'new tab bar without the tab: middle card');
  assert.equal(stopTarget(by('planWeek'), []), undefined, 'missing control: passed over');
  assert.equal(stopTarget(by('startGo'), ['start-pick']), 'start-pick', 'rest day: the session list');
  assert.equal(stopTarget(by('library'), ['library-search']), 'library-search', 'Meals on: no Library tab');
});

test('the tip sits under the control, else above, else on screen', () => {
  const view = { height: 780, top: 24, bottom: 16 };
  assert.deepEqual(placeTip({ top: 100, bottom: 300 }, view, 180), { top: 312, side: 'below' });
  assert.deepEqual(placeTip({ top: 700, bottom: 760 }, view, 180), { top: 508, side: 'above' });
  assert.equal(placeTip({ top: 40, bottom: 700 }, view, 180).side, 'over');
  const mid = placeTip(null, view, 200);
  assert.equal(mid.side, 'middle');
  assert.equal(mid.top, 290);
});
