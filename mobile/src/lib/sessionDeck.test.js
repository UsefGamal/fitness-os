import { test } from 'node:test';
import assert from 'node:assert/strict';

import { bringToFront, DECK_SIZE, DEFAULT_PINS, deckOrder, deckPins, swipeDeck, togglePin } from './sessionDeck.js';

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

const ALL = [...K, 'yoga', 'boxing', 'core', 'rope', 'sweat', 'wake', 'sport'];

test('a phone that never pinned keeps the first four on the deck', () => {
  assert.deepEqual(deckPins({ settings: {} }, ALL), K);
  assert.deepEqual(deckPins({}, ALL), K);
});

test('pins: add, remove, keep the last one, no fifth', () => {
  let d = { settings: {} };
  d = togglePin(d, 'padel', ALL);
  assert.deepEqual(deckPins(d, ALL), ['home', 'recovery', 'cardio']);
  d = togglePin(d, 'boxing', ALL);
  assert.deepEqual(deckPins(d, ALL), ['home', 'recovery', 'cardio', 'boxing']);
  assert.equal(togglePin(d, 'yoga', ALL), d);
  for (const k of ['home', 'recovery', 'cardio']) d = togglePin(d, k, ALL);
  assert.deepEqual(deckPins(d, ALL), ['boxing']);
  assert.equal(togglePin(d, 'boxing', ALL), d);
  assert.equal(togglePin(d, 'nope', ALL), d);
});

test('unknown or repeated pins are dropped, an all-unknown list falls back', () => {
  assert.deepEqual(deckPins({ settings: { deck_pins: ['yoga', 'yoga', 'gone', 'rope'] } }, ALL), ['yoga', 'rope']);
  assert.deepEqual(deckPins({ settings: { deck_pins: ['gone'] } }, ALL), K);
  assert.deepEqual(deckPins({ settings: { deck_pins: 'yoga' } }, ALL), K);
  assert.equal(DECK_SIZE, DEFAULT_PINS.length);
});

test('junk or long pin lists keep only known keys, at most four', () => {
  assert.deepEqual(deckPins({ settings: { deck_pins: ['yoga', 1, null, 'rope', 'core', 'sweat', 'wake'] } }, ALL), ['yoga', 'rope', 'core', 'sweat']);
});
