// The weapons of the loadout, in the main menu and from a pause: a grid of weapons, then a grid of sights, things on the muzzle or skins for the chosen one. The large weapon in 3D on the right is by game/showcase.js behind it, it comes near to what is being chosen.
// Lists come from range/loadout.js. Pictures are made from the models by tools/ui/gear.mjs, a thing without one is only written
import { FITS, KEPT, SLOTS, loadout } from '../range/loadout.js';
import { sayEffect } from '../weapons/stats.js';
import { LOOK, THINGS, shows } from '../duel/wardrobe.js';
import { cardGrid, headOf, picture, small, tabs } from './cards.js';
import { lock, tierColour, tierName } from './crates.js';
import { tr } from '../lang/index.js';
import { write } from './draw.js';
import { settings } from './settings.js';
import { AREAS } from '../weapons/finishes.js';
import { swatch } from './wardrobe.js';

const INK = '#f1efe9', LINE = 'rgba(241,239,233,.3)', { max, min } = Math;
export const NAMES = { sight: 'Sight', muzzle: 'Muzzle', grip: 'Grip', rail: 'Laser & light', finish: 'Skin' }, BARE = { sight: 'Its own', muzzle: 'Bare barrel', grip: 'No grip', rail: 'None', finish: 'Factory' };

// What is being chosen: slot = which weapon, what = 'weapon' or a key of KEPT for it, area = what a skin goes on, '' = all of the weapon, turn = how the player turned the weapon, radians
const heard = new Set();
let last = '';   // what was looked at on the weapon before
export const desk = {
  slot: Object.keys(SLOTS).find(slot => loadout.weapon(slot)), what: 'weapon', area: '', turn: [0, 0],
  open(slot, what = 'weapon') { if (what !== 'weapon') last = what; if (slot === desk.slot && what === desk.what) return; Object.assign(desk, { slot, what }); for (const f of heard) f(); },
  // From the weapons to what can be put on the chosen one, and back. back() = false: it was on the weapons already
  enter() { const all = partsOf(kindOf()); if (all.length) desk.open(desk.slot, all.includes(last) ? last : all[0]); },
  back() { if (desk.what === 'weapon') return false; desk.open(desk.slot); return true; },
  on(f) { heard.add(f); },
  onNear: null   // (what, id) the mouse came over a card, id = null: over none, see game/showcase.js
};
export const kindOf = () => loadout.weapon(desk.slot);   // null = the player has none yet
export const partsOf = kind => Object.keys(NAMES).filter(what => kind && loadout.options(kind.id, what).length);
// Areas that can be painted on it. Attachments only where something can be put on it, or where a scope belongs to it
export const areasOf = kind => !kind?.finishes?.length ? [] : Object.keys(AREAS).filter(area => area !== 'things' || kind.data.coat.areas.things || Object.keys(FITS).some(what => loadout.options(kind.id, what).length));
export const areaNow = () => areasOf(kindOf()).includes(desk.area) ? desk.area : '';
export const areaName = area => kindOf().data.coat.called?.[area] ?? AREAS[area];
// The skin of that area. All of the weapon has one only when its areas have the same, undefined = they do not
export const skinNow = () => { const on = loadout.painted(kindOf()?.id), some = areaNow() ? [areaNow()] : areasOf(kindOf()); return some.every(a => on[a] === on[some[0]]) ? on[some[0]] : undefined; };
export const conditions = { loadout_skin: ['Loadout: skins of a weapon are chosen', () => desk.what === 'finish'], loadout_things: ['Loadout: something else is chosen', () => desk.what !== 'finish'] };
const dash = (g, x, y, w, h) => { g.strokeStyle = LINE; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x + w / 2 - 6, y + h / 2); g.lineTo(x + w / 2 + 6, y + h / 2); g.stroke(); };
function cardsOf(what) {
  const card = (id, name, pic) => { const mine = id === null || loadout.owns(what, id); return { id, name, mine, ...!mine && { tier: tierName(what, id), colour: tierColour(what, id) }, paint: pic ? (g, ...box) => picture(g, pic, ...box) : dash }; };
  if (what === 'weapon') return loadout.list(desk.slot).map(({ id, name }) => card(id, name, id));
  if (!kindOf()) return [];
  return [card(null, BARE[what]), ...loadout.options(kindOf().id, what).map(o => ({ ...card(o.id, tr(o.name).replace(/ (sights?|grip)$/, ''), `${what}-${o.id}`), note: what === 'finish' ? '' : sayEffect(o, kindOf().data) }))];
}

const ease = (m, on, dt) => m.lit = max(0, min(1, (m.lit ?? 0) + (on ? dt * 9 : -dt * 6)));

