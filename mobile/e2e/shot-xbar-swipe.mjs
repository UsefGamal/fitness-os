// Mid-swipe and RTL shots for the X-style bars (AppBar.jsx).
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const out = process.argv[2];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
async function open({ theme = 'dark', locale, width = 360 }) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, colorScheme: theme, bypassCSP: true });
  await ctx.clock.setFixedTime(new Date('2026-11-06T07:30:00'));
  const d = harnessPerson(); d.safety = SCREENED;
  d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' }, ...(locale ? { locale } : {}) };
  await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
  await ctx.addInitScript(() => { const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.intro,.toast,.tour,.popup-dim{display:none!important}'; document.head.append(s); }; if (document.head) put(); else document.addEventListener('DOMContentLoaded', put); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('err', e.message));
  return { ctx, page, cdp: await ctx.newCDPSession(page) };
}
const touch = (cdp, type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
async function drag(cdp, from, to, y, { end = false } = {}) {
  await touch(cdp, 'touchStart', from, y);
  const steps = 12;
  for (let i = 1; i <= steps; i += 1) { await touch(cdp, 'touchMove', from + ((to - from) * i) / steps, y + 1); await new Promise((r) => setTimeout(r, 16)); }
  if (end) await touch(cdp, 'touchEnd');
}
{
  const { ctx, page, cdp } = await open({});
  await page.goto('http://localhost:4173/#/plan'); await page.waitForTimeout(1500);
  await drag(cdp, 250, 110, 600);
  await page.waitForTimeout(100);
  console.log('mid', await page.evaluate(() => [getComputedStyle(document.documentElement).getPropertyValue('--swipe'), document.documentElement.className]));
  await page.screenshot({ path: `${out}/4-mid-swipe-plan-to-start-360.png` });
  await touch(cdp, 'touchEnd');
  await page.waitForTimeout(900);
  console.log('after', page.url(), await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--swipe')));
  await ctx.close();
}
{
  const { ctx, page } = await open({ locale: 'ar' });
  await page.goto('http://localhost:4173/#/plan'); await page.waitForTimeout(1500);
  console.log('dir', await page.evaluate(() => document.documentElement.dir));
  await page.screenshot({ path: `${out}/5-rtl-plan-360.png` });
  await ctx.close();
}
await browser.close();
