// The largest texts over a film after a game, as the letters of the logo: leaned, cast, with sides under them. Only in the new look, its font is `head` of draw.js
//   cast(g, text, x, y, { size, align, hot, raw })   y is their middle, size = times the font, hot = red instead of bone, raw = it is not to be translated
import { tr } from '../lang/index.js';
import { fonts, write } from './draw.js';

const BONE = ['#e6e4d8', '#474d40', '#1f241c'], HOT = ['#e5523f', '#6d1f15', '#250704'];

export function cast(g, text, x, y, { size = 1, align = 0.5, hot = false, raw = false } = {}) {
  const [face, side, edge] = hot ? HOT : BONE, step = fonts.head.size * 0.0105, said = (raw ? String(text) : tr(text)).toUpperCase();
  const put = (n, color, shadow = false) => write(g, said, n * step, n * step * 0.6, { font: 'head', align, color, shadow, raw: true });
  g.save(); g.translate(x, y); g.scale(size, size);
  put(6, edge, true);
  for (let n = 5; n > 0; n--) put(n, side);
  put(0, face);
  g.restore();
}
