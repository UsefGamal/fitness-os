import assert from 'node:assert/strict';
import test from 'node:test';

import { mealLog } from './data.js';
import { dayTotals } from './meals.js';
import { cleanBarcode, cleanFood, clearCustomMeal, customMeals, foodByBarcode, forgetFood, logCustomMeal, MAX_MY_FOODS, myFoods, quietKcal, rememberFood } from './myFoods.js';

const base = () => ({ meal_logs: [] });

test('cleanFood rounds, trims and refuses nonsense', () => {
  assert.deepEqual(cleanFood({ name: '  Koshari   plate ', kcal: '650.4', protein: 22.6 }), { name: 'Koshari plate', kcal: 650, protein: 23 });
  assert.deepEqual(cleanFood({ kcal: 300, protein: 10 }), { name: '', kcal: 300, protein: 10 });
  assert.equal(cleanFood({ kcal: -1, protein: 0 }), null);
  assert.equal(cleanFood({ kcal: 5000, protein: 0 }), null);
  assert.equal(cleanFood({ kcal: 100, protein: 400 }), null);
  assert.equal(cleanFood({ kcal: 'x', protein: 1 }), null);
  assert.equal(cleanFood(null), null);
  assert.equal(cleanFood({ name: 'x'.repeat(80), kcal: 1, protein: 0 }).name.length, 40);
});

test('cleanFood refuses more protein than the calories can hold', () => {
  assert.equal(cleanFood({ kcal: 100, protein: 60 }), null);
  assert.ok(cleanFood({ kcal: 120, protein: 30 }));
  assert.ok(cleanFood({ kcal: 110, protein: 30 }), 'label rounding is allowed');
});

test('a custom meal counts as eaten and a named one is remembered', () => {
  const d = logCustomMeal(base(), '2026-11-11', 'lunch', { name: 'Shawarma', kcal: 700, protein: 35 });
  const log = mealLog(d, '2026-11-11', 'lunch');
  assert.equal(log.completed, true);
  assert.deepEqual(log.custom, { name: 'Shawarma', kcal: 700, protein: 35 });
  assert.deepEqual(myFoods(d), [{ name: 'Shawarma', kcal: 700, protein: 35 }]);
  assert.deepEqual(customMeals(d, '2026-11-11'), { lunch: log.custom });
  assert.deepEqual(customMeals(d, '2026-11-12'), {});
});

test('an unnamed or invalid food is not remembered', () => {
  const d = logCustomMeal(base(), '2026-11-11', 'lunch', { kcal: 500, protein: 20 });
  assert.equal(mealLog(d, '2026-11-11', 'lunch').custom.kcal, 500);
  assert.deepEqual(myFoods(d), []);
  const same = base();
  assert.equal(logCustomMeal(same, '2026-11-11', 'lunch', { kcal: -5, protein: 0 }), same);
  assert.equal(rememberFood(same, { name: 'x', kcal: 'bad', protein: 0 }), same);
});

test('remembering the same name replaces it and moves it first, with a cap', () => {
  let d = rememberFood(base(), { name: 'Foul', kcal: 300, protein: 15 });
  d = rememberFood(d, { name: 'Taameya', kcal: 350, protein: 12 });
  d = rememberFood(d, { name: 'foul', kcal: 320, protein: 16 });
  assert.deepEqual(myFoods(d).map((f) => [f.name, f.kcal]), [['foul', 320], ['Taameya', 350]]);
  for (let i = 0; i < MAX_MY_FOODS + 5; i += 1) d = rememberFood(d, { name: `f${i}`, kcal: 100, protein: 5 });
  assert.equal(myFoods(d).length, MAX_MY_FOODS);
  assert.deepEqual(myFoods(forgetFood(d, 'F34')).length, MAX_MY_FOODS - 1);
  assert.deepEqual(myFoods({ my_foods: 'broken' }), []);
});

test('clearing goes back to the plan meal, not eaten, and keeps the pick', () => {
  let d = { meal_logs: [{ id: 1, log_date: '2026-11-11', meal_slot: 'lunch', completed: false, option_key: 'option_b', drink_key: null }] };
  d = logCustomMeal(d, '2026-11-11', 'lunch', { name: 'Pizza', kcal: 900, protein: 30 });
  d = clearCustomMeal(d, '2026-11-11', 'lunch');
  const log = mealLog(d, '2026-11-11', 'lunch');
  assert.equal(log.custom, null);
  assert.equal(log.completed, false);
  assert.equal(log.option_key, 'option_b');
  assert.deepEqual(customMeals(d, '2026-11-11'), {});
});

