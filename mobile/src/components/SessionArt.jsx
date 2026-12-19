// Home's "Or do something else" cards (Dec 2026): one drawn scene per
// session, bundled as inline SVG so it works offline and follows the palette
// and theme. The figure is currentColor; props use the card's --m1 / --m2.
const LIMB = { fill: 'none', stroke: 'currentColor', strokeWidth: 9, strokeLinecap: 'round', strokeLinejoin: 'round' };
const MAT = <rect x="12" y="103" width="140" height="7" rx="3.5" fill="var(--m1)" />;

const SCENES = {
  // Bodyweight: a push-up on a mat.
  home: (
    <>
      {MAT}
      <path d="M120 24a22 22 0 0 1 22-2" fill="none" stroke="var(--m2)" strokeWidth="4" strokeLinecap="round" opacity=".9" />
      <path d="M116 14a34 34 0 0 1 34-4" fill="none" stroke="var(--m2)" strokeWidth="4" strokeLinecap="round" opacity=".5" />
      <g {...LIMB}><path d="M28 97 74 82 112 68" /><path d="M112 68 114 98" /><path d="M28 97 22 99" /></g>
      <circle cx="128" cy="60" r="10" fill="currentColor" />
    </>
  ),
  // Stretching and mobility: a standing side stretch, breathing rings.
  recovery: (
    <>
      <circle cx="122" cy="34" r="24" fill="none" stroke="var(--m2)" strokeWidth="4" opacity=".45" />
      <circle cx="122" cy="34" r="13" fill="none" stroke="var(--m2)" strokeWidth="4" opacity=".8" />
      {MAT}
      <g {...LIMB}><path d="M62 98 76 72 94 98" /><path d="M76 72 72 44" /><path d="M74 46C70 6 104 0 118 22" /><path d="M72 48 58 60 68 70" /></g>
      <circle cx="64" cy="30" r="10" fill="currentColor" />
    </>
  ),
  // Running, with speed lines.
  cardio: (
    <>
      <g stroke="var(--m1)" strokeWidth="5" strokeLinecap="round"><path d="M12 44h28" /><path d="M20 60h26" /><path d="M8 76h26" /></g>
      <path d="M16 108h134" stroke="var(--m2)" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 12" />
      <g {...LIMB}><path d="M90 38 80 70" /><path d="M90 42 106 56 120 48" /><path d="M88 42 72 52 62 64" /><path d="M80 70 104 82 100 104" /><path d="M80 70 68 92 48 94" /></g>
      <circle cx="96" cy="22" r="10" fill="currentColor" />
    </>
  ),
  // Padel: a forehand on court, racket and ball.
  padel: (
    <>
      <path d="M6 108h148M30 108 52 70h98" fill="none" stroke="var(--m2)" strokeWidth="3" opacity=".55" />
      <g {...LIMB}><path d="M66 40 62 72" /><path d="M68 44 88 52 104 42" /><path d="M66 44 50 52 40 44" /><path d="M62 72 80 88 84 106" /><path d="M62 72 52 92 38 104" /></g>
      <circle cx="70" cy="24" r="10" fill="currentColor" />
      <path d="M104 42 114 32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
      <g transform="rotate(35 126 20)">
        <rect x="113" y="3" width="26" height="32" rx="13" fill="var(--m1)" />
        <g fill="var(--deck-base)"><circle cx="121" cy="13" r="2" /><circle cx="131" cy="13" r="2" /><circle cx="126" cy="20" r="2" /><circle cx="121" cy="27" r="2" /><circle cx="131" cy="27" r="2" /></g>
      </g>
      <circle cx="148" cy="52" r="6" fill="var(--m2)" />
    </>
  ),
  // Yoga: warrior II on a mat, a calm ring behind.
  yoga: (
    <>
      <circle cx="126" cy="26" r="16" fill="none" stroke="var(--m2)" strokeWidth="4" opacity=".7" />
      {MAT}
      <g {...LIMB}><path d="M80 70 52 80 44 100" /><path d="M80 70 118 100" /><path d="M80 70 80 42" /><path d="M38 44h84" /></g>
      <circle cx="80" cy="26" r="10" fill="currentColor" />
    </>
  ),
  // Shadow boxing: a jab with gloves and snap lines.
  boxing: (
    <>
      <g stroke="var(--m2)" strokeWidth="4" strokeLinecap="round" opacity=".8"><path d="M132 30l14-8" /><path d="M136 42h16" /><path d="M132 54l14 8" /></g>
      <path d="M16 108h134" stroke="var(--m1)" strokeWidth="4" strokeLinecap="round" opacity=".6" />
      <g {...LIMB}><path d="M78 42 72 72" /><path d="M72 72 58 104" /><path d="M72 72 94 104" /><path d="M78 46 100 46 112 40" /><path d="M76 48 86 60 92 52" /></g>
      <circle cx="120" cy="40" r="9" fill="var(--m1)" />
      <circle cx="94" cy="48" r="8" fill="var(--m1)" />
      <circle cx="82" cy="26" r="10" fill="currentColor" />
    </>
  ),
  // Core: a forearm plank, a dotted line along the back.
  core: (
    <>
      {MAT}
      <path d="M40 60h60" stroke="var(--m2)" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 12" />
      <g {...LIMB}><path d="M24 96 108 78" /><path d="M110 80 112 98 132 98" /></g>
      <circle cx="124" cy="68" r="10" fill="currentColor" />
    </>
  ),
  // Jump rope: mid-hop, the rope under the feet.
  rope: (
    <>
      <path d="M58 72C36 134 124 134 102 72" fill="none" stroke="var(--m1)" strokeWidth="4" />
      <path d="M30 112h100" stroke="var(--m2)" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 12" />
      <g {...LIMB}><path d="M80 40 80 70" /><path d="M80 70 72 94" /><path d="M80 70 88 94" /><path d="M80 46 64 60 58 72" /><path d="M80 46 96 60 102 72" /></g>
      <circle cx="80" cy="24" r="10" fill="currentColor" />
    </>
  ),
  // Sweat: a star jump with effort marks.
  sweat: (
    <>
      <g stroke="var(--m2)" strokeWidth="4" strokeLinecap="round" opacity=".8"><path d="M40 20l8 8" /><path d="M120 20l-8 8" /></g>
      {MAT}
      <g {...LIMB}><path d="M80 44 80 72" /><path d="M80 72 56 98" /><path d="M80 72 104 98" /><path d="M80 48 56 24" /><path d="M80 48 104 24" /></g>
      <circle cx="80" cy="30" r="10" fill="currentColor" />
    </>
  ),
  // Wake-up: a reach to the sky with the sun coming up.
  wake: (
    <>
      <circle cx="124" cy="78" r="20" fill="var(--m1)" opacity=".7" />
      <path d="M12 98h140" stroke="var(--m2)" strokeWidth="4" strokeLinecap="round" />
      {MAT}
      <g {...LIMB}><path d="M76 44 76 74" /><path d="M76 74 66 100" /><path d="M76 74 86 100" /><path d="M76 48 64 14" /><path d="M76 48 88 14" /></g>
      <circle cx="76" cy="30" r="10" fill="currentColor" />
    </>
  ),
  // Another sport: a kick at a ball.
  sport: (
    <>
      <path d="M10 108h140" stroke="var(--m2)" strokeWidth="3" opacity=".6" />
      <circle cx="122" cy="84" r="11" fill="none" stroke="var(--m1)" strokeWidth="5" />
      <g {...LIMB}><path d="M76 40 70 72" /><path d="M70 72 66 104" /><path d="M70 72 92 84 108 80" /><path d="M76 44 58 56" /><path d="M76 44 94 38" /></g>
      <circle cx="80" cy="24" r="10" fill="currentColor" />
    </>
  ),
};

/** The drawn scene for a session key, or nothing for one without art. */
export default function SessionArt({ type }) {
  const scene = SCENES[type];
  if (!scene) return null;
  return <svg className="deck-art" viewBox="0 0 160 120" aria-hidden="true" focusable="false">{scene}</svg>;
}
