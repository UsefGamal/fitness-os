import { test } from 'node:test';
import assert from 'node:assert/strict';

import { addChoices, rowNotes, sheetActions, startTime } from './mealsList.js';

test('startTime keeps the start of a window', () => {
  assert.equal(startTime('13:30–15:00'), '13:30');
  assert.equal(startTime('8:30 - 9:30'), '8:30');
  assert.equal(startTime('19:10'), '19:10');
  assert.equal(startTime(''), '');
  assert.equal(startTime(null), '');
});

test('rowNotes: something else eaten wins over every other state', () => {
  assert.deepEqual(rowNotes({ custom: true, swapped: true, cooked: true }), [{ key: 'meals.ateOther', vars: {} }]);
});

test('rowNotes: leftover, swapped and cooked twice', () => {
  assert.deepEqual(rowNotes({ leftover: 'Mon 7 Dec' }), [{ key: 'cook.from', vars: { day: 'Mon 7 Dec' } }]);
  assert.deepEqual(rowNotes({ swapped: true, planName: 'Lentil soup' }), [{ key: 'meals.planMeal', vars: { name: 'Lentil soup' } }]);
  assert.deepEqual(rowNotes({ swapped: true, planName: 'X', cooked: true }).map((n) => n.key), ['meals.planMeal', 'cook.note']);
  // A leftover is a swap too; it says where it came from, not the plan meal.
  assert.deepEqual(rowNotes({ leftover: 'Mon', swapped: true }).map((n) => n.key), ['cook.from']);
  assert.deepEqual(rowNotes({}), []);
});

test('sheetActions: a plan meal keeps every action the old card had', () => {
  assert.deepEqual(sheetActions({ hasRecipe: true, canCook: true }), ['recipe', 'cook', 'add', 'other']);
  assert.deepEqual(sheetActions({}), ['add', 'other']);
  assert.deepEqual(sheetActions({ swapped: true }), ['back', 'add', 'other']);
  // No cooking twice from a leftover.
  assert.deepEqual(sheetActions({ leftover: true, canCook: true }), ['back', 'add', 'other']);
  assert.deepEqual(sheetActions({ cooked: true, cookUndoable: true }), ['undoCook', 'add', 'other']);
  assert.deepEqual(sheetActions({ cooked: true, cookUndoable: false }), ['add', 'other']);
});

test('sheetActions: a custom meal can be changed, undone or added to', () => {
  assert.deepEqual(sheetActions({ custom: true, hasRecipe: true, canCook: true }), ['change', 'back', 'add']);
});

test('addChoices offers yesterday only when there is something to copy', () => {
  assert.deepEqual(addChoices({}), ['food', 'supplement']);
  assert.deepEqual(addChoices({ canRepeat: true }), ['food', 'supplement', 'repeat']);
});
