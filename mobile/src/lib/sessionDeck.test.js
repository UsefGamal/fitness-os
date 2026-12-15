import { test } from 'node:test';
import assert from 'node:assert/strict';

import { bringToFront, deckOrder, swipeDeck } from './sessionDeck.js';

const K = ['home', 'recovery', 'cardio', 'padel'];

test('a training day leads with the home workout, a rest day with recovery', () => {
  assert.deepEqual(deckOrder(K), ['home', 'recovery', 'cardio', 'padel']);
  assert.deepEqual(deckOrder(K, { restDay: true }), ['recovery', 'home', 'cardio', 'padel']);
});

test('a session logged today goes to the back', () => {
  assert.deepEqual(deckOrder(K, { restDay: true, logged: ['recovery'] }), ['home', 'cardio', 'padel', 'recovery']);
  assert.deepEqual(deckOrder(K, { logged: ['home', 'padel'] }), ['recovery', 'cardio', 'home', 'padel']);
});

test('a missing lead keeps the given order', () => {
  assert.deepEqual(deckOrder(['cardio', 'padel'], { restDay: true }), ['cardio', 'padel']);
});

test('swipes go round the deck both ways', () => {
  assert.deepEqual(swipeDeck(K, 1), ['recovery', 'cardio', 'padel', 'home']);
  assert.deepEqual(swipeDeck(K, -1), ['padel', 'home', 'recovery', 'cardio']);
  assert.deepEqual(swipeDeck(swipeDeck(K, 1), -1), K);
  assert.deepEqual(swipeDeck(['home'], 1), ['home']);
});

test('tapping a card behind brings it to the front', () => {
  assert.deepEqual(bringToFront(K, 'cardio'), ['cardio', 'padel', 'home', 'recovery']);
  assert.deepEqual(bringToFront(K, 'home'), K);
  assert.deepEqual(bringToFront(K, 'nope'), K);
});
