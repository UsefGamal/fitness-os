import { test } from 'node:test';
import assert from 'node:assert/strict';

import { hideHabitsInvite, openHabits, showHabitsInvite } from './habitsInvite.js';
import { questsOffForNew } from './setup.js';
import { questsOn } from './quests.js';

const fresh = questsOffForNew({ settings: {}, bonus_logs: [] });

test('a new install sees the card; Quests is off for it', () => {
  assert.equal(questsOn(fresh), false);
  assert.equal(showHabitsInvite(fresh), true);
});

test('Hide removes it for good and leaves Quests off', () => {
  const hidden = hideHabitsInvite(fresh);
  assert.equal(showHabitsInvite(hidden), false);
  assert.equal(questsOn(hidden), false);
});

test('Take a look turns Quests on, so the card gives way to the Quests tile', () => {
  const on = openHabits(fresh);
  assert.equal(questsOn(on), true);
  assert.equal(showHabitsInvite(on), false);
  assert.deepEqual(Object.keys(on.settings.modules).sort(), Object.keys({ ...fresh.settings.modules, quests: 1 }).sort());
});

test('someone who turned Quests off themselves never sees it', () => {
  assert.equal(showHabitsInvite({ settings: { modules: { quests: false } } }), false);
});

test('someone with Quests on never sees it', () => {
  assert.equal(showHabitsInvite({ settings: {} }), false);
});

test('not on setup day: the first look at Home has one card (T-08)', () => {
  const d = { ...fresh, setup: { done_on: '2026-11-10' } };
  assert.equal(showHabitsInvite(d, '2026-11-10'), false);
  assert.equal(showHabitsInvite(d, '2026-11-11'), true);
});
