// Weapon assembly: the card of a weapon that can be chosen and the line of what the hands do now
import { write } from './draw.js';
import { picture } from './cards.js';
import { carried } from '../range/weapons.js';

const INK = '#f1efe9', { max, min } = Math;

export const elements = {
  // of = id of the weapon
  'assembly-weapon': {
    name: 'Weapon to take apart', size: [172, 112], make: { of: 'glock-19', action: '' }, props: [], step: () => false,
    draw(g, b, el, { state, memory: m, dt }) {
      const one = carried.find(w => w.id === el.of), k = m.lit = max(0, min(1, (m.lit ?? 0) + (state ? dt * 9 : -dt * 6))), under = b.y + b.h - 26;
      if (!one) return;
      g.fillStyle = `rgba(241,239,233,${0.07 + 0.08 * k})`; g.fillRect(b.x, b.y, b.w, b.h);
      g.save(); g.globalAlpha *= 0.85 + 0.15 * k; picture(g, one.id, b.x + 14 - 3 * k, b.y + 8 - 2 * k, b.w - 28 + 6 * k, b.h - 42 + 4 * k); g.restore();
      g.fillStyle = INK; g.globalAlpha = 0.25 + 0.75 * k; g.fillRect(b.x, under, b.w, 0.6 + 0.9 * k); g.globalAlpha = 1;
      write(g, one.name, b.x + 9, under + 13, { font: 'menu-on', color: INK });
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
      if (m.name) write(g, m.name, b.x + b.w / 2, b.y + 15, { font: 'menu-on', color: INK, align: 0.5 });
      g.restore();
    }
  }
};
