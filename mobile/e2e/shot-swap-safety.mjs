// Screenshots for swap safety (audit C-F1-F3, Q187; not part of CI): Build
// a session, the Workout swap sheet, Plan > Edit and My routine's swap with
// limits on, and Intervals with the doctor note and gentle rounds.
//   node e2e/shot-swap-safety.mjs <out dir> [port]   (with vite preview running
//   and the exercise catalogue in dist/exercise-db)
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import en from '../src/i18n/en.js';
import { SCREENED } from './bigFixture.mjs';
import { harnessPerson } from './harnessPerson.mjs';
import { addExercise, createSession } from '../src/lib/myRoutine.js';
import { startRoutine } from '../src/lib/routines.js';

const out = process.argv[2];
const port = process.argv[3] || '4179';
const CONTENT = JSON.parse(readFileSync(new URL('../src/content.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || '/opt/pw-browsers/chromium' });
const limits = (extra) => (d) => ({ ...d, safety: { ...SCREENED, ...extra, gates: { ...SCREENED.gates, ...(extra.gates || {}) } } });
const heart = { gates: { needs_clearance: true, beginner_only: true } };
const training = (d, t) => ({ ...d, settings: { ...d.settings, training: { ...(d.settings?.training || {}), ...t } } });
const startSession = async (p) => {
  if (!(await p.getByRole('button', { name: /^Start / }).count())) await p.locator('[data-tour="start-pick"]').locator('a, button').first().click();
  await p.waitForTimeout(500);
};
const SHOTS = [
  ['1-build-bodyweight-nojumps', '/workout', (d) => training(limits({ low_impact: true })(startRoutine(d, CONTENT, 'starter-3', '2026-11-04')), { equipment: [], level: 'beginner' }), async (p) => {
    await startSession(p);
    await p.waitForTimeout(800);
  }],
  ['2-swap-sheet-knee-nojumps', '/workout', (d) => limits({ low_impact: true, injury_areas: ['knee'] })(startRoutine(d, CONTENT, 'padel-2', '2026-11-04')), async (p) => {
    await startSession(p);
    const start = p.getByRole('button', { name: /^Start / }).first();
    if (await start.count()) await start.click();
    await p.waitForTimeout(800);
    await p.locator('.tbtn[aria-haspopup="dialog"]').first().click();
    await p.getByRole('button', { name: en['workout.swap'], exact: true }).click();
    await p.waitForTimeout(600);
  }],
  ['3-plan-edit-shoulder', '/plan', (d) => limits({ injury_areas: ['shoulder'] })(d), async (p) => {
    await p.getByRole('button', { name: en['plan.edit'], exact: true }).first().click();
    await p.waitForTimeout(500);
  }],
  ['4-myroutine-swap-shoulder', '/plan/mine/my_1', (d) => {
    const made = createSession(limits({ injury_areas: ['shoulder'] })(d), 'Chest day').data;
    return addExercise(addExercise(made, 'my_1', { name: 'Bench Press', group: 'Chest', equipment: 'barbell' }), 'my_1', { name: 'Push-up', group: 'Chest', equipment: 'bodyweight' });
  }, async (p) => {
    await p.getByRole('button', { name: /^Swap .* for a similar exercise$/ }).first().click();
    await p.waitForTimeout(600);
  }],
  // Every close match is a jump: the sheet says nothing fits the limits.
  ['2b-swap-sheet-nothing-fits', '/workout', (d) => limits({ low_impact: true })(startRoutine(d, CONTENT, 'circuit-20', '2026-11-04')), async (p) => {
    if (!(await p.getByRole('button', { name: /^Start / }).count())) await p.locator('[data-tour="start-pick"]').locator('a, button').first().click();
    await p.getByRole('button', { name: /^Start / }).first().click();
    await p.locator('.ex-card.collapsed', { hasText: 'Mountain Climbers' }).first().click();
    await p.locator('.tbtn[aria-haspopup="dialog"]').first().click();
    await p.getByRole('button', { name: en['workout.swap'], exact: true }).click();
    await p.waitForTimeout(800);
  }],
  // The native "Swap for" picker, opened out as a list so it can be seen.
  ['3b-plan-swap-picker-shoulder', '/plan', (d) => limits({ injury_areas: ['shoulder'] })(d), async (p) => {
    await p.getByRole('button', { name: en['plan.edit'], exact: true }).first().click();
    await p.waitForTimeout(800);
    const sel = p.locator('.ex-card', { hasText: 'DB Chest Press' }).locator('select').first();
    await sel.evaluate((el) => { el.setAttribute('size', '12'); el.style.height = 'auto'; });
    await sel.scrollIntoViewIfNeeded();
    await p.evaluate(() => window.scrollBy(0, 120));
  }],
  ['5-intervals-doctor-note', '/intervals', limits(heart), async (p) => {
    await p.getByRole('button', { name: en['intervals.clearanceDone'] }).scrollIntoViewIfNeeded();
  }],
  ['6-intervals-gentle', '/intervals', limits({ ...heart, clearance_seen: true }), null],
  ['7-intervals-gentle-moves', '/intervals', limits({ ...heart, clearance_seen: true }), async (p) => {
    await p.getByText(en['intervals.moves']).first().scrollIntoViewIfNeeded();
    await p.evaluate(() => window.scrollBy(0, 200));
  }],
  // Work typed as 60: the Adjust card says it runs as 30 and why.
  ['8-intervals-gentle-adjust', '/intervals', limits({ ...heart, clearance_seen: true }), async (p) => {
    const work = p.getByLabel(/^Work/).first();
    await work.fill('60');
    await work.blur();
    await p.getByText(/^Runs as/).scrollIntoViewIfNeeded();
    await p.evaluate(() => window.scrollBy(0, 150));
  }],
];

for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    for (const [name, route, data, act] of SHOTS.filter(([n]) => !process.env.ONLY || n.startsWith(process.env.ONLY))) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 3, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
      await ctx.clock.setFixedTime(new Date('2026-11-06T07:00:00Z'));
      const d = data(harnessPerson());
      d.settings = { ...d.settings, theme };
      await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
      await ctx.addInitScript(() => {
        const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.popup-dim,.intro,.toast{display:none!important}'
          // The phone's status and nav bars, painted so text under them shows.
          + 'html::before,html::after{content:"";position:fixed;left:0;right:0;z-index:2147483647;pointer-events:none;background:rgba(200,0,80,.45)}html::before{top:0;height:32px}html::after{bottom:0;height:48px}'; document.head.append(s); };
        if (document.head) put(); else document.addEventListener('DOMContentLoaded', put);
      });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log('err', e.message));
      await page.goto(`http://localhost:${port}/#${route}`);
      await page.waitForTimeout(900);
      for (let i = 0; i < 3 && await page.getByRole('dialog').count(); i += 1) {
        const close = page.getByRole('dialog').getByRole('button', { name: /^(Done|Close|Got it|Later)$/ }).last();
        if (!(await close.count())) break;
        await close.click({ force: true });
        await page.waitForTimeout(500);
      }
      try {
        if (act) await act(page);
      } catch (e) {
        console.log(name, width, theme, 'act failed:', e.message.split('\n')[0]);
      }
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}/${name}-${width}-${theme}.png` });
      await ctx.close();
    }
  }
}
await browser.close();
