// A holo card as a picture to share (Dec 2026, trendy round 2 features):
// 1080 x 1350, the card centred with a foil sweep, in the person's own
// palette (read from the CSS tokens, so Mono calm or Ocean blue carry over).
// Like weekPicture.js this file only draws; it shows only what the card shows.
import { ICON_PATHS } from '../components/Icon.jsx';

const W = 1080;
const H = 1350;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

const token = (name, fallback) => {
  const v = typeof document !== 'undefined' ? getComputedStyle(document.documentElement).getPropertyValue(name).trim() : '';
  return v || fallback;
};

const rounded = (g, x, y, w, h, r) => {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
};

/** Fit `text` in `max` px wide, starting at `size`. */
const fit = (g, text, weight, size, max) => {
  let s = size;
  do { g.font = `${weight} ${s}px ${FONT}`; s -= 4; } while (s > 24 && g.measureText(text).width > max);
};

/** Draw the card; `big` is a short text (rank letter, kg) or `icon` an icon name. Returns a PNG data: URL. */
export function drawHoloPicture({ big = '', icon = '', label = '', sub = '' }) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  const bg = token('--bg', 'black');
  const surface = token('--surface', 'black');
  const accent = token('--accent', 'white');
  const text = token('--text', 'white');
  const muted = token('--muted', 'gray');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // The card: 3:4, tilted a touch, with a foil sweep in three palette colours.
  const cw = 640;
  const ch = 853;
  g.save();
  g.translate(W / 2, H / 2 - 40);
  g.rotate(-0.04);
  rounded(g, -cw / 2, -ch / 2, cw, ch, 64);
  g.fillStyle = surface;
  g.fill();
  g.clip();
  const foil = g.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2);
  foil.addColorStop(0, 'transparent');
  foil.addColorStop(0.35, token('--nile', accent));
  foil.addColorStop(0.5, accent);
  foil.addColorStop(0.65, token('--violet', accent));
  foil.addColorStop(1, 'transparent');
  g.globalAlpha = 0.28;
  g.fillStyle = foil;
  g.fillRect(-cw / 2, -ch / 2, cw, ch);
  g.globalAlpha = 1;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (icon && ICON_PATHS[icon]) {
    g.save();
    g.translate(-120, -200);
    g.scale(10, 10);
    g.strokeStyle = accent;
    g.lineWidth = 2;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke(new Path2D(ICON_PATHS[icon]));
    g.restore();
  } else {
    g.fillStyle = accent;
    fit(g, String(big), 800, 280, cw - 80);
    g.fillText(String(big), 0, -80);
  }
  if (label) {
    g.fillStyle = text;
    fit(g, label, 700, 60, cw - 80);
    g.fillText(label, 0, 150);
  }
  if (sub) {
    g.fillStyle = muted;
    fit(g, sub, 400, 40, cw - 80);
    g.fillText(sub, 0, 230);
  }
  g.restore();

  g.textAlign = 'center';
  g.fillStyle = muted;
  g.font = `400 34px ${FONT}`;
  g.fillText('Tafra', W / 2, H - 80);
  return canvas.toDataURL('image/png');
}
