import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sessionIcs, sessionMinutes, workSeconds } from './calendar.js';
import { content } from './testContent.js';

const NOW = new Date('2026-11-10T08:00:00Z');

test('sessionIcs makes one floating-time event with a 15 min alarm', () => {
  const ics = sessionIcs({ date: '2026-11-11', time: '07:00', minutes: 75, title: 'Push', description: 'Chest, shoulders', now: NOW });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.match(ics, /DTSTART:20261111T070000\r\n/);
  assert.match(ics, /DTEND:20261111T081500\r\n/);
  assert.match(ics, /DTSTAMP:20261110T080000Z/);
  assert.match(ics, /SUMMARY:Push\r\n/);
  assert.match(ics, /DESCRIPTION:Chest\\, shoulders/);
  assert.match(ics, /TRIGGER:-PT15M/);
});

test('sessionIcs crosses midnight and escapes text', () => {
  const ics = sessionIcs({ date: '2026-12-31', time: '23:30', minutes: 60, title: 'A; B\nC', now: NOW });
  assert.match(ics, /DTEND:20270101T003000/);
  assert.match(ics, /SUMMARY:A\\; B\\nC/);
});

test('sessionIcs folds long lines and refuses bad input', () => {
  const ics = sessionIcs({ date: '2026-11-11', time: '07:00', title: 'x'.repeat(200), now: NOW });
  for (const line of ics.split('\r\n')) assert.ok(line.length <= 75);
  assert.throws(() => sessionIcs({ date: '11/11/2026', time: '07:00', title: 'x' }));
});

test('sessionMinutes counts work, rest, warm-up sets and cardio', () => {
  assert.equal(sessionMinutes(null), 60);
  // 3 x (40 s + 120 s) - 120 = 360 s, + 8 min warm-up = 14 -> 15.
  assert.equal(sessionMinutes({ exercises: [{ sets: 3, reps: '8-12', rest: '2m' }] }), 15);
  // rest_sec wins over the text; cardio after adds its minutes.
  assert.equal(sessionMinutes({ exercises: [{ sets: 3, reps: '8-12', rest: '2m', rest_sec: 60 }], cardio_after: { minutes: 15 } }), 25);
  // 3 x (20 s + 180 s) - 180 = 7 min; two warm-up sets of 8 at 1 min rest
  // add about 3 min; + 8 = 18 -> 20.
  assert.equal(sessionMinutes({ exercises: [{ sets: 3, reps: '5', rest: '3m', warm_up_sets: '2', warm_up_reps: '8', warm_up_rest: '1m' }] }), 20);
  // Two exercises of 4 min each, a change-over minute and 8 min warm-up = 17 -> 15.
  const two = sessionMinutes({ exercises: [{ sets: 3, reps: '10', rest: '1m' }, { sets: 3, reps: '10', rest: '1m' }] });
  assert.equal(two, 15);
});

test('workSeconds reads reps, timed sets and per side', () => {
  assert.equal(workSeconds('8-12'), 40);
  assert.equal(workSeconds('40s'), 40);
  assert.equal(workSeconds('10 per leg'), 80);
  assert.equal(workSeconds('20-30s per side'), 50);
  assert.equal(workSeconds('AMRAP'), 40);
});

test('beginner routines land near 45 min a session', () => {
  for (const id of ['starter-2', 'starter-3']) {
    const r = content.training.routines.find((x) => x.id === id);
    for (const day of r.program) {
      const m = sessionMinutes(day);
      assert.ok(m >= 35 && m <= 60, `${id} ${day.key}: ${m} min`);
    }
  }
});
