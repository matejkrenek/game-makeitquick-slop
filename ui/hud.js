// Kinds of elements over the running game: health and rounds at the bottom, the wave at the top, who fell, weapons.
// They read data.shooter (range/shooter.js) and plain values of the place: hp, max_hp, wave, left, score, feed, plate
import { measure } from 'engine';
import { STRIKES } from '../arena/strikes.js';
import { LIME, PALE, RED, WARM, keycap, lift, flat, silhouette, write } from './draw.js';

const DARK = 'rgba(0,0,0,.45)', PLATE = 'rgba(12,15,13,.8)', { max, min, round } = Math;
const grouped = n => String(round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');   // toLocaleString() would stop the picture when it is first asked
const LASTS = 5;   // s a line of the feed is seen

export const elements = {
  'hud-health': {
    name: 'Health', size: [92, 30], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const now = data.hp / data.max_hp, right = b.x + b.w, low = now <= 0.3;
      // What was just lost stays for a moment and runs out
      m.wait = now < (m.last ?? now) - 0.004 ? 0.4 : max(0, (m.wait ?? 0) - dt); m.last = now;
      m.lost = m.wait > 0 ? max(m.lost ?? now, now) : max(now, (m.lost ?? now) - dt * 0.7);
      write(g, Math.ceil(data.hp), right, b.y + 11, { font: 'num', align: 1, color: low ? RED : PALE });
      g.fillStyle = DARK; g.fillRect(b.x, b.y + 25, b.w, 1.8);
      g.fillStyle = RED; g.fillRect(right - b.w * m.lost, b.y + 25, b.w * m.lost, 1.8);
      g.fillStyle = low ? RED : PALE; g.fillRect(right - b.w * now, b.y + 25, b.w * now, 1.8);
    }
  },
  // Rounds in the magazine as marks, the one in the chamber stands apart
  'hud-rounds': {
    name: 'Rounds', size: [92, 30], make: {}, props: [],
    draw(g, b, el, { data }) {
      const { count, chamber, full, magazine, drum } = data.shooter.load, all = count + chamber, low = all <= full / 4, color = !all ? RED : low ? WARM : PALE;
      write(g, all, b.x, b.y + 11, { font: 'num', color });
      write(g, magazine ? `/ ${full}` : 'no magazine', b.x + (all > 9 ? 27 : 16), b.y + 13, { font: 'text', color: 'rgba(233,239,230,.75)' });
      const gap = full > 20 ? 0.9 : 1.4, w = (b.w - 6 - gap * (full - 1)) / full;
      if (!drum) { g.fillStyle = chamber ? color : DARK; g.fillRect(b.x, b.y + 25, 3, 1.8); }
      for (let i = 0; i < full; i++) { g.fillStyle = i < count ? color : DARK; g.fillRect(b.x + 6 + i * (w + gap), b.y + 25, w, 1.8); }
    }
  },
  // Focus between health and rounds: how full it is, the key when it can be used, and over it what has just paid
  'hud-focus': {
    name: 'Focus', size: [44, 30], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const { focus } = data.shooter, mid = b.x + b.w / 2;
      if (!focus || focus.free) return;
      const { full, who, left, said } = focus, own = who === 'me', now = own ? left : focus.energy;
      m.seen = own ? now : (m.seen ?? now) + (now - (m.seen ?? now)) * min(1, dt * 9);
      if (own || full) {
        const wide = measure('Focus', 'small'), x = mid - (wide + (own ? 0 : 14)) / 2;
        if (!own) keycap(g, 'T', x, b.y + 13);
        write(g, 'Focus', x + (own ? 0 : 14), b.y + 13, { color: LIME });
      } else write(g, 'Focus', mid, b.y + 13, { align: 0.5, color: 'rgba(233,239,230,.85)' });
      g.fillStyle = DARK; g.fillRect(b.x, b.y + 25, b.w, 1.8);
      g.fillStyle = own || full ? LIME : PALE; g.fillRect(b.x, b.y + 25, b.w * m.seen, 1.8);
      said.forEach(({ text, age }, i) => {
        g.save();
        g.globalAlpha *= min(1, (1 - age) / 0.35) * (i ? 0.55 : 1);
        write(g, text, mid, b.y - 34 - i * 11 - 5 * min(1, age * 5), { align: 0.5, font: 'text', color: LIME });
        g.restore();
      });
    }
  },
  // All weapons with their keys, the one in the hand is bright
  'hud-weapons': {
    name: 'Weapons', size: [130, 100], make: {}, props: [],
    draw(g, b, el, { data }) {
      const { list, shown, mode } = data.shooter, right = b.x + b.w, side = list.length > 1 ? 9 : 0;   // room for the key, one weapon has none
      let y = b.y + b.h;
      for (let i = list.length - 1; i >= 0; i--) {
        const on = i === shown, h = on ? 23 : 18;
        y -= h;
        g.save();
        g.globalAlpha *= on ? 1 : 0.5;
        if (list.length > 1) write(g, i + 1, right, y + h / 2, { align: 1 });
        lift(g);
        const w = silhouette(g, list[i].id, right - side, y + h / 2, on ? 50 : 30, on ? 19 : 13);
        flat(g);
        if (on || !w) write(g, list[i].name, right - side - 5 - w, y + h / 2 - (on && mode ? 4 : 0), { align: 1 });
        if (on && mode) write(g, mode, right - side - 5 - w, y + h / 2 + 5, { align: 1, color: 'rgba(233,239,230,.75)' });
        g.restore();
      }
    }
  },
  // A number with a word over and under it: text over, value = key of the number, under
  'hud-plate': {
    name: 'Plate', size: [66, 40], make: { over: '', value: '', under: '' }, props: [],
    draw(g, b, el, { data }) {
      const over = el.over.replace(/\{(\w+)\}/g, (all, k) => data[k]);
      g.fillStyle = PLATE; g.fillRect(b.x, b.y, b.w, b.h);
      write(g, over, b.x + b.w / 2, b.y + 8, { align: 0.5, shadow: false, color: 'rgba(233,239,230,.8)' });
      write(g, data[el.value], b.x + b.w / 2, b.y + 20.5, { font: 'big', align: 0.5, shadow: false });
      write(g, el.under, b.x + b.w / 2, b.y + 33, { align: 0.5, shadow: false, color: 'rgba(233,239,230,.8)' });
    }
  },
  // Who fell last: data.feed = [{ weapon, name, head, age in s }], the newest first
  'hud-feed': {
    name: 'Who fell', size: [120, 70], make: {}, props: [],
    draw(g, b, el, { data }) {
      data.feed.forEach(({ weapon, name, head, age }, i) => {
        const y = b.y + i * 14.5 + 6.5, right = b.x + b.w, strike = STRIKES[weapon]?.name, named = Math.ceil(measure(name, 'small')) + 5, long = 9 + named + (head ? 10 : 0) + (strike ? 36 : 26);
        g.save();
        g.globalAlpha *= max(0, min(1, (LASTS - age) / 0.6));
        g.fillStyle = PLATE; g.fillRect(right - long, y - 6.5, long, 13);
        write(g, name, right - 5, y, { align: 1, color: WARM, shadow: false });
        if (head) {
          const x = right - named - 6;
          g.strokeStyle = RED; g.lineWidth = 0.8;
          g.beginPath(); g.arc(x, y, 2, 0, 7); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + i * 1.6, y + j * 1.6); g.lineTo(x + i * 3.6, y + j * 3.6); } g.stroke();
        }
        if (strike) write(g, strike, right - long + 5, y, { shadow: false }); else silhouette(g, weapon, right - long + 5, y, 26, 9, 0);
        g.restore();
      });
    }
  },
  // The score and what was added to it a moment ago
  'hud-score': {
    name: 'Score', size: [120, 16], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      if (data.score > (m.last ?? data.score)) { m.more = (m.time > 0 ? m.more : 0) + data.score - m.last; m.time = 1.6; }
      m.last = data.score; m.time = max(0, (m.time ?? 0) - dt);
      const text = grouped(data.score);
      write(g, text, b.x, b.y + 8, { font: 'big' });
      const x = b.x + 5 + text.length * 7.6;
      write(g, 'points', x, b.y + 9.5, { color: 'rgba(233,239,230,.75)' });
      if (m.time > 0) { g.globalAlpha *= min(1, m.time / 0.4); write(g, '+' + m.more, b.x, b.y - 6, { font: 'text', color: LIME }); }
    }
  },
  // Keys that are wanted right now: data.hints = [[key, what it does], ...], in the middle under the sights
  'hud-hints': {
    name: 'Keys wanted', size: [300, 14], make: { load: true }, props: [],
    draw(g, b, el, { data }) {
      const all = [...(el.load !== false && data.shooter.empty ? [['R', 'Load']] : []), ...(data.hints ?? [])], widths = all.map(([key, text]) => (key ? Math.max(11, 6 + key.length * 4.6) + 4 : 0) + text.length * 4.1);
      let x = b.x + b.w / 2 - (widths.reduce((a, w) => a + w, 0) + 12 * (all.length - 1)) / 2;
      all.forEach(([key, text], i) => { const w = key ? keycap(g, key, x, b.y + 7) + 4 : 0; write(g, text, x + w, b.y + 7); x += widths[i] + 12; });
    }
  }
};
export const feedLasts = LASTS;
// Edges of the picture while the time runs slower, deep = 0 to 1
export function slowed(g, w, h, deep) {
  if (deep < 0.01) return;
  const f = g.createRadialGradient(w / 2, h / 2, h * 0.38, w / 2, h / 2, w * 0.62);
  f.addColorStop(0, 'rgba(6,16,14,0)'); f.addColorStop(1, `rgba(6,16,14,${(0.62 * deep).toFixed(3)})`);
  g.fillStyle = f; g.fillRect(0, 0, w, h);
}
