// Home weight card with a trend that differs from the last weigh-in (red-team U-F5), 360/412, both themes.
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
const out = process.argv[2];
const browser = await chromium.launch();
const day = (i) => new Date(Date.UTC(2026, 10, 6 - i)).toISOString().slice(0, 10);
for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, reducedMotion: 'reduce', colorScheme: theme, hasTouch: true, bypassCSP: true });
    await ctx.clock.setFixedTime(new Date('2026-11-06T07:30:00'));
    const d = harnessPerson();
    d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
    d.body_logs = Array.from({ length: 21 }, (_, i) => ({ id: 9000 + i, log_date: day(20 - i), weight_kg: Math.round((95 - i * 0.15 + (i === 20 ? -0.9 : 0)) * 10) / 10 }));
    await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('err', e.message));
    await page.goto('http://localhost:4179/#/');
    await page.waitForTimeout(1200);
    await page.addStyleTag({ content: ':root{--sat:32px;--sab:48px}.fanfare,.popup-dim,.sheet-wrap,.sheet,.scrim,.toast{display:none!important}' });
    const card = page.locator('[data-tour="weight"]');
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await card.screenshot({ path: `${out}/1-weight-card-${width}-${theme}.png` });
    console.log(width, theme, (await card.textContent()).replace(/\s+/g, ' ').slice(0, 200));
    await ctx.close();
  }
}
await browser.close();
