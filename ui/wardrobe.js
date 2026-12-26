// What the character of the loadout wears and which part of him is looked at. The page is menu/loadout.js, the fighter himself stands behind it on the right and the camera goes near to that part, see game/portrait.js
// Choices are LOOK of duel/wardrobe.js, kept in settings.js, and the gloves, which belong to the hands
import { openSkin } from 'engine';
import { skins } from '../weapons/glock-19/grips.js';
import { collection } from '../collection/own.js';
import { small } from './cards.js';
import { LISTS, settings } from './settings.js';

const gloves = openSkin(skins);
// Parts of the character: style and colour = keys of the settings, one of them may be missing. picture = how its pictures begin in pictures/gear.js
export const PARTS = [
  { id: 'mask', name: 'Mask', style: 'mask', colour: 'hood', picture: 'mask-' }, { id: 'hat', name: 'Hat', style: 'hat', colour: 'cap', picture: 'hat-' }, { id: 'top', name: 'Top', style: 'top', colour: 'shirt', picture: 'top-' },
  { id: 'trousers', name: 'Trousers', style: 'legs', colour: 'trousers', picture: 'legs-' }, { id: 'boots', name: 'Boots', style: 'shoes', colour: 'boots', picture: 'boots-' }, { id: 'gloves', name: 'Gloves', style: 'gloves', picture: 'glove-' }, { id: 'skin', name: 'Skin|body', colour: 'skin' }
];
export const listOf = of => of === 'gloves' ? skins.map(({ id, name }) => [id, name]) : Object.entries(LISTS[of]);
export const wornNow = of => of === 'gloves' ? gloves.now.id : settings.now[of];
export function choose(of, id) { if (!collection.owns(of, id)) return; if (of === 'gloves') gloves.pick(id); else settings.set(of, id); }

// The mirror: which part is looked at, '' = all of him, how the player turned him, radians. back() = false: all of him is seen already
export const mirror = { piece: '', turn: 0, open(piece) { mirror.piece = piece; mirror.turn = 0; }, back() { if (!mirror.piece) return false; mirror.open(''); return true; } };

// Over the man in 3D: the mouse turns him
export const turning = {
  'look-turn': {
    name: 'Fighter of the loadout', size: [200, 330], make: {}, props: [],
    at: (el, b, host, p) => ({ p }),
    press(el, b, host, { p }) { el.from = [p[0], mirror.turn]; },
    drag(el, b, host, [x]) { mirror.turn = el.from[1] + (x - el.from[0]) * 0.014; },
    draw(g, b) { small(g, 'Drag to turn', b.x + b.w, b.y + b.h - 6, { align: 1, color: 'rgba(241,239,233,.55)' }); }
  }
};
