// Challenges screenshots: list, Start sheet, a running challenge, its finish, the Home line.
// node e2e/shot-challenges.mjs <outDir>   (with `vite preview` running; PORT env, default 4173)
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const out = process.argv[2];
const base = `http://localhost:${process.env.PORT || 4173}`;
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const days = (start) => Array.from({ length: 21 }, (_, i) => { const x = new Date(`${start}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + i); return x.toISOString().slice(0, 10); }).filter((x) => x < '2026-11-06');
const shots = [
  ['list', '/challenges', null, null],
  ['start-sheet', '/challenges', null, async (p) => { await p.locator('.list-row').first().click(); await p.waitForTimeout(600); }],
  ['running', '/challenge', '2026-11-01', null],
  ['finished', '/challenge', '2026-10-14', null],
  ['home-line', '/', '2026-11-01', null],
];
let n = 1;
for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    for (const [name, route, start, act] of shots) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
      await ctx.clock.setFixedTime(new Date('2026-11-06T07:30:00'));
      const d = harnessPerson();
      d.safety = SCREENED;
      d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' }, whats_new_seen: '9.9.9' };
      if (start) {
        d.settings.challenge = { id: 'first_thing', start };
        d.bonus_logs = [...(d.bonus_logs || []), ...days(start).filter((_, i) => i !== 2).map((log_date, i) => ({ id: 9200 + i, log_date, task_key: 'make_bed', points: 5 }))];
      }
      await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
      await ctx.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.popup-dim{display:none!important}'; document.head.appendChild(s); }); });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log('err', e.message));
      await page.goto(`${base}/#${route}`);
      await page.waitForTimeout(1300);
      const got = page.getByRole('button', { name: 'Got it' }); if (await got.count()) { await got.click(); await page.waitForTimeout(500); }
      if (act) await act(page);
      await page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-${name}-${width}-${theme}.png` });
      await ctx.close();
    }
  }
}
await browser.close();
