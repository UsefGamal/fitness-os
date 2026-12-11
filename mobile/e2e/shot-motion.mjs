// Motion pack: frames mid-animation at 360 and 412 px, both themes, phone bars on.
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
const out = process.argv[2];
const browser = await chromium.launch();
const bars = ':root{--sat:32px;--sab:48px}.fanfare,.popup-dim{display:none!important}';
for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, colorScheme: theme, hasTouch: true, bypassCSP: true });
    await ctx.clock.setFixedTime(new Date('2026-11-06T07:30:00'));
    const d = harnessPerson();
    d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
    await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('err', e.message));
    const tag = `${width}-${theme}`;
    // 1. Stats: the weight line mid-draw, then drawn.
    await page.goto('http://localhost:4179/#/stats');
    await page.addStyleTag({ content: bars });
    await page.waitForTimeout(600);
    await page.getByText('Body', { exact: true }).first().click();
    await page.waitForTimeout(450);
    await page.screenshot({ path: `${out}/1-chart-drawing-${tag}.png` });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/2-chart-drawn-${tag}.png` });
    // 2. Workout: swipe the next set right, mid-drag.
    await page.goto('http://localhost:4179/#/workout');
    await page.addStyleTag({ content: bars });
    await page.waitForTimeout(800);
    const a = page.getByRole('button', { name: /^Full body A/ }).first(); if (await a.count()) await a.click();
    await page.locator('[data-tour="start-go"]').click();
    const head = page.locator('.set-next-head').first();
    await head.waitFor();
    for (let i = 0; i < 4; i++) await page.locator('.set-steps button').nth(2).click();
    await head.scrollIntoViewIfNeeded();
    const box = await head.boundingBox();
    await page.mouse.move(box.x + 30, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 80, box.y + box.height / 2, { steps: 4 });
    await page.mouse.move(box.x + 140, box.y + box.height / 2, { steps: 4 });
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${out}/3-swipe-to-tick-${tag}.png` });
    await page.mouse.up();
    // 3. The wavy rest bar after the set is ticked.
    await page.locator('.timer').first().waitFor({ timeout: 5000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/4-wavy-rest-${tag}.png` });
    await ctx.close();
  }
}
await browser.close();
