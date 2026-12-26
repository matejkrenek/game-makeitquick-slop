// The largest texts over a film after a game, as the letters of the logo: leaned, cast, with sides under them.
//   cast(g, text, x, y, { font: 'cast' or 'cast-large', align, hot, raw })   y is their middle, hot = red instead of bone, raw = it is not to be translated
import { tr } from '../lang/index.js';
import { fonts, write } from './draw.js';

const BONE = ['#e6e4d8', '#474d40', '#1f241c'], HOT = ['#e5523f', '#6d1f15', '#250704'];

export function cast(g, text, x, y, { font = 'cast', align = 0.5, hot = false, raw = false } = {}) {
  const [face, side, edge] = hot ? HOT : BONE, step = fonts[font].size * 0.0105, put = (n, color, shadow = false) => write(g, said, x + n * step, y + n * step * 0.6, { font, align, color, shadow, raw: true }), said = (raw ? String(text) : tr(text)).toUpperCase();
  put(6, edge, true);
  for (let n = 5; n > 0; n--) put(n, side);
  put(0, face);
}
