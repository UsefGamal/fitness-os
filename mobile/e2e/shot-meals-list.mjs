// Screenshots of harness STATES for a PR (not part of CI), at 360 and 412,
// dark and light, with the phone bars tinted so text under them shows.
// Start `npx vite preview --port <port>` first, then:
//   node e2e/shot-meals-list.mjs <out dir> <port> "<state name>" ["<state name>" ...]
// A name ending in "@<px>" also saves a shot scrolled down by that much.
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { STATES } from './harness.mjs';

const [out, port, ...names] = process.argv.slice(2);
const browser = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});
const slug = (x) => x.replace(/\W+/g, '-').replace(/^-|-$/g, '');
for (const full of names) {
  const [name, scroll] = full.split('@');
  const state = STATES.find((s) => s.name === name);
  if (!state) throw new Error(`no state "${name}"`);
  for (const width of [360, 412]) {
    for (const theme of ['dark', 'light']) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
      await ctx.clock.setFixedTime(state.now || new Date('2026-11-06T07:00:00Z'));
      const raw = harnessPerson();
      const d = state.data ? state.data(raw) : raw;
      d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
      await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); localStorage.setItem('whats_new_seen', '9.9.9'); }, ['fitness-os-data-v1', JSON.stringify(d)]);
      await ctx.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.popup-dim,.tour{display:none!important}'; document.head.appendChild(s); const top = document.createElement("div"); top.style.cssText = "position:fixed;left:0;right:0;top:0;height:32px;background:rgba(255,0,140,.45);z-index:99999;pointer-events:none"; const bot = document.createElement("div"); bot.style.cssText = "position:fixed;left:0;right:0;bottom:0;height:48px;background:rgba(0,140,255,.45);z-index:99999;pointer-events:none"; document.body.append(top, bot); }); });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log('err', e.message));
      await page.goto(`http://localhost:${port}/#${state.route}`);
      await page.waitForTimeout(900);
      if (state.act) await state.act(page);
      if (state.check) await state.check(page);
      await page.waitForTimeout(500);
      const base = `${out}/${slug(name)}-${width}-${theme}`;
      await page.screenshot({ path: `${base}.png` });
      if (scroll) {
        await page.mouse.wheel(0, Number(scroll));
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${base}-scrolled.png` });
      }
      await ctx.close();
    }
  }
}
await browser.close();
