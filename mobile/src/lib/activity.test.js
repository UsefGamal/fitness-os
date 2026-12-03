import assert from 'node:assert/strict';
import test from 'node:test';

import { activeKcalAverage, hm, KEEP_DAYS, mergeDaily, readiness, recoveryExtraDays, watchTdee, watchTrends, worn } from './activity.js';
import { addDays } from './dates.js';
import * as D from './data.js';
import { macroTargets } from './macros.js';
import { content } from './testContent.js';

const today = '2026-11-05';
const back = (n) => addDays(today, -n);

test('merging keeps sane values, newer reads win, and old days drop off', () => {
  let data = { health_daily: { [back(KEEP_DAYS + 1)]: { steps: 5000 }, [back(1)]: { steps: 1000, sleep_min: 400 } } };
  data = mergeDaily(data, [
    { date: back(1), steps: 8000 },
    { date: back(2), steps: -5, active_kcal: 300, resting_hr: 999, sleep_min: 0 },
    { date: back(3) },
  ], today);
  assert.deepEqual(data.health_daily, { [back(1)]: { steps: 8000, sleep_min: 400 }, [back(2)]: { active_kcal: 300 } });
});

test('a day only counts as worn with enough steps', () => {
  assert.equal(worn({ steps: 6000, active_kcal: 300 }), true);
  assert.equal(worn({ steps: 300, active_kcal: 20 }), false);
  assert.equal(worn({ steps: 3000, active_kcal: 150 }), false, 'part-day wear (5,000 steps from 3 Dec 2026)');
  assert.equal(worn({ steps: 6000 }), false);
});

test('the active average needs four worn days and skips the rest', () => {
  const daily = {
    [today]: { steps: 9000, active_kcal: 900 }, // today: not counted
    [back(1)]: { steps: 8000, active_kcal: 400 },
    [back(2)]: { steps: 7000, active_kcal: 300 },
    [back(3)]: { steps: 500, active_kcal: 30 }, // not worn
    [back(4)]: { steps: 9000, active_kcal: 500 },
  };
  assert.equal(activeKcalAverage(daily, today), null);
  daily[back(6)] = { steps: 6000, active_kcal: 200 };
  assert.equal(activeKcalAverage(daily, today), 350);
});

test('watch TDEE adds a share of active calories, within bounds', () => {
  assert.equal(watchTdee(1800, 400), 1800 * 1.2 + 300);
  assert.equal(watchTdee(1800, 0), 1800 * 1.2);
  assert.equal(watchTdee(1800, 99999), 1800 * 1.9);
});

test('targets follow the watch only when switched on', () => {
  let data = D.logBody(D.emptyData(content), { log_date: back(10), weight_kg: 90 });
  data.profile = { date_of_birth: '1995-01-01', height_cm: 173, gender: 'male', activity_level: 'moderate' };
  const daily = {};
  for (let i = 1; i <= 7; i += 1) daily[back(i)] = { steps: 10000, active_kcal: 800 };
  data = { ...data, health_daily: daily };
  const off = macroTargets(data, content.nutrition, today);
  assert.equal(off.source, 'profile');
  const on = macroTargets({ ...data, settings: { ...data.settings, health: { adaptive: true } } }, content.nutrition, today);
  assert.equal(on.source, 'watch');
  assert.equal(on.active_avg, 800);
  assert.equal(on.tdee, Math.round(on.bmr * 1.2 + 600));
});

test('readiness compares last night with your own two weeks', () => {
  const daily = {};
  for (let i = 1; i <= 7; i += 1) daily[back(i)] = { sleep_min: 450, resting_hr: 58 };
  assert.equal(readiness(daily, today).level, 'unknown'); // no watch last night
  daily[today] = { sleep_min: 440, resting_hr: 59 };
  assert.equal(readiness(daily, today).level, 'good');
  daily[today] = { sleep_min: 330, resting_hr: 59 };
  assert.deepEqual(readiness(daily, today).reasons, ['short sleep']);
  daily[today] = { sleep_min: 330, resting_hr: 64 };
  assert.equal(readiness(daily, today).level, 'easy');
  // Without two weeks of history, only the 6-hour rule applies.
  assert.equal(readiness({ [today]: { sleep_min: 420, resting_hr: 90 } }, today).level, 'good');
});

test('hours and minutes', () => {
  assert.equal(hm(440), '7h 20m');
  assert.equal(hm(45), '45m');
});

test('a short night or a raised resting heart rate adds a recovery day', () => {
  assert.equal(recoveryExtraDays(null), 0);
  assert.equal(recoveryExtraDays({ level: 'good' }), 0);
  assert.equal(recoveryExtraDays({ level: 'unknown' }), 0);
  assert.equal(recoveryExtraDays({ level: 'caution' }), 1);
  assert.equal(recoveryExtraDays({ level: 'easy' }), 1);
});

