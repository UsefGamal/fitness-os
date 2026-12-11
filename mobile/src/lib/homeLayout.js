// Home layout (trendy pack): the person may reorder or hide Home's three
// main blocks. Until they touch it, Home keeps its automatic order (lib/
// interrupts.js homeOrder: weight first on a rest day). Stored as
// settings.home_layout = { order: [...], hidden: [...] }; old phones have
// none, so nothing needs upgrading. Pure, tested.

export const HOME_BLOCKS = ['week', 'stats', 'weight'];

const clean = (list) => [...new Set((Array.isArray(list) ? list : []).filter((b) => HOME_BLOCKS.includes(b)))];

/** The automatic order for today. */
export const autoOrder = (weightFirst) => (weightFirst ? ['week', 'weight', 'stats'] : ['week', 'stats', 'weight']);

/** Every block in the order the person set (or today's automatic one), hidden ones included. */
export function blockOrder(data, weightFirst = false) {
  const set = clean(data?.settings?.home_layout?.order);
  if (!set.length) return autoOrder(weightFirst);
  return [...set, ...HOME_BLOCKS.filter((b) => !set.includes(b))];
}

export const isHidden = (data, key) => clean(data?.settings?.home_layout?.hidden).includes(key);

/** The blocks Home draws, in order. */
export const homeBlocks = (data, weightFirst = false) => blockOrder(data, weightFirst).filter((b) => !isHidden(data, b));

/** Is the layout the person's own (not automatic)? */
export const customLayout = (data) => clean(data?.settings?.home_layout?.order).length > 0 || clean(data?.settings?.home_layout?.hidden).length > 0;

const put = (data, layout) => ({ ...data, settings: { ...data.settings, home_layout: layout } });

/** Move a block one place up (-1) or down (+1). */
export function moveBlock(data, key, dir, weightFirst = false) {
  const order = blockOrder(data, weightFirst);
  const i = order.indexOf(key);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return data;
  [order[i], order[j]] = [order[j], order[i]];
  return put(data, { order, hidden: clean(data.settings?.home_layout?.hidden) });
}

export function toggleBlock(data, key) {
  if (!HOME_BLOCKS.includes(key)) return data;
  const hidden = clean(data.settings?.home_layout?.hidden);
  const next = hidden.includes(key) ? hidden.filter((b) => b !== key) : [...hidden, key];
  return put(data, { order: clean(data.settings?.home_layout?.order), hidden: next });
}

/** Back to the automatic order with everything shown. */
export function resetLayout(data) {
  const settings = { ...data.settings };
  delete settings.home_layout;
  return { ...data, settings };
}
