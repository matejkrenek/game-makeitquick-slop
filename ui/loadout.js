// The loadout screen, in the main menu and from a pause: the long weapon and the pistol on the left, weapons and things for the chosen one at the bottom. The large one in 3D is by game/showcase.js behind it.
// Lists come from range/loadout.js. Pictures are made from the models by tools/ui/gear.mjs, a thing without one is only written
import { FITS, SLOTS, loadout } from '../range/loadout.js';
import { silhouette, write } from './draw.js';
import { CELLS } from './pictures/gear.js';

const INK = '#f1efe9', LINE = 'rgba(241,239,233,.3)', ROWS = { weapon: 'Weapon', sight: 'Sight', muzzle: 'Muzzle' }, BARE = { sight: 'Its own', muzzle: 'Bare barrel' };
const LABEL = 56, WIDE = 66, GAP = 5, { min, max } = Math;   // game pixels

// What is being chosen: slot = which weapon, what = a row, turn = how the player turned the weapon, radians
const heard = new Set();
export const desk = {
  slot: Object.keys(SLOTS)[0], what: 'weapon', turn: [0, 0],
  open(slot, what = 'weapon') { if (slot === desk.slot && what === desk.what) return; Object.assign(desk, { slot, what }); for (const f of heard) f(); },
  on(f) { heard.add(f); }
};
const kindOf = () => loadout.weapon(desk.slot);
// Cards of one row: { id, name, picture }, the first one of things is nothing
function cardsOf(what) {
  if (what === 'weapon') return loadout.list(desk.slot).map(({ id, name }) => ({ id, name, picture: id }));
  return [{ id: null, name: BARE[what] }, ...(kindOf()[FITS[what]] ?? []).map(({ id, name }) => ({ id, name: name.replace(/ sights?$/, ''), picture: `${what}-${id}` }))];
}
const chosen = what => what === 'weapon' ? kindOf().id : loadout.fitted(kindOf().id, what);
function choose(what, id) {
  if (what === 'weapon') loadout.pick(desk.slot, id); else loadout.fit(kindOf().id, what, id);
  desk.open(desk.slot, what);
}
const layout = (b, n) => { const w = min(WIDE, (b.w - LABEL) / n - GAP); return i => ({ x: b.x + LABEL + i * (w + GAP), y: b.y, w, h: b.h }); };
const under = (b, p, n) => { const box = layout(b, n); for (let i = 0; i < n; i++) { const { x, w } = box(i); if (p[0] >= x && p[0] < x + w) return i; } return -1; };

let sheet = null;
function picture(g, id, x, y, w, h) {
  if (!sheet) { sheet = new Image(); sheet.src = new URL('./pictures/gear.webp', import.meta.url).href; }
  const cell = CELLS[id];
  if (!cell || !sheet.complete || !sheet.naturalWidth) { silhouette(g, id, x + w / 2, y + h / 2, w * 0.9, h * 0.8, 0.5); return; }
  const [sx, sy, sw, sh] = cell, k = min(w / sw, h / sh);
  g.imageSmoothingQuality = 'high';
  g.drawImage(sheet, sx, sy, sw, sh, x + (w - sw * k) / 2, y + (h - sh * k) / 2, sw * k, sh * k);
}
function small(g, text, x, y, { color = INK, align = 0, wide = 1e3 } = {}) {
  g.font = '500 11.5px "Barlow Condensed"';
  const k = min(0.74, wide / max(1, g.measureText(text).width));
  g.save(); g.translate(x, y); g.scale(k, k); write(g, text, 0, 0, { font: 'menu', color, align }); g.restore();
}
const ease = (m, on, dt) => m.lit = max(0, min(1, (m.lit ?? 0) + (on ? dt * 9 : -dt * 6)));

