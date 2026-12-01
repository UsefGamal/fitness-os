// Habits (discipline plan) screenshots: Quests habits, the Add sheet, the Home line.
// node e2e/shot-habits.mjs <outDir>   (with `vite preview` on :4173)
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const out = process.argv[2];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const habits = [{ key: 'mobility', anchor: 'after_workout', added_on: '2026-10-20' }, { key: 'extra_walk', anchor: 'after_dinner', added_on: '2026-10-20' }];
let n = 1;
for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
    await ctx.clock.setFixedTime(new Date('2026-11-06T07:30:00'));
    const d = harnessPerson();
    d.safety = SCREENED;
    d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' }, habits };
    d.bonus_logs = [...(d.bonus_logs || []), ...['2026-11-01', '2026-11-02', '2026-11-04'].map((log_date, i) => ({ id: 9100 + i, log_date, task_key: 'mobility', points: 5 })), { id: 9110, log_date: '2026-11-04', task_key: 'extra_walk', points: 10 }];
    await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
    await ctx.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.popup-dim{display:none!important}'; document.head.appendChild(s); }); });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('err', e.message));
    const tag = `${width}-${theme}`;
    await page.goto('http://localhost:4179/#/');
    await page.waitForTimeout(1500);
    const got = page.getByRole('button', { name: 'Got it' }); if (await got.count()) { await got.click(); await page.waitForTimeout(500); }
    await page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-home-${tag}.png` });
    await page.goto('http://localhost:4179/#/quests');
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-quests-${tag}.png` });
    await page.getByRole('button', { name: 'Add a habit' }).click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-add-sheet-${tag}.png` });
    await ctx.close();
  }
}
await browser.close();
