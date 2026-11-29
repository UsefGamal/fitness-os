// Screenshots for the stretch cool-down (STR-1): node e2e/shot-cooldown.mjs <out dir>
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const out = process.argv[2];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const legs = (d) => {
  const pick = ['Back Squat', 'Romanian Deadlift', 'Leg Curl', 'Standing Calf Raise'].map((n) => d.exercises.find((e) => e.name === n)).filter(Boolean);
  const sets = pick.flatMap((x, i) => [1, 2, 3].map((n) => ({ id: 80000 + i * 3 + n, exercise_id: x.id, set_number: n, reps: 8, weight_kg: 60, rpe: 8 })));
  return { id: 8001, log_date: '2026-11-05', workout_type: 'gym', duration_min: 55, notes: 'Lower', session_rpe: 7, is_deload: false, pain_note: null, result: null, session_key: null, started_at: null, finished_at: Date.parse('2026-11-05T08:00:00Z'), checklist_items: [], sets };
};
const shots = [
  { name: '1-history-360-dark', w: 360, theme: 'dark', route: '/history/8001' },
  { name: '2-history-360-light', w: 360, theme: 'light', route: '/history/8001' },
  { name: '3-history-412-dark', w: 412, theme: 'dark', route: '/history/8001' },
  { name: '4-follow-360-dark', w: 360, theme: 'dark', route: '/follow?src=stretch:8001' },
  { name: '5-follow-412-light', w: 412, theme: 'light', route: '/follow?src=stretch:8001' },
  { name: '6-follow-running-360-dark', w: 360, theme: 'dark', route: '/follow?src=stretch:8001', start: true },
];
for (const s of shots) {
  const ctx = await browser.newContext({ viewport: { width: s.w, height: 800 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', colorScheme: s.theme });
  await ctx.clock.setFixedTime(new Date('2026-11-06T07:30:00'));
  const d = harnessPerson();
  d.safety = SCREENED;
  d.settings = { ...d.settings, theme: s.theme, tour: { done_on: '2026-11-01' } };
  d.workouts = [...d.workouts, legs(d)];
  await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('err', e.message));
  await page.goto(`http://localhost:4173/#${s.route}`);
  await page.waitForTimeout(1200);
  await page.addStyleTag({ content: ':root{--sat:32px!important;--sab:48px!important} .fanfare,.popup-dim,.toast{display:none!important}' });
  if (s.start) { await page.getByRole('button', { name: /^Start/ }).click(); await ctx.clock.runFor(4000); await page.waitForTimeout(400); }
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/${s.name}.png` });
  await ctx.close();
}
await browser.close();
