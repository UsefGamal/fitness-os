import assert from 'node:assert/strict';
import test from 'node:test';

import { addDays } from './dates.js';
import { emptyData } from './data.js';
import { mealDayFor } from './meals.js';
import {
  CLAMP, DAY_TOLERANCE, OPTION_TOLERANCE, PROTEIN_UP_LIMIT, dayKcal, planProtein, isProteinFood, optionChoices, planDayFor, planFit, planKcal,
  pluralName, portionText, portionsOf, scaleDay, scaleFactor, scaleOption, stepOf,
} from './portions.js';
import { macroTargets } from './macros.js';
import { QUESTIONS, applyScreening } from './safety.js';
import { shoppingList } from './shopping.js';
import { widgetDays } from './widget.js';
import { content } from './testContent.js';

const N = content.nutrition;
const TODAY = '2026-11-13';
const allOptions = () => N.days.flatMap((d) => d.meals.flatMap((m) => m.options));
const factors = () => {
  const out = [];
  for (let f = 0.7; f <= 1.4 + 1e-9; f += 0.05) if (Math.abs(f - 1) > 0.05 + 1e-9) out.push(Number(f.toFixed(2)));
  return out;
};

/** A person whose target comes out at about `kcal` (a profile, a weight). */
function personAt(kcal) {
  // Maintain at moderate activity; the height moves the BMR, so search it.
  let best = null;
  for (const [gender, activity_level] of [['female', 'sedentary'], ['female', 'light'], ['male', 'moderate']]) for (let h = 150; h <= 200; h += 2) {
    for (const w of [45, 55, 65, 75, 85, 95, 110]) {
      const d = {
        ...emptyData(content),
        profile: { height_cm: h, date_of_birth: '1995-01-01', gender, activity_level },
        body_logs: [{ log_date: TODAY, weight_kg: w }],
      };
      const fit = planFit(d, N, TODAY);
      const got = fit.raw * fit.plan;
      if (!best || Math.abs(got - kcal) < Math.abs(best.got - kcal)) best = { d, got };
    }
  }
  return best;
}

test('the plan day is the average of option A over normal days, about 2,000 kcal', () => {
  const plan = planKcal(N);
  const normal = N.days.filter((d) => !d.is_refeed);
  assert.equal(plan, Math.round(normal.reduce((n, d) => n + dayKcal(d), 0) / normal.length));
  assert.ok(plan > 1850 && plan < 2050, `plan ${plan}`);
});

test('factor: dead band, scaled band and too far', () => {
  assert.deepEqual(scaleFactor(1939, 1920), { factor: 1, raw: 1939 / 1920, state: 'same' });
  assert.equal(scaleFactor(1920 * 0.95, 1920).state, 'same');
  assert.equal(scaleFactor(1920 * 1.05, 1920).state, 'same');
  assert.equal(scaleFactor(1500, 1920).state, 'scaled');
  assert.equal(scaleFactor(1500, 1920).factor, 1500 / 1920);
  assert.equal(scaleFactor(1920 * CLAMP[0], 1920).state, 'scaled');
  assert.equal(scaleFactor(1920 * CLAMP[1], 1920).state, 'scaled');
  assert.equal(scaleFactor(1200, 1920).state, 'far');
  assert.equal(scaleFactor(3000, 1920).state, 'far');
  assert.equal(scaleFactor(1200, 1920).factor, 1);
  assert.equal(scaleFactor(0, 1920).state, 'same');
  assert.equal(scaleFactor(NaN, 1920).state, 'same');
});

test('protein foods, steps and the counted portions', () => {
  assert.equal(isProteinFood(N.foods.grilled_chicken_breast_200g), true);
  assert.equal(isProteinFood(N.foods.white_rice_150g), false);
  assert.equal(isProteinFood(N.foods.boiled_egg, 'boiled_egg'), true);
  assert.equal(isProteinFood(null), false);
  assert.equal(stepOf('boiled_egg'), 1);
  assert.equal(stepOf('whole_wheat_pita'), 0.5);
  assert.equal(stepOf('whole_wheat_pita_half'), 1);
  assert.equal(stepOf('white_rice_150g'), 0.5);
  assert.equal(stepOf('labneh_2tbsp'), 0.5);
  assert.equal(stepOf('dates_3pc'), 1 / 3);
  assert.equal(stepOf('whole_wheat_toast_2slices'), 0.5);
  assert.deepEqual(portionsOf({ items: ['a', 'b', 'a'] }), [['a', 2], ['b', 1]]);
  assert.deepEqual(portionsOf({ portions: [{ key: 'a', units: 1.5 }] }), [['a', 1.5]]);
  assert.deepEqual(portionsOf(null), []);
});

