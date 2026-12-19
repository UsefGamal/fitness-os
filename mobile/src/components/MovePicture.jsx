// A move's picture (lib/movePicture.js): a photo, a RepDB drawing or one of
// our drawings. With two poses the big picture swaps start and end every
// 1.5 s so the movement shows (CSS only; still under Reduce motion).
import MoveArt from './MoveArt.jsx';

/** @param {{ picture: any, size?: 'big' | 'thumb' }} props */
export default function MovePicture({ picture, size = 'big' }) {
  const thumb = size === 'thumb';
  // A thumb keeps its place with no picture (or before the photos load), so rows line up.
  if (!picture) return thumb ? <div className="move-pic thumb" aria-hidden="true" /> : null;
  const cls = `move-pic ${thumb ? 'thumb' : 'big'} ${picture.kind}`;
  if (picture.kind === 'art') {
    return (
      <div className={cls} aria-hidden="true">
        <MoveArt art={picture.art} pose={0} still={thumb} />
        {thumb ? null : <MoveArt art={picture.art} pose={1} className="move-art pose-end" />}
      </div>
    );
  }
  const srcs = thumb ? [picture.thumb || picture.srcs[0]] : picture.srcs;
  return (
    <div className={cls} aria-hidden="true">
      {srcs.map((src, i) => (
        <img key={src} src={src} alt="" className={i === 1 ? 'pose-end' : undefined} loading={thumb ? 'lazy' : undefined} onError={(e) => { e.currentTarget.hidden = true; }} />
      ))}
    </div>
  );
}
