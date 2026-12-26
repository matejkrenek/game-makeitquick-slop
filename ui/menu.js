// Screens of the stage for the menu, which is HTML over them (menu/): they only say which page is open and take the clicks beside it. Also the lists of the settings, and `behind` darkens the game under a page
import { createElement as E, VERSION } from 'engine';
import { elements as assemblyElements } from './assembly.js';
import { elements as brassElements } from './crates.js';
import { desk, turning as weaponTurning } from './loadout.js';
import { elements as shopElements } from './shop.js';
import { SLOTS } from '../range/loadout.js';
import { mirror, turning as manTurning } from './wardrobe.js';

export const QUIET = { press: '', hover: '' };
export const screen = (id, name, els) => ({ id, name, under: '', pan: 0, music: '', v: VERSION, els: els.map(([type, el], i) => ({ id: `${id}-${i}`, ...E(type, el) })) });
// Screens with a page of the menu: 'duel' and ['away'] make duel-away. The mouse turns the weapon and the man of the loadout, where they stand behind it in 3D (turns)
const TURNS = { loadout: ['loadout-turn', at(334, 60, 286, 240)], character: ['look-turn', at(390, 20, 210, 290)] };
export const pages = (place, list, turns = false) => list.map(name => [name, name ? `${place}-${name}` : place]).map(([name, id]) => screen(id, id, [['menu-back', {}], ...turns && TURNS[name] ? [TURNS[name]] : []]));
// From the left top corner of a picture 640 x 360. It is kept in the middle of a wider or a narrower one
function at(x, y, w, h) { return { a: 'cc', x: x + w / 2 - 320, y: y + h / 2 - 180, w, h }; }

export const elements = {
  // Takes clicks beside everything else, so that one does not start the game by mistake
  'menu-back': { name: 'Background', size: [640, 360], full: true, make: { snd: QUIET }, props: [], at: () => ({}), press() {}, draw() {} },
  ...weaponTurning, ...manTurning, ...assemblyElements, ...brassElements, ...shopElements
};

// Rows of the settings. A slider is a number from settings.js, the others are in `choices` of range/shooter.js
export const SETTINGS = [['Volume', 'volume'], ['Music', 'music'], ['Mouse sensitivity', 'sense'], ['Aim', 'aiming'], ['Sprint', 'sprint'], ['Screen shake', 'effects'], ['First person', 'eyes'], ['View in rolls and flips', 'around'], ['Language', 'language'], ['Share my progress', 'telemetry', { show: 'measured' }]];
// The page Graphics of the settings, all in `choices` of range/shooter.js. [text, name, true] is only read
export const GRAPHICS = [['Fullscreen', 'fullscreen'], ['FPS limit', 'fps'], ['Show FPS', 'counter'], ['Now', 'drawn', true], null, ['Quality', 'quality'], ['Resolution', 'resolution'], ['Smooth edges', 'edges'], ['Shadows', 'shadows'], ['Shaded corners', 'corners'], ['Glow', 'glow'], ['Film colours', 'film']];
// The page Keys of the settings: two columns of actions from keys.js
export const BINDS = [
  [['Forward', 'up'], ['Back|walk', 'down'], ['Left', 'left'], ['Right', 'right'], ['Sprint', 'run'], ['Jump', 'jump'], ['Crouch, slide', 'crouch'], ['Lie down', 'lie'], ['Dodge', 'dodge'], ['Lean left', 'leanLeft'], ['Lean right', 'leanRight'], ['Kick', 'kick'], ['Push away', 'shove']],
  [['Shoot', 'fire'], ['Aim', 'aim'], ...Object.values(SLOTS).map((name, i) => [name, 'weapon' + i]), ['Load', 'load'], ['Unload', 'unload'], ['Single or automatic', 'mode'], ['Next muzzle', 'muzzle'], ['Laser or light on, off', 'beam'], ['Look at the weapon', 'inspect'], ['Focus', 'slow'], ['Next gloves', 'gloves'], ['New paper', 'paper'], ['Scoreboard, upgrades', 'board']]
];
// What the loadout does by itself, false = the place has to do it: Back goes from a part to all of them first, Enter on a weapon goes on to what can be put on it
export function packs(id, now) {
  if (id === 'fit') { desk.enter(); return true; }
  if (id.startsWith('slot-')) { const slot = id.slice(5); mirror.open(''); desk.open(slot === 'character' ? desk.slot : slot); return false; }
  return id === 'back' && (now.endsWith('-loadout') ? desk.back() : now.endsWith('-character') && mirror.back());
}
// The game under a menu is blurred and dark. Only dark under Graphics, so that the player sees what a choice does
// bright = it is a picture to be seen, such as both fighters after a duel
export function behind(stage, on, bright = false) { stage.canvas.style.filter = !on ? '' : bright ? 'brightness(.9)' : stage.ui.screen.endsWith('-graphics') ? 'brightness(.5)' : 'blur(6px) brightness(.42) saturate(.7)'; }
