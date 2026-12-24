// The loadout screen, in the main menu and from a pause: the long weapon and the pistol on the left, weapons and things for the chosen one at the bottom. The large one in 3D is by game/showcase.js behind it.
// Lists come from range/loadout.js. Pictures are made from the models by tools/ui/gear.mjs, a thing without one is only written
import { KEPT, SLOTS, loadout } from '../range/loadout.js';
import { LOOK, THINGS, shows } from '../duel/wardrobe.js';
import { picture, small, under } from './cards.js';
import { lock, tierColour, tierName } from './crates.js';
import { write } from './draw.js';
import { settings } from './settings.js';
import { swatch } from './wardrobe.js';

const INK = '#f1efe9', LINE = 'rgba(241,239,233,.3)', ROWS = { weapon: 'Weapon', sight: 'Sight', muzzle: 'Muzzle', finish: 'Skin' }, BARE = { sight: 'Its own', muzzle: 'Bare barrel', finish: 'Factory' };
const LABEL = 56, WIDE = 66, GAP = 5, { min, max } = Math;   // game pixels

// What is being chosen: slot = which weapon, what = a row, turn = how the player turned the weapon, radians
const heard = new Set();
export const desk = {
  slot: Object.keys(SLOTS).find(slot => loadout.weapon(slot)), what: 'weapon', turn: [0, 0],
  open(slot, what = 'weapon') { if (slot === desk.slot && what === desk.what) return; Object.assign(desk, { slot, what }); for (const f of heard) f(); },
  on(f) { heard.add(f); },
  onNear: null   // (what, id) the mouse came over a card, id = null: over none, see game/showcase.js
};
const kindOf = () => loadout.weapon(desk.slot);   // null = the player has none yet
const has = (what, id) => id === null || loadout.owns(what, id);
// Cards of one row: { id, name, picture }, the first one of things is nothing
function cardsOf(what) {
  if (what === 'weapon') return loadout.list(desk.slot).map(({ id, name }) => ({ id, name, picture: id }));
  if (!kindOf()) return [];
  return [{ id: null, name: BARE[what] }, ...(kindOf()[KEPT[what]] ?? []).map(({ id, name }) => ({ id, name: name.replace(/ sights?$/, ''), picture: `${what}-${id}` }))];
}
const chosen = what => what === 'weapon' ? kindOf()?.id : loadout.fitted(kindOf()?.id, what);
function choose(what, id) {
  if (!has(what, id)) return;
  if (what === 'weapon') loadout.pick(desk.slot, id); else loadout.fit(kindOf().id, what, id);
  desk.open(desk.slot, what);
}
const layout = (b, n) => { const w = min(WIDE, (b.w - LABEL) / n - GAP); return i => ({ x: b.x + LABEL + i * (w + GAP), y: b.y, w, h: b.h }); };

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
  // One of the two weapons with what is on it, or the character with his colours. person = the character is what is open now
  'loadout-slot': {
    name: 'Slot of the loadout', size: [156, 40], make: { slot: 'long', person: false, action: '' }, props: [], step: () => false,
    draw(g, b, el, { state, memory, dt }) {
      const man = el.slot === 'character', kind = man ? null : loadout.weapon(el.slot), on = el.person ? man : desk.slot === el.slot, k = ease(memory, on || !!state, dt);
      const things = !kind ? [] : Object.keys(KEPT).map(what => kind[KEPT[what]]?.find(o => o.id === loadout.fitted(kind.id, what))?.name).filter(Boolean);
      g.fillStyle = `rgba(241,239,233,${0.05 + 0.07 * k})`; g.fillRect(b.x, b.y, b.w, b.h);
      g.fillStyle = INK; if (on) g.fillRect(b.x, b.y, 1.5, b.h);
      g.globalAlpha *= 0.7 + 0.3 * k;
      small(g, `${el.key}  ${man ? 'You' : SLOTS[el.slot]}`, b.x + 8, b.y + 8, { color: 'rgba(241,239,233,.65)' });
      write(g, man ? 'Character' : kind?.name ?? 'None yet', b.x + 8, b.y + 20.5, { font: 'menu-on', color: INK });
      if (man) {
        const worn = Object.keys(LOOK).filter(key => !THINGS.includes(key) && shows(settings.now, key));
        worn.forEach((key, i) => swatch(g, key, settings.now[key], '', { x: b.x + 8 + i * 11, y: b.y + b.h - 11, w: 9, h: 6 }));
        return;
      }
      if (kind) picture(g, kind.id, b.x + b.w - 66, b.y + 4, 62, b.h - 16);
      small(g, !kind ? 'From crates' : things.join(', ') || 'Nothing on it', b.x + 8, b.y + b.h - 7, { color: 'rgba(241,239,233,.75)', wide: b.w - 14 });
    }
  },
  // A row of cards, of = weapon, sight, muzzle or finish. Clicks and arrows choose at once
  'loadout-row': {
    name: 'Row of the loadout', size: [540, 44], make: { of: 'weapon' }, props: [],
    at(el, b, host, p) { const cards = cardsOf(el.of), i = under(layout(b, cards.length), p, cards.length); return i < 0 ? null : { key: el.of + i, id: cards[i].id }; },
    press(el, b, host, { id }) { choose(el.of, id); },
    step(el, host, dx) {
      if (!dx) return false;
      const cards = cardsOf(el.of).filter(c => has(el.of, c.id)), i = cards.findIndex(c => c.id === chosen(el.of)) + dx;
      if (cards[i]) choose(el.of, cards[i].id);
      return true;
    },
    draw(g, b, el, { state, memory, dt, pointer }) {
      const cards = cardsOf(el.of), now = chosen(el.of), box = layout(b, cards.length), over = pointer && pointer[1] >= b.y && pointer[1] < b.y + b.h ? under(box, pointer, cards.length) : -1;
      if (!cards.length) return;
      if (over !== (memory.over ?? -1)) { memory.over = over; desk.onNear?.(el.of, cards[over] && has(el.of, cards[over].id) ? cards[over].id : null); }
      write(g, ROWS[el.of], b.x, b.y + b.h / 2, { font: 'menu', color: state ? INK : 'rgba(241,239,233,.7)' });
      cards.forEach((c, i) => {
        const { x, y, w, h } = box(i), on = c.id === now, k = ease(memory[i] ??= {}, on || over === i, dt), mine = has(el.of, c.id);
        g.save();
        if (!mine) g.globalAlpha *= 0.4 + 0.25 * k;
        g.fillStyle = `rgba(241,239,233,${0.06 + 0.08 * k})`; g.fillRect(x, y, w, h);
        g.globalAlpha *= 0.8 + 0.2 * k;
        if (c.picture) picture(g, c.picture, x + 2, y + 2, w - 4, h - 14);
        else { g.strokeStyle = LINE; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x + w / 2 - 6, y + h / 2 - 5); g.lineTo(x + w / 2 + 6, y + h / 2 - 5); g.stroke(); }
        if (mine || over !== i) small(g, c.name, x + w / 2, y + h - 6.5, { align: 0.5, wide: w - 4 });
        g.restore();
        if (!mine && over === i) small(g, tierName(el.of, c.id), x + w / 2, y + h - 6.5, { align: 0.5, color: tierColour(el.of, c.id) });
        if (!mine) { lock(g, x + w - 7, y + 7, 0.9); g.fillStyle = tierColour(el.of, c.id); g.fillRect(x, y + h, w, 1); return; }
        g.fillStyle = on ? INK : LINE; g.fillRect(x, y + h, w, on ? 1.2 : 0.5);
      });
    }
  },
  // Instead of the 3D one where the game goes on behind the screen
  'loadout-picture': { name: 'Picture of the weapon', size: [290, 116], make: {}, props: [], draw(g, b) { if (kindOf()) picture(g, kindOf().id, b.x, b.y, b.w, b.h); } },
  // Over the weapon: its name, and the mouse turns it
  'loadout-turn': {
    name: 'Weapon of the loadout', size: [370, 160], make: {}, props: [],
    at: (el, b, host, p) => ({ p }),
    press(el, b, host, { p }) { el.from = [...p, ...desk.turn]; },
    drag(el, b, host, [x, y]) { const [x0, y0, yaw, pitch] = el.from; desk.turn = [yaw + (x - x0) * 0.012, max(-1.2, min(1.2, pitch + (y - y0) * 0.01))]; },
    draw(g, b) { if (kindOf()) small(g, 'Drag to turn it', b.x + b.w, b.y + 8, { align: 1, color: 'rgba(241,239,233,.55)' }); }
  }
};