test('portion text: halves, plurals, grams, slices', () => {
  const names = N.food_names;
  assert.equal(portionText('whole_wheat_pita_half', 3, names), '1.5 wholewheat pitas');
  assert.equal(portionText('whole_wheat_pita_half', 1, names), 'half a wholewheat pita');
  assert.equal(portionText('boiled_egg', 3, names), '3 boiled eggs');
  assert.equal(portionText('boiled_egg', 1, names), 'a boiled egg');
  assert.equal(portionText('avocado_half', 1, names), 'half an avocado');
  assert.equal(portionText('avocado_half', 2, names), 'an avocado');
  assert.equal(portionText('lentil_soup_bowl', 0.5, names), 'half a bowl of lentil soup');
  assert.equal(portionText('ful_medames_bowl', 1.5, names), '1.5 bowls of ful medames');
  assert.equal(portionText('white_rice_150g', 1.5, names), 'white rice 225 g');
  assert.equal(portionText('labneh_2tbsp', 0.5, names), 'labneh 1 tbsp');
  assert.equal(portionText('whole_wheat_toast_2slices', 0.5, names), 'a slice of wholewheat toast');
  assert.equal(portionText('whole_wheat_toast_2slices', 1.5, names), '3 slices of wholewheat toast');
  assert.equal(portionText('dates_3pc', 4 / 3, names), '4 dates');
  assert.equal(portionText('unknown_thing', 2, {}), '2 unknown things');
  assert.equal(pluralName('za\'atar manakish'), 'za\'atar manakish');
  assert.equal(pluralName('piece of fruit'), 'pieces of fruit');
  assert.equal(pluralName('box'), 'boxes');
});

test('factor 1 changes nothing', () => {
  const o = N.days[0].meals[0].options[0];
  assert.deepEqual(scaleOption(o, 1, N.foods), { ...o, changed: false, fits: true });
  const d = scaleDay(N.days[0], 1, N);
  assert.equal(d.day, N.days[0]);
  assert.equal(d.fits, true);
});

for (const kcal of [1500, 2400]) {
  test(`three sample days fitted to ${kcal} kcal: day within 5%, protein kept to the person's need, nothing removed, halves`, () => {
    const factor = kcal / planKcal(N);
    // A 1,500 kcal person needs about 70% of the plan's protein.
    const proteinFactor = factor < 1 ? 0.7 : 1;
    for (const idx of [0, 4, 9]) {
      const day = N.days[idx];
      const { day: s, fits } = scaleDay(day, factor, N, { proteinFactor });
      assert.equal(fits, true, `day ${day.day_index}`);
      const want = dayKcal(day) * factor;
      assert.ok(Math.abs(dayKcal(s) - want) / want <= DAY_TOLERANCE);
      s.meals.forEach((meal, mi) => meal.options.forEach((o, oi) => {
        const orig = day.meals[mi].options[oi];
        const before = new Map(portionsOf(orig));
        const after = new Map(portionsOf(o));
        assert.deepEqual([...after.keys()], [...before.keys()], 'same foods');
        for (const [key, units] of after) {
          assert.ok(units > 0, `${key} kept`);
          const step = stepOf(key);
          assert.ok(Math.abs(units / step - Math.round(units / step)) < 1e-4, `${key} ${units} in steps of ${step}`);
          if (proteinFactor === 1 && isProteinFood(N.foods[key], key)) assert.ok(units >= before.get(key), `${key} protein food not cut`);
        }
        if (factor > 1) assert.ok(o.protein >= orig.protein, 'protein not lower going up');
        else assert.ok(o.protein >= orig.protein * proteinFactor - 0.5, 'protein not below the need');
        if (o.changed) assert.equal(o.ingredients.length, after.size);
        else assert.equal(o.ingredients, orig.ingredients);
      }));
    }
  });
}

test('at 1,500 kcal the day eats less carbs and fat but keeps the protein foods', () => {
  const { day: s } = scaleDay(N.days[0], 1500 / planKcal(N), N);
  const sum = (d, k) => d.meals.reduce((n, m) => n + m.options[0][k], 0);
  assert.ok(sum(s, 'carbs') < sum(N.days[0], 'carbs'));
  assert.ok(sum(s, 'fat') < sum(N.days[0], 'fat'));
  // Only what was in the bread, rice and nuts goes: under a fifth.
  assert.ok(sum(s, 'protein') >= sum(N.days[0], 'protein') * 0.8);
});

