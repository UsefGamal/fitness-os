// Screenshots for the plan-ready screen (not part of CI): two very different
// people, plus a skipped safety check, walked through real setup.
//   node e2e/shot-plan-ready.mjs <out dir>   (with vite preview on 4179)
import { chromium } from 'playwright';
import en from '../src/i18n/en.js';
import { harnessPerson } from './harnessPerson.mjs';

const out = process.argv[2];
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || '/opt/pw-browsers/chromium' });
const PEOPLE = [
  // 60 kg woman, 165 cm, lose to 55 kg, at home, new, picks 2 days.
  ['1-woman-60-lose', { sex: 'female', height: 165, weight: 60, goal: 'lose', goalKg: 55, where: 'home', exp: 'new', days: -1, job: 'desk' }],
  // 110 kg man, 185 cm, gain, gym, has trained, 4 days, physical job.
  ['2-man-110-gain', { sex: 'male', height: 185, weight: 110, goal: 'gain', where: 'gym', exp: 'some', days: 1, job: 'manual' }],
  // Safety check skipped: kcal stays hidden.
  ['3-check-skipped', { sex: 'male', height: 178, weight: 80, goal: 'maintain', where: 'gym', exp: 'new', days: 0, job: 'desk', noCheck: true }],
];
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const btn = (p, name) => p.getByRole('button', { name, exact: typeof name === 'string' });

async function walk(p, o) {
  const card = async (name) => { await p.getByRole('button', { name }).first().click(); await p.waitForTimeout(400); };
  await btn(p, en['setup.start']).click();
  await card(new RegExp(`^${en[`setup.${o.sex}`]}`));
  await btn(p, en['setup.next']).click();
  await p.getByLabel(en['setup.height'], { exact: true }).fill(String(o.height));
  await p.getByLabel(en['setup.weight'], { exact: true }).fill(String(o.weight));
  await btn(p, en['setup.next']).click();
  await p.waitForTimeout(400);
  if (o.noCheck) await btn(p, en['story.skipSafety']).click();
  else {
    for (const no of await p.locator('.safety-q').getByRole('button', { name: en['safety.no'], exact: true }).all()) await no.click();
    await btn(p, en['setup.next']).click();
  }
  await p.waitForTimeout(400);
  await card(new RegExp(`^${esc(en[`setup.goal.${o.goal}`])}`));
  if (o.goalKg) {
    await p.getByLabel(en['setup.goalWeight'], { exact: true }).fill(String(o.goalKg));
    await btn(p, en['setup.next']).click();
    await p.waitForTimeout(400);
    await btn(p, en['setup.next']).click(); // the goal line
    await p.waitForTimeout(400);
  }
  await card(new RegExp(`^${en[`setup.${o.where}`]}`));
  await card(new RegExp(`^${en[o.exp === 'new' ? 'setup.expNew' : 'setup.expSome']}`));
  const step = en[o.days < 0 ? 'aria.less' : 'aria.more'].replace('{label}', en['setup.days']);
  for (let i = 0; i < Math.abs(o.days); i += 1) await btn(p, step).click();
  await btn(p, en['setup.next']).click();
  await card(new RegExp(`^${en[`job.${o.job}`]}`));
  if (await btn(p, en['ftest.offerLater']).count()) await btn(p, en['ftest.offerLater']).click();
  await btn(p, en['story.hold']).waitFor();
  await p.waitForTimeout(500);
}

for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    for (const [name, o] of PEOPLE) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
      await ctx.clock.setFixedTime(new Date('2026-12-07T09:30:00'));
      const d = { ...harnessPerson(), setup: undefined, profile: undefined, goals: [], workouts: [], body_logs: [] };
      d.settings = { ...d.settings, theme, water_goal_ml: undefined };
      await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
      await ctx.addInitScript(() => {
        const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.popup-dim{display:none!important}'; document.head.append(s); };
        if (document.head) put(); else document.addEventListener('DOMContentLoaded', put);
      });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log('err', e.message));
      await page.goto('http://localhost:4179/#/');
      await page.waitForTimeout(800);
      await walk(page, o);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${out}/${name}-${width}-${theme}-top.png` });
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}/${name}-${width}-${theme}-bottom.png` });
      await ctx.close();
    }
  }
}
await browser.close();
