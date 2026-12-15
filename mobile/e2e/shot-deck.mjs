import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const [port, out] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
for (const [w, theme, time] of [[360, 'dark', '2026-11-08T06:30:00'], [360, 'light', '2026-11-08T06:30:00'], [412, 'dark', '2026-11-09T10:30:00']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: theme });
  await ctx.clock.setFixedTime(new Date(time));
  await ctx.addInitScript(() => { const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}'; document.head.append(s); }; if (document.head) put(); else document.addEventListener('DOMContentLoaded', put); });
  const d = harnessPerson(); d.safety = SCREENED; d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
  await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('err', e.message));
  await page.goto(`http://localhost:${port}/#/`); await page.waitForTimeout(2500);
  await page.addStyleTag({ content: '.fanfare,.intro,.toast,.tour,.popup-dim{display:none!important}' });
  await page.screenshot({ path: `${out}/deck-top-${w}-${theme}.png` });
  await page.evaluate(() => document.querySelector('.session-deck')?.scrollIntoView({ block: 'center' })); await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/deck-${w}-${theme}.png` });
  await ctx.close();
}
await browser.close();
