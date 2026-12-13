import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frameDue, makeStars, starAlpha, stepStars } from './starDust.js';

test('star dust: stars fill the box and wrap from top to bottom', () => {
  const stars = makeStars(60, 360, 800, () => 0.5);
  assert.equal(stars.length, 60);
  assert.ok(stars.every((s) => s.x === 180 && s.y === 400));
  stepStars(stars, 800, 1);
  assert.ok(stars[0].y < 400);
  const top = [{ x: 0, y: -3, r: 1, v: 10, p: 0 }];
  stepStars(top, 800, 0);
  assert.ok(top[0].y > 790);
});

test('star dust: twinkle stays faint and frames are capped', () => {
  for (let t = 0; t < 20; t += 0.3) {
    const a = starAlpha({ p: 1 }, t);
    assert.ok(a >= 0.15 && a <= 0.75);
  }
  assert.equal(frameDue(100, 80), false);
  assert.equal(frameDue(130, 80), true);
});