test('property: every option, factors 0.7 to 1.4: protein never lower going up, never further off than as written', () => {
  let missed = 0;
  for (const f of factors()) {
    for (const o of allOptions()) {
      const s = scaleOption(o, f, N.foods);
      const err = Math.abs(s.kcal - o.kcal * f) / (o.kcal * f);
      if (f > 1) assert.ok(s.protein >= o.protein - 1e-6, `protein ${o.items} at ${f}`);
      if (err <= OPTION_TOLERANCE) continue;
      // Missed: protein foods hold, or a small snack's half step is
      // coarser than the change; never further off than leaving it alone.
      missed += 1;
      assert.ok(err <= Math.abs(o.kcal - o.kcal * f) / (o.kcal * f) + 1e-9, `${o.items} at ${f}: worse than as written`);
    }
  }
  // Mostly small snacks and protein-only options; the day still fits (below).
  assert.ok(missed < allOptions().length * factors().length * 0.35, `${missed} missed`);
});

test('days fit for factors 0.8 to 1.4 on nearly all days; outside that some fall back', () => {
  let missed = 0;
  let total = 0;
  for (const f of factors().filter((x) => x >= 0.8)) {
    for (const d of N.days) {
      total += 1;
      if (!scaleDay(d, f, N).fits) missed += 1;
    }
  }
  // A protein-heavy day can't drop 20% without cutting protein: it shows as written.
  assert.ok(missed <= 2, `${missed} of ${total} days missed`);
});

test('option choices: best first, different kcal each', () => {
  const o = N.days[0].meals[2].options[0];
  const list = optionChoices(o, 0.8, N.foods);
  assert.ok(list.length > 1 && list.length <= 6);
  assert.equal(new Set(list.map((x) => x.kcal)).size, list.length);
  for (let i = 1; i < list.length; i += 1) assert.ok(list[i].score >= list[i - 1].score);
  assert.equal(optionChoices({ items: [] }, 0.8, N.foods)[0].changed, false);
});

test('protein_cap lets protein foods shrink', () => {
  // Over every plan meal: capped is never higher, and lower for some.
  let lower = 0;
  for (const day of N.days) {
    for (const meal of day.meals) {
      const o = meal.options[0];
      const plain = scaleOption(o, 0.75, N.foods);
      const capped = scaleOption(o, 0.75, N.foods, { proteinCap: true });
      if (capped.protein < plain.protein - 0.5) lower += 1;
      if (capped.fits) assert.ok(Math.abs(capped.kcal - o.kcal * 0.75) / (o.kcal * 0.75) <= OPTION_TOLERANCE);
    }
  }
  assert.ok(lower > 10, `${lower} meals lower with the cap`);
});

test('golden: Yusuf at 1,939 kcal and anyone without a profile see the plan exactly as written', () => {
  const yusuf = personAt(1939);
  assert.ok(Math.abs(yusuf.got - 1939) < 20, `found ${yusuf.got}`);
  const fit = planFit(yusuf.d, N, TODAY);
  assert.equal(fit.state, 'same');
  for (const d of [yusuf.d, emptyData(content)]) {
    for (let i = 0; i < 14; i += 1) {
      const iso = `2026-11-${String(i + 1).padStart(2, '0')}`;
      const got = planDayFor(iso, d, N, TODAY);
      assert.equal(got.day, mealDayFor(iso, N), 'the content object itself');
    }
    const fitted = (iso) => planDayFor(iso, d, N, TODAY).day;
    assert.deepEqual(shoppingList(TODAY, N, 14, () => null, N.plan_start_date, fitted), shoppingList(TODAY, N, 14, () => null));
    assert.deepEqual(widgetDays(d, content, TODAY), widgetDays({ ...d }, content, TODAY));
  }
  assert.equal(planFit(emptyData(content), N, TODAY).state, 'same');
});

test('audit F2: kidney yes with no profile shrinks the plan toward the cap', () => {
  const no = Object.fromEntries(QUESTIONS.map((q) => [q.key, false]));
  const d = applyScreening(emptyData(content), { ...no, kidney: true }, TODAY);
  const fit = planFit(d, N, TODAY);
  assert.equal(fit.cap, true);
  assert.ok(fit.capRatio < 1);
  assert.equal(fit.state, 'scaled');
  // Every day of the fortnight stays near the 72 g target: at most 1.5x.
  const target = macroTargets(d, N, TODAY).protein;
  for (let i = 0; i < 14; i += 1) {
    const { day } = planDayFor(addDays(TODAY, i), d, N, TODAY, fit);
    const protein = day.meals.reduce((sum, m) => sum + m.options[0].protein, 0);
    assert.ok(protein <= target * 1.5, `day ${i}: ${protein} g against ${target} g`);
  }
});

