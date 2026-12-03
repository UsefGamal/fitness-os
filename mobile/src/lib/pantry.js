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
  return [...new Set(data.pantry.filter((k) => typeof k === 'string').map(baseOf).filter(Boolean))].slice(0, MAX_PANTRY);
}

/** Mark or unmark a list item (its key, "olive oil|ml") as always at home. */
export function togglePantry(data, key) {
  const base = baseOf(key);
  if (!base) return data;
  const list = pantryList(data);
  const next = list.includes(base) ? list.filter((k) => k !== base) : [...list, base].slice(-MAX_PANTRY);
  return { ...data, pantry: next };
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
