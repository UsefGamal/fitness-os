import assert from 'node:assert/strict';
import test from 'node:test';

import { alternatives, byCluster, clusterOf, forGroup, sharedMuscles, sharedWords, similarity } from './similar.js';

const E = (id, primary, secondary = [], extra = {}) => ({
  id, name: id.replace(/_/g, ' '), primary, secondary,
  equipment: 'barbell', category: 'strength', force: 'push', mechanic: 'compound', level: 'beginner', ...extra,
});

const bench = E('Barbell_Bench_Press', ['chest'], ['shoulders', 'triceps']);
const dbBench = E('Dumbbell_Bench_Press', ['chest'], ['shoulders', 'triceps'], { equipment: 'dumbbell' });
const pushup = E('Pushups', ['chest'], ['shoulders', 'triceps'], { equipment: 'body only' });
const fly = E('Cable_Crossover', ['chest'], ['shoulders'], { equipment: 'cable', mechanic: 'isolation' });
const pushdown = E('Triceps_Pushdown', ['triceps'], [], { equipment: 'cable', mechanic: 'isolation' });
const chestStretch = E('Chest_Stretch', ['chest'], [], { equipment: 'body only', category: 'stretching', force: 'static', mechanic: null });
const squat = E('Barbell_Squat', ['quadriceps'], ['glutes', 'hamstrings']);
const legPress = E('Leg_Press', ['quadriceps'], ['glutes', 'hamstrings'], { equipment: 'machine' });
const all = [bench, dbBench, pushup, fly, pushdown, chestStretch, squat, legPress];

test('the same muscles and movement score highest', () => {
  assert.ok(similarity(bench, dbBench) > 0.9);
  assert.ok(similarity(bench, dbBench) > similarity(bench, fly));
  assert.ok(similarity(bench, fly) > 0.35);
});

test('no shared main muscle, or a different kind of work, scores zero', () => {
  assert.equal(similarity(bench, pushdown), 0);
  assert.equal(similarity(bench, squat), 0);
  assert.equal(similarity(bench, chestStretch), 0);
});

test('alternatives are ranked best first and never include the exercise itself', () => {
  const ids = alternatives(bench, all).map((r) => r.entry.id);
  assert.equal(ids[0], 'Dumbbell_Bench_Press');
  assert.ok(!ids.includes('Barbell_Bench_Press'));
  assert.ok(!ids.includes('Barbell_Squat'));
  assert.deepEqual(alternatives(squat, all).map((r) => r.entry.id), ['Leg_Press']);
});

test('alternatives are grouped by equipment in a fixed order', () => {
  const groups = byCluster(alternatives(bench, all));
  assert.deepEqual(groups.map((g) => g.cluster), ['Dumbbell', 'Cable', 'Bodyweight']);
  assert.equal(byCluster(alternatives(bench, all), 1).every((g) => g.items.length === 1), true);
});

test('equipment folds into clusters', () => {
  assert.equal(clusterOf('e-z curl bar'), 'Barbell');
  assert.equal(clusterOf(null), 'Bodyweight');
  assert.equal(clusterOf('bands'), 'Kettlebell & bands');
  assert.equal(clusterOf('medicine ball'), 'Other');
});

test('an exercise with no catalogue match gets strength work for its muscle group', () => {
  const ids = forGroup('Chest', all).map((r) => r.entry.id);
  assert.ok(ids.includes('Pushups'));
  assert.ok(!ids.includes('Chest_Stretch'));
  assert.ok(!ids.includes('Triceps_Pushdown'));
});

test('the reason line names the muscles both work', () => {
  assert.deepEqual(sharedMuscles(bench, fly), ['chest', 'shoulders']);
  assert.equal(sharedWords('Side Lateral Raise', 'Seated Side Lateral Raise'), 3);
  assert.equal(sharedWords('Barbell Squat', 'Dumbbell Squat'), 1);
});

test('swap picks: closest or by group, never what the day already has', async () => {
  const { swapPicks } = await import('./similar.js');
  const e = (id, name, primary, category = 'strength', extra = {}) => ({ id, name, primary, secondary: [], category, ...extra });
  const bench = e('bench', 'Barbell Bench Press', ['chest'], 'strength', { force: 'push', mechanic: 'compound' });
  const list = [
    bench,
    e('db', 'Dumbbell Bench Press', ['chest'], 'strength', { force: 'push', mechanic: 'compound' }),
    e('push', 'Pushups', ['chest'], 'strength', { force: 'push', mechanic: 'compound' }),
    e('stretch', 'Chest Stretch', ['chest'], 'stretching'),
    e('row', 'Seated Cable Rows', ['middle back'], 'strength', { force: 'pull' }),
    e('pd', 'Wide-Grip Lat Pulldown', ['lats'], 'strength', { force: 'pull' }),
  ];
  const close = swapPicks(bench, list, { skip: ['Pushups'] }).map((x) => x.id);
  assert.ok(close.includes('db'));
  assert.ok(!close.includes('push') && !close.includes('bench') && !close.includes('stretch'));
  // Another group: training moves for it, no stretches.
  assert.deepEqual(swapPicks(bench, list, { group: 'back' }).map((x) => x.id), ['row', 'pd']);
  assert.deepEqual(swapPicks(bench, list, { group: 'back', skip: ['seated cable rows'] }).map((x) => x.id), ['pd']);
  // A stretch swaps for stretches.
  assert.deepEqual(swapPicks(list[3], list, { group: 'chest' }).map((x) => x.id), []);
  // No catalogue entry: a group still lists something; no group lists nothing.
  assert.deepEqual(swapPicks(null, list, { group: 'chest' }).map((x) => x.id), ['bench', 'db', 'push']);
  assert.deepEqual(swapPicks(null, list), []);
  // The person's limits leave entries out before the list is cut.
  assert.deepEqual(swapPicks(bench, list, { limit: 1, allow: (x) => x.id !== 'db' }).map((x) => x.id), ['push']);
  assert.deepEqual(swapPicks(bench, list, { group: 'back', allow: (x) => x.id !== 'row' }).map((x) => x.id), ['pd']);
});

test('T-39: risky lookalikes are never offered as swaps or "similar", to anyone', async () => {
  const { neverOffered, swapPicks } = await import('./similar.js');
  const guillotine = E('Guillotine_Bench_Press', ['chest'], ['shoulders', 'triceps']);
  const btn = E('Standing_Barbell_Press_Behind_Neck', ['shoulders'], ['triceps']);
  const btnLat = E('Wide-Grip_Pulldown_Behind_The_Neck', ['lats'], ['biceps'], { force: 'pull' });
  const list = [...all, guillotine, btn, btnLat];
  assert.ok([guillotine, btn, btnLat].every(neverOffered));
  assert.equal(neverOffered(bench), false);
  for (const name of ['Bradford/Rocky Presses', 'Standing Bradford Press', 'Rocky Pull-Ups/Pulldowns', 'Kipping Pull-Up']) assert.ok(neverOffered({ name, category: 'strength' }), name);
  assert.equal(neverOffered({ name: 'Fast Skipping', category: 'cardio' }), false);
  assert.equal(neverOffered({ name: 'Behind Neck Stretch', category: 'stretching' }), false);
  assert.ok(!alternatives(bench, list).some((r) => r.entry === guillotine));
  assert.ok(!swapPicks(bench, list).includes(guillotine));
  assert.ok(!swapPicks(bench, list, { group: 'shoulders' }).includes(btn));
  assert.ok(!forGroup('chest', list).some((r) => r.entry === guillotine));
});