test('a 1,500 kcal friend: smaller days, scaled shopping, scaled widget text', () => {
  const friend = personAt(1500);
  const fit = planFit(friend.d, N, TODAY);
  assert.equal(fit.state, 'scaled');
  // A smaller person needs less protein, so protein foods may shrink to
  // their target: every day of the library plan fits (Nov 2026).
  assert.ok(fit.proteinFactor < 1 && fit.proteinFactor >= 0.6);
  for (let i = 0; i < 14; i += 1) assert.equal(planDayFor(addDays(TODAY, i), friend.d, N, TODAY).fit.state, 'scaled', `day ${i}`);
  const iso = '2026-11-14';
  const { day, fit: f } = planDayFor(iso, friend.d, N, TODAY);
  const plain = mealDayFor(iso, N);
  assert.equal(f.state, 'scaled');
  assert.ok(dayKcal(day) < dayKcal(plain));
  // Same answer from the cache.
  assert.equal(planDayFor(iso, friend.d, N, TODAY).day, day);

  // Shopping sums the scaled units: less rice and bread over a week.
  const fitted = (iso) => planDayFor(iso, friend.d, N, TODAY).day;
  const flat = (groups) => Object.fromEntries(groups.flatMap((g) => g.items.map((i) => [i.key, i.qty])));
  const scaled = flat(shoppingList(TODAY, N, 7, () => null, N.plan_start_date, fitted));
  const asWritten = flat(shoppingList(TODAY, N, 7, () => null));
  assert.deepEqual(Object.keys(scaled).sort(), Object.keys(asWritten).sort(), 'same foods to buy');
  assert.notDeepEqual(scaled, asWritten);
  assert.ok(parseFloat(scaled['rice|g']) <= parseFloat(asWritten['rice|g']));

  // The widget's food line follows the scaled portions.
  const w = widgetDays(friend.d, content, TODAY);
  const tomorrow = w.find((e) => e.date === iso);
  // Library meals show their name on the widget, whatever the portion.
  const names = day.meals.map((m) => m.options[0].name);
  assert.ok(tomorrow.meals.every((m) => names.includes(m.what)), 'meal names on the widget');
});

test('too far: a 1,100 kcal target shows the plan as written, state far', () => {
  const tiny = personAt(1100);
  const fit = planFit(tiny.d, N, TODAY);
  if (fit.raw >= CLAMP[0]) return; // the search could not get that low
  const { day, fit: f } = planDayFor(TODAY, tiny.d, N, TODAY);
  assert.equal(f.state, 'far');
  assert.equal(day, mealDayFor(TODAY, N));
});

test('a scaled day that misses 5% falls back to the plan as written', () => {
  // At half size with protein foods kept, no day can get there.
  const day = mealDayFor(TODAY, N);
  assert.equal(scaleDay(day, 0.5, N).fits, false);
  const fit = { state: 'scaled', factor: 0.5, plan: 2000, cap: false, proteinFactor: 1 };
  const got = planDayFor(TODAY, emptyData(content), N, TODAY, fit);
  assert.equal(got.fit.state, 'far');
  assert.equal(got.day, day);
});

test("protein foods shrink only as far as each person's own protein target", () => {
  const day = mealDayFor(TODAY, N);
  const kept = scaleDay(day, 0.75, N, { proteinFactor: 1 }).day;
  const shrunk = scaleDay(day, 0.75, N, { proteinFactor: 0.7 }).day;
  const protein = (d) => d.meals.reduce((n, m) => n + m.options[0].protein, 0);
  assert.ok(protein(shrunk) <= protein(kept));
  assert.ok(protein(shrunk) >= protein(day) * 0.7 - 0.5, 'never below the target share');
});