test('dayTotals uses what was really eaten for that slot', () => {
  const day = { meals: [
    { slot: 'breakfast', options: [{ key: 'option_a', kcal: 400, protein: 30, carbs: 40, fat: 10, fiber: 5 }] },
    { slot: 'lunch', options: [{ key: 'option_a', kcal: 600, protein: 45, carbs: 60, fat: 15, fiber: 8 }] },
  ] };
  const custom = { lunch: { name: 'Pizza', kcal: 900, protein: 30 } };
  assert.deepEqual(dayTotals(day, {}, null, custom), { kcal: 1300, protein: 60, carbs: 40, fat: 10, fiber: 5 });
  assert.deepEqual(dayTotals(day, {}, new Set(['lunch']), custom), { kcal: 900, protein: 30, carbs: 0, fat: 0, fiber: 0 });
  assert.deepEqual(dayTotals(day), { kcal: 1000, protein: 75, carbs: 100, fat: 25, fiber: 13 });
});

// DA-1: carbs and fat are optional on "I ate something else".
test('carbs and fat are kept when given, unknown when left empty', () => {
  assert.deepEqual(cleanFood({ name: 'Koshari', kcal: 700, protein: 20, carbs: 110, fat: 15 }), { name: 'Koshari', kcal: 700, protein: 20, carbs: 110, fat: 15 });
  assert.deepEqual(cleanFood({ name: 'Koshari', kcal: 700, protein: 20, carbs: '', fat: null }), { name: 'Koshari', kcal: 700, protein: 20 });
  assert.deepEqual(cleanFood({ name: 'Koshari', kcal: 700, protein: 20, carbs: '110' }), { name: 'Koshari', kcal: 700, protein: 20, carbs: 110 });
  // 0 is a real answer, not "unknown".
  assert.equal(cleanFood({ kcal: 200, protein: 40, fat: 0 }).fat, 0);
});

test('carbs and fat out of range, or more than the calories can hold, are refused', () => {
  assert.equal(cleanFood({ kcal: 700, protein: 20, carbs: -1 }), null);
  assert.equal(cleanFood({ kcal: 700, protein: 20, fat: 501 }), null);
  assert.equal(cleanFood({ kcal: 700, protein: 20, carbs: 'lots' }), null);
  // 20*4 + 110*4 + 30*9 = 790 > 700 + 50
  assert.equal(cleanFood({ kcal: 700, protein: 20, carbs: 110, fat: 30 }), null);
  // 20*4 + 110*4 + 25*9 = 745 <= 750
  assert.ok(cleanFood({ kcal: 700, protein: 20, carbs: 110, fat: 25 }));
});

test('a barcode is remembered with its food and finds it again', () => {
  assert.equal(cleanBarcode(' 622-1234 567891 '), '6221234567891');
  assert.equal(cleanBarcode('12a45678'), null);
  assert.equal(cleanBarcode('123'), null);
  // A typo fails the check digit; UPC-A and EAN-13 of one pack match.
  assert.equal(cleanBarcode('6221234567890'), null);
  assert.equal(cleanBarcode('036000291452'), '0036000291452');
  assert.equal(cleanBarcode('00036000291452'), '0036000291452');
  assert.equal(cleanBarcode('96385074'), '96385074');
  // T-33: 8 digits check too, as an EAN-8 or a UPC-E.
  assert.equal(cleanBarcode('96385075'), null);
  assert.equal(cleanBarcode('04252614'), '04252614');
  assert.equal(cleanBarcode('04252615'), null);
  assert.equal(cleanBarcode('01234543'), '01234543'); // UPC-E ending in 4
  assert.equal(cleanBarcode('01234542'), null);
  // A broken row in an imported file is skipped, not a crash.
  assert.equal(foodByBarcode({ my_foods: [null, 3, { name: 'Oats', kcal: 300, protein: 10, barcode: '96385074' }] }, '96385074').name, 'Oats');
  let d = rememberFood({}, { name: 'Greek yogurt', kcal: 120, protein: 15, barcode: '6221234567891' });
  assert.equal(foodByBarcode(d, '6221234567891').name, 'Greek yogurt');
  assert.equal(foodByBarcode(d, '000000'), null);
  // Saved again without the code keeps it; another food taking the code takes it alone.
  d = rememberFood(d, { name: 'Greek yogurt', kcal: 130, protein: 16 });
  assert.equal(foodByBarcode(d, '6221234567891').kcal, 130);
  d = rememberFood(d, { name: 'Skyr', kcal: 100, protein: 17, barcode: '6221234567891' });
  assert.equal(foodByBarcode(d, '6221234567891').name, 'Skyr');
  assert.equal(myFoods(d).filter((f) => f.barcode).length, 1);
});

