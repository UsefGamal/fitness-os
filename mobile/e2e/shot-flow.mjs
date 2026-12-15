import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const [port, out] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
for (const [w, theme] of [[360, 'dark'], [360, 'light'], [412, 'dark']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: theme });
  await ctx.clock.setFixedTime(new Date('2026-11-08T06:30:00'));
  await ctx.addInitScript(() => { const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}'; document.head.append(s); }; if (document.head) put(); else document.addEventListener('DOMContentLoaded', put); });
  const d = harnessPerson(); d.safety = SCREENED; d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
  await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('err', e.message));
  await page.goto(`http://localhost:${port}/#/meals/library?slot=lunch&date=2026-11-08`); await page.waitForTimeout(2500);
  await page.addStyleTag({ content: '.fanfare,.intro,.toast,.tour,.popup-dim,.sheet-wrap{display:none!important}' });
  console.log(w, theme, await page.locator('.flow-card').count());
  await page.screenshot({ path: `${out}/flow-${w}-${theme}.png` });
  await page.evaluate(() => { const f = document.querySelector('.flow'); f.scrollLeft = f.firstElementChild.offsetWidth + 12; }); await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/flow-scrolled-${w}-${theme}.png` });
  await ctx.close();
}
await browser.close();
