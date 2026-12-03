// Screen readers stay inside the open pop-up (FLOW-1). aria-modal alone is
// not enough: TalkBack in the Android WebView still swipes to the page
// behind a sheet or the tour. So while a pop-up is open, everything outside
// it is made `inert`: at each level from the pop-up up to `root`, its
// siblings get the attribute. Only the newest pop-up counts, and closing it
// hands the page to the one under it (or back to the page).
const stack = [];
let marked = [];
let watcher = null;

/** Every element outside `el`'s branch below `root`: the siblings of `el`
 * and of each of its ancestors up to, but not past, `root`. */
export function outside(el, root) {
  const out = [];
  let node = el;
  while (node && node !== root && node.parentElement) {
    for (const sib of node.parentElement.children) if (sib !== node) out.push(sib);
    node = node.parentElement;
  }
  return out;
}

function apply(root) {
  const top = stack[stack.length - 1];
  const want = new Set(top ? outside(top, root) : []);
  // Only what changed: a node marked before and still outside stays as is.
  for (const n of marked) if (!want.has(n)) n.removeAttribute('inert');
  const kept = marked.filter((n) => want.has(n));
  const fresh = [...want].filter((n) => !kept.includes(n) && !n.hasAttribute('inert'));
  for (const n of fresh) n.setAttribute('inert', '');
  marked = [...kept, ...fresh];
}

/** Make the page behind `el` unreachable until the returned function runs. */
export function holdModal(el, root = el?.ownerDocument?.body) {
  if (!el) return () => {};
  stack.push(el);
  apply(root);
  // The page can change under a pop-up (the tour opens each tab, a rest
  // timer ticks in): whatever is added is made inert too.
  if (!watcher && typeof MutationObserver !== 'undefined' && root) {
    watcher = new MutationObserver(() => apply(root));
    watcher.observe(root, { childList: true, subtree: true });
  }
  return () => {
    const i = stack.indexOf(el);
    if (i >= 0) stack.splice(i, 1);
    apply(root);
    if (!stack.length && watcher) { watcher.disconnect(); watcher = null; }
  };
}

export function modalCount() {
  return stack.length;
}
