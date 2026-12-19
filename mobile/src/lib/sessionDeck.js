// Home's deck of other sessions (Dec 2026): which card sits on top, and the
// order after a swipe. Pure; sessionDeck.test.js.

/** The deck's order: on a rest day the easy one (recovery: walk, stretch)
 * leads, on a training day the no-gym home workout does; a session already
 * logged today goes to the back. */
export function deckOrder(keys, { restDay = false, logged = [] } = {}) {
  const lead = restDay ? 'recovery' : 'home';
  const order = keys.includes(lead) ? [lead, ...keys.filter((k) => k !== lead)] : [...keys];
  const done = new Set(logged);
  return [...order.filter((k) => !done.has(k)), ...order.filter((k) => done.has(k))];
}

/** Bring `key` to the front, keeping the cards after it in turn
 * (the ones before it go round to the back, as a deck does). */
export function bringToFront(order, key) {
  const i = order.indexOf(key);
  return i <= 0 ? order : [...order.slice(i), ...order.slice(0, i)];
}

/** One swipe: the top card goes to the back (dir 1) or the last comes back (dir -1). */
export function swipeDeck(order, dir) {
  if (order.length < 2) return order;
  return dir < 0 ? [order[order.length - 1], ...order.slice(0, -1)] : [...order.slice(1), order[0]];
}

// Which sessions sit on the deck (layout A, Dec 2026): up to DECK_SIZE
// pinned from the "See all" sheet, stored as settings.deck_pins. Phones
// that never pinned keep the first four sessions, so nothing upgrades.
export const DECK_SIZE = 4;
export const DEFAULT_PINS = ['home', 'recovery', 'cardio', 'padel'];

/** The pinned sessions, in pin order, among `keys`. */
export function deckPins(data, keys) {
  const known = (list) => [...new Set((Array.isArray(list) ? list : []).filter((k) => keys.includes(k)))].slice(0, DECK_SIZE);
  const mine = known(data?.settings?.deck_pins);
  return mine.length ? mine : known(DEFAULT_PINS);
}

/** Pin or unpin `key`. The last pin stays, and a full deck takes no more:
 * both return the data unchanged. */
export function togglePin(data, key, keys) {
  const pins = deckPins(data, keys);
  let next;
  if (pins.includes(key)) {
    if (pins.length <= 1) return data;
    next = pins.filter((k) => k !== key);
  } else {
    if (pins.length >= DECK_SIZE || !keys.includes(key)) return data;
    next = [...pins, key];
  }
  return { ...data, settings: { ...data.settings, deck_pins: next } };
}
