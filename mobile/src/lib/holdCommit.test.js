import assert from 'node:assert/strict';
import test from 'node:test';

import { HOLD_COMMIT_MS, HOLD_STEPS, holdController, holdOutcome, holdProgress, promiseParts, sessionDays, shortTime } from './holdCommit.js';

/** A fake clock with one timer at a time, like the button uses. */
function rig() {
  let t = 0;
  let pending = null;
  const log = { commits: 0, early: 0, progress: [] };
  const c = holdController({
    onCommit: () => { log.commits += 1; },
    onEarly: () => { log.early += 1; },
    onProgress: (p) => log.progress.push(p),
    now: () => t,
    setTimer: (fn, ms) => { pending = { fn, at: t + ms }; return pending; },
    clearTimer: (h) => { if (pending === h) pending = null; },
  });
  const advance = (ms) => {
    t += ms;
    if (pending && t >= pending.at) { const { fn } = pending; pending = null; fn(); }
  };
  return { c, log, advance };
}

test('about two seconds, so it feels deliberate but not slow', () => {
  assert.ok(HOLD_COMMIT_MS >= 1500 && HOLD_COMMIT_MS <= 2200);
});

test('holdProgress fills smoothly, or in steps with reduced motion', () => {
  assert.equal(holdProgress(0), 0);
  assert.equal(holdProgress(-5), 0);
  assert.equal(holdProgress(NaN), 0);
  assert.equal(holdProgress(HOLD_COMMIT_MS / 2), 0.5);
  assert.equal(holdProgress(HOLD_COMMIT_MS * 3), 1);
  assert.equal(holdProgress(HOLD_COMMIT_MS * 0.6, { steps: HOLD_STEPS }), 0.5);
  assert.equal(holdProgress(HOLD_COMMIT_MS * 0.2, { steps: HOLD_STEPS }), 0);
  assert.equal(holdProgress(HOLD_COMMIT_MS, { steps: HOLD_STEPS }), 1);
});

test('holdOutcome: long enough commits, too soon is early, a cancel resets', () => {
  assert.equal(holdOutcome({ elapsed: HOLD_COMMIT_MS }), 'commit');
  assert.equal(holdOutcome({ elapsed: 300 }), 'early');
  assert.equal(holdOutcome({ elapsed: 0 }), 'early');
  assert.equal(holdOutcome({ elapsed: HOLD_COMMIT_MS * 2, cancelled: true }), 'reset');
});

test('release early does nothing but show the hint', () => {
  const { c, log, advance } = rig();
  c.down();
  advance(600);
  c.up();
  c.click(1); // the click after a touch
  advance(HOLD_COMMIT_MS * 2);
  assert.equal(log.commits, 0);
  assert.equal(log.early, 1);
  assert.equal(log.progress.at(-1), 0);
  assert.equal(c.holding, false);
});

test('pointercancel (scroll) resets with no hint and no commit', () => {
  const { c, log, advance } = rig();
  c.down();
  advance(900);
  c.cancel();
  advance(HOLD_COMMIT_MS * 2);
  assert.equal(log.commits, 0);
  assert.equal(log.early, 0);
  assert.equal(log.progress.at(-1), 0);
});

test('a full hold commits on time, and fires once', () => {
  const { c, log, advance } = rig();
  c.down();
  advance(HOLD_COMMIT_MS - 1);
  assert.equal(log.commits, 0);
  advance(1);
  assert.equal(log.commits, 1);
  c.up();
  c.click(1);
  c.click(0);
  c.down();
  advance(HOLD_COMMIT_MS * 2);
  assert.equal(log.commits, 1);
  assert.equal(c.committed, true);
});

test('TalkBack or keyboard (click with detail 0, or no press before it) commits at once', () => {
  const a = rig();
  a.c.click(0);
  assert.equal(a.log.commits, 1);
  const b = rig();
  b.c.click(1); // no pointer press seen: a synthetic click
  assert.equal(b.log.commits, 1);
  const k = rig();
  k.c.down();
  k.advance(100);
  k.c.up();
  k.c.click(0); // Enter while a finger was down still counts as a keyboard press
  assert.equal(k.log.commits, 1);
});

test('stop clears a running hold (screen left with Back)', () => {
  const { c, log, advance } = rig();
  c.down();
  advance(500);
  c.stop();
  advance(HOLD_COMMIT_MS * 2);
  assert.equal(log.commits, 0);
});

test('the promise line uses the real days and time', () => {
  const week = [
    { date: '2026-12-06', short: 'Sun', key: 'a' },
    { date: '2026-12-07', short: 'Mon', key: 'rest' },
    { date: '2026-12-08', short: 'Tue', key: 'b' },
    { date: '2026-12-09', short: 'Wed', key: 'rest' },
    { date: '2026-12-10', key: 'a' },
  ];
  assert.deepEqual(sessionDays(week), ['Sun', 'Tue', 'Thu']);
  assert.deepEqual(promiseParts(week, '07:00'), { days: 'Sun, Tue, Thu', time: '7:00' });
  assert.deepEqual(promiseParts(week, '18:30', true), { days: 'Sun, Tue, Thu', time: null });
  assert.equal(promiseParts([], '07:00'), null);
  assert.equal(promiseParts(null, '07:00'), null);
  assert.equal(shortTime('17:05'), '17:05');
  assert.equal(shortTime(undefined), null);
});
