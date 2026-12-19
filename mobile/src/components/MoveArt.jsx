// One of our own move drawings (lib/moveArt.js), one pose. Inline SVG, so it
// works offline and follows the palette and theme: the figure is
// currentColor, props --accent-stroke, motion hints --accent-fill.
import { artPoses } from '../lib/moveArt.js';

const LIMB = { fill: 'none', stroke: 'currentColor', strokeWidth: 9, strokeLinecap: 'round', strokeLinejoin: 'round' };
const PROP = { fill: 'none', stroke: 'var(--accent-stroke)', strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' };
const MOVE = { fill: 'none', stroke: 'var(--accent-fill)', strokeWidth: 4, strokeLinecap: 'round', strokeDasharray: '2 9' };

/** `still` leaves out motion hints (thumbs: at 56 px they read as stray marks).
 * @param {{ art: string, pose?: number, className?: string, still?: boolean }} props */
export default function MoveArt({ art, pose = 0, className = 'move-art', still = false }) {
  const poses = artPoses(art);
  const p = poses?.[pose] || poses?.[0];
  if (!p) return null;
  return (
    <svg className={className} viewBox="0 0 160 120" aria-hidden="true" focusable="false">
      {(p.prop || []).map((d) => <path key={d} d={d} {...PROP} />)}
      {(p.rings || []).filter((r) => !still || r[3] !== 'move').map(([cx, cy, r, kind]) => <circle key={`${cx}-${cy}-${r}`} cx={cx} cy={cy} r={r} {...(kind === 'move' ? MOVE : PROP)} />)}
      {(still ? [] : p.move || []).map((d) => <path key={d} d={d} {...MOVE} />)}
      <g {...LIMB}>{(p.ink || []).map((d) => <path key={d} d={d} />)}</g>
      {p.head ? <circle cx={p.head[0]} cy={p.head[1]} r="10" fill="currentColor" /> : null}
    </svg>
  );
}
