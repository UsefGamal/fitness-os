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
