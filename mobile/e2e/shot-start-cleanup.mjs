// Screenshots for the Home / Start / Plan clean-up (Dec 2026): node e2e/shot-start-cleanup.mjs <port> <outdir> [width...]
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const [port, out, ...ws] = process.argv.slice(2);
const widths = ws.length ? ws.map(Number) : [360, 412];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const more = (p) => p.getByRole('button', { name: 'More ways to start' }).first();
for (const w of widths) for (const theme of ['dark', 'light']) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: theme });
  await ctx.clock.setFixedTime(new Date('2026-11-08T06:30:00'));
  await ctx.addInitScript(() => { const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.intro,.toast,.tour,.popup-dim{display:none!important}'; document.head.append(s); }; if (document.head) put(); else document.addEventListener('DOMContentLoaded', put); });
  const d = harnessPerson(); d.safety = SCREENED; d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
  await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('err', e.message));
  const shot = async (name) => { await page.waitForTimeout(600); await page.screenshot({ path: `${out}/${name}-${w}-${theme}.png` }); };
  const go = async (hash) => { await page.goto(`http://localhost:${port}/#${hash}`); await page.waitForTimeout(2000); };
  await go('/'); await shot('01-home');
  await more(page).click(); await shot('02-home-menu');
  await page.evaluate(() => document.querySelector('.home-week')?.scrollIntoView({ block: 'center' })); await shot('03-home-week');
  await page.evaluate(() => document.querySelector('.session-deck')?.scrollIntoView({ block: 'center' })); await shot('04-home-deck');
  await go('/workout'); await shot('05-start');
  await more(page).click(); await shot('06-start-menu');
  await page.getByRole('button', { name: /Other session/ }).click(); await shot('07-start-other');
  await go('/plan'); await page.evaluate(() => window.scrollTo(0, 99999)); await shot('08-plan');
  await more(page).click(); await shot('09-plan-menu');
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.scrollTo(0, 400)); await page.locator('.more-btn').first().click(); await shot('10-plan-dots');
  await go('/meals/library?slot=lunch&date=2026-11-08'); await shot('11-meal-flow');
  await go('/library'); await page.evaluate(() => document.querySelector('.muscle-cards')?.scrollIntoView({ block: 'center' })); await shot('12-library');
  await go('/settings/modules'); await shot('13-settings-home');
  await ctx.close();
}
await browser.close();
