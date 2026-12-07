// Screenshots for the body scores card (not part of CI):
//   node e2e/shot-body-scores.mjs <out dir>   (with vite preview on 4179)
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { STATES } from './harness.mjs';

const out = process.argv[2];
const state = (name) => STATES.find((s) => s.name === name);
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || '/opt/pw-browsers/chromium' });
const shots = [
  ['1-scores', 'stats: body scores', null],
  ['2-not-enough', 'stats: body scores not enough data', null],
  ['3-sheet-stamina', 'stats: body scores', '[data-score="stamina"]'],
  ['4-sheet-strength', 'stats: body scores', '[data-score="strength"]'],
  ['5-sheet-mobility', 'stats: body scores', '[data-score="mobility"]'],
];
for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
    await ctx.clock.setFixedTime(new Date('2026-11-06T09:30:00'));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('err', e.message));
    for (const [name, st, open] of shots) {
      const d = state(st).data(harnessPerson());
      d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
      await page.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('whats_new_seen', '9.9.9'); }, ['fitness-os-data-v1', JSON.stringify(d)]);
      await page.goto('http://localhost:4179/#/stats');
      await page.reload();
      await page.waitForTimeout(1200);
      await page.addStyleTag({ content: ':root{--sat:32px!important;--sab:48px!important}.fanfare,.intro,.toast,.tour,.popup-dim{display:none!important}' });
      if (open) { await page.locator(open).click(); await page.waitForTimeout(600); }
      await page.screenshot({ path: `${out}/${name}-${width}-${theme}.png` });
    }
    await ctx.close();
  }
}
await browser.close();
