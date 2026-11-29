import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyWidgetWater, waterWidgetSnapshot, widgetWaterLast } from './widgetWater.js';

const base = () => ({ hydration_logs: [], settings: {} });
const water = (d, date) => d.hydration_logs.filter((h) => h.log_date === date).reduce((n, h) => n + h.ml, 0);

test('adds each tap to its own day and remembers the newest', () => {
  const d = applyWidgetWater(base(), [
    { id: 3, date: '2026-11-29', ml: 500 },
    { id: 1, date: '2026-11-28', ml: 250 },
    { id: 2, date: '2026-11-29', ml: 250 },
  ]);
  assert.equal(water(d, '2026-11-29'), 750);
  assert.equal(water(d, '2026-11-28'), 250);
  assert.equal(widgetWaterLast(d), 3);
});

test('the same taps a second time add nothing', () => {
  const taps = [{ id: 10, date: '2026-11-29', ml: 250 }];
  const once = applyWidgetWater(base(), taps);
  const twice = applyWidgetWater(once, taps);
  assert.equal(water(twice, '2026-11-29'), 250);
  assert.equal(twice, once);
});

test('only taps newer than the last one are added', () => {
  const d = applyWidgetWater({ ...base(), settings: { widget_water_last: 5 } }, [
    { id: 4, date: '2026-11-29', ml: 250 },
    { id: 6, date: '2026-11-29', ml: 500 },
  ]);
  assert.equal(water(d, '2026-11-29'), 500);
  assert.equal(widgetWaterLast(d), 6);
});

test('bad taps are skipped but seen', () => {
  const d = applyWidgetWater(base(), [
    { id: 1, date: 'nope', ml: 250 },
    { id: 2, date: '2026-11-29', ml: 99999 },
    { id: 3, date: '2026-11-29', ml: -250 },
    { id: 'x', date: '2026-11-29', ml: 250 },
  ]);
  assert.equal(d.hydration_logs.length, 0);
  assert.equal(widgetWaterLast(d), 3);
});

test('no taps leaves the data as it was', () => {
  const d = base();
  assert.equal(applyWidgetWater(d, []), d);
  assert.equal(applyWidgetWater(d, null), d);
});

test('snapshot has today, the goal, the last tap and the privacy switch', () => {
  const d = { hydration_logs: [{ id: 1, log_date: '2026-11-29', ml: 1500 }], settings: { water_goal_ml: 2500, widget_water_last: 7, widget_private: true } };
  assert.deepEqual(waterWidgetSnapshot(d, '2026-11-29'), { date: '2026-11-29', ml: 1500, goal: 2500, upTo: 7, hide: true });
  assert.equal(waterWidgetSnapshot(base(), '2026-11-29').goal, 3000);
});
