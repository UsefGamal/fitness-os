import { test } from 'node:test';
import assert from 'node:assert/strict';

import { addChoices, customUndo, ingredientLine, rowNotes, sheetActions, startTime } from './mealsList.js';

test('startTime keeps the start of a window', () => {
  assert.equal(startTime('13:30–15:00'), '13:30');
  assert.equal(startTime('8:30 - 9:30'), '8:30');
  assert.equal(startTime('19:10'), '19:10');
  assert.equal(startTime(''), '');
  assert.equal(startTime(null), '');
});

test('rowNotes: something else eaten wins over the plan meal, cooking twice stays', () => {
  assert.deepEqual(rowNotes({ custom: true, swapped: true, leftover: 'Mon' }), [{ key: 'meals.ateOther', vars: {} }]);
  assert.deepEqual(rowNotes({ custom: true, cooked: true }).map((n) => n.key), ['meals.ateOther', 'cook.note']);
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
  // Cooked twice, then something else eaten: the cooking can still be undone.
  assert.deepEqual(sheetActions({ custom: true, cooked: true, cookUndoable: true }), ['change', 'back', 'undoCook', 'add']);
  assert.deepEqual(sheetActions({ custom: true, cooked: true, cookUndoable: false }), ['change', 'back', 'add']);
});

test('ingredientLine shows the scaled amount, not a formula', () => {
  const N = '\u00a0';
  assert.deepEqual(ingredientLine('olive_oil_8g', 1.5), { name: 'Olive oil', amount: `12${N}g` });
  assert.deepEqual(ingredientLine('olive_oil_8g', 1), { name: 'Olive oil', amount: `8${N}g` });
  assert.deepEqual(ingredientLine('dates_3pc', 1), { name: 'Dates', amount: `3${N}pc` });
  assert.deepEqual(ingredientLine('whole_wheat_toast_2slices', 0.5), { name: 'Whole wheat toast', amount: `1${N}slice` });
  assert.deepEqual(ingredientLine('white_rice_150g', 2, { white_rice: 'white rice' }), { name: 'White rice', amount: `300${N}g` });
  assert.deepEqual(ingredientLine('boiled_egg', 2, { boiled_egg: 'boiled egg' }), { name: 'Boiled egg', amount: '×2' });
  assert.deepEqual(ingredientLine('boiled_egg', 1, { boiled_egg: 'boiled egg' }), { name: 'Boiled egg', amount: '' });
  assert.deepEqual(ingredientLine('pita_half', 1), { name: 'Pita', amount: '×0.5' });
  assert.deepEqual(ingredientLine('apple', 1), { name: 'Apple', amount: '' });
});

test('customUndo puts back what the tick cleared', () => {
  const custom = { name: 'Pizza', kcal: 700, protein: 25 };
  assert.deepEqual(customUndo({ completed: true, custom, eaten: null }), { completed: true, custom, eaten: null });
  assert.deepEqual(customUndo({ completed: true, custom }), { completed: true, custom, eaten: null });
  assert.equal(customUndo({ completed: true, custom: null }), null);
  assert.equal(customUndo(null), null);
});

test('addChoices offers yesterday only when there is something to copy', () => {
  assert.deepEqual(addChoices({}), ['food', 'supplement']);
  assert.deepEqual(addChoices({ canRepeat: true }), ['food', 'supplement', 'repeat']);
});
