// Screenshots for the typed welcome line (not part of CI): the plan-ready
// screen scrolled under the top bar, then Home after the hold, mid-typing,
// typed in full, with reduced motion and right to left.
//   node e2e/shot-typed-line.mjs <out dir>   (with vite preview on PORT, default 4179)
import { chromium } from 'playwright';
import en from '../src/i18n/en.js';
import { harnessPerson } from './harnessPerson.mjs';

const out = process.argv[2];
const PORT = process.env.PORT || 4179;
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || '/opt/pw-browsers/chromium' });
const o = { sex: 'male', height: 178, weight: 80, goal: 'maintain', where: 'gym', exp: 'new', days: 0, job: 'desk' };
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const btn = (p, name) => p.getByRole('button', { name, exact: typeof name === 'string' });

async function walk(p) {
  const card = async (name) => { await p.getByRole('button', { name }).first().click(); await p.waitForTimeout(400); };
  await btn(p, en['setup.start']).click();
  await card(new RegExp(`^${en[`setup.${o.sex}`]}`));
  await btn(p, en['setup.next']).click();
  await p.getByLabel(en['setup.height'], { exact: true }).fill(String(o.height));
  await p.getByLabel(en['setup.weight'], { exact: true }).fill(String(o.weight));
  await btn(p, en['setup.next']).click();
  await p.waitForTimeout(400);
  for (const no of await p.locator('.safety-q').getByRole('button', { name: en['safety.no'], exact: true }).all()) await no.click();
  await btn(p, en['setup.next']).click();
  await p.waitForTimeout(400);
  await card(new RegExp(`^${esc(en[`setup.goal.${o.goal}`])}`));
  await card(new RegExp(`^${en[`setup.${o.where}`]}`));
  await card(new RegExp(`^${en[o.exp === 'new' ? 'setup.expNew' : 'setup.expSome']}`));
  await btn(p, en['setup.next']).click();
  await card(new RegExp(`^${en[`job.${o.job}`]}`));
  if (await btn(p, en['ftest.offerLater']).count()) await btn(p, en['ftest.offerLater']).click();
  await btn(p, en['story.hold']).waitFor();
  await p.waitForTimeout(500);
}

// moment: ready-scrolled | home-typing | home-typed | home-reduced | home-rtl
const MOMENTS = ['ready-scrolled', 'home-typing', 'home-typed', 'home-reduced', 'home-rtl'];
for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    for (const moment of MOMENTS) {
      if (ONLY && !ONLY.includes(moment)) continue;
      const calm = moment === 'home-reduced';
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: calm ? 'reduce' : 'no-preference', colorScheme: theme, locale: process.env.HOUR12 ? 'en-US' : 'en-GB' });
      await ctx.clock.install({ time: new Date('2026-12-07T09:30:00') });
      const d = { ...harnessPerson(), setup: undefined, profile: undefined, goals: [], workouts: [], body_logs: [] };
      d.settings = { ...d.settings, theme, water_goal_ml: undefined, tour: { done_on: '2026-12-01' } };
      await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
      await ctx.addInitScript((rtl) => {
        const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.popup-dim{display:none!important}'; document.head.append(s); };
        if (document.head) put(); else document.addEventListener('DOMContentLoaded', put);
        if (rtl) document.addEventListener('DOMContentLoaded', () => { const h = document.documentElement; h.dir = 'rtl'; new MutationObserver(() => { if (h.dir !== 'rtl') h.dir = 'rtl'; }).observe(h, { attributes: true }); });
      }, moment === 'home-rtl');
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log('err', e.message));
      await page.goto(`http://localhost:${PORT}/#/`);
      await page.waitForTimeout(800);
      await walk(page);
      const name = `${width}-${theme}`;
      if (moment === 'ready-scrolled') {
        await page.evaluate(() => window.scrollTo(0, 260));
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${out}/1-plan-ready-scrolled-${name}.png` });
        await ctx.close();
        continue;
      }
      // Commit with a keyboard-style click (commits at once), then Home.
      await page.clock.pauseAt(await page.evaluate(() => Date.now() + 50));
      await btn(page, en['story.hold']).dispatchEvent('click', { detail: 0 });
      for (let i = 0; i < 40 && !(await page.locator('.welcome-line').count()); i += 1) await page.clock.runFor(50);
      await page.clock.runFor(moment === 'home-typing' ? 900 : 6000);
      await page.waitForTimeout(100);
      const file = { 'home-typing': '2-home-typing', 'home-typed': '3-home-typed', 'home-reduced': '4-home-reduced-motion', 'home-rtl': '5-home-rtl' }[moment];
      await page.screenshot({ path: `${out}/${file}-${name}.png` });
      await ctx.close();
    }
  }
}
await browser.close();
