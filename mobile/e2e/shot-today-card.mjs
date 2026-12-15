// Home's one-row Start card, Start's warm-up step and a fresh workout's warm-up (Dec 2026): node e2e/shot-today-card.mjs <port> <outdir>
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const [port, out] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
for (const [w, theme] of [[360, 'dark'], [360, 'light'], [412, 'dark']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: theme });
  await ctx.clock.setFixedTime(new Date('2026-11-08T06:30:00'));
  await ctx.addInitScript(() => { const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.intro,.toast,.tour,.popup-dim{display:none!important}'; document.head.append(s); }; if (document.head) put(); else document.addEventListener('DOMContentLoaded', put); });
  const d = harnessPerson(); d.safety = SCREENED; d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
  await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
  const page = await ctx.newPage();
  const shot = async (n) => { await page.waitForTimeout(600); await page.screenshot({ path: `${out}/${n}-${w}-${theme}.png` }); };
  await page.goto(`http://localhost:${port}/#/`); await page.waitForTimeout(2200); await shot('20-home-card');
  await page.getByRole('button', { name: 'More ways to start' }).click(); await shot('21-home-card-menu');
  await page.keyboard.press('Escape');
  await page.locator('.today-open').click(); await page.waitForTimeout(1200); await shot('22-start-warmup');
  await page.locator('[data-tour="start-go"]').click(); await page.waitForTimeout(1500); await shot('23-workout-warmup');
  await ctx.close();
}
await browser.close();