test('watch trends only use days the watch sent a number', () => {
  const daily = {
    [back(0)]: { steps: 8000, sleep_min: 420, resting_hr: 60 },
    [back(1)]: { steps: 1200 }, // watch off most of the day
    [back(2)]: { steps: 10000, sleep_min: 390 },
    [back(5)]: { steps: 6000, resting_hr: 62 },
    [back(40)]: { steps: 9000, resting_hr: 58 },
  };
  const tr = watchTrends(daily, today);
  assert.deepEqual(tr.steps.points.map((p) => p.date), [back(5), back(2), back(0)]);
  assert.equal(tr.steps.avg, 8000);
  assert.equal(tr.sleep, null); // two nights only
  assert.equal(tr.rhr, null);
  const more = watchTrends({ ...daily, [back(3)]: { sleep_min: 450 } }, today);
  assert.deepEqual(more.sleep.points.map((p) => p.value), [7.5, 6.5, 7]);
  assert.deepEqual(watchTrends(null, today), { steps: null, sleep: null, rhr: null });
});

// Edges found by a mutation test (3 Dec 2026): each line fails if its rule's
// comparison is flipped, so a changed limit can't slip through unnoticed.
test('a worn day starts at exactly 5,000 steps', () => {
  assert.equal(worn({ steps: 5000, active_kcal: 200 }), true);
  assert.equal(worn({ steps: 4999, active_kcal: 200 }), false);
  assert.equal(worn({ active_kcal: 200 }), false, 'no steps at all is not worn');
});

test('merging drops impossible watch values at their limits', () => {
  const at = (row) => mergeDaily({}, [{ date: back(1), ...row }], today).health_daily[back(1)];
  assert.deepEqual(at({ steps: 0, active_kcal: 0 }), { steps: 0, active_kcal: 0 }, 'zero is a real reading');
  assert.equal(at({ steps: 200000 }), undefined);
  assert.equal(at({ active_kcal: 10000 }), undefined);
  assert.deepEqual(at({ sleep_min: 1439 }), { sleep_min: 1439 });
  assert.equal(at({ sleep_min: 1440 }), undefined, 'a whole day asleep is a sync error');
  assert.equal(at({ resting_hr: 25 }), undefined);
  assert.deepEqual(at({ resting_hr: 26 }), { resting_hr: 26 });
  assert.equal(at({ resting_hr: 150 }), undefined);
  // The oldest kept day is exactly KEEP_DAYS back.
  const kept = mergeDaily({}, [{ date: back(KEEP_DAYS), steps: 1 }, { date: back(KEEP_DAYS + 1), steps: 1 }], today).health_daily;
  assert.deepEqual(Object.keys(kept), [back(KEEP_DAYS)]);
});

test('readiness edges: the 6-hour rule alone, heart rate alone, and the baseline', () => {
  // Under 6 hours is short even with no history; exactly 6 is not.
  assert.deepEqual(readiness({ [today]: { sleep_min: 359 } }, today).reasons, ['short sleep']);
  assert.equal(readiness({ [today]: { sleep_min: 359 } }, today).level, 'caution');
  assert.equal(readiness({ [today]: { sleep_min: 360 } }, today).level, 'good');
  // A watch that only reads heart rate still gives a level.
  assert.equal(readiness({ [today]: { resting_hr: 60 } }, today).level, 'good');
  // The baseline needs five nights; with six it is the middle of the two middle nights.
  const nights = (xs) => Object.fromEntries(xs.map((v, i) => [back(i + 1), { sleep_min: v, resting_hr: 50 + i }]));
  assert.equal(readiness({ ...nights([480, 480, 480, 480]), [today]: { sleep_min: 420 } }, today).sleep_base, null);
  const six = { ...nights([400, 410, 420, 430, 440, 450]), [today]: { sleep_min: 400, resting_hr: 57 } };
  assert.equal(readiness(six, today).sleep_base, 425);
  assert.equal(readiness(six, today).hr_base, 52.5);
  // 90 minutes under the usual night is not yet short; 91 is.
  assert.equal(readiness({ ...nights([500, 500, 500, 500, 500]), [today]: { sleep_min: 410 } }, today).reasons.length, 0);
  assert.deepEqual(readiness({ ...nights([500, 500, 500, 500, 500]), [today]: { sleep_min: 409 } }, today).reasons, ['short sleep']);
  // Heart rate 5 over the usual counts as up.
  const hr = Object.fromEntries([1, 2, 3, 4, 5].map((i) => [back(i), { resting_hr: 55 }]));
  assert.deepEqual(readiness({ ...hr, [today]: { resting_hr: 60 } }, today).reasons, ['resting heart rate up']);
  assert.deepEqual(readiness({ ...hr, [today]: { resting_hr: 59 } }, today).reasons, []);
});
