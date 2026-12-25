// What both screens of the loadout are made of: grids of cards, tabs over them, pictures made from the models by tools/ui/gear.mjs and small texts.
//   cardGrid({ cards, shape, chosen, choose, ... })   an element of the UI, see there. More rows than fit are scrolled by the wheel, so a list may grow
//   tabs({ list, now, open })                          another one
import { tr } from '../lang/index.js';
import { measure, silhouette, write } from './draw.js';
import { CELLS } from './pictures/gear.js';

const INK = '#f1efe9', LINE = 'rgba(241,239,233,.3)', { ceil, exp, floor, max, min } = Math;

let sheet = null;
export function picture(g, id, x, y, w, h) {
  if (!sheet) { sheet = new Image(); sheet.src = new URL('./pictures/gear.webp', import.meta.url).href; }
  const cell = CELLS[id];
  if (!cell) return silhouette(g, id, x + w / 2, y + h / 2, w * 0.9, h * 0.8, 0.5);
  if (!sheet.complete || !sheet.naturalWidth) return;
  const [sx, sy, sw, sh] = cell, k = min(w / sw, h / sh);
  g.imageSmoothingQuality = 'high';
  g.drawImage(sheet, sx, sy, sw, sh, x + (w - sw * k) / 2, y + (h - sh * k) / 2, sw * k, sh * k);
}
export function small(g, text, x, y, { color = INK, align = 0, wide = 1e3, raw = false } = {}) {   // raw = a name, not translated
  if (!raw) text = tr(text);
  g.font = '500 11.5px "Barlow Condensed"';
  const k = min(SMALL, wide / max(1, g.measureText(text).width));
  g.save(); g.translate(x, y); g.scale(k, k); write(g, text, 0, 0, { font: 'menu', color, align, raw: true }); g.restore();
}

