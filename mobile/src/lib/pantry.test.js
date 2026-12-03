import assert from 'node:assert/strict';
import test from 'node:test';

import { listText, pantryList, splitPantry, togglePantry } from './pantry.js';

const groups = [
  { name: 'Pantry', items: [{ key: 'olive oil|ml', name: 'Olive oil', qty: '60 ml' }, { key: 'rice|g', name: 'Rice', qty: '500 g' }] },
  { name: 'Veg', items: [{ key: 'onion|pc', name: 'Onion', qty: '3' }] },
];

test('a staple leaves the list to buy, whatever its amount, until unmarked', () => {
  let d = togglePantry({}, 'olive oil|ml');
  assert.deepEqual(pantryList(d), ['olive oil']);
  const s = splitPantry(groups, d);
  assert.deepEqual(s.atHome.map((i) => i.name), ['Olive oil']);
  assert.deepEqual(s.groups.map((g) => g.items.length), [1, 1]);
  assert.deepEqual(splitPantry(groups, togglePantry(d, 'Olive oil|tbsp')).atHome, []);
  // A group left empty goes.
  d = togglePantry(togglePantry(d, 'rice|g'), 'onion|pc');
  assert.deepEqual(splitPantry(groups, d).groups, []);
});

test('a broken pantry from a file is cleaned', () => {
  assert.deepEqual(pantryList({ pantry: 'salt' }), []);
  assert.deepEqual(pantryList({ pantry: [null, 3, ' Salt ', 'salt', ''] }), ['salt']);
  assert.equal(togglePantry({}, '').pantry, undefined);
});

test('the list as text skips what is in the basket', () => {
  const text = listText(groups, new Set(['rice|g']), 'Shopping list');
  assert.equal(text, 'Shopping list\n\nPantry\n- Olive oil: 60 ml\n\nVeg\n- Onion: 3');
  assert.equal(listText(groups, new Set(['olive oil|ml', 'rice|g', 'onion|pc']), 'x'), null);
});
