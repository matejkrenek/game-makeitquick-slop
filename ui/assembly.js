// Weapon assembly: the card of a weapon that can be chosen and the line of what the hands do now
import { write } from './draw.js';
import { picture } from './cards.js';
import { carried } from '../range/weapons.js';
import { NEW_MENU } from '../menu/switch.js';

const INK = '#f1efe9', FONT = NEW_MENU ? 'big' : 'menu-on', { max, min } = Math;

export const elements = {
  // of = which one of data.picks
  'assembly-weapon': {
    name: 'Weapon to take apart', size: [172, 112], make: { of: 0, action: '' }, props: [], step: () => false,
    draw(g, b, el, { state, memory: m, dt, data }) {
      const one = carried.find(w => w.id === data.picks?.[el.of]), k = m.lit = max(0, min(1, (m.lit ?? 0) + (state ? dt * 9 : -dt * 6))), under = b.y + b.h - 26;
      if (!one) return;
      g.fillStyle = `rgba(241,239,233,${0.07 + 0.08 * k})`; g.fillRect(b.x, b.y, b.w, b.h);
      g.save(); g.globalAlpha *= 0.85 + 0.15 * k; picture(g, one.id, b.x + 14 - 3 * k, b.y + 8 - 2 * k, b.w - 28 + 6 * k, b.h - 42 + 4 * k); g.restore();
      g.fillStyle = INK; g.globalAlpha = 0.25 + 0.75 * k; g.fillRect(b.x, under, b.w, 0.6 + 0.9 * k); g.globalAlpha = 1;
      write(g, one.name, b.x + 9, under + 13, { font: FONT, color: INK });
    }
  },
  // data: chapter, steps = when each chapter begins, at and length in s
  'assembly-steps': {
    name: 'What the hands do', size: [220, 26], make: {}, props: [],
    draw(g, b, el, { memory: m, dt, data }) {
      const { chapter = '', steps = [], at = 0, length = 1, testing } = data;
      if (!steps.length) return;
      // The old name goes away before the new one comes
      if (m.name !== chapter) { m.seen = max(0, (m.seen ?? 0) - dt * 7); if (!m.seen) m.name = chapter; } else m.seen = min(1, (m.seen ?? 0) + dt * 5);
      m.gone = max(0, min(1, (m.gone ?? 0) + (testing ? dt : -dt * 4)));
      g.save(); g.globalAlpha *= 1 - m.gone;
      const alpha = g.globalAlpha, room = b.w - 3 * (steps.length - 1);
      let x = b.x;
      steps.forEach((from, i) => {
        const to = steps[i + 1] ?? length, w = room * (to - from) / (length - steps[0]), k = max(0, min(1, (at - from) / (to - from)));
        g.fillStyle = INK; g.globalAlpha = alpha * 0.25; g.fillRect(x, b.y, w, 1.6);
        g.globalAlpha = alpha * 0.95; g.fillRect(x, b.y, w * k, 1.6);
        x += w + 3;
      });
      g.globalAlpha = alpha * m.seen;
      if (m.name) write(g, m.name, b.x + b.w / 2, b.y + 15, { font: FONT, color: INK, align: 0.5 });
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
      m.time = (m.time ?? 0) + dt; m.down = max(0, min(1, (m.down ?? 0) + (held ? dt * 12 : -dt * 8)));
      g.save(); g.globalAlpha *= m.seen;
      // A mouse with its left button, and beside it the way it goes. Until the player takes hold it shows how
      const show = m.time * 0.8 % 1, go = way ? (held ? 0 : 7 * max(0, min(1, show * 1.6)) - 3.5) : 0, on = way ? max(m.down, held ? 1 : 0.55) : show < 0.3 ? 1 : 0.2;
      const mx = x - (way ? 7 : 0) + (way ? way[0] * go : 0), my = y + (way ? way[1] * go : 0);
      g.lineWidth = 1; g.strokeStyle = INK; g.fillStyle = 'rgba(12,15,13,.65)';
      g.beginPath(); g.roundRect(mx - 6, my - 9, 12, 18, 6); g.fill();
      g.save(); g.clip(); g.fillStyle = INK; g.globalAlpha *= on; g.fillRect(mx - 6, my - 9, 6, 7); g.restore();
      g.beginPath(); g.roundRect(mx - 6, my - 9, 12, 18, 6); g.moveTo(mx - 6, my - 2); g.lineTo(mx + 6, my - 2); g.moveTo(mx, my - 9); g.lineTo(mx, my - 2); g.stroke();
      if (way) {
        const [i, j] = way, L = 11, cx = x + 11, ax = cx - i * L, ay = y - j * L, ex = cx + i * L, ey = y + j * L;
        g.lineCap = 'round'; g.lineWidth = 2; g.globalAlpha *= 0.35; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ex, ey); g.stroke(); g.globalAlpha /= 0.35;
        if (k > 0) { g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + (ex - ax) * k, ay + (ey - ay) * k); g.stroke(); }
        g.beginPath(); g.moveTo(ex - i * 4 - j * 4, ey - j * 4 - i * 4); g.lineTo(ex, ey); g.lineTo(ex - i * 4 + j * 4, ey - j * 4 + i * 4); g.stroke();
      }
      write(g, text, x, b.y + 37, { font: FONT, color: INK, align: 0.5 });
      g.restore();
    }
  }
};
