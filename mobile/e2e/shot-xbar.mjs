import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const out = process.argv[2];
const routes = (process.argv[3] || '/,/plan,/workout,/meals,/stats').split(',');
const themes = (process.argv[4] || 'dark').split(',');
const scroll = Number(process.argv[5] || 0);
const width = Number(process.argv[6] || 360);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
for (const theme of themes) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce', colorScheme: theme, bypassCSP: true });
  await ctx.clock.setFixedTime(new Date('2026-11-06T07:30:00'));
  const d = harnessPerson();
  d.safety = SCREENED;
  d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
  await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
  await ctx.addInitScript(() => { const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}'; document.head.append(s); }; if (document.head) put(); else document.addEventListener('DOMContentLoaded', put); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('err', e.message));
  for (const r of routes) {
    await page.goto('http://localhost:4173/#' + r);
    await page.waitForTimeout(1200);
    await page.addStyleTag({ content: '.fanfare,.intro,.toast,.tour,.popup-dim{display:none!important}' });
    // A positive scroll goes down by that much; a negative one goes down 4x, then back up by it.
    if (scroll > 0) { await page.mouse.wheel(0, scroll); await page.waitForTimeout(500); }
    if (scroll < 0) { await page.mouse.wheel(0, -scroll * 4); await page.waitForTimeout(300); await page.mouse.wheel(0, scroll); await page.waitForTimeout(500); }
    const name = r === '/' ? 'home' : r.slice(1).replace(/\//g, '-');
    await page.screenshot({ path: `${out}/${name}-${theme}${scroll ? '-s' + scroll : ''}-${width}.png` });
  }
  await ctx.close();
}
await browser.close();
