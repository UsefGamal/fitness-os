// Bug sweep shots for trendy round 2 (Dec 2026).
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const out = process.argv[2];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
for (const [theme, palette] of [['dark', 'mono'], ['light', 'mono'], ['dark', 'ocean'], ['dark', 'gold'], ['dark', 'desert']]) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 3, hasTouch: true, colorScheme: theme });
  await ctx.clock.setFixedTime(new Date('2026-11-08T06:30:00'));
  await ctx.addInitScript(() => { const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}'; document.head.append(s); }; if (document.head) put(); else document.addEventListener('DOMContentLoaded', put); });
  const d = harnessPerson();
  d.safety = SCREENED;
  d.settings = { ...d.settings, theme, palette, tour: { done_on: '2026-11-01' } };
  await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('err', e.message));
  await page.goto('http://localhost:4173/#/');
  await page.waitForTimeout(2500);
  await page.addStyleTag({ content: '.fanfare,.intro,.toast,.tour,.popup-dim,.sheet-wrap{display:none!important}' });
  await page.waitForTimeout(800);
  const card = page.locator('.workout-card');
  await card.screenshot({ path: `${out}/start-${palette}-${theme}.png` });
  await page.getByRole('button', { name: 'More ways to start' }).click();
  await page.waitForTimeout(600);
  await card.screenshot({ path: `${out}/start-open-${palette}-${theme}.png` });
  await ctx.close();
}
await browser.close();
