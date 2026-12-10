// Recovery sheet built from the week (red-team 3c, option A), 360/412, both themes.
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
const out = process.argv[2];
const browser = await chromium.launch();
for (const [width, theme, len] of [[360, 'dark', '20 min'], [360, 'light', '10 min'], [412, 'dark', '35 min']]) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, reducedMotion: 'reduce', colorScheme: theme, hasTouch: true, bypassCSP: true });
  await ctx.clock.setFixedTime(new Date('2026-11-06T07:30:00'));
  const d = harnessPerson();
  d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
  await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('err', e.message));
  await page.goto('http://localhost:4179/#/workout');
  await page.waitForTimeout(1200);
  await page.addStyleTag({ content: ':root{--sat:32px;--sab:48px}.fanfare,.popup-dim,.toast{display:none!important}' });
  await page.getByRole('button', { name: /^Recovery/ }).first().click();
  await page.locator('.sheet').first().waitFor();
  await page.getByRole('button', { name: len }).click();
  await page.waitForTimeout(400);
  const n = `${width}-${theme}-${len.replace(' ', '')}`;
  await page.screenshot({ path: `${out}/1-sheet-${n}.png` });
  await page.locator('.sheet .btn', { hasText: 'Save session' }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/2-sheet-bottom-${n}.png` });
  console.log(n, (await page.locator('.sheet').first().textContent()).replace(/\s+/g, ' ').slice(0, 260));
  if (width === 360 && theme === 'dark') {
    await page.getByRole('link', { name: /Follow along/ }).click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/3-follow-${n}.png` });
  }
  await ctx.close();
}
await browser.close();
