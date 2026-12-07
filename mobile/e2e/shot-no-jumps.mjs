// Screenshots for "No jumping for now" (not part of CI): the tick in the
// safety check, the Settings switch, a jump swapped in the plan, and HIIT.
//   node e2e/shot-no-jumps.mjs <out dir> [port]   (with vite preview running)
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import en from '../src/i18n/en.js';
import { SCREENED } from './bigFixture.mjs';
import { harnessPerson } from './harnessPerson.mjs';
import { startRoutine } from '../src/lib/routines.js';

const out = process.argv[2];
const port = process.argv[3] || '4179';
const CONTENT = JSON.parse(readFileSync(new URL('../src/content.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || '/opt/pw-browsers/chromium' });
const noJumps = (d) => ({ ...d, safety: { ...SCREENED, low_impact: true } });
const SHOTS = [
  ['1-check-tick', '/', (d) => ({ ...d, safety: { ...SCREENED, screen_version: null } }), async (p) => {
    await p.getByRole('checkbox', { name: new RegExp(en['safety.lowImpact']) }).click();
    await p.getByRole('checkbox').scrollIntoViewIfNeeded();
  }],
  ['2-settings-safety', '/settings/safety', noJumps, null],
  ['3-plan-jump-swapped', '/plan', (d) => noJumps(startRoutine(d, CONTENT, 'circuit-20', '2026-11-04')), async (p) => {
    await p.locator('.week-day').nth(4).click();
    await p.waitForTimeout(300);
    await p.locator('.ex-row').first().evaluate((e) => e.scrollIntoView({ block: 'center' }));
  }],
  ['4-intervals-hiit', '/intervals', noJumps, async (p) => { await p.locator('.safety-changes').evaluate((e) => e.scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -60)); }],
];

for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    for (const [name, route, data, act] of SHOTS) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
      await ctx.clock.setFixedTime(new Date('2026-11-06T07:00:00Z'));
      const d = data(harnessPerson());
      d.settings = { ...d.settings, theme };
      await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
      await ctx.addInitScript(() => {
        const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.popup-dim,.intro,.toast{display:none!important}'; document.head.append(s); };
        if (document.head) put(); else document.addEventListener('DOMContentLoaded', put);
      });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log('err', e.message));
      await page.goto(`http://localhost:${port}/#${route}`);
      await page.waitForTimeout(900);
      for (let i = 0; i < 3 && await page.getByRole('dialog').count(); i += 1) {
        const close = page.getByRole('dialog').getByRole('button', { name: /^(Done|Close|Got it|Later)$/ }).last();
        if (!(await close.count())) break;
        await close.click({ force: true });
        await page.waitForTimeout(500);
      }
      if (act) await act(page);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}/${name}-${width}-${theme}.png` });
      await ctx.close();
    }
  }
}
await browser.close();
