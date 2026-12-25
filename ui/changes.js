// The version of the game under the list of the main menu and the screen it opens: every version of data/changelog.js under the newer one. The list scrolls by the wheel, by dragging it or its bar, and by arrows
import { measure, wrap } from 'engine';
import CHANGES from '../data/changelog.js';
import { language } from '../lang/index.js';
import { write } from './draw.js';

const INK = '#f1efe9', DIM = 'rgba(241,239,233,.6)', { exp, max, min } = Math;
const HEAD = 24, LINE = 14, GAP = 3, SPACE = 13, INDENT = 11, BAR = 14, EDGE = 12;   // name of a version, a line of text, between changes, between versions, before a text, free on the right for the bar, around the list
const WIDE = 296;   // write() breaks what is longer than 300 by itself
const said = ([english, czech]) => language.id === 'cs' ? czech : english;   // a change is [English, Czech]
export const VERSION = CHANGES[0].version;

const list = { at: 0, to: 0, held: null };   // where it is, where it goes, what the mouse holds
const inside = b => ({ x: b.x + EDGE, y: b.y + EDGE, w: b.w - 2 * EDGE, h: b.h - 2 * EDGE });
let laid = null;
// Lines are broken again once the fonts are there
function layout(w) {
  const key = `${language.id} ${w} ${measure(said(CHANGES[0].changes[0]), 'menu')}`;
  if (laid?.key === key) return laid;
  const day = new Intl.DateTimeFormat(language.id, { dateStyle: 'medium' }), rows = [];
  let y = 0;
  for (const { version, date, changes } of CHANGES) {
    rows.push({ y, h: HEAD, version, date: day.format(new Date(date + 'T12:00')) });
    y += HEAD;
    for (const change of changes) { const lines = wrap(said(change), 'menu', min(WIDE, w - INDENT - BAR)), h = lines.length * LINE; rows.push({ y, h, lines }); y += h + GAP; }
    y += SPACE;
  }
  return laid = { key, rows, h: y - GAP - SPACE };
}
const go = (b, to) => { const i = inside(b); list.to = max(0, min(layout(i.w).h - i.h, to)); };

export const elements = {
  'menu-version': {
    name: 'Version', size: [60, 16], make: { action: 'do:changes' }, props: [], step: () => false,
    draw(g, b, el, { state }) { g.globalAlpha = state ? 1 : 0.6; write(g, VERSION, b.x, b.y + b.h / 2, { font: 'menu', color: INK }); }
  },
  'menu-changes': {
    name: 'List of changes', size: [390, 280], make: { snd: { press: '', hover: '' } }, props: [],
    at: (el, b, host, p) => ({ key: 'changes', p }),
    press(el, b, host, { p }) { list.held = { y: p[1], from: list.to, bar: p[0] > b.x + b.w - EDGE - BAR }; },
    drag(el, b, host, p) { if (!list.held) return; const { y, from, bar } = list.held, i = inside(b), by = p[1] - y; go(b, from + (bar ? by * layout(i.w).h / i.h : -by)); list.at = list.to; },
    release() { list.held = null; },
    wheel(el, b, host, by) { go(b, list.to + by * 0.5); },
    step(el, host, dx, dy) { if (!dy) return false; go(el, list.to + dy * 48); return true; },
    draw(g, box, el, { memory, dt }) {
      if (!memory.open) { memory.open = true; list.at = list.to = 0; list.held = null; }
      const b = inside(box), { rows, h } = layout(b.w), right = b.x + b.w - BAR;
      list.at += (list.to - list.at) * (1 - exp(-dt * 16));
      g.fillStyle = 'rgba(12,15,13,.5)'; g.fillRect(box.x, box.y, box.w, box.h);   // the map behind is sometimes bright
      g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip();
      for (const r of rows) {
        const y = b.y + r.y - list.at;
        if (y + r.h < b.y || y > b.y + b.h) continue;
        if (r.version) {
          write(g, r.version, b.x, y + 8, { font: 'menu-on', color: INK });
          write(g, r.date, right, y + 8, { font: 'menu', color: DIM, align: 1 });
          g.fillStyle = 'rgba(241,239,233,.3)'; g.fillRect(b.x, y + 17, b.w - BAR, 0.6);
          continue;
        }
        g.fillStyle = DIM; g.fillRect(b.x + 2, y + LINE / 2 - 1, 2.4, 2.4);
        r.lines.forEach((text, i) => write(g, text, b.x + INDENT, y + (i + 0.5) * LINE, { font: 'menu', color: INK }));
      }
      g.restore();
      if (h > b.h) { const k = b.h / h; g.fillStyle = 'rgba(241,239,233,.12)'; g.fillRect(b.x + b.w - 2, b.y, 2, b.h); g.fillStyle = 'rgba(241,239,233,.55)'; g.fillRect(b.x + b.w - 2, b.y + list.at * k, 2, b.h * k); }
    }
  }
};