test('Hide calories: the quiet default still saves a valid row (T-02)', () => {
  assert.equal(quietKcal(400, 20, '', ''), 400);
  assert.equal(quietKcal(150, 60, '', ''), 240, 'raised to what the protein holds');
  assert.equal(quietKcal(150, 30, 50, 20), 500);
  assert.ok(cleanFood({ name: '', kcal: quietKcal(150, 60, '', ''), protein: 60 }));
  assert.ok(cleanFood({ name: 'Liver', kcal: quietKcal(400, 20, 10, 5), protein: 20, carbs: 10, fat: 5 }));
  assert.equal(quietKcal(400, 300, 500, 500), 3000, 'never above the most a food can hold');
});

test('T-33: saving a food under a saved name with other numbers is flagged', async () => {
  const { replacesFood } = await import('./myFoods.js');
  const d = rememberFood({}, { name: 'Oats', kcal: 300, protein: 10 });
  assert.equal(replacesFood(d, { name: 'oats', kcal: 300, protein: 10 }), null);
  assert.equal(replacesFood(d, { name: 'Oats', kcal: 320, protein: 10 }).name, 'Oats');
  assert.equal(replacesFood(d, { name: 'Oats', kcal: 300, protein: 10, carbs: 50 }).name, 'Oats');
  assert.equal(replacesFood(d, { name: 'Rice', kcal: 300, protein: 10 }), null);
  assert.equal(replacesFood(d, { name: '', kcal: 300, protein: 10 }), null);
});

test('a kcal guess made with Hide calories on is marked and never replaces real numbers', () => {
  assert.equal(cleanFood({ name: 'Rice', kcal: 400, protein: 10, kcal_guess: true }).kcal_guess, true);
  assert.equal('kcal_guess' in cleanFood({ name: 'Rice', kcal: 400, protein: 10, kcal_guess: 'yes' }), false);
  const real = rememberFood({}, { name: 'Rice', kcal: 350, protein: 8 });
  assert.equal(rememberFood(real, { name: 'rice', kcal: 400, protein: 10, kcal_guess: true }), real);
  assert.equal(myFoods(rememberFood(real, { name: 'Rice', kcal: 360, protein: 8 }))[0].kcal, 360);
});

test('T-30: smaller / same / bigger than the planned meal, saved as about, never remembered', async () => {
  const { sizedFood, SIZE_FACTORS, logCustomMeal, myFoods } = await import('./myFoods.js');
  assert.deepEqual(SIZE_FACTORS, { smaller: 0.75, same: 1, bigger: 1.5 });
  const planned = { kcal: 600, protein: 40, carbs: 60, fat: 20 };
  assert.deepEqual(sizedFood(planned, 'smaller', 'Smaller'), { name: 'Smaller', kcal: 450, protein: 30, carbs: 45, fat: 15, kcal_guess: true, about: 'smaller' });
  assert.equal(sizedFood(planned, 'bigger', 'Bigger').carbs, 90);
  assert.equal(sizedFood(planned, 'same', 'Same').kcal, 600);
  assert.equal(sizedFood(planned, 'bigger', 'Bigger').protein, 40, 'protein never past the planned meal');
  // Carbs or fat unknown stay unknown.
  assert.equal('fat' in sizedFood({ kcal: 300, protein: 10 }, 'same', 'x'), false);
  assert.equal(sizedFood({ kcal: 0, protein: 0 }, 'same', 'x'), null);
  assert.equal(sizedFood(planned, 'huge', 'x'), null);
  const d = logCustomMeal({ meal_logs: [], my_foods: [] }, '2027-01-04', 'lunch', sizedFood(planned, 'bigger', 'Bigger than planned (about)'));
  assert.equal(d.meal_logs[0].custom.about, 'bigger');
  assert.equal(d.meal_logs[0].completed, true);
  assert.deepEqual(myFoods(d), []);
});