const HEAD = 13, GAP = 5, BAR = 7, SMALL = 0.74;   // game pixels: the line over a grid, between two cards, room for the bar of scrolling
const ease = (m, on, dt) => m.lit = max(0, min(1, (m.lit ?? 0) + (on ? dt * 9 : -dt * 6)));
// cards(el)               [{ id, name, mine, tier, colour, paint(g, x, y, w, h) }], mine = the player has it, tier and colour = how rare it is when he does not
// shape(el)               { columns, high, bare }, high = of one card, bare = no names on them, only over the grid
// chosen(el)              id of the card that is on now
// choose(el, id, click)   click = false: only by arrows
// head(el, card)          what is written over the grid, card = the one under the mouse or the chosen one: [left, right, colour of the right one]
// near(el, id)            the mouse came over a card the player has, null = over none
// page(el)                another text = other cards, the grid begins from its top again
export function cardGrid({ name, size, make = {}, cards, shape, chosen, choose, head, lock, near = () => {}, page = () => '' }) {
  const plan = (el, b, n) => {
    const { columns, high } = shape(el), rows = ceil(n / columns), top = b.y + HEAD, room = b.h - HEAD, most = max(0, rows * (high + GAP) - GAP - room), w = (b.w - (most ? BAR : 0) - GAP * (columns - 1)) / columns;
    return { top, room, most, high, row: i => floor(i / columns) * (high + GAP), box: i => ({ x: b.x + i % columns * (w + GAP), y: top + floor(i / columns) * (high + GAP) - min(most, el.scroll ?? 0), w, h: high }) };
  };
  const under = (el, b, p, list) => {
    const { top, room, box } = plan(el, b, list.length);
    return !p || p[1] < top || p[1] >= top + room ? -1 : list.findIndex((c, i) => { const { x, y, w, h } = box(i); return p[0] >= x && p[0] < x + w && p[1] >= y && p[1] < y + h; });
  };
  return {
    name, size, make, props: [],
    at(el, b, host, p) { const list = cards(el), i = under(el, b, p, list); return i < 0 ? null : { key: page(el) + i, id: list[i].id, mine: list[i].mine }; },
    press(el, b, host, { id, mine }) { if (mine) choose(el, id, true); },
    // Arrows go over what the player has. Up and down leave the grid at its edge
    step(el, host, dx, dy) {
      const list = cards(el), { columns } = shape(el), by = dx || dy * columns;
      let i = list.findIndex(c => c.id === chosen(el));
      if (i < 0) return false;
      do i += by; while (list[i] && !list[i].mine);
      if (!list[i]) return !dy;
      choose(el, list[i].id, false);
      return true;
    },
    wheel(el, b, host, by) { el.goal = max(0, min(plan(el, b, cards(el).length).most, (el.goal ?? 0) + by * 0.5)); },
    draw(g, b, el, { state, memory: m, dt, pointer }) {
      const list = cards(el), now = chosen(el), { bare } = shape(el);
      if (m.page !== page(el)) { m.page = page(el); m.cards = []; m.now = undefined; m.over = -1; el.goal = el.scroll = 0; }
      const { top, room, most, high, row, box } = plan(el, b, list.length);
      if (m.now !== now) {   // the chosen one is always seen
        const first = m.now === undefined, y = row(max(0, list.findIndex(c => c.id === now)));
        m.now = now; el.goal = max(y + high - room, min(y, el.goal));
        if (first) el.scroll = el.goal;
      }
      el.goal = max(0, min(most, el.goal)); el.scroll += (el.goal - el.scroll) * (1 - exp(-dt * 16));
      const over = under(el, b, pointer, list);
      if (over !== m.over) { m.over = over; near(el, list[over]?.mine ? list[over].id : null); }
      const [left, right = '', colour] = head(el, list[over] ?? list.find(c => c.id === now));
      small(g, left, b.x, b.y + 5, { color: state ? INK : 'rgba(241,239,233,.7)' });
      small(g, right, b.x + b.w, b.y + 5, { align: 1, color: colour ?? INK });
      g.save();
      if (most) { g.beginPath(); g.rect(b.x - 1, top, b.w + 2, room + 1); g.clip(); }
      list.forEach((c, i) => {
        const { x, y, w, h } = box(i), on = c.id === now, k = ease(m.cards[i] ??= {}, on || over === i, dt);
        if (y >= top + room || y + h <= top) return;
        g.save();
        if (!c.mine) g.globalAlpha *= 0.4 + 0.3 * k;
        if (bare) c.paint(g, x, y, w, h);
        else {
          g.fillStyle = `rgba(241,239,233,${0.15 + 0.09 * k})`; g.fillRect(x, y, w, h);
          c.paint(g, x + 2, y + 2, w - 4, h - (c.name ? 13 : 4));
          if (c.name) small(g, c.name, x + w / 2, y + h - 6, { align: 0.5, wide: w - 5 });
        }
        g.restore();
        if (!c.mine) { lock(g, x + w - (bare ? 4 : 7), y + (bare ? h - 5 : 7), bare ? 0.6 : 0.9); g.fillStyle = c.colour; g.fillRect(x, y + h - 1, w, 1); }
        if (on) { g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
      });
      g.restore();
      if (most) { const long = room * room / (room + most); g.fillStyle = 'rgba(241,239,233,.12)'; g.fillRect(b.x + b.w - 2, top, 2, room); g.fillStyle = 'rgba(241,239,233,.55)'; g.fillRect(b.x + b.w - 2, top + (room - long) * el.scroll / most, 2, long); }
    }
  };
}
// The line over a grid: where a hovered or the chosen card comes from. all = cards the grid has
export const headOf = (text, all, card) => [all.some(c => !c.mine) ? `${tr(text)}   ${all.filter(c => c.mine).length} / ${all.length}` : text, !card ? '' : card.mine ? tr(card.name || card.say) + (card.note ? `, ${tr(card.note)}` : '') : `${tr(card.name || card.say)}, ${tr(card.tier).toLowerCase()}, ${card.note ? tr(card.note) : tr('from crates')}`, card?.colour];

// Names in a line, one of them is open: list(el) = [{ id, name }]
export function tabs({ name, size, list, now, open }) {
  const SPACE = 11, wide = text => measure(text, 'menu') * SMALL;
  const places = (el, b) => { let x = b.x; return list(el).map(one => { const w = wide(one.name), at = { ...one, x, w }; x += w + SPACE; return at; }); };
  const under = (el, b, p) => places(el, b).find(({ x, w }) => p[0] >= x - SPACE / 2 && p[0] < x + w + SPACE / 2);
  return {
    name, size, make: {}, props: [],
    at(el, b, host, p) { const one = under(el, b, p); return one ? { key: 'tab' + one.id, id: one.id } : null; },
    press(el, b, host, { id }) { open(id); },
    step(el, host, dx) { if (!dx) return false; const all = list(el), next = all[all.findIndex(o => o.id === now(el)) + dx]; if (next) open(next.id); return true; },
    draw(g, b, el, { state, memory: m, dt, pointer }) {
      const over = pointer && pointer[1] >= b.y && pointer[1] < b.y + b.h ? under(el, b, pointer)?.id : null;
      g.fillStyle = LINE; g.fillRect(b.x, b.y + b.h - 0.5, b.w, 0.5);
      for (const { id, name, x, w } of places(el, b)) {
        const on = id === now(el), k = ease(m['at' + id] ??= {}, on || over === id, dt);
        small(g, name, x, b.y + b.h / 2 - 1, { color: `rgba(241,239,233,${0.6 + 0.4 * k})` });
        if (on) { g.fillStyle = INK; g.fillRect(x, b.y + b.h - 1.4, w, state ? 1.8 : 1.2); }
      }
    }
  };
}
