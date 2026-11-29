// Screenshots of the page-by-page tour (not part of CI).
// node e2e/shot-tour.mjs <outdir>
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const [out] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const CSS = '.fanfare,.intro,.toast{display:none!important} body::before{height:32px!important} :root{--sat:32px;--sab:48px}';
for (const [theme, width, every] of [['dark', 360, true], ['light', 360, false], ['dark', 412, false]]) {
  const d = harnessPerson();
  d.safety = SCREENED;
  d.setup = { ...(d.setup || {}), done_on: '2026-11-01' };
  d.settings = { ...d.settings, theme, tour: {} };
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 3, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
  await ctx.clock.setFixedTime(new Date('2026-11-06T09:30:00'));
  await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('whats_new_seen', '9.9.9'); }, ['fitness-os-data-v1', JSON.stringify(d)]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('err', e.message));
  await page.goto('http://localhost:4173/#/');
  await page.addStyleTag({ content: CSS });
  for (let n = 1; n <= 30; n += 1) {
    const card = page.locator('.tour-card:not(.wait)');
    try { await card.waitFor({ timeout: 4000 }); } catch { break; }
    await page.waitForTimeout(500);
    const id = (await card.locator('.tour-count').textContent()).split(' ·')[0].toLowerCase();
    if (every || [2, 4, 9, 16, 21].includes(n)) await page.screenshot({ path: `${out}/${String(n).padStart(2, '0')}-${id}-${theme}-${width}.png` });
    await card.locator('.tour-btn').last().click();
  }
  console.log(theme, width, 'tour still open:', await page.locator('.tour').count());
  await ctx.close();
}
await browser.close();
