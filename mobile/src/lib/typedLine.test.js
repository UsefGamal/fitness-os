// The typed welcome line (Arise Dec 2026, PR 6).
import assert from 'node:assert/strict';
import test from 'node:test';

import { emptyData } from './data.js';
import { activeBlock } from './plan.js';
import { finishSetup, skipSetup } from './setup.js';
import { content } from './testContent.js';
import { graphemes, typeDuration, typedAt, welcomeDue, welcomeLine, welcomeSeen } from './typedLine.js';

const BODY = { gender: 'male', birth_year: 1996, height_cm: 178, weight_kg: 84, goal: 'maintain', where: 'gym', experience: 'new', days: 3 };

test('emoji and Arabic not split', () => {
  assert.deepEqual(graphemes('a👍🏽b'), ['a', '👍🏽', 'b']);
  assert.equal(graphemes('👨‍👩‍👧').length, 1);
  assert.equal(graphemes('é').length, 1); // e + combining accent
  assert.equal(graphemes('سلام').join(''), 'سلام');
  assert.deepEqual(graphemes(null), []);
  // Typing never stops halfway through an emoji.
  for (let ms = 0; ms < 200; ms += 10) assert.ok(['', 'a', 'a👍🏽', 'a👍🏽b'].includes(typedAt('a👍🏽b', ms, { per: 30 })));
});

test('types a letter at a time, spaces free', () => {
  assert.equal(typedAt('Hi you', 0), '');
  assert.equal(typedAt('Hi you', 30), 'H');
  assert.equal(typedAt('Hi you', 60), 'Hi '); // the space comes with the last letter before it
  assert.equal(typedAt('Hi you', 90), 'Hi y');
  assert.equal(typedAt('Hi you', 10_000), 'Hi you');
  assert.equal(typeDuration('Hi you'), 150);
  assert.equal(typedAt('Hi you', typeDuration('Hi you')), 'Hi you');
});

test('right to left types whole words', () => {
  const s = 'خطتك جاهزة اليوم';
  for (let ms = 0; ms <= typeDuration(s); ms += 15) {
    const part = typedAt(s, ms, { byWord: true });
    assert.ok(s.startsWith(part));
    assert.ok(part === '' || /\s$/.test(part) || part === s, `"${part}" ends mid-word`);
  }
  assert.equal(typedAt(s, typeDuration(s), { byWord: true }), s);
});

test('reduced motion returns full text', () => {
  assert.equal(typedAt('Full body A is today.', 0, { reduced: true }), 'Full body A is today.');
  assert.equal(typedAt('x', 0, { per: 0 }), 'x');
});

test('line uses next planned session', () => {
  const d = finishSetup(emptyData(content), content, { ...BODY, session_time: '18:30' }, '2026-12-06'); // a Sunday
  const today = welcomeLine(d, content, '2026-12-06', { hour12: false });
  assert.match(today, /^.+: Sun, Tue, Thu at 18:30\. Full body A is today\.$/);
  // Monday is a rest day: the line names Tuesday's session.
  const mon = welcomeLine(d, content, '2026-12-07', { hour12: true });
  assert.match(mon, /Sun, Tue, Thu at 6:30\u00a0PM\. First up: .+ on Tuesday\.$/);
  // "It varies": no time in the line.
  const varies = finishSetup(emptyData(content), content, { ...BODY, session_varies: true }, '2026-12-06');
  assert.doesNotMatch(welcomeLine(varies, content, '2026-12-06'), /\d:\d\d/);
});

test('null with no plan', () => {
  const d = finishSetup(emptyData(content), content, BODY, '2026-12-06');
  const block = activeBlock(d);
  assert.ok(block, 'setup starts a plan block');
  const allRest = { ...d, program: { ...d.program, blocks: d.program.blocks.map((b) => (b === block ? { ...b, schedule: b.schedule.map((x) => ({ ...x, session: 'rest' })) } : b)) } };
  assert.equal(welcomeLine(allRest, content, '2026-12-06'), null);
});

test('shows once: setup sets it, Home clears it, old data never has it', () => {
  const d = finishSetup(emptyData(content), content, BODY, '2026-12-06');
  assert.equal(welcomeDue(d), true);
  const seen = welcomeSeen(d);
  assert.equal(welcomeDue(seen), false);
  assert.equal('welcome_due' in seen.setup, false);
  assert.equal(seen.setup.done_on, '2026-12-06');
  assert.equal(welcomeSeen(seen), seen);
  assert.equal(welcomeDue(emptyData(content)), false);
  assert.equal(welcomeDue(skipSetup(emptyData(content), '2026-12-06')), false);
});
