// Screenshots for Send backup (Q175), not part of CI. The phone-only
// states (Saved to Documents, sent, could not send) need Android, so this
// fakes it: window.androidBridge makes Capacitor say "android", and a
// stand-in nativePromise answers every plugin call. Share.share answers as
// window.__share says: 'picked' (a named app), 'failed' (an error).
//   npx vite preview --port 4313 &   node e2e/shot-send-backup.mjs <out dir> 4313
import { chromium } from 'playwright';
import { harnessPerson } from './harnessPerson.mjs';
import en from '../src/i18n/en.js';

const [out, port] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || '/opt/pw-browsers/chromium' });

function fakeAndroid(share) {
  window.androidBridge = { postMessage() {} };
  const methods = { find: (pred) => ['addListener', 'removeAllListeners'].some((n) => pred({ name: n })) ? { name: 'cb', rtype: 'callback' } : { name: 'm', rtype: 'promise' } };
  const headers = [];
  headers.find = () => ({ name: 'x', methods });
  let n = 0;
  window.Capacitor = {
    PluginHeaders: headers,
    nativeCallback: () => String((n += 1)),
    nativePromise: async (plugin, method, opts = {}) => {
      if (plugin === 'Share' && method === 'share') {
        if (share === 'failed') throw new Error("Can't share while sharing is in progress");
        return { activityType: 'com.google.android.gm/.ComposeActivityGmailExternal' };
      }
      if (plugin === 'Filesystem' && method === 'writeFile') return { uri: `file:///storage/emulated/0/${opts.path}` };
      if (plugin === 'Filesystem' && method === 'readdir') return { files: [] };
      if (plugin === 'Filesystem' && (method === 'readFile' || method === 'stat')) throw new Error('File does not exist');
      if (plugin === 'Preferences' && method === 'get') return { value: null };
      if (method === 'checkPermissions' || method === 'requestPermissions') return { display: 'granted', receive: 'granted', publicStorage: 'granted' };
      return {};
    },
  };
}

// Coloured stand-ins for the status bar (32px) and nav bar (48px), so text
// that lands under them shows.
const BARS = `:root{--sat:32px!important;--sab:48px!important}.fanfare,.popup-dim,.tour{display:none!important}
body::before,body::after{content:"";position:fixed;inset-inline:0;z-index:99999;pointer-events:none;background:rgba(220,40,140,.45)}
body::before{top:0;height:32px}body::after{bottom:0;height:48px}`;

const SHOTS = [
  { name: '1-backups-row', route: '/settings/data', act: (p) => p.getByRole('button', { name: new RegExp(`^${en['send.title']}`) }).scrollIntoViewIfNeeded().then(() => p.mouse.wheel(0, 120)) },
  { name: '2-offer-saved-documents', native: true, route: '/settings/data', act: async (p) => { await p.getByRole('button', { name: /^Export backup/ }).click(); await p.getByText(en['send.offerSaved'], { exact: false }).waitFor(); } },
  { name: '3-send-sent', native: true, share: 'picked', route: '/settings/data', act: async (p) => { await p.getByRole('button', { name: new RegExp(`^${en['send.title']}`) }).click(); await p.getByText(en['send.done']).waitFor(); } },
  { name: '4-send-failed', native: true, share: 'failed', route: '/settings/data', act: async (p) => { await p.getByRole('button', { name: new RegExp(`^${en['send.title']}`) }).click(); await p.getByText(en['send.failed']).waitFor(); } },
  { name: '5-help-lost', route: '/settings/help', act: async (p) => { await p.getByText(en['help.lost.q']).click(); await p.getByText(en['help.lost.a']).waitFor(); await p.getByText(en['help.lost.q']).scrollIntoViewIfNeeded(); } },
  { name: '6-delete-sheet-exported', native: true, route: '/settings/privacy', act: async (p) => { await p.getByRole('button', { name: new RegExp(`^${en['wipe.title']}`) }).click(); await p.getByRole('button', { name: en['wipe.export'] }).click(); await p.getByText(en['send.offerSaved']).waitFor(); } },
];

for (const s of SHOTS) {
  for (const width of [360, 412]) {
    for (const theme of ['dark', 'light']) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', colorScheme: theme });
      await ctx.clock.setFixedTime(new Date('2026-11-06T07:00:00Z'));
      const d = harnessPerson();
      d.settings = { ...d.settings, theme, perms_asked: true, tour: { done_on: '2026-11-01' } };
      if (s.native) await ctx.addInitScript(fakeAndroid, s.share || 'picked');
      await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); localStorage.setItem('whats_new_seen', '9.9.9'); }, ['fitness-os-data-v1', JSON.stringify(d)]);
      await ctx.addInitScript((css) => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }); }, BARS);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log(s.name, 'err', e.message));
      await page.goto(`http://localhost:${port}/#${s.route}`);
      await page.waitForTimeout(900);
      await s.act(page);
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${out}/${s.name}-${width}-${theme}.png` });
      await ctx.close();
    }
  }
}
await browser.close();
