// Draws the app in the chosen theme (lib/theme.js): data-theme on <html>,
// the browser bar colour and, on the phone, the status bar icons.
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

import { PALETTE_BG, PALETTES, resolveTheme } from '../lib/theme.js';

const phoneQuery = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null);

export function applyTheme(choice, palette = 'lime') {
  const theme = resolveTheme(choice, Boolean(phoneQuery()?.matches));
  const root = document.documentElement;
  if (theme === 'light') root.dataset.theme = 'light';
  else delete root.dataset.theme;
  // Colours (PAL-1): Electric lime is the plain :root, the others a data-palette.
  const pal = PALETTES.includes(palette) ? palette : 'lime';
  if (pal === 'lime') delete root.dataset.palette;
  else root.dataset.palette = pal;
  const bg = PALETTE_BG[pal][theme];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
  if (Capacitor.isNativePlatform()) {
    // Dark icons on the light page, light icons on the dark one, on both
    // the status bar and the nav bar (StatusBar.setStyle alone left the nav
    // buttons light on the light page).
    StatusBar.setStyle({ style: theme === 'light' ? Style.Light : Style.Dark }).catch(() => {});
    SystemBars.setStyle({ style: theme === 'light' ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => {});
    StatusBar.setBackgroundColor({ color: bg }).catch(() => {});
  }
  return theme;
}

/** Follow the phone while the choice is 'system'; returns a stop function. */
export function followPhone(choice, palette) {
  const q = phoneQuery();
  if (!q || choice !== 'system') return () => {};
  const on = () => applyTheme(choice, palette);
  q.addEventListener?.('change', on);
  return () => q.removeEventListener?.('change', on);
}
