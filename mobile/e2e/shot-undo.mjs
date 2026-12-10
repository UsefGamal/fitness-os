// Undo bar after deleting a weigh-in (red-team 9), 360 and 412 px, both themes, phone bars on.
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
const out = process.argv[2];
const browser = await chromium.launch();
for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, reducedMotion: 'reduce', colorScheme: theme, hasTouch: true, bypassCSP: true });
    await ctx.clock.setFixedTime(new Date('2026-11-06T07:30:00'));
    const d = harnessPerson();
    d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
    await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('err', e.message));
    await page.goto('http://localhost:4179/#/stats/body/weigh-ins');
    await page.waitForTimeout(1200);
    await page.addStyleTag({ content: ':root{--sat:32px;--sab:48px}.fanfare,.popup-dim{display:none!important}' });
    await page.locator('.list-row').first().click();
    await page.getByRole('button', { name: 'Delete this weigh-in' }).click();
    await page.locator('.undo-toast').waitFor();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/1-undo-weigh-in-${width}-${theme}.png` });
    await ctx.close();
  }
}
await browser.close();
