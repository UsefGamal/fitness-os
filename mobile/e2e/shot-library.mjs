// Screenshots for the Library filters change (not part of CI).
// node e2e/shot-library.mjs <outdir> <prefix>
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import { SCREENED } from './bigFixture.mjs';
const [out, prefix = ''] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
function person(theme) {
  const d = harnessPerson();
  d.safety = SCREENED;
  d.settings = { ...d.settings, theme, tour: { done_on: '2026-11-01' } };
  const id = Math.max(...d.exercises.map((e) => e.id)) + 1;
  d.exercises.push({ id, name: 'Cable Y raise', muscle_group: 'Shoulders', equipment: null, custom: true });
  return d;
}
const CSS = '.fanfare,.intro,.toast,.tour,.popup-dim{display:none!important} body::before{height:32px!important} :root{--sat:32px;--sab:48px}';
for (const theme of ['dark', 'light']) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 3, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
  await ctx.clock.setFixedTime(new Date('2026-11-06T09:30:00'));
  await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('whats_new_seen', '9.9.9'); }, ['fitness-os-data-v1', JSON.stringify(person(theme))]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('err', e.message));
  const shot = async (name) => { await page.addStyleTag({ content: CSS }); await page.waitForTimeout(400); await page.screenshot({ path: `${out}/${prefix}${name}-${theme}.png` }); };
  await page.goto('http://localhost:4173/#/library');
  await page.waitForTimeout(1500);
  await shot('1-library');
  await page.getByRole('button', { name: 'Shoulders', exact: true }).first().click();
  await page.waitForTimeout(800);
  await shot('2-shoulders');
  if (prefix === 'after-') {
    await page.getByText(/exercises with photos/).first().evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 400));
    await shot('3-shoulders-scrolled');
    await page.locator('form').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await shot('4-add-form');
  }
  await ctx.close();
}
await browser.close();
