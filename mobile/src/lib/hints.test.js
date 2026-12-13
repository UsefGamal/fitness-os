import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bumpHint, hintDue, homeHint, readHints, noteHintUsed } from './hints.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('hints: due until used three times', () => {
  let c = {};
  assert.equal(hintDue(c, 'swipe'), true);
  c = bumpHint(bumpHint(c, 'swipe'), 'swipe');
  assert.equal(hintDue(c, 'swipe'), true);
  c = bumpHint(c, 'swipe');
  assert.equal(hintDue(c, 'swipe'), false);
  assert.equal(hintDue(c, 'other'), true);
  assert.equal(hintDue(null, 'swipe'), true);
});

test('hints: saved per phone, broken storage is harmless', () => {
  const s = mem();
  noteHintUsed('swipe', s); noteHintUsed('swipe', s);
  assert.deepEqual(readHints(s), { swipe: 2 });
  s.setItem('tafra-hints', '{bad');
  assert.deepEqual(readHints(s), {});
  const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
  assert.deepEqual(readHints(broken), {});
  assert.doesNotThrow(() => noteHintUsed('swipe', broken));
});

test('Home shows one hint: tabs first, then the icon on the phone app', () => {
  assert.equal(homeHint({}), 'swipe-tabs');
  assert.equal(homeHint({ 'swipe-tabs': 3 }), null);
  assert.equal(homeHint({ 'swipe-tabs': 3 }, { native: true }), 'icon-shortcuts');
  assert.equal(homeHint({ 'swipe-tabs-shown': 6 }, { native: true }), 'icon-shortcuts');
  assert.equal(homeHint({ 'swipe-tabs': 3, 'icon-shortcuts': 1 }, { native: true }), null);
  assert.equal(homeHint({ 'swipe-tabs': 3, 'icon-shortcuts-shown': 6 }, { native: true }), null);
});
