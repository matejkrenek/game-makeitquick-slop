// What the player is learning now, at the top of the screen: its keys and name, a line about it and what it is good for, how much of it is left and all lessons as a row of marks. The data are data.lesson, see view.js
import { LIME, PALE, capWidth, keycap, lift, flat, measure, write } from '../ui/draw.js';
import { fill as withKeys } from '../ui/keys.js';

const { min, max } = Math, LARGE = 1.55, STAYS = 0.9;   // keys are larger than elsewhere, s for which a done lesson is still seen
export const DONE = STAYS;
const soft = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };

export const elements = {
  'tutorial-lesson': {
    name: 'Lesson of the tutorial', size: [320, 84], make: {}, props: [],
    draw(g, b, el, { data }) {
      const { now, was, at = 0, count = 1, share = 0, got = 0, since = 9 } = data.lesson ?? {}, middle = b.x + b.w / 2, done = was && since < STAYS, one = done ? was : now;
      if (!one) return;
      const k = done ? soft(since / 0.12) : soft((since - (was ? STAYS : 0)) / 0.25), fresh = done ? 1 : k;
      // Dark under it, the sky is bright
      const shade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const [at, dark] of [[0, 0.4], [0.5, 0.28], [0.8, 0.09], [1, 0]]) shade.addColorStop(at, `rgba(10,13,11,${dark})`);
      g.save(); g.translate(middle, b.y + 34); g.scale(b.w * 0.62, 66); g.fillStyle = shade; g.fillRect(-1, -1, 2, 2); g.restore();
      // All lessons
      const part = min(14, (b.w - 60) / count), left = middle - part * count / 2;
      lift(g);
      for (let i = 0; i < count; i++) { g.globalAlpha = i < at ? 0.95 : i === at ? 0.95 : 0.3; g.fillStyle = i < at ? LIME : PALE; g.fillRect(left + i * part + 1, b.y + 2, part - 2, i === at ? 2.6 : 1.6); }
      flat(g);
      g.save(); g.globalAlpha = fresh; g.translate(0, (1 - fresh) * 5);
      // Its keys and its name in one row
      const caps = done ? [] : one.keys.map(withKeys), wide = caps.reduce((w, c) => w + (capWidth(c) + 3) * LARGE, 0), name = measure(one.name, 'num'), y = b.y + 24, tick = done ? 22 : 0;
      let x = middle - (wide + (wide ? 5 : 0) + tick + name) / 2;
      for (const c of caps) { g.save(); g.translate(x, y); g.scale(LARGE, LARGE); keycap(g, c, 0, 0); g.restore(); x += (capWidth(c) + 3) * LARGE; }
      if (wide) x += 5;
      if (done) { const s = 0.7 + 0.3 * soft(since / 0.16); lift(g); g.strokeStyle = LIME; g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + 7 - 6 * s, y); g.lineTo(x + 5, y + 5 * s); g.lineTo(x + 7 + 7 * s, y - 6 * s); g.stroke(); flat(g); x += tick; }
      write(g, one.name, x, y, { font: 'num', color: done ? LIME : PALE });
      if (!done) {
        write(g, one.text, middle, b.y + 43, { font: 'text', align: 0.5 });
        write(g, one.tip, middle, b.y + 55.5, { font: 'text', align: 0.5, color: 'rgba(233,239,230,.72)' });
        // How much is left: dots for what is counted one by one, otherwise a bar once it moves
        lift(g);
        if (one.times) for (let i = 0; i < one.need; i++) { g.beginPath(); g.arc(middle + (i - (one.need - 1) / 2) * 10, b.y + 68, 2.6, 0, 7); g.fillStyle = i < got ? LIME : 'rgba(233,239,230,.35)'; g.fill(); }
        else if (share > 0.02) { g.fillStyle = 'rgba(233,239,230,.3)'; g.fillRect(middle - 36, b.y + 67, 72, 2); g.fillStyle = LIME; g.fillRect(middle - 36, b.y + 67, 72 * share, 2); }
        flat(g);
      }
      g.restore();
    }
  }
};
