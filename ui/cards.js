// Small text of notes on the canvas, at most `wide`
import { tr } from '../lang/index.js';
import { write } from './draw.js';

const INK = '#f1efe9', SMALL = 0.74;

export function small(g, text, x, y, { color = INK, align = 0, wide = 1e3, raw = false } = {}) {   // raw = a name, not translated
  if (!raw) text = tr(text);
  g.font = '500 11.5px "Barlow Condensed"';
  const k = Math.min(SMALL, wide / Math.max(1, g.measureText(text).width));
  g.save(); g.translate(x, y); g.scale(k, k); write(g, text, 0, 0, { font: 'menu', color, align, raw: true }); g.restore();
}
