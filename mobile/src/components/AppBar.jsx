import { useEffect, useLayoutEffect } from 'react';
import { Link } from 'react-router';

import { barsHidden } from '../lib/barsScroll.js';
import { t } from '../lib/i18n.js';
import { reducedMotion } from '../store/motionFx.js';
import Icon from './Icon.jsx';
import LeapMark from './LeapMark.jsx';

// Each main tab's name in the top bar; Home shows the app's name.
const NAMES = { '/': 'home.wordmark', '/plan': 'tab.plan', '/workout': 'tab.start', '/meals': 'tab.meals', '/library': 'tab.library', '/stats': 'tab.stats' };

const root = () => document.documentElement;

/** Tab pages get a top bar the way the X app has one (Yusuf, 29 Nov 2026):
 * the Tafra mark at the start (tap it to go back to the top), the tab's
 * name in the middle, Settings at the end. Scrolling down slides it and
 * the tab bar away; scrolling up brings them back. The name follows a
 * sideways swipe (--swipe, set by useSwipeTabs). The page keeps its own
 * heading for screen readers. */
export default function AppBar({ pathname, on }) {
  // :root.xbar moves tab pages down under the bar (styles.css).
  useLayoutEffect(() => {
    root().classList.toggle('xbar', on);
    root().classList.remove('bars-hidden');
    return () => root().classList.remove('xbar', 'bars-hidden');
  }, [on, pathname]);

  useEffect(() => {
    if (!on) return undefined;
    let from = window.scrollY;
    let hidden = false;
    let frame = 0;
    const set = (h) => { if (h !== hidden) { hidden = h; root().classList.toggle('bars-hidden', h); } };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        set(barsHidden({ hidden, from, y }));
        from = y;
      });
    };
    // A keyboard or TalkBack moving into either bar brings both back.
    const onFocus = (e) => { if (e.target.closest?.('.appbar, .tabbar')) set(false); };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('focusin', onFocus);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('focusin', onFocus);
    };
  }, [on, pathname]);

  if (!on) return null;
  const toTop = () => window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  return (
    <header className="appbar" data-tour="appbar">
      <button type="button" className="appbar-btn" onClick={toTop} aria-label={t('appbar.top')}>
        <LeapMark size={26} className="appbar-mark" />
      </button>
      <div key={pathname} className="appbar-title" aria-hidden="true">
        {pathname === '/' ? <span className="wordmark-name">{t('home.wordmark')}<span>{t('home.wordmarkOs')}</span></span> : t(NAMES[pathname] || 'home.wordmark')}
      </div>
      <Link to="/settings" className="appbar-btn" data-tour="settings" aria-label={t('home.settings')}><Icon name="gear" /></Link>
    </header>
  );
}