export const elements = {
  // Dark under everything that is on the left
  'loadout-shade': {
    name: 'Shade of the loadout', size: [640, 360], full: true, make: {}, props: [],
    draw(g, b) {
      const edge = b.w / 2 + 8, f = g.createLinearGradient(b.x, 0, b.x + edge + 90, 0), at = x => x / (edge + 90);
      for (const [x, a] of [[0, 0.88], [edge * 0.7, 0.8], [edge, 0.66], [edge + 90, 0]]) f.addColorStop(at(x), `rgba(8,8,7,${a})`);
      g.fillStyle = f; g.fillRect(b.x, b.y, b.w, b.h);
    }
  },
  // One of the two weapons with what is on it, or the character with his colours. person = the character is what is open now
  'loadout-slot': {
    name: 'Slot of the loadout', size: [86, 38], make: { slot: 'long', person: false, action: '' }, props: [], step: () => false,
    draw(g, b, el, { state, memory, dt }) {
      const man = el.slot === 'character', kind = man ? null : loadout.weapon(el.slot), on = el.person ? man : desk.slot === el.slot, k = ease(memory, on || !!state, dt);
      const skins = !kind ? [] : [...new Set(areasOf(kind).map(area => loadout.painted(kind.id)[area]).filter(Boolean))].map(id => kind.finishes.find(o => o.id === id).name);
      const things = !kind ? [] : [...Object.keys(FITS).map(what => kind[FITS[what]]?.find(o => o.id === loadout.fitted(kind.id, what))?.name), skins.length > 1 ? tr('{0} skins', skins.length) : skins[0]].filter(Boolean);
      g.fillStyle = `rgba(241,239,233,${0.05 + 0.09 * k})`; g.fillRect(b.x, b.y, b.w, b.h);
      g.fillStyle = INK; if (on) g.fillRect(b.x, b.y + b.h - 1.5, b.w, 1.5);
      g.globalAlpha *= 0.7 + 0.3 * k;
      small(g, `${el.key}  ${tr(man ? 'You' : SLOTS[el.slot])}`, b.x + 6, b.y + 7, { color: 'rgba(241,239,233,.65)' });
      write(g, man ? 'Character' : kind?.name ?? 'None yet', b.x + 6, b.y + 18.5, { font: 'menu', color: INK });
      if (man) {
        const worn = Object.keys(LOOK).filter(key => !THINGS.includes(key) && shows(settings.now, key));
        worn.forEach((key, i) => swatch(g, settings.now[key], { x: b.x + 6 + i * 11, y: b.y + b.h - 11, w: 9, h: 5.5 }));
        return;
      }
      small(g, !kind ? 'From crates' : things.map(t => tr(t)).join(', ') || 'Nothing on it', b.x + 6, b.y + b.h - 8, { color: 'rgba(241,239,233,.75)', wide: b.w - 10 });
    }
  },
  // Weapon and what can be chosen for it
  'loadout-tabs': tabs({
    name: 'Parts of a weapon', size: [270, 16], now: () => desk.what, open: what => desk.open(desk.slot, what),
    list: () => [{ id: 'weapon', name: 'Weapon' }, ...partsOf(kindOf()).map(id => ({ id, name: NAMES[id] }))]
  }),
  // What of the weapon the skin goes on
  'loadout-areas': tabs({
    name: 'Areas of a weapon', size: [270, 14], now: areaNow, open: area => { desk.area = area; },
    list: () => [{ id: '', name: 'Whole weapon' }, ...areasOf(kindOf()).map(id => ({ id, name: areaName(id) }))]
  }),
  // A click on a weapon takes it and goes on to what can be put on it
  'loadout-grid': cardGrid({
    name: 'Grid of the loadout', size: [270, 200], lock, page: () => desk.slot + desk.what + (desk.what === 'finish' ? areaNow() : ''),
    cards: () => cardsOf(desk.what), shape: () => desk.what === 'weapon' ? { columns: 2, high: 59 } : { columns: 4, high: desk.what === 'finish' ? 53 : 58 },
    chosen: () => desk.what === 'weapon' ? kindOf()?.id : desk.what === 'finish' ? skinNow() : loadout.fitted(kindOf()?.id, desk.what),
    choose(el, id, click) { if (desk.what === 'finish') { loadout.paint(kindOf().id, id, areaNow() || null); return; } if (desk.what !== 'weapon') { loadout.fit(kindOf().id, desk.what, id); return; } loadout.pick(desk.slot, id); if (click) desk.enter(); },
    head: (el, card) => headOf(desk.what === 'weapon' ? SLOTS[desk.slot] : NAMES[desk.what], cardsOf(desk.what), card),
    near: (el, id) => desk.onNear?.(desk.what, id)
  }),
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
