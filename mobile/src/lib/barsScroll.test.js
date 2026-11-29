import { test } from 'node:test';
import assert from 'node:assert/strict';

import { BARS, barsHidden, swipeProgress } from './barsScroll.js';

test('bars always show near the top of the page', () => {
  assert.equal(barsHidden({ hidden: true, from: 200, y: BARS.top }), false);
  assert.equal(barsHidden({ hidden: false, from: 0, y: 40 }), false);
});

test('scrolling down hides the bars, scrolling up shows them', () => {
  assert.equal(barsHidden({ hidden: false, from: 300, y: 320 }), true);
  assert.equal(barsHidden({ hidden: true, from: 320, y: 300 }), false);
});

test('a small jitter keeps the bars as they are', () => {
  assert.equal(barsHidden({ hidden: true, from: 300, y: 296 }), true);
  assert.equal(barsHidden({ hidden: false, from: 300, y: 305 }), false);
});

test('swipe progress follows the finger towards the next tab', () => {
  assert.equal(swipeProgress(-180, 360), 0.5);
  assert.equal(swipeProgress(90, 360), -0.25);
  assert.equal(swipeProgress(-900, 360), 1);
});

test('swipe progress flips in Arabic and stops at the last tab', () => {
  assert.equal(swipeProgress(180, 360, { rtl: true }), 0.5);
  assert.equal(swipeProgress(-180, 360, { open: false }), 0);
  assert.equal(swipeProgress(-180, 0), 0);
});
