import { test } from 'node:test';
import assert from 'node:assert/strict';

import { milestones, milestoneStep } from './milestones.js';

const series = (pairs) => pairs.map(([date, trend]) => ({ date, trend, weight: trend }));

test('about five stops, 2 to 5 kg apart', () => {
  assert.deepEqual([4, 10, 12, 20, 40].map(milestoneStep), [2, 2, 2, 4, 5]);
});

test('losing: whole-kilo stops down to a kilo short of the goal, each dated when the trend passes it', () => {
  const p = { mode: 'lose', start: 95.4, target: 85, trend: 90.8, series: series([['2026-10-01', 95.4], ['2026-10-20', 93.2], ['2026-11-02', 92.9], ['2026-11-20', 90.8]]) };
  const m = milestones(p, '2026-11-22');
  assert.equal(m.step, 2);
  assert.deepEqual(m.marks.map((x) => x.kg), [93, 91, 89, 87]);
  assert.deepEqual(m.marks.map((x) => x.date), ['2026-11-02', '2026-11-20', null, null]);
  assert.equal(m.done, 2);
  assert.equal(m.next.kg, 89);
  assert.equal(m.fresh.kg, 91);
  assert.equal(milestones(p, '2026-11-27').fresh, null);
});

test('gaining goes up; maintaining, no goal or a short way has none', () => {
  const up = milestones({ mode: 'gain', start: 60, target: 70, series: series([['2026-11-01', 62.1]]) }, '2026-11-02');
  assert.deepEqual(up.marks.map((x) => x.kg), [62, 64, 66, 68]);
  assert.equal(up.done, 1);
  assert.equal(milestones({ mode: 'maintain', start: 80, target: 80, series: [] }, '2026-11-02'), null);
  assert.equal(milestones({ mode: 'lose', start: 80, target: null, series: [] }, '2026-11-02'), null);
  assert.equal(milestones({ mode: 'lose', start: 80, target: 77, series: [] }, '2026-11-02'), null);
});

test('only since the goal was set, never on recomp, never when weight loss is not celebrated, and a regain is not fresh', () => {
  const p = { mode: 'lose', start: 95, target: 85, trend: 92.5, series: series([['2026-01-01', 90], ['2026-11-01', 95], ['2026-11-20', 92.5]]) };
  assert.equal(milestones(p, '2026-11-21').done, 2);
  assert.equal(milestones(p, '2026-11-21', { since: '2026-11-01' }).done, 1);
  assert.equal(milestones({ ...p, mode: 'recomp' }, '2026-11-21'), null);
  assert.equal(milestones(p, '2026-11-21', { celebrate: false }), null);
  assert.ok(milestones({ mode: 'gain', start: 60, target: 70, trend: 60, series: [] }, '2026-11-21', { celebrate: false }));
  const back = { ...p, trend: 93.4, series: series([['2026-11-01', 95], ['2026-11-18', 92.8], ['2026-11-20', 93.4]]) };
  const m = milestones(back, '2026-11-21', { since: '2026-11-01' });
  assert.equal(m.done, 1);
  assert.equal(m.fresh, null);
});
