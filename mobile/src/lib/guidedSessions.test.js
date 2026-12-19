import { test } from 'node:test';
import assert from 'node:assert/strict';

import { AEROBIC_TYPES, GUIDED_KEYS, guidedLow, guidedPlan, guidedSrc, hasJumps, isMatchSport, isRest, minutesRange, parseGuided, playLine, SESSION_TYPES, STRETCH_TYPES } from './guidedSessions.js';
import { content } from './testContent.js';

const G = content.training.guided;

test('every guided key has content with more than five drill sets', () => {
  assert.deepEqual(Object.keys(G).sort(), [...GUIDED_KEYS].sort());
  for (const k of GUIDED_KEYS) assert.ok(G[k].drills.length > 5, k);
});

test('a jump plays as itself, or its low-impact version with the same time', () => {
  assert.equal(playLine('Skier hops, 45s | Skier steps'), 'Skier hops, 45s');
  assert.equal(playLine('Skier hops, 45s | Skier steps', true), 'Skier steps, 45s');
  assert.equal(playLine('Basic bounce, 45s | Rope swing march, steady', true), 'Rope swing march, steady, 45s');
  assert.equal(playLine('Plank, 40s', true), 'Plank, 40s');
});

test('a plan has rests in the lines but not in the ticks, and minutes', () => {
  const p = guidedPlan(G, 'boxing', 0);
  assert.equal(p.label, 'Shadow boxing: Basics');
  assert.ok(p.lines.some(isRest));
  assert.ok(!p.ticks.some(isRest));
  assert.equal(p.lines.length, p.warmup.length + p.main.length + p.cooldown.length);
  assert.ok(p.minutes >= 10 && p.minutes <= 30, String(p.minutes));
  assert.equal(guidedPlan(G, 'boxing', 99), null);
  assert.equal(guidedPlan(G, 'nope', 0), null);
});

test('no jumps left when low impact is on', () => {
  for (const k of GUIDED_KEYS) {
    G[k].drills.forEach((d, i) => {
      const p = guidedPlan(G, k, i, { low: true });
      assert.ok(!p.lines.some((l) => l.includes(' | ')), `${k} ${i}`);
    });
  }
  const rope = G.rope;
  assert.ok(hasJumps(rope, rope.drills[0]));
  assert.ok(!hasJumps(G.yoga, G.yoga.drills[0]));
});

test('sources round-trip and reject junk', () => {
  assert.equal(guidedSrc('yoga', 3), 'guided:yoga.3');
  assert.deepEqual(parseGuided('yoga.3'), ['yoga', 3]);
  for (const bad of ['', null, 'yoga', 'home.1', 'yoga.x', 'YOGA.1', 'yoga.123']) assert.equal(parseGuided(bad), null, String(bad));
});

test('minutes range spans the drill sets', () => {
  const [lo, hi] = minutesRange(G, 'core');
  assert.ok(lo >= 1 && lo <= hi);
  assert.equal(minutesRange(G, 'nope'), null);
});

test('types: every guided key is a session type; groups are known types', () => {
  for (const k of [...GUIDED_KEYS, 'sport']) assert.ok(SESSION_TYPES.includes(k));
  for (const k of [...AEROBIC_TYPES, ...STRETCH_TYPES]) assert.ok(SESSION_TYPES.includes(k), k);
  assert.deepEqual(SESSION_TYPES.slice(0, 4), ['home', 'recovery', 'cardio', 'padel']);
});

test('match sports show a result', () => {
  const S = content.training.other_sports;
  assert.equal(isMatchSport(S, 'Football'), true);
  assert.equal(isMatchSport(S, 'Swimming'), false);
  assert.equal(isMatchSport(S, 'Unknown'), false);
});

test('low impact follows the No jumping switch', () => {
  assert.equal(guidedLow({ safety: {} }, '2026-12-19'), false);
  assert.equal(guidedLow({ safety: { low_impact: true } }, '2026-12-19'), true);
});
