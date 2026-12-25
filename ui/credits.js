// The credits in the main menu from data/credits.js: one long list, scrolled by the wheel or by arrows. A row with a page opens it by a click
import { CREDITS } from '../data/credits.js';
import { small } from './cards.js';
import { write } from './draw.js';

const INK = '#f1efe9', DIM = 'rgba(241,239,233,.6)', LINE = 'rgba(241,239,233,.3)', { exp, max, min } = Math;
const ROW = 14, HEAD = 25, GAP = 12, WHO = 138, NOTE = 62, BAR = 10;   // game pixels: a row, the name of a group, the space over it, where names begin, room for a licence, for the bar of scrolling

// Every line with its place from the top of the list
const LINES = [];
let long = 0;
for (const { name, rows } of CREDITS) {
  if (long) long += GAP;
  LINES.push({ name, y: long, h: HEAD }); long += HEAD;
  for (const row of rows) { LINES.push({ ...row, y: long, h: ROW }); long += ROW; }
}
const most = b => max(0, long - b.h);
const under = (el, b, p) => !p || p[0] < b.x || p[0] >= b.x + b.w - BAR || p[1] < b.y || p[1] >= b.y + b.h ? -1 : LINES.findIndex(({ y, h, page }) => { const top = b.y + y - (el.scroll ?? 0); return page && p[1] >= top && p[1] < top + h; });

export const elements = {
  'credits': {
    name: 'Credits', size: [400, 290], make: {}, props: [],
    at(el, b, host, p) { const i = under(el, b, p); return i < 0 ? null : { key: 'credit' + i, i }; },
    press(el, b, host, { i }) { el.held = i; },
    drag() {},
    // Only here a finger counts as a click for the browser, which a new window needs
    release(el, b, host, p) { const { held } = el; el.held = -1; if (p && under(el, b, p) === held) open(LINES[held].page, '_blank', 'noopener'); },
    step(el, host, dx, dy) {
      const to = max(0, min(el.most ?? 0, (el.goal ?? 0) + dy * ROW * 4));
      if (!dy || to === (el.goal ?? 0)) return false;
      el.goal = to;
      return true;
    },
    wheel(el, b, host, by) { el.goal = max(0, min(most(b), (el.goal ?? 0) + by * 0.5)); },
    draw(g, b, el, { memory: m, dt, pointer }) {
      if (!m.open) { m.open = true; el.goal = el.scroll = 0; }
      el.most = most(b); el.goal = min(el.most, el.goal); el.scroll += (el.goal - el.scroll) * (1 - exp(-dt * 16));
      const over = under(el, b, pointer), right = b.x + b.w - BAR;
      g.save(); g.beginPath(); g.rect(b.x - 4, b.y, b.w + 4, b.h); g.clip();
      LINES.forEach(({ name, what, who, note, raw, y, h }, i) => {
        const top = b.y + y - el.scroll, mid = top + h / 2;
        if (top >= b.y + b.h || top + h <= b.y) return;
        if (name) {
          write(g, name, b.x, top + 9, { font: 'menu-on', color: INK });
          g.fillStyle = LINE; g.fillRect(b.x, top + 19, right - b.x, 0.6);
          return;
        }
        if (i === over) { g.fillStyle = 'rgba(241,239,233,.12)'; g.fillRect(b.x - 4, top, right - b.x + 8, h); }
        small(g, what, b.x, mid, { color: DIM, wide: WHO - 6, raw });
        small(g, who, b.x + WHO, mid, { color: INK, wide: right - b.x - WHO - NOTE, raw });
        if (note) small(g, note, right, mid, { color: DIM, align: 1, wide: NOTE - 6 });
      });
      g.restore();
      const thumb = b.h * b.h / long;
      if (el.most) { g.fillStyle = 'rgba(241,239,233,.12)'; g.fillRect(b.x + b.w - 2, b.y, 2, b.h); g.fillStyle = 'rgba(241,239,233,.55)'; g.fillRect(b.x + b.w - 2, b.y + (b.h - thumb) * el.scroll / el.most, 2, thumb); }
    }
  }
};
