// Screenshots of a timed "Do something else" session (home workout) and its pill.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const [port, out] = process.argv.slice(2);
const T = JSON.parse(readFileSync(new URL('../src/content.json', import.meta.url))).training;
const day = T.home_program[0];
const ex = day.exercises.map((e) => `${e.name} · ${e.reps}`);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
for (const [w, theme] of [[360, 'dark'], [360, 'light'], [412, 'dark'], [412, 'light']]) {
  const now = new Date('2026-11-08T17:30:00');
  const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: theme });
  await ctx.clock.setFixedTime(now);
  await ctx.addInitScript(() => { const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}'; document.head.append(s); }; if (document.head) put(); else document.addEventListener('DOMContentLoaded', put); });
  const d = harnessPerson(); d.safety = SCREENED; d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
  const start = now.getTime() - 754_000;
  const live = { id: start, type: 'home', label: day.label, groups: [['Warm-up', day.warmup], ['Exercises', ex], ['Cool-down', day.cooldown]], items: [...day.warmup, ...ex, ...day.cooldown], rest: Object.fromEntries(ex.map((x) => [x, 60])), ticked: [...day.warmup, ex[0], ex[1]], plannedMin: 40, startedAt: start, pausedAt: null, pausedMs: 0 };
  await ctx.addInitScript(([k, v, lk, lv]) => { if (!localStorage.getItem(k)) { localStorage.setItem(k, v); localStorage.setItem(lk, lv); } }, ['fitness-os-data-v1', JSON.stringify(d), 'fitness-os-live-session', JSON.stringify(live)]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('err', e.message));
  await page.goto(`http://localhost:${port}/#/session/home`); await page.waitForTimeout(2000);
  await page.addStyleTag({ content: '.fanfare,.intro,.toast,.tour,.popup-dim{display:none!important}' });
  await page.screenshot({ path: `${out}/session-live-${w}-${theme}.png` });
  await page.evaluate(() => window.scrollTo(0, 600)); await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/session-live-scrolled-${w}-${theme}.png` });
  await page.evaluate(() => { window.location.hash = '#/'; }); await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/session-pill-home-${w}-${theme}.png` });
  await ctx.close();
}
await browser.close();