test('NUT-3: with protein capped, plan days serve much less protein than the plan as written', () => {
  const N = content.nutrition;
  const today = '2026-11-26';
  const no = Object.fromEntries(QUESTIONS.map((q) => [q.key, false]));
  let d = emptyData(content);
  d.profile = { height_cm: 175, date_of_birth: '1990-01-01', gender: 'male', activity_level: 'sedentary' };
  d.body_logs = [{ id: 1, log_date: today, weight_kg: 60 }];
  d.goals = [{ id: 'g1', set_on: '2026-11-01', direction: 'maintain', start_weight_kg: 60, target_low_kg: 59, target_high_kg: 61, target_date: null, ended_on: null }];
  d.diet = { ...d.diet, mode: 'profile' };
  d = applyScreening(d, { ...no, kidney: true }, today);
  const fit = planFit(d, N, today);
  assert.equal(fit.state, 'scaled');
  assert.ok(fit.capRatio < 0.6);
  const protein = (day) => day.meals.reduce((a, m) => a + (m.options[0]?.protein || 0), 0);
  for (let i = 0; i < 14; i += 1) {
    const iso = `2026-12-${String(i + 1).padStart(2, '0')}`;
    const capped = planDayFor(iso, d, N, today, fit).day;
    const plain = planDayFor(iso, emptyData(content), N, today).day;
    assert.ok(protein(capped) <= protein(plain) * 0.8, `day ${i}: ${protein(capped)} vs ${protein(plain)}`);
  }
});

test('T-20: scaling up, protein stays at or under max(plan day, target) x 1.15 and kcal within 5%', () => {
  const protein = (day) => day.meals.reduce((a, m) => a + (m.options[0]?.protein || 0), 0);
  let fitted = 0;
  let total = 0;
  for (const f of [1.1, 1.2, 1.3, 1.4]) {
    for (const target of [98, 120, 160]) {
      for (const d of N.days) {
        total += 1;
        const { day, fits } = scaleDay(d, f, N, { proteinUp: Math.max(1, target / planProtein(N)) * PROTEIN_UP_LIMIT, proteinTarget: target });
        if (!fits) continue;
        fitted += 1;
        assert.ok(protein(day) <= Math.max(protein(d), target) * PROTEIN_UP_LIMIT + 0.5, `${f} ${target} day ${d.day_index}: ${protein(day)} g vs plan ${protein(d)} g`);
        assert.ok(Math.abs(dayKcal(day) - dayKcal(d) * f) <= dayKcal(d) * f * DAY_TOLERANCE + 1, `${f} day ${d.day_index} kcal`);
      }
    }
  }
  // Carbs and fat carry the extra kcal on nearly every day.
  assert.ok(fitted >= total * 0.85, `${fitted} of ${total} fitted`);
});

test('T-20: a teen gainer with a 98 g target no longer gets 218-251 g of protein', () => {
  // The audit case (RT-Q105): a big kcal target, a small protein target.
  const p = { d: { ...emptyData(content), profile: { height_cm: 185, date_of_birth: '2010-06-01', gender: 'male', activity_level: 'light' }, body_logs: [{ log_date: TODAY, weight_kg: 49 }] } };
  p.d.goals = [{ id: 'g', set_on: TODAY, direction: 'gain', start_weight_kg: 49, target_low_kg: 55, target_high_kg: 57, target_date: null, ended_on: null }];
  p.d.diet = { ...p.d.diet, mode: 'profile' };
  const fit = planFit(p.d, N, TODAY);
  assert.equal(fit.state, 'scaled');
  assert.ok(fit.factor > 1.2, `factor ${fit.factor}`);
  const target = macroTargets(p.d, N, TODAY).protein;
  assert.ok(target < 110, `target ${target}`);
  const protein = (day) => day.meals.reduce((a, m) => a + (m.options[0]?.protein || 0), 0);
  let scaled = 0;
  for (let i = 0; i < 14; i += 1) {
    const iso = addDays(TODAY, i);
    const plain = planDayFor(iso, emptyData(content), N, TODAY).day;
    const r = planDayFor(iso, p.d, N, TODAY, fit);
    assert.ok(protein(r.day) <= Math.max(protein(plain), target) * PROTEIN_UP_LIMIT + 0.5, `day ${i}: ${protein(r.day)} g, plan ${protein(plain)} g, target ${target} g`);
    if (r.fit.state === 'scaled') {
      scaled += 1;
      assert.ok(Math.abs(dayKcal(r.day) - dayKcal(plain) * fit.factor) <= dayKcal(plain) * fit.factor * DAY_TOLERANCE + 1, `day ${i} kcal`);
    }
  }
  // Not passing by falling back: most days really grow, with carbs and fat.
  assert.ok(scaled >= 10, `${scaled} of 14 days scaled`);
});
