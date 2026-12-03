// Pantry staples and sharing the list (UX compare, Dec 2026). Things that
// are always at home (salt, oil, rice) can be marked once: they leave the
// list to buy and sit in an "At home" group, every week, until unmarked.
// Stored as an additive key, data.pantry = ['olive oil', ...] (the food's
// name without its unit, so a change of amount keeps the mark); no schema
// bump. Plus the list as plain text for the share sheet. Pure; pantry.test.js.

export const MAX_PANTRY = 100;
const baseOf = (key) => String(key || '').split('|')[0].trim().toLowerCase().slice(0, 80);

/** The marked staples, checked like anything read from a file. */
export function pantryList(data) {
  if (!Array.isArray(data?.pantry)) return [];
  return [...new Set(data.pantry.slice(0, MAX_PANTRY * 2).filter((k) => typeof k === 'string').map(baseOf).filter(Boolean))].slice(0, MAX_PANTRY);
}

export const isStaple = (data, key) => pantryList(data).includes(baseOf(key));
export const pantryFull = (data) => pantryList(data).length >= MAX_PANTRY;

/** Mark or unmark a list item (its key, "olive oil|ml") as always at home.
 * A new mark takes its tick off the basket; past MAX_PANTRY nothing changes. */
export function togglePantry(data, key) {
  const base = baseOf(key);
  if (!base) return data;
  const list = pantryList(data);
  if (list.includes(base)) return { ...data, pantry: list.filter((k) => k !== base) };
  if (list.length >= MAX_PANTRY) return data;
  const shopping = Array.isArray(data.shopping?.checked) ? { ...data.shopping, checked: data.shopping.checked.filter((k) => baseOf(k) !== base) } : data.shopping;
  return { ...data, pantry: [...list, base], ...(shopping ? { shopping } : {}) };
}

/** The list's groups without the staples, and the staples found this week. */
export function splitPantry(groups, data) {
  const marked = new Set(pantryList(data));
  const atHome = [];
  const toBuy = [];
  for (const g of groups) {
    const items = g.items.filter((i) => (marked.has(baseOf(i.key)) ? (atHome.push(i), false) : true));
    if (items.length) toBuy.push({ ...g, items });
  }
  return { groups: toBuy, atHome };
}

/** The list as text for a message: what's still to buy, by group. */
export function listText(groups, checked, title) {
  const lines = [title];
  for (const g of groups) {
    const left = g.items.filter((i) => !checked.has(i.key));
    if (!left.length) continue;
    lines.push('', g.name, ...left.map((i) => `- ${i.name}: ${i.qty}`));
  }
  return lines.length > 1 ? lines.join('\n') : null;
}
