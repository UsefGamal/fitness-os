// Screenshots for ranks on Stats, the rank sheet, a rank-up on the finish
// card and Quests without "Level N" (not part of CI):
//   node e2e/shot-ranks.mjs <out dir> [port]   (with vite preview running)
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { STATES } from './harness.mjs';

const out = process.argv[2];
const port = process.argv[3] || '4179';
const state = (name) => STATES.find((s) => s.name === name);
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || '/opt/pw-browsers/chromium' });
const HIDE = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.intro,.toast,.tour,.popup-dim{display:none!important}';
// [file, state, route, tap, scroll]
const shots = [
  ['1-stats-ranks', 'stats: ranks', '/stats', null, 0],
  ['2-rank-sheet-strength', 'stats: ranks', '/stats', '[data-score="strength"]', 0],
  ['3-rank-sheet-mobility', 'stats: ranks', '/stats', '[data-score="mobility"]', 0],
  ['4-rank-sheet-recovery', 'stats: ranks', '/stats', '[data-score="recovery"]', 0],
  ['5-quests-no-level', 'quests: no level line', '/quests', null, 0],
  ['6-finish-rank-up', 'stats: ranks', 'finish', null, 0],
];
for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
    await ctx.clock.setFixedTime(new Date('2026-11-06T09:30:00'));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('err', e.message));
    for (const [name, st, route, open] of shots) {
      const d = state(st).data ? state(st).data(harnessPerson()) : harnessPerson();
      d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
      // The finish card: a kept letter below what the logs earn, so this check finds a rise.
      if (route === 'finish') d.settings.ranks = { strength: { letter: 'D', on: '2026-09-01' }, stamina: { letter: 'C', on: '2026-10-01' }, mobility: { letter: 'C', on: '2026-10-01' } };
      await page.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('whats_new_seen', '9.9.9'); }, ['fitness-os-data-v1', JSON.stringify(d)]);
      if (route === 'finish') {
        const id = d.workouts.filter((w) => w.finished_at && w.workout_type === 'gym').sort((a, b) => (a.log_date < b.log_date ? 1 : -1))[0].id;
        await page.goto(`http://localhost:${port}/#/`);
        await page.evaluate((wid) => { history.replaceState({ usr: { finished: true }, key: 'shot', idx: 0 }, '', `#/history/${wid}`); }, id);
        await page.reload();
        await page.waitForTimeout(2000);
      } else {
        await page.goto(`http://localhost:${port}/#${route}`);
        await page.reload();
        await page.waitForTimeout(1200);
      }
      await page.addStyleTag({ content: HIDE });
      if (open) { await page.locator(open).click(); await page.waitForTimeout(600); }
      await page.screenshot({ path: `${out}/${name}-${width}-${theme}.png` });
      if (open) {
        // The rest of the sheet, scrolled.
        const body = page.locator('.sheet-body').first();
        await body.evaluate((el) => { el.scrollTop = el.scrollHeight; });
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${out}/${name}-scrolled-${width}-${theme}.png` });
      }
    }
    await ctx.close();
  }
}
await browser.close();
