import { test } from 'node:test';
import assert from 'node:assert/strict';

import { FINISH_CHIPS, finishChips } from './finishChips.js';

const badge = (id, rank = false) => ({ id, label: id, rank });

test('finish chips: a few, then +N more (Arise PR 7)', () => {
  assert.deepEqual(finishChips([]), { shown: [], more: 0 });
  assert.deepEqual(finishChips(null), { shown: [], more: 0 });
  const two = [badge('a'), badge('b')];
  assert.deepEqual(finishChips(two), { shown: two, more: 0 });
  const backlog = Array.from({ length: 14 }, (_, i) => badge(`b${i}`));
  const r = finishChips(backlog);
  assert.equal(r.shown.length, FINISH_CHIPS);
  assert.equal(r.more, 11);
  assert.deepEqual(r.shown.map((b) => b.id), ['b0', 'b1', 'b2']);
});

test('finish chips: a rank-up goes first', () => {
  const r = finishChips([badge('a'), badge('b'), badge('c'), badge('rank-strength-C', true)]);
  assert.equal(r.shown[0].id, 'rank-strength-C');
  assert.equal(r.more, 1);
});
