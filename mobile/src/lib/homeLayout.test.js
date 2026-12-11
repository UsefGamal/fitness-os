import { test } from 'node:test';
import assert from 'node:assert/strict';

import { blockOrder, customLayout, homeBlocks, moveBlock, resetLayout, toggleBlock } from './homeLayout.js';

const d0 = { settings: {} };

test('untouched: the automatic order, weight first on a rest day', () => {
  assert.deepEqual(homeBlocks(d0, false), ['week', 'stats', 'weight']);
  assert.deepEqual(homeBlocks(d0, true), ['week', 'weight', 'stats']);
  assert.equal(customLayout(d0), false);
});

test('move and hide, then back to automatic', () => {
  let d = moveBlock(d0, 'weight', -1);
  assert.deepEqual(homeBlocks(d, false), ['week', 'weight', 'stats']);
  assert.deepEqual(homeBlocks(d, true), ['week', 'weight', 'stats'], 'the set order wins over the automatic one');
  d = moveBlock(d, 'week', -1);
  assert.deepEqual(blockOrder(d), ['week', 'weight', 'stats'], 'the top block cannot go higher');
  d = toggleBlock(d, 'week');
  assert.deepEqual(homeBlocks(d), ['weight', 'stats']);
  assert.equal(customLayout(d), true);
  d = toggleBlock(d, 'week');
  assert.deepEqual(homeBlocks(d), ['week', 'weight', 'stats']);
  assert.deepEqual(homeBlocks(resetLayout(d), false), ['week', 'stats', 'weight']);
  assert.equal(resetLayout(d).settings.home_layout, undefined);
});

test('junk in storage is ignored', () => {
  const d = { settings: { home_layout: { order: ['x', 'stats', 'stats'], hidden: 'nope' } } };
  assert.deepEqual(homeBlocks(d), ['stats', 'week', 'weight']);
  assert.equal(toggleBlock(d, 'x'), d);
});
