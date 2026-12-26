// Weapon assembly: how far the hands are and what they do now. Looks as the rest in ui/play.js
import { tr } from '../lang/index.js';
import { LIME as BLUE, flat, lift, measure } from './draw.js';
import { LEAN, caps, eased, put } from './play.js';

const WHITE = '#fbfaf5', FAINT = 'rgba(8,8,8,.42)', PLATE = 'rgba(8,8,8,.8)', TITLE = 14, { max, min } = Math;
const lean = (g, x, y, w, h, d) => { g.moveTo(x + d, y); g.lineTo(x + w + d, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); };
// Words in capitals on a leaning plate, x = its middle, y = its top. open = 0 to 1, it opens from the left
function title(g, text, x, y, open) {
  const d = TITLE * LEAN, w = measure(caps(text), 'hud-title') + 16, left = x - (w + d) / 2;
  g.fillStyle = PLATE; g.beginPath(); lean(g, left, y, w * open, TITLE, d); g.fill();
  g.save(); g.beginPath(); lean(g, left, y, w * open, TITLE, d); g.clip(); put(g, caps(text), left + 8 + d / 2, y + TITLE / 2 + 0.4, { font: 'hud-title', color: WHITE }); g.restore();
}

export const elements = {
  // data: chapter, steps = when each chapter begins, at and length in s
  'assembly-steps': {
    name: 'What the hands do', size: [220, 26], make: {}, props: [],
    draw(g, b, el, { memory: m, dt, data }) {
      const { chapter = '', steps = [], at = 0, length = 1, testing } = data;
      if (!steps.length) return;
      // The old name goes away before the new one comes
      if (m.name !== chapter) { m.seen = max(0, (m.seen ?? 0) - dt * 9); if (!m.seen) m.name = chapter; } else m.seen = min(1, (m.seen ?? 0) + dt * 5);
      m.gone = max(0, min(1, (m.gone ?? 0) + dt * 4 * (testing ? 1 : -1)));
      if (m.gone === 1) return;
      g.save(); g.globalAlpha *= 1 - m.gone;
      const h = 4, d = h * 0.4, gap = 1.6, room = b.w - d - gap * (steps.length - 1);
      let x = b.x;
      steps.forEach((from, i) => {
        const to = steps[i + 1] ?? length, w = room * (to - from) / (length - steps[0]), k = max(0, min(1, (at - from) / (to - from)));
        g.fillStyle = FAINT; g.beginPath(); lean(g, x, b.y, w, h, d); g.fill();
        if (k) { g.fillStyle = k < 1 ? BLUE : WHITE; g.beginPath(); lean(g, x, b.y, w * k, h, d); g.fill(); }
        x += w + gap;
      });
      if (m.name && m.seen) title(g, tr(m.name), b.x + b.w / 2, b.y + 9, eased(m.seen));
      g.restore();
    }
  },
  // data.act = what the player does now, { text, way: [x, y] or null for a click, k = 0 to 1 how much of it is done, held = the button is down }
  'assembly-act': {
    name: 'What to do', size: [360, 44], make: {}, props: [],
    draw(g, b, el, { memory: m, dt, data }) {
      if (data.act) { m.act = { ...data.act }; }
      m.seen = max(0, min(1, (m.seen ?? 0) + dt * (data.act ? 9 : -7)));
      if (!m.act || !m.seen) return;
      const { text, way, k, held } = m.act, x = b.x + b.w / 2, y = b.y + 13;
      m.time = (m.time ?? 0) + dt;
      g.save(); g.globalAlpha *= m.seen;
      // A mouse with its left button, and beside it the way it goes. Until the player takes hold it shows how
      const show = m.time * 0.8 % 1, go = way && !held ? 7 * min(1, show * 1.6) - 3.5 : 0, on = held || (way ? show > 0.1 : show < 0.3);
      const mx = x - (way ? 9 : 0) + (way ? way[0] * go : 0), my = y + (way ? way[1] * go : 0);
      lift(g);
      g.fillStyle = on ? BLUE : WHITE; g.beginPath(); g.roundRect(mx - 6, my - 9, 5.5, 7.5, [5.5, 0, 0, 0]); g.fill();
      g.fillStyle = WHITE; g.beginPath(); g.roundRect(mx + 0.5, my - 9, 5.5, 7.5, [0, 5.5, 0, 0]); g.roundRect(mx - 6, my - 0.5, 12, 9.5, [0, 0, 6, 6]); g.fill();
      if (way) {
        const [i, j] = way, L = 11, cx = x + 11, ax = cx - i * L, ay = y - j * L, ex = cx + i * L, ey = y + j * L;
        const arrow = color => { g.strokeStyle = color; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ex, ey); g.moveTo(ex - i * 5 - j * 5, ey - j * 5 - i * 5); g.lineTo(ex, ey); g.lineTo(ex - i * 5 + j * 5, ey - j * 5 + i * 5); g.stroke(); };
        g.lineWidth = 2.4; arrow(WHITE); flat(g);
        // What is done of the way is blue
        if (k > 0) { const s = 4, u = -s, v = (2 * L + s * 2) * k - s; g.beginPath(); g.moveTo(ax + i * u - j * 9, ay + j * u + i * 9); g.lineTo(ax + i * v - j * 9, ay + j * v + i * 9); g.lineTo(ax + i * v + j * 9, ay + j * v - i * 9); g.lineTo(ax + i * u + j * 9, ay + j * u - i * 9); g.closePath(); g.clip(); arrow(BLUE); }
      }
      g.restore();
      g.save(); g.globalAlpha *= m.seen; title(g, text, x, b.y + b.h - TITLE, 1); g.restore();
    }
  }
};