export const elements = {
  // Dark on the left and at the bottom, so that the weapon stands in the light
  'loadout-shade': {
    name: 'Shade of the loadout', size: [640, 360], full: true, make: {}, props: [],
    draw(g, b) {
      for (const [x, y, stops] of [[b.w * 0.5, 0, [[0, 0.8], [0.45, 0.5], [1, 0]]], [0, -b.h * 0.62, [[0, 0.94], [0.72, 0.8], [1, 0]]]]) {
        const from = [b.x, y ? b.y + b.h : b.y], f = g.createLinearGradient(...from, from[0] + x, from[1] + y);
        for (const [at, a] of stops) f.addColorStop(at, `rgba(8,8,7,${a})`);
        g.fillStyle = f; g.fillRect(b.x, b.y, b.w, b.h);
      }
    }
  },
  // One of the two weapons with what is on it
  'loadout-slot': {
    name: 'Slot of the loadout', size: [150, 60], make: { slot: 'long', action: '' }, props: [], step: () => false,
    draw(g, b, el, { state, memory, dt }) {
      const kind = loadout.weapon(el.slot), on = desk.slot === el.slot, k = ease(memory, on || !!state, dt);
      if (!kind) return;
      const things = Object.keys(FITS).map(what => kind[FITS[what]]?.find(o => o.id === loadout.fitted(kind.id, what))?.name).filter(Boolean);
      g.fillStyle = `rgba(241,239,233,${0.05 + 0.07 * k})`; g.fillRect(b.x, b.y, b.w, b.h);
      g.fillStyle = INK; if (on) g.fillRect(b.x, b.y, 1.5, b.h);
      g.globalAlpha *= 0.7 + 0.3 * k;
      picture(g, kind.id, b.x + b.w - 66, b.y + 6, 62, b.h - 24);
      small(g, `${el.key}  ${SLOTS[el.slot]}`, b.x + 8, b.y + 10, { color: 'rgba(241,239,233,.65)' });
      write(g, kind.name, b.x + 8, b.y + 27, { font: 'menu-on', color: INK });
      small(g, things.join(', ') || 'Nothing on it', b.x + 8, b.y + b.h - 10, { color: 'rgba(241,239,233,.75)', wide: b.w - 14 });
    }
  },
  // A row of cards, of = weapon, sight or muzzle. Clicks and arrows choose at once
  'loadout-row': {
    name: 'Row of the loadout', size: [540, 44], make: { of: 'weapon' }, props: [],
    at(el, b, host, p) { const cards = cardsOf(el.of), i = under(b, p, cards.length); return i < 0 ? null : { key: el.of + i, id: cards[i].id }; },
    press(el, b, host, { id }) { choose(el.of, id); },
    step(el, host, dx) {
      if (!dx) return false;
      const cards = cardsOf(el.of), i = cards.findIndex(c => c.id === chosen(el.of)) + dx;
      if (cards[i]) choose(el.of, cards[i].id);
      return true;
    },
    draw(g, b, el, { state, memory, dt, pointer }) {
      const cards = cardsOf(el.of), now = chosen(el.of), box = layout(b, cards.length), over = pointer && pointer[1] >= b.y && pointer[1] < b.y + b.h ? under(b, pointer, cards.length) : -1;
      write(g, ROWS[el.of], b.x, b.y + b.h / 2, { font: 'menu', color: state ? INK : 'rgba(241,239,233,.7)' });
      cards.forEach((c, i) => {
        const { x, y, w, h } = box(i), on = c.id === now, k = ease(memory[i] ??= {}, on || over === i, dt);
        g.save();
        g.fillStyle = `rgba(241,239,233,${0.06 + 0.08 * k})`; g.fillRect(x, y, w, h);
        g.globalAlpha *= 0.8 + 0.2 * k;
        if (c.picture) picture(g, c.picture, x + 2, y + 2, w - 4, h - 14);
        else { g.strokeStyle = LINE; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x + w / 2 - 6, y + h / 2 - 5); g.lineTo(x + w / 2 + 6, y + h / 2 - 5); g.stroke(); }
        small(g, c.name, x + w / 2, y + h - 6.5, { align: 0.5, wide: w - 4 });
        g.restore();
        g.fillStyle = on ? INK : LINE; g.fillRect(x, y + h, w, on ? 1.2 : 0.5);
      });
    }
  },
  // Instead of the 3D one where the game goes on behind the screen
  'loadout-picture': { name: 'Picture of the weapon', size: [290, 116], make: {}, props: [], draw(g, b) { picture(g, kindOf().id, b.x, b.y, b.w, b.h); } },
  // Over the weapon: its name, and the mouse turns it
  'loadout-turn': {
    name: 'Weapon of the loadout', size: [370, 160], make: {}, props: [],
    at: (el, b, host, p) => ({ p }),
    press(el, b, host, { p }) { el.from = [...p, ...desk.turn]; },
    drag(el, b, host, [x, y]) { const [x0, y0, yaw, pitch] = el.from; desk.turn = [yaw + (x - x0) * 0.012, max(-1.2, min(1.2, pitch + (y - y0) * 0.01))]; },
    draw(g, b) { small(g, 'Drag to turn it', b.x + b.w, b.y + 8, { align: 1, color: 'rgba(241,239,233,.55)' }); }
  }
};
