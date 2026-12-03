import { test } from 'node:test';
import assert from 'node:assert/strict';

import { holdModal, modalCount, outside } from './modal.js';

/** A tiny element tree: enough of the DOM for outside() and holdModal(). */
function el(name, kids = []) {
  const n = { name, attrs: {}, parentElement: null, children: kids, ownerDocument: null,
    setAttribute(k, v) { this.attrs[k] = v; },
    querySelector(sel) { const k = sel.slice(1, -1); const walk = (x) => x.children.some((c) => k in c.attrs || walk(c)); return walk(this) ? {} : null; }, removeAttribute(k) { delete this.attrs[k]; }, hasAttribute(k) { return k in this.attrs; } };
  for (const k of kids) k.parentElement = n;
  return n;
}

function page() {
  const sheet = el('sheet');
  const card = el('card');
  const main = el('main', [card, sheet]);
  const tabbar = el('tabbar');
  const rootDiv = el('root', [el('appbar'), main, tabbar]);
  const body = el('body', [rootDiv, el('toast')]);
  return { body, rootDiv, main, card, sheet, tabbar };
}

test('outside lists the siblings at every level up to the root', () => {
  const { body, sheet } = page();
  assert.deepEqual(outside(sheet, body).map((n) => n.name), ['card', 'appbar', 'tabbar', 'toast']);
});

test('the page behind is inert while a pop-up is open, and back after', () => {
  const { body, sheet, card, tabbar, main } = page();
  const release = holdModal(sheet, body);
  assert.equal(modalCount(), 1);
  assert.ok(card.hasAttribute('inert'));
  assert.ok(tabbar.hasAttribute('inert'));
  assert.ok(!sheet.hasAttribute('inert'));
  assert.ok(!main.hasAttribute('inert'), 'an ancestor of the pop-up stays reachable');
  release();
  assert.equal(modalCount(), 0);
  assert.ok(!card.hasAttribute('inert'));
  assert.ok(!tabbar.hasAttribute('inert'));
});

test('a second pop-up hides the first, closing it gives the first back', () => {
  const { body, main, sheet } = page();
  const second = el('second');
  body.children.push(second); second.parentElement = body;
  const r1 = holdModal(sheet, body);
  const r2 = holdModal(second, body);
  assert.ok(body.children[0].hasAttribute('inert'), 'the page holding the first sheet is inert');
  r2();
  assert.ok(!body.children[0].hasAttribute('inert'));
  assert.ok(main.children[0].hasAttribute('inert'), 'the first sheet holds the page again');
  assert.ok(!sheet.hasAttribute('inert'));
  r1();
});

test('something already inert stays inert after the pop-up closes', () => {
  const { body, sheet, card } = page();
  card.setAttribute('inert', '');
  const release = holdModal(sheet, body);
  release();
  assert.ok(card.hasAttribute('inert'));
});

test('live regions and the save bar stay reachable behind a pop-up', () => {
  const { body, sheet, tabbar, rootDiv } = page();
  const live = el('live'); live.setAttribute('data-modal-keep', '');
  const other = el('other');
  const layout = el('layout', [other, live]);
  rootDiv.children.push(layout); layout.parentElement = rootDiv;
  const release = holdModal(sheet, body);
  assert.ok(!live.hasAttribute('inert'));
  assert.ok(!layout.hasAttribute('inert'), 'the box holding it is opened up, not hidden');
  assert.ok(other.hasAttribute('inert'));
  assert.ok(tabbar.hasAttribute('inert'));
  release();
});
