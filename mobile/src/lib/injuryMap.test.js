import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BACK, FRONT } from '../components/muscleShapes.js';
import { AREA_OF_OUTLINE, areaOfOutline, flipArea } from './injuryMap.js';
import { INJURY_AREAS } from './safety.js';

test('every injury area can be tapped on the map', () => {
  const picked = new Set(Object.values(AREA_OF_OUTLINE));
  assert.deepEqual([...picked].sort(), [...INJURY_AREAS].sort());
});

test('every mapped outline exists on the figure', () => {
  const drawn = new Set([...FRONT, ...BACK].map(([name]) => name));
  for (const outline of Object.keys(AREA_OF_OUTLINE)) assert.ok(drawn.has(outline), outline);
});

test('outlines with no joint pick nothing', () => {
  assert.equal(areaOfOutline('chest'), null);
  assert.equal(areaOfOutline('head'), null);
  assert.equal(areaOfOutline('nope'), null);
  assert.equal(areaOfOutline('knees'), 'knee');
  assert.equal(areaOfOutline('back-deltoids'), 'shoulder');
});

test('flipArea switches on and off, in chip order', () => {
  assert.deepEqual(flipArea([], 'knee'), ['knee']);
  assert.deepEqual(flipArea(['knee'], 'shoulder'), ['shoulder', 'knee']);
  assert.deepEqual(flipArea(['shoulder', 'knee'], 'knee'), ['shoulder']);
  assert.deepEqual(flipArea(undefined, 'ankle'), ['ankle']);
});

test('flipArea ignores unknown areas and drops junk', () => {
  assert.deepEqual(flipArea(['knee', 'tail'], 'wing'), ['knee']);
  assert.deepEqual(flipArea(['knee', 'knee'], 'hip'), ['hip', 'knee']);
});
