// Brass over the game: its icon and how much this game brought. The page of crates is menu/crates.js
import { write } from './draw.js';

const { max, min } = Math;

// An empty case, the money of the game. x, y = its left end and its middle, h = how high it stands. Returns how wide it is
function brassIcon(g, x, y, h = 9) {
  const w = h * 0.42, f = g.createLinearGradient(x, 0, x + w, 0);
  for (const [at, c] of [[0, '#8a6420'], [0.3, '#ffe39a'], [0.55, '#d9a53c'], [1, '#76531a']]) f.addColorStop(at, c);
  g.fillStyle = f;
  g.fillRect(x + w * 0.06, y - h / 2, w * 0.88, h * 0.8); g.fillRect(x, y + h * 0.38, w, h * 0.12);
  g.fillStyle = '#3a270c'; g.fillRect(x + w * 0.06, y - h / 2, w * 0.88, h * 0.09); g.fillRect(x + w * 0.1, y + h * 0.3, w * 0.8, h * 0.08);
  return w;
}

export const elements = {
  // Brass over the running game: how much this game brought and what was added a moment ago. data.earned
  'hud-brass': {
    name: 'Brass of this game', size: [90, 14], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      if (data.earned > (m.last ?? data.earned)) { m.more = (m.time > 0 ? m.more : 0) + data.earned - m.last; m.time = 2.4; }
      m.last = data.earned; m.time = max(0, (m.time ?? 0) - dt);
      if (!data.earned) return;
      const k = min(1, m.time / 0.4), y = b.y + b.h / 2, text = String(data.earned);
      brassIcon(g, b.x + 0.5, y, 8.5 + k * 1.5);
      write(g, text, b.x + 9, y, { font: 'text' });
      if (k) { g.globalAlpha *= k; write(g, `+${m.more}`, b.x + 14 + text.length * 5, y, { font: 'text', color: '#ffd46e' }); }
    }
  }
};
