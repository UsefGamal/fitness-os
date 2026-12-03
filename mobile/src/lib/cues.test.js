import assert from 'node:assert/strict';
import test from 'node:test';

import { followCue, intervalCue, sayTime, voiceOn } from './cues.js';

test('times are said the way people say them', () => {
  assert.equal(sayTime(30), '30 seconds');
  assert.equal(sayTime(1), '1 second');
  assert.equal(sayTime(60), '1 minute');
  assert.equal(sayTime(90), '1 minute 30');
  assert.equal(sayTime(120), '2 minutes');
});

test('interval cues name the move and, in a rest, what comes next', () => {
  const steps = [{ kind: 'warmup', seconds: 60 }, { kind: 'work', seconds: 30 }, { kind: 'rest', seconds: 15 }, { kind: 'work', seconds: 30 }, { kind: 'cooldown', seconds: 60 }];
  const moves = ['Push-up', 'Squat'];
  assert.equal(intervalCue(steps, 0, moves), 'Warm up, 1 minute. Next: Push-up');
  assert.equal(intervalCue(steps, 1, moves), 'Push-up, 30 seconds');
  assert.equal(intervalCue(steps, 2, moves), 'Rest, 15 seconds. Next: Squat');
  assert.equal(intervalCue(steps, 3, []), 'Work, 30 seconds');
  assert.equal(intervalCue(steps, 4, moves), 'Cool down, 1 minute');
  assert.equal(intervalCue(steps, 9, moves), '');
});

test('follow-along cues say the side and the next move', () => {
  const steps = [{ name: 'Hip flexor stretch', side: 'Left side', seconds: 30 }, { name: 'Hip flexor stretch', side: 'Right side', seconds: 30 }, { name: 'Child pose', seconds: 45 }];
  assert.equal(followCue(steps, 0), 'Hip flexor stretch, left side, 30 seconds. Next: Hip flexor stretch, right side');
  assert.equal(followCue(steps, 2), 'Child pose, 45 seconds. Last one');
});

test('on by default, off with the switch or with Sounds off', () => {
  assert.equal(voiceOn({}), true);
  assert.equal(voiceOn({ voice: false }), false);
  assert.equal(voiceOn({ sounds: false }), false);
});
