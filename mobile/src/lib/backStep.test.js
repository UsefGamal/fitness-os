import assert from 'node:assert/strict';
import test from 'node:test';

import { backStep } from './backStep.js';

test('T-34: Back from a screen opened by a reminder goes Home, not out of the app', () => {
  assert.equal(backStep({ path: '/meals', canGoBack: false, historyLength: 1 }), 'home');
  assert.equal(backStep({ path: '/workout', canGoBack: false, historyLength: 2 }), 'home');
  assert.equal(backStep({ path: '/meals', canGoBack: true, historyLength: 1 }), 'home');
  assert.equal(backStep({ path: '/meals', canGoBack: true, historyLength: 3 }), 'back');
  assert.equal(backStep({ path: '/', canGoBack: true, historyLength: 3 }), 'exit');
  assert.equal(backStep({ path: '', canGoBack: false, historyLength: 1 }), 'exit');
});
