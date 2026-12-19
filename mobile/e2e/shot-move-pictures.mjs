// Screenshots for move pictures (Dec 2026; not part of CI): Follow along's
// list and playing screen with a RepDB drawing, a photo and one of our own
// drawings, the Plan's warm-up list, and the credit in Settings > About.
//   node e2e/shot-move-pictures.mjs <out dir> [port]   (with vite preview running,
//   dist/exercise-db and dist/exercise-art in place: npm run photos, then build)
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import en from '../src/i18n/en.js';
import { harnessPerson } from './harnessPerson.mjs';
import { startRoutine } from '../src/lib/routines.js';

const out = process.argv[2];
const port = process.argv[3] || '4179';
const CONTENT = JSON.parse(readFileSync(new URL('../src/content.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || '/opt/pw-browsers/chromium' });
const ulppl = (d) => startRoutine(d, CONTENT, 'ul-ppl', '2026-11-01');
const play = async (p) => { await p.getByRole('button', { name: /^Start / }).click(); await p.waitForTimeout(500); };
const nextUntil = async (p, sel) => {
  for (let i = 0; i < 10 && !(await p.locator(sel).count()); i++) { await p.getByRole('button', { name: en['aria.next'] }).click(); await p.waitForTimeout(250); }
};
const SHOTS = [
  ['1-follow-list', '/follow?src=warmup:upper', ulppl, null],
  ['2-follow-walk-drawing', '/follow?src=warmup:upper', ulppl, play],
  ['3-follow-wall-slide-own', '/follow?src=warmup:upper', ulppl, async (p) => { await play(p); await nextUntil(p, '.timer-full .move-pic.art'); }],
  ['4-follow-photo', '/follow?src=warmup:full_a', (d) => d, async (p) => { await play(p); await nextUntil(p, '.timer-full .move-pic.photo'); }],
  ['5-plan-warmup', '/plan', ulppl, async (p) => { await p.locator('details.warm-more summary').first().click(); await p.waitForTimeout(400); await p.locator('details.warm-more').first().scrollIntoViewIfNeeded(); }],
  ['6-about-credit', '/settings/about', (d) => d, async (p) => { await p.getByText(en['about.pictures']).scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, 200)); }],
];

for (const width of [360, 412]) {
  for (const theme of ['dark', 'light']) {
    for (const [name, route, data, act] of SHOTS.filter(([n]) => !process.env.ONLY || n.startsWith(process.env.ONLY))) {
      const ctx = await browser.newContext({ viewport: { width, height: Number(process.env.HEIGHT || 800) }, deviceScaleFactor: 3, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
      await ctx.clock.setFixedTime(new Date('2026-11-02T07:00:00Z'));
      const d = data(harnessPerson());
      d.settings = { ...d.settings, theme };
      await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['fitness-os-data-v1', JSON.stringify(d)]);
      await ctx.addInitScript(() => {
        const put = () => { const s = document.createElement('style'); s.textContent = ':root{--sat:32px!important;--sab:48px!important}.fanfare,.popup-dim,.intro,.toast{display:none!important}'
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
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${out}/${name}-${width}-${theme}.png` });
      await ctx.close();
    }
  }
}
await browser.close();
