// Where the player is among the weapons of the loadout, in the main menu and in a pause. The page is menu/loadout.js, the large weapon in 3D game/showcase.js, it comes near to what is being chosen
// Lists come from range/loadout.js, pictures are made from the models by tools/ui/gear.mjs
import { FITS, SLOTS, loadout } from '../range/loadout.js';
import { small } from './cards.js';
import { AREAS } from '../weapons/finishes.js';

const { max, min } = Math;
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

// Over the weapon in 3D: the mouse turns it
export const turning = {
  'loadout-turn': {
    name: 'Weapon of the loadout', size: [370, 160], make: {}, props: [],
    at: (el, b, host, p) => ({ p }),
    press(el, b, host, { p }) { el.from = [...p, ...desk.turn]; },
    drag(el, b, host, [x, y]) { const [x0, y0, yaw, pitch] = el.from; desk.turn = [yaw + (x - x0) * 0.012, max(-1.2, min(1.2, pitch + (y - y0) * 0.01))]; },
    draw(g, b) { if (kindOf()) small(g, 'Drag to turn it', b.x + b.w, b.y + 8, { align: 1, color: 'rgba(241,239,233,.55)' }); }
  }
};
