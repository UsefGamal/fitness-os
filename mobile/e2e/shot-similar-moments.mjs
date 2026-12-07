// Screenshots for Arise PR 7 (not part of CI): the finish card with a
// score that rose, with a badge backlog, welcome back with a score, and
// the water goal from weight on Home:
//   node e2e/shot-similar-moments.mjs <out dir> [port]   (with vite preview running)
import { readFileSync } from 'node:fs';

import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { STATES } from './harness.mjs';

const out = process.argv[2];
const port = process.argv[3] || '4179';
const state = (name) => STATES.find((s) => s.name === name);
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || '/opt/pw-browsers/chromium' });
const HIDE = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.intro,.toast,.tour,.popup-dim{display:none!important}';
// No set water goal: Home's water tile follows the latest weigh-in (here
// 70 kg today, so 2500 ml: 35 ml a kg, to the 250 ml step).
const noGoal = (d) => ({ ...d, settings: { ...d.settings, water_goal_ml: undefined }, body_logs: [...d.body_logs, { id: 99, log_date: '2026-11-06', weight_kg: 70, waist_cm: null, notes: null, sleep_hours: null }] });
// [file, state or data, route, finished, scroll]
const shots = [
  ['1-finish-score-rose', 'finish: score rose', '/history/9102', true, 0],
  ['2-finish-badge-backlog', 'finish: badge backlog', '/history/7002', true, 0],
  ['3-welcome-back-score', 'home: welcome back with a score', '/', false, 0],
  ['4-home-water-from-weight', noGoal, '/', false, 900],
];
for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    for (const [name, st, route, finished, scroll] of shots) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
      await ctx.clock.setFixedTime(new Date('2026-11-06T09:30:00'));
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log('err', e.message));
      const make = typeof st === 'function' ? st : state(st).data;
      const d = make ? make(harnessPerson()) : harnessPerson();
      d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' }, whats_new_seen: JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version };
      await page.addInitScript(([k, v, fin]) => {
        localStorage.setItem(k, v);
        if (fin) window.history.replaceState({ usr: { finished: true }, key: 'shot', idx: 0 }, '', window.location.href);
      }, ['fitness-os-data-v1', JSON.stringify(d), finished]);
      await page.goto(`http://localhost:${port}/#${route}`);
      await page.waitForTimeout(2000);
      await page.addStyleTag({ content: HIDE });
      if (scroll) { await page.evaluate((y) => window.scrollTo(0, y), scroll); await page.waitForTimeout(300); }
      await page.screenshot({ path: `${out}/${name}-${width}-${theme}.png` });
      await ctx.close();
    }
  }
}
await browser.close();
