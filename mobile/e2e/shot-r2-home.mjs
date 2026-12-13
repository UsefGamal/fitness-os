// Trendy round 2 shots: Home with aurora, squircles, card light, scroll rise, top blur.
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const out = process.argv[2];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
for (const width of [360, 412]) for (const theme of ['dark', 'light']) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: theme });
  await ctx.clock.setFixedTime(new Date('2026-11-08T06:30:00'));
  await ctx.addInitScript(() => { const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}'; document.head.append(s); }; if (document.head) put(); else document.addEventListener('DOMContentLoaded', put); });
  const d = harnessPerson();
  d.safety = SCREENED;
  d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
  await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('err', e.message));
  await page.goto('http://localhost:4173/#/');
  await page.waitForTimeout(2500);
  await page.addStyleTag({ content: '.fanfare,.intro,.toast,.tour,.popup-dim,.sheet-wrap{display:none!important}' });
  await page.waitForTimeout(1500);
  console.log(width, theme, 'glow', await page.locator('.card-glow').count(), 'squircle', await page.evaluate(() => CSS.supports('corner-shape: squircle')));
  await page.screenshot({ path: `${out}/1-home-${width}-${theme}.png` });
  await page.mouse.wheel(0, 700);
  await page.evaluate(() => window.scrollBy(0, 700));
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${out}/2-home-scrolled-${width}-${theme}.png` });
  await ctx.close();
}
await browser.close();
