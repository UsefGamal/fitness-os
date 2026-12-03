// Generic shots for the UX build: node e2e/shot-ux.mjs <outDir> <spec.json>
// spec: { time, settings, patch (js body taking d), shots: [{ name, route, clicks: [name...], scroll }] }
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const [out, specPath] = process.argv.slice(2);
const spec = JSON.parse(readFileSync(specPath, 'utf8'));
const patch = spec.patch ? new Function('d', spec.patch) : () => {};
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let n = 1;
for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
    await ctx.clock.setFixedTime(new Date(spec.time || '2026-11-06T07:30:00'));
    const d = harnessPerson();
    d.safety = SCREENED;
    d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' }, ...(spec.settings || {}) };
    patch(d);
    await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
    await ctx.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.popup-dim{display:none!important}'; document.head.appendChild(s); }); });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('err', e.message));
    for (const s of spec.shots) {
      await page.goto(`http://localhost:4179/#${s.route}`);
      await page.reload();
      await page.waitForTimeout(1200);
      const got = page.getByRole('button', { name: 'Got it' }); if (await got.count()) { await got.first().click(); await page.waitForTimeout(400); }
      if (s.scroll) { await page.mouse.wheel(0, s.scroll); await page.waitForTimeout(500); }
      for (const c of s.clicks || []) { await page.getByRole('button', c.startsWith('^') ? { name: new RegExp(c) } : { name: c, exact: true }).first().click(); await page.waitForTimeout(600); }
      if (s.after) { await page.mouse.wheel(0, s.after); await page.waitForTimeout(500); }
      await page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-${s.name}-${width}-${theme}.png` });
    }
    await ctx.close();
  }
}
await browser.close();
