import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { paletteChoice, PALETTES, reduceMotion, setPalette, resolveTheme, setReduceMotion, setTextSize, setTheme, sizeForSystem, TEXT_SIZES, textScale, textSize, THEME_BG, themeChoice } from './theme.js';

test('theme: dark by default, light or matching the phone when chosen', () => {
  assert.equal(themeChoice({}), 'dark');
  assert.equal(themeChoice({ settings: { theme: 'pink' } }), 'dark');
  assert.equal(themeChoice(setTheme({ settings: {} }, 'light')), 'light');
  assert.deepEqual(setTheme({ settings: {} }, 'pink'), { settings: {} });
  assert.equal(resolveTheme('dark', true), 'dark');
  assert.equal(resolveTheme('light', false), 'light');
  assert.equal(resolveTheme('system', true), 'light');
  assert.equal(resolveTheme('system', false), 'dark');
});

test('theme: every dark colour token has a light value', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const block = (sel) => css.slice(css.indexOf(sel)).split('}')[0];
  const names = (b) => new Set([...b.matchAll(/(--[a-z0-9-]+):\s*(?![^;]*env\()/g)].map((m) => m[1]));
  const dark = names(block(':root {'));
  const light = names(block(':root[data-theme="light"] {'));
  // Sizes, safe areas, the text size and the type scale (--fs-*) are the same in both themes.
  const layout = new Set(['--gutter', '--tabbar', '--appbar', '--ts']);
  for (const n of dark) if (!layout.has(n) && !n.startsWith('--fs-') && !n.startsWith('--r-')) assert.ok(light.has(n), `${n} has no light value`);
  assert.equal(THEME_BG.light, '#f4f4f0');
  assert.ok(block(':root[data-theme="light"] {').includes(`--bg: ${THEME_BG.light}`));
});

test('text size: 100% by default, 115, 130 or 160 when picked, anything else ignored', () => {
  assert.deepEqual(TEXT_SIZES, [100, 115, 130, 160]);
  assert.equal(textScale(160), 1.6);
  assert.equal(textSize({ settings: { text_size: 160 } }), 160);
  assert.equal(textSize({}), 100);
  assert.equal(textSize({ settings: { text_size: 130 } }), 130);
  assert.equal(textSize({ settings: { text_size: 200 } }), 100);
  const d = setTextSize({ settings: { theme: 'light' } }, 115);
  assert.deepEqual(d.settings, { theme: 'light', text_size: 115 });
  assert.equal(setTextSize(d, 999), d);
  assert.equal(textScale(130), 1.3);
  assert.equal(textScale(undefined), 1);
});

test('text size: every font size up to 34 px follows --ts', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const fixed = [...css.matchAll(/font-size: *([0-9.]+)px/g)].map((m) => Number(m[1])).filter((n) => n <= 34);
  assert.deepEqual(fixed, []);
  assert.match(css, /--ts: 1;/);
});

test('reduce motion (MOVE-2): off by default, on only when set to true', () => {
  assert.equal(reduceMotion({ settings: {} }), false);
  assert.equal(reduceMotion(undefined), false);
  assert.equal(reduceMotion({ settings: { reduce_motion: 'yes' } }), false);
  const on = setReduceMotion({ settings: { theme: 'light' } }, true);
  assert.equal(reduceMotion(on), true);
  assert.equal(on.settings.theme, 'light');
  assert.equal(reduceMotion(setReduceMotion(on, false)), false);
});

test('every reduced-motion block in styles.css has its Settings > Look mirror', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const blocks = css.split('@media (prefers-reduced-motion: reduce)').length - 1;
  const mirrors = css.split('/* reduce-motion mirror').length - 1;
  assert.ok(blocks > 0);
  assert.equal(mirrors, blocks);
});

test('Arabic type: the whole scale grows and letter spacing is off (LF-12)', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const scale = (block) => Object.fromEntries([...block.matchAll(/--fs-([a-z0-9]+):\s*([\d.]+)px/g)].map((m) => [m[1], Number(m[2])]));
  const base = scale(css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {'))));
  const start = css.indexOf(':root:lang(ar) {');
  const ar = scale(css.slice(start, css.indexOf('}', start)));
  assert.equal(Object.keys(base).length, 9, 'nine steps in the type scale (LF-2)');
  for (const k of Object.keys(ar)) assert.ok(ar[k] > base[k], `Arabic ${k} is larger`);
  assert.match(css, /:root:lang\(ar\) \* \{ letter-spacing: 0 !important;/);
});

test('text size starts from the phone font size, capped at 130 (160 only by hand), and a picked size wins', () => {
  assert.equal(sizeForSystem(1), 100);
  assert.equal(sizeForSystem(0.85), 100);
  assert.equal(sizeForSystem(1.15), 115);
  assert.equal(sizeForSystem(1.3), 130);
  assert.equal(sizeForSystem(2), 130);
  assert.equal(sizeForSystem(undefined), 100);
  assert.equal(sizeForSystem('x'), 100);
  assert.equal(textSize({}, 1.3), 130);
  assert.equal(textSize({ settings: { text_size: 100 } }, 1.3), 100);
});

test('palette: Electric lime by default, any listed palette when chosen', () => {
  assert.equal(paletteChoice({}), 'lime');
  assert.equal(paletteChoice({ settings: { palette: 'pink' } }), 'lime');
  for (const p of PALETTES) assert.equal(paletteChoice(setPalette({ settings: {} }, p)), p);
  assert.deepEqual(setPalette({ settings: { theme: 'light' } }, 'pink'), { settings: { theme: 'light' } });
});


test('design law 16: every corner uses a --r-* size, and the sizes are a short fixed scale', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const scale = [...css.matchAll(/--r-([a-z]+):\s*(\d+)px/g)].map((m) => [m[1], Number(m[2])]);
  assert.deepEqual(scale, [['xs', 4], ['sm', 8], ['md', 12], ['lg', 16], ['xl', 20], ['xxl', 26], ['pill', 999]]);
  // Only tokens, 0 (square), 50% (circle) or inherit (an overlay matching its host) are allowed, so a new screen can't bring its own 13px corner.
  const bad = [...css.matchAll(/border-radius:\s*([^;}]+)/g)].map((m) => m[1].trim())
    .filter((v) => !v.split(/\s+/).every((p) => /^var\(--r-[a-z]+\)$/.test(p) || p === '0' || p === '50%' || p === 'inherit'));
  assert.deepEqual(bad, []);
});

test('design law 16: choice buttons share one selected look', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const rule = css.slice(css.lastIndexOf('.tpre.on, .chip-btn.on')).split('}')[0];
  for (const sel of ['.tpre.on', '.chip-btn.on', '.tbtn.on', '.pick.on', '.equip-cell.on', '.habit-sheet button.chip[aria-pressed="true"]']) assert.ok(rule.includes(sel), sel);
  assert.ok(rule.includes('box-shadow: inset 0 0 0 1.5px var(--accent)'), 'a visible edge, not colour alone');
  // No other rule restyles these picks.
  for (const sel of ['.tpre.on', '.chip-btn.on', '.pick.on', '.equip-cell.on']) assert.equal(css.split(sel).length - 1, 1, `${sel} styled twice`);
});
