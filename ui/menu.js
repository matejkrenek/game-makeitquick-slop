// The menu over the standing game, the same in every place: a list on the left, weapons and choices on the right.
// Places give it a list of items, `screen` makes the screens and `behind` darkens the game under them
import { NEW_MENU } from '../menu/switch.js';
import { createElement as E, desktop, VERSION } from 'engine';
import { elements as achievementElements } from './achievements.js';
import { elements as assemblyElements } from './assembly.js';
import { elements as changeElements } from './changes.js';
import { elements as crateElements } from './crates.js';
import { elements as creditElements } from './credits.js';
import { capWidth, fill, keycap, measure, silhouette, write } from './draw.js';
import { desk, elements as loadoutElements } from './loadout.js';
import { elements as filmElements } from './films.js';
import { MODES, cellOf, elements as modeElements } from './modes.js';
import { HIGH, WIDE, elements as playerElements } from './player.js';
import { LISTS, RANGES, settings } from './settings.js';
import { fill as withKeys, keys } from './keys.js';
import { elements as shopElements } from './shop.js';
import { SLOTS } from '../range/loadout.js';
import { elements as wardrobeElements, mirror } from './wardrobe.js';

const INK = '#f1efe9', DIM = 'rgba(241,239,233,.5)', LINE = 'rgba(241,239,233,.3)';
export const QUIET = { press: '', hover: '' };
// Over each of them comes a note about a new achievement
export const screen = (id, name, els) => ({ id, name, under: '', pan: 0, music: '', v: VERSION, els: [...els, ['achieved', { name: 'A new achievement', a: 'rt', x: -10, y: 44, w: 190, h: 38 }]].map(([type, el], i) => ({ id: `${id}-${i}`, ...E(type, el) })) });
// More elements on a screen that is already made
export const also = (made, ...els) => ({ ...made, els: [...made.els, ...els.map(([type, el], i) => ({ id: `${made.id}-also-${i}`, ...E(type, el) }))] });
// From the left top corner of a picture 640 x 360. It is kept in the middle of a wider or a narrower one
export const at = (x, y, w, h) => ({ a: 'cc', x: x + w / 2 - 320, y: y + h / 2 - 180, w, h });
const smooth = (m, on, dt) => m.lit = Math.max(0, Math.min(1, (m.lit ?? 0) + (on ? dt * 9 : -dt * 6)));

const TRACK = [156, 40];   // the slider from its right end
const over = (b, p) => !!p && p[0] >= b.x && p[0] < b.x + b.w && p[1] >= b.y && p[1] < b.y + b.h;
const backing = (g, b, k) => { if (k) { g.fillStyle = `rgba(241,239,233,${0.09 * k})`; g.fillRect(b.x - 6, b.y, b.w + 12, b.h); } };

const own = {
  // Takes clicks beside everything else, so that one does not start the game by mistake
  'menu-back': { name: 'Background', size: [640, 360], full: true, make: { snd: QUIET }, props: [], at: () => ({}), press() {}, draw() {} },
  'menu-title': { name: 'Title', size: [300, 30], make: { text: '', first: '' }, props: [], draw(g, b, el, { data }) { write(g, fill(el.first && !data.begun ? el.first : el.text, data), b.x, b.y + b.h / 2, { font: el.font || 'menu-title', color: INK }); } },
  'menu-item': {
    name: 'Item', size: [120, 22], make: { text: '', action: '', key: '', loads: '', count: '' }, props: [], step: () => false,
    draw(g, b, el, { state, memory, dt, data }) {
      const k = smooth(memory, !!state, dt), text = data[el.loads] ? 'Loading…' : el.text === '{go}' ? data.begun ? 'Continue' : 'Start' : fill(el.text, data);
      g.globalAlpha = 0.55 + 0.45 * k;
      write(g, text, b.x + 4 * k, b.y + b.h / 2, { font: k > 0.5 ? 'menu-on' : 'menu-item', color: INK });
      if (data.shooter[el.count]) { g.globalAlpha = 1; write(g, data.shooter[el.count], b.x + 12 + measure(text, 'menu-on'), b.y + b.h / 2, { font: 'menu-on', color: '#ffd46e' }); }   // so many can be opened now
    }
  },
  // The first item of the main menu and of a mode, larger than the others
  'menu-play': {
    name: 'Play', size: [130, 34], make: { text: 'Play', action: '', loads: '' }, props: [], step: () => false,
    draw(g, b, el, { state, memory, dt, data }) {
      const k = smooth(memory, !!state, dt);
      g.globalAlpha = 0.72 + 0.28 * k;
      write(g, data[el.loads] ? 'Loading…' : el.text, b.x + 5 * k, b.y + b.h / 2, { font: 'menu-play', color: INK });
    }
  },
  // A dark side under the main menu, so that it can be read over the picture
  'menu-shade': {
    name: 'Shade', size: [640, 360], full: true, make: {}, props: [],
    draw(g, b) {
      const f = g.createLinearGradient(b.x, 0, b.x + b.w * 0.62, 0);
      f.addColorStop(0, 'rgba(8,8,7,.86)'); f.addColorStop(0.5, 'rgba(8,8,7,.55)'); f.addColorStop(1, 'rgba(8,8,7,0)');
      g.fillStyle = f; g.fillRect(b.x, b.y, b.w, b.h);
    }
  },
  // One weapon of data.shooter.list by its number i
  'menu-weapon': {
    name: 'Weapon', size: [72, 70], make: { i: 0, action: '' }, props: [], step: () => false,
    draw(g, b, el, { state, memory, dt, data }) {
      const { list, shown } = data.shooter, on = shown === el.i, one = list[el.i], k = smooth(memory, on || !!state, dt);
      if (!one) return;
      g.globalAlpha = 0.42 + (on ? 0.58 : 0.33) * k;
      silhouette(g, one.id, b.x, b.y + (b.h - 16) / 2, b.w, b.h - 32, 0);
      g.fillStyle = on ? INK : LINE; g.fillRect(b.x, b.y + b.h - 20, b.w, on ? 1 : 0.6);
      write(g, one.name, b.x, b.y + b.h - 10, { font: 'menu', color: INK });
    }
  },
  // A choice by arrows or a click: of = its name in data.shooter.choices, actions do:<of>-next and do:<of>-back. With `value` = key of the data it is only read
  'menu-row': {
    name: 'Choice', size: [336, 21], make: { text: '', of: '', value: '' }, props: [],
    at: (el, b, host, p) => el.of ? { key: el.of, back: p[0] > b.x + b.w * 0.55 && p[0] < b.x + b.w - 60 } : null,
    press(el, b, host, { back }) { host.onUse({ ...el, action: `do:${el.of}-${back ? 'back' : 'next'}` }); },
    step(el, host, dx) { if (!el.of || !dx) return false; host.onUse({ ...el, action: `do:${el.of}-${dx > 0 ? 'next' : 'back'}` }); return true; },
    draw(g, b, el, { state, memory, dt, data, pointer }) {
      const lit = el.of && (state || over(b, pointer)), k = smooth(memory, lit, dt), y = b.y + b.h / 2, right = b.x + b.w;
      backing(g, b, k);
      write(g, el.text, b.x, y, { font: 'menu', color: k > 0.5 ? INK : 'rgba(241,239,233,.7)' });
      write(g, el.of ? data.shooter.choices[el.of] : data[el.value] ?? data.shooter.choices[el.value], right - 10 * k, y, { font: 'menu', color: INK, align: 1 });
      if (k) { g.globalAlpha = k; g.strokeStyle = INK; g.lineWidth = 0.9; for (const [x, way] of [[right - 2, 1], [right - 100, -1]]) { g.beginPath(); g.moveTo(x - way * 1.5, y - 3); g.lineTo(x + way * 1.5, y); g.lineTo(x - way * 1.5, y + 3); g.stroke(); } }
    }
  },
  // A number from settings.js by its key `of`: dragged by the mouse or moved by arrows
  'menu-slider': {
    name: 'Slider', size: [336, 21], make: { text: '', of: 'volume' }, props: [],
    at: (el, b, host, p) => p[0] > b.x + b.w - TRACK[0] - 8 && p[0] < b.x + b.w - TRACK[1] + 8 ? { key: el.of, p } : null,
    press(el, b, host, { p }) { own['menu-slider'].drag(el, b, host, p); },
    drag(el, b, host, p) { const { from, to } = RANGES[el.of]; settings.set(el.of, from + (to - from) * Math.max(0, Math.min(1, (p[0] - b.x - b.w + TRACK[0]) / (TRACK[0] - TRACK[1])))); },
    release(el, b, host) { if (el.of === 'volume') host.onSound?.('press', el); },   // how loud it is now
    step(el, host, dx) { if (!dx) return false; settings.turn(el.of, dx); return true; },
    draw(g, b, el, { state, memory, dt, pointer }) {
      const { from, to } = RANGES[el.of], k = smooth(memory, state || over(b, pointer), dt), y = b.y + b.h / 2, right = b.x + b.w, start = right - TRACK[0], end = right - TRACK[1], x = start + (end - start) * (settings.now[el.of] - from) / (to - from);
      backing(g, b, k);
      write(g, el.text, b.x, y, { font: 'menu', color: k > 0.5 ? INK : 'rgba(241,239,233,.7)' });
      g.fillStyle = LINE; g.fillRect(start, y - 0.6, end - start, 1.2);
      g.fillStyle = INK; g.fillRect(start, y - 0.6, x - start, 1.2); g.fillRect(x - 1.2, y - 4 - k, 2.4, 8 + 2 * k);
      write(g, settings.say(el.of), right, y, { font: 'menu', color: INK, align: 1 });
    }
  },
  // Small text, one line
  'menu-note': { name: 'Note', size: [300, 12], make: { text: '' }, props: [], draw(g, b, el) { g.save(); g.globalAlpha *= 0.55; g.translate(b.x, b.y + b.h / 2); g.scale(0.72, 0.72); write(g, el.text, 0, 0, { font: 'menu', color: INK }); g.restore(); } },
  // One line with values from the data
  'menu-text': { name: 'Line', size: [300, 14], make: { text: '' }, props: [], draw(g, b, el, { data }) { write(g, fill(el.text, data), b.x, b.y + b.h / 2, { font: 'menu', color: INK }); } },
  // An action from keys.js and its keys, a click or Enter waits for a new one
  'menu-bind': {
    name: 'Key of an action', size: [174, 18], make: { text: '', of: '', action: '' }, props: [], step: () => false,
    draw(g, b, el, { state, memory, dt }) {
      const asked = keys.asking === el.of, k = smooth(memory, asked || !!state && !keys.asking, dt), y = b.y + b.h / 2;
      backing(g, b, k);
      write(g, el.text, b.x, y, { font: 'menu', color: k > 0.5 ? INK : 'rgba(241,239,233,.7)' });
      if (asked) return write(g, 'Press a key', b.x + b.w, y, { font: 'menu', color: '#ffd46e', align: 1 });
      // The first one is always seen, others only when they fit beside the name
      let x = b.x + b.w, room = b.w - measure(el.text, 'menu') - 8;
      const shown = keys.names(el.of).filter((key, i) => { const w = capWidth(key) + 3, fits = !i || w <= room; if (fits) room -= w; return fits; });
      for (const key of shown.reverse()) { x -= capWidth(key); keycap(g, key, x, y); x -= 3; }
    }
  },
  // Something the player writes, the value is data[value]. A click opens a real field over it, see duel/sheet.js. empty = what is there until then
  'menu-field': {
    name: 'Field', size: [240, 21], make: { text: '', value: '', empty: '', action: '' }, props: [], step: () => false,
    draw(g, b, el, { state, memory, dt, data }) {
      const k = smooth(memory, el.action && !!state, dt), y = b.y + b.h / 2, right = b.x + b.w, value = data[el.value];
      backing(g, b, k);
      write(g, el.text, b.x, y, { font: 'menu', color: k > 0.5 ? INK : 'rgba(241,239,233,.7)' });
      write(g, value || el.empty, right, y, { font: 'menu', color: value ? INK : DIM, align: 1, raw: !!value });
      if (el.action) { g.fillStyle = k ? INK : LINE; g.fillRect(right - 110, b.y + b.h - 2.5, 110, 0.7); }
    }
  },
  // Keys and what they do: rows = [[[key, ...], text], ...], a text alone is the name of a group. @action is its key
  'menu-keys': {
    name: 'Keys', size: [260, 240], make: { rows: [] }, props: [],
    draw(g, b, el) {
      let y = b.y + 9;
      for (const row of el.rows) {
        if (typeof row === 'string') {
          if (y > b.y + 9) y += 9;
          write(g, row, b.x, y, { font: 'menu-on', color: INK });
          g.fillStyle = LINE; g.fillRect(b.x, y + 10, b.w - 14, 0.6);
          y += 21;
          continue;
        }
        const [caps, text] = row;
        // Long names of keys are made smaller, so that they never reach the text
        const named = caps.map(withKeys), k = Math.min(1, 74 / (named.reduce((w, key) => w + capWidth(key) + 3, -3)));
        let x = 0;
        g.save(); g.translate(b.x, y); g.scale(k, k);
        for (const key of named) x += keycap(g, key, x, 0) + 3;
        g.restore();
        write(g, text, b.x + 78, y, { font: 'menu', color: INK });
        y += 17.5;
      }
    }
  }
};
export const elements = { ...own, ...achievementElements, ...assemblyElements, ...changeElements, ...crateElements, ...creditElements, ...filmElements, ...loadoutElements, ...wardrobeElements, ...modeElements, ...playerElements, ...shopElements };

const items = (list, top = 98) => list.map(([text, action, more], i) => ['menu-item', { name: text, ...at(50, top + i * 23, 130, 22), text, action, ...more }]);
// Music, in the main menu and in every pause at the same place
const PLAYER = ['menu-music', { name: 'Music', ...at(254, 306, WIDE, HIGH) }];
export const CHOICES = [['Sight', 'sight'], ['Muzzle', 'muzzle'], ['Laser & light', 'rail'], ['Gloves', 'gloves']];
// Rows of the settings. A slider is a number from settings.js, the others are in `choices` of range/shooter.js
export const SETTINGS = [['Volume', 'volume'], ['Music', 'music'], ['Mouse sensitivity', 'sense'], ['Aim', 'aiming'], ['Sprint', 'sprint'], ['Screen shake', 'effects'], ['First person', 'eyes'], ['View in rolls and flips', 'around'], ['Language', 'language'], ['Share my progress', 'telemetry', { show: 'measured' }]];
// The page Graphics of the settings, all in `choices` of range/shooter.js. [text, name, true] is only read
export const GRAPHICS = [['Fullscreen', 'fullscreen'], ['FPS limit', 'fps'], ['Now', 'drawn', true], null, ['Quality', 'quality'], ['Resolution', 'resolution'], ['Smooth edges', 'edges'], ['Shadows', 'shadows'], ['Shaded corners', 'corners'], ['Glow', 'glow'], ['Film colours', 'film']];
const PACK = ['Loadout', 'do:loadout'], CRATES = ['Crates', 'do:crates', { count: 'crates' }], FEATS = ['Achievements', 'do:achievements', { count: 'prizes' }], MORE = [['Settings', 'do:settings'], ['Controls', 'do:controls']], LEAVE = [['Main menu', 'do:menu']];
// Before a mode there is only Play, what can be set about it, and the way back to the other modes. The loadout, settings and controls are in the main menu and in a pause
const backTo = (action, y, more) => items([['Back', action, { key: 'Esc', ...more }]], y), play = (y, action, more) => ['menu-play', { name: 'Play', ...at(50, y, 130, 34), text: 'Play', action, ...more }];
const rows = (list, y) => list.map(([text, of, more], i) => ['menu-row', { name: text, ...at(50, y + i * 22, 240, 21), text, of, ...more }]);
// The first screen of the game
export const mainScreen = (id, name, title) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 44, 300, 38), text: title, font: 'menu-name' }],
  play(102, 'do:modes'), ...items([PACK, CRATES, FEATS, ...MORE, ['Credits', 'do:credits']], 146), ['brass', { ...at(500, 24, 90, 16), right: true }], PLAYER,
  ['menu-version', at(50, 332, 60, 16)]
]);
// Once before the main menu, only where the game can send anything (game/reports.js). The first button is the one Enter presses, so nobody allows it by skipping through
export const consentScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 44, 400, 38), text: 'Help make the game better?' }],
  ...['When the game tells me how far you got, I see where players get stuck.', '', 'It sends what you play (mode, map, difficulty, players,', 'weapon), how it ends, achievements, time played,', 'language, version and the website you play on.', 'A random number tells players apart, no name and no e-mail.', 'The data is kept by PostHog in the EU.'].flatMap((text, i) => text ? [['menu-text', { ...at(50, 92 + i * 16, 420, 14), text }]] : []),
  ...items([["Don't allow", 'do:refuse', { key: 'Esc' }], ['Allow', 'do:allow']], 218), ['menu-note', { ...at(50, 276, 400, 12), text: 'You can change it at any time in Settings' }]
]);
// In the place of the first screen for who plays for the first time, see tutorial/first.js. The language is here too, the rest of the settings can wait
export const welcomeScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 44, 300, 38), text: 'First time here?', font: 'menu-name' }], ['menu-text', { ...at(50, 82, 300, 14), text: 'Learn the moves in about five minutes' }],
  play(110, 'do:tutorial', { text: 'Start the tutorial', loads: 'tutorial_loading' }), ...items([['Skip it', 'do:untaught', { key: 'Esc' }]], 154), ...rows([['Language', 'language']], 196),
  ['menu-note', { ...at(50, 222, 300, 12), text: 'You find it later under Play' }]
]);
// Play: what can be played, see modes.js
export const modesScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-title', { ...at(50, 44, 300, 30), text: 'Play' }], ['menu-text', { ...at(400, 53, 74, 14), text: '{code_said}' }],   // a real field for the code is beside it, see duel/sheet.js
  ...MODES.map((mode, i) => { const { x, y, w, h } = cellOf(i); return ['menu-mode', { name: mode.name, ...at(x, y, w, h), of: mode.id, action: 'do:' + mode.id }]; }),
  ...items([['Back', 'do:back', { key: 'Esc' }]], 302)
]);
// Weapon assembly: one of the weapons is chosen, it lies on the table behind it
// most = how many weapons there are at most, data.picks says which ones
export const pickScreen = (id, name, title, most) => screen(id, name + ', choice of a weapon', [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 44, 300, 38), text: title, font: 'menu-name' }], ['menu-text', { ...at(50, 84, 300, 14), text: 'Choose a weapon' }],
  ...Array.from({ length: most }, (_, i) => ['assembly-weapon', { name: 'Weapon ' + (i + 1), ...at(254 + i % 2 * 175, 48 + Math.floor(i / 2) * 94, 161, 84), of: i, action: 'do:take-' + i, show: 'pick_' + i }]),
  ...backTo('do:modes', 112)
]);
// The game stands: list = items of the place, [text, action], instead = those in the place of the first of them when that one is not shown, note = a line under the title, packs = the loadout may be changed there
export const pauseScreen = (id, name, list, choices = CHOICES, title = 'Paused', instead = [], note = '', packs = true) => screen(id, name + ', paused', [
  ['menu-back', {}], ['menu-title', { ...at(50, 48, 300, 30), text: title, first: name }], ...items([['{go}', 'do:continue'], ...packs ? [PACK] : [], ...MORE, ...list, ...LEAVE]), ...items(instead, 190), ...note ? [['menu-text', { ...at(50, 78, 300, 14), text: note }]] : [],
  ...Object.values(SLOTS).map((name, i) => ['menu-weapon', { name, ...at(254 + i * 175, 88, 161, 70), i, action: 'do:weapon-' + i, key: String(i + 1) }]),
  ...choices.map(([text, of], i) => ['menu-row', { name: text, ...at(254, 186 + i * 22, 336, 21), text, of }]), PLAYER
]);
// The merchant between two floors of the zombie mode, see shop.js
export const shopScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['loadout-shade', {}], ['menu-title', { ...at(50, 20, 200, 30), text: 'Merchant' }], ['hud-cash', { ...at(490, 26, 100, 18), right: true }],
  ...Object.values(SLOTS).map((name, i) => ['shop-gun', { name, ...at(50 + i * 138, 58, 132, 34), i }]),
  ['shop-tabs', at(50, 100, 270, 16)], ['shop-grid', { ...at(50, 122, 270, 204), action: 'do:deal' }],
  ['shop-one', at(340, 176, 250, 122)], ['shop-deal', { ...at(340, 300, 250, 26), action: 'do:deal' }],
  ...items([['Leave', 'do:continue', { key: 'Esc' }]], 332)
]);
const cratesBeside = y => [['menu-item', { name: 'Crates', ...at(120, y, 130, 22), text: 'Crates', action: 'do:crates', count: 'crates' }], ['brass', at(200, y + 3, 90, 16)]];
const slots = person => Object.entries({ ...SLOTS, character: 'Character' }).map(([slot, name], i) => ['loadout-slot', { name, ...at(50 + i * 92, 54, 86, 38), slot, person, action: 'do:slot-' + slot, key: String(i + 1) }]);
// What the player takes into the game, see loadout.js: everything is on the left, the weapon itself hangs behind it on the right. note = the game goes on behind it instead, so there is only a picture and this line
const PANEL = [50, 122, 270, 204], packing = (person, note) => [['menu-back', {}], ['loadout-shade', {}], ['menu-title', { ...at(50, 20, 160, 30), text: 'Loadout' }], ...slots(person), ...items([['Back', 'do:back', { key: 'Esc', loads: 'packing' }]], 332), ...note ? [] : cratesBeside(332)];
export const loadoutScreen = (id, name, note = '') => screen(id, name, [
  ...packing(false, note), ...note ? [['loadout-picture', at(350, 110, 240, 100)], ['menu-text', { ...at(350, 226, 270, 14), text: note }]] : [['loadout-turn', at(334, 60, 286, 240)]],
  ['loadout-tabs', at(50, 100, 270, 16)], ['loadout-grid', { ...at(...PANEL), action: 'do:fit', show: 'loadout_things' }],
  ['loadout-areas', { ...at(50, 119, 270, 14), show: 'loadout_skin' }], ['loadout-grid', { ...at(50, 138, 270, 188), show: 'loadout_skin' }]
]);
// What the player looks like, see wardrobe.js. The fighter stands behind it on the right
export const characterScreen = (id, name, note = '') => screen(id, name, [
  ...packing(true, note), note ? ['menu-text', { ...at(350, 170, 270, 14), text: note }] : ['look-turn', at(390, 20, 210, 330)],
  ['look-tabs', at(50, 100, 270, 16)], ['look-parts', { ...at(...PANEL), show: 'look_all' }], ['look-styles', { ...at(50, 122, 270, 155), show: 'look_part' }], ['look-colours', { ...at(50, 281, 270, 48), show: 'look_part' }]
]);
// What the loadout does by itself, false = the place has to do it: Back goes from a part to all of them first, Enter on a weapon goes on to what can be put on it
export function packs(id, now) {
  if (id === 'fit') { desk.enter(); return true; }
  if (id.startsWith('slot-')) { const slot = id.slice(5); mirror.open(''); desk.open(slot === 'character' ? desk.slot : slot); return false; }
  return id === 'back' && (now.endsWith('-loadout') ? desk.back() : now.endsWith('-character') && mirror.back());
}
// Opening crates, see crates.js. The crate stands behind it on the right. data.crate = '' it waits, 'opening', 'won'
const shut = { show: 'crate_shut' }, won = { show: 'crate_won' };
export const cratesScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', shut], ['menu-shade', won], ['brass', { ...at(500, 24, 90, 16), right: true }],
  ['menu-title', { ...at(50, 44, 300, 30), text: 'Crates', ...shut }],
  ['crate-open', { name: 'Open', ...at(50, 88, 170, 34), text: 'Open', action: 'do:crate-open', key: ' ', ...shut }], ['crate-note', { ...at(50, 124, 250, 12), ...shut }], ['crate-odds', { ...at(50, 152, 210, 96), ...shut }],
  ['crate-won', { ...at(50, 88, 250, 98), ...won }], ...[['Use it now', 'do:crate-use', { show: 'crate_new' }], ['In use', '', { show: 'crate_used' }]].flatMap(i => items([i], 186)),
  ['crate-open', { name: 'Open another', ...at(50, 209, 170, 22), text: 'Open another', font: 'menu-item', action: 'do:crate-open', key: ' ', ...won }], ['crate-note', { ...at(50, 233, 250, 12), ...won }],
  ...[['Back', 'do:back', { key: 'Esc', loads: 'packing', ...shut }], ['Back', 'do:crate-close', { key: 'Esc', ...won }]].flatMap(i => items([i], 284)),
  ['crate-knock', { key: ' ', show: 'crate_opening' }], ...items([['Skip', 'do:crate-skip', { key: 'Esc', show: 'crate_opening' }]], 284)
]);
// What the player has achieved and brass for it, see achievements.js
export const achievementsScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 20, 200, 30), text: 'Achievements' }], ['feats-count', at(200, 29, 200, 14)], ['brass', { ...at(500, 24, 90, 16), right: true }],
  ['feats-tabs', at(50, 58, 540, 16)], ['feats', { ...at(50, 82, 540, 240), action: 'do:claim' }],
  ...items([['Back', 'do:back', { key: 'Esc' }]], 332), ['menu-item', { name: 'Claim all', ...at(120, 332, 130, 22), text: 'Claim all', action: 'do:claim-all', show: 'prizes' }]
]);
// Every version of the game and what was new in it, opened by the version under the list of the main menu. See changes.js
export const changesScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 48, 140, 30), text: 'Changes' }], ...items([['Back', 'do:back', { key: 'Esc' }]]), ['menu-changes', at(200, 40, 390, 280)]
]);
export const settingsScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-title', { ...at(50, 48, 300, 30), text: 'Settings' }], ...items([['Keys', 'do:keys'], ['Graphics', 'do:graphics'], ['Back', 'do:back', { key: 'Esc' }]]), ['menu-note', { ...at(50, 330, 300, 12), text: 'Songs: freemusicarchive.org and free-stock-music.com, authors and licences are in the player' }],
  ...SETTINGS.map(([text, of, more], i) => [RANGES[of] ? 'menu-slider' : 'menu-row', { name: text, ...at(254, 56 + i * 22, 336, 21), text, of, ...more }])
]);
// The page Keys of the settings: two columns of actions from keys.js
export const BINDS = [
  [['Forward', 'up'], ['Back|walk', 'down'], ['Left', 'left'], ['Right', 'right'], ['Sprint', 'run'], ['Jump', 'jump'], ['Crouch, slide', 'crouch'], ['Lie down', 'lie'], ['Dodge', 'dodge'], ['Lean left', 'leanLeft'], ['Lean right', 'leanRight'], ['Kick', 'kick'], ['Push away', 'shove']],
  [['Shoot', 'fire'], ['Aim', 'aim'], ...Object.values(SLOTS).map((name, i) => [name, 'weapon' + i]), ['Load', 'load'], ['Unload', 'unload'], ['Single or automatic', 'mode'], ['Next muzzle', 'muzzle'], ['Laser or light on, off', 'beam'], ['Look at the weapon', 'inspect'], ['Focus', 'slow'], ['Next gloves', 'gloves'], ['New paper', 'paper'], ['Scoreboard, upgrades', 'board']]
];
export const keysScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-title', { ...at(50, 48, 180, 30), text: 'Keys' }], ...items([['Default keys', 'do:keys-reset'], ['Back', 'do:settings', { key: 'Esc' }]]),
  ...BINDS.flatMap((list, i) => list.map(([text, of], n) => ['menu-bind', { name: text, ...at(222 + i * 194, 56 + n * 19, 174, 18), text, of, action: 'do:bind-' + of }])),
  ['menu-note', { ...at(222, 312, 368, 12), text: 'Click an action and press a key or a mouse button. Esc leaves it as it was' }]
]);
export const graphicsScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-title', { ...at(50, 48, 300, 30), text: 'Graphics' }], ...items([['Back', 'do:settings', { key: 'Esc' }]]),
  ...GRAPHICS.flatMap((row, i) => row ? [['menu-row', { name: row[0], ...at(254, 62 + i * 22 - (i > 3 ? 10 : 6), 336, 21), text: row[0], [row[2] ? 'value' : 'of']: row[1] }]] : []),
  ['menu-note', { ...at(254, 300, 336, 12), text: desktop?.free ? 'Unlimited draws more pictures than your monitor shows' : 'Never faster than your monitor refreshes, a limit only slows it down' }]
]);
// Before the zombies: which map, `best` = the best score there
export const deadScreen = (id, name, title) => screen(id, name + ', before it begins', [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 44, 300, 38), text: title, font: 'menu-name' }], ['menu-text', { ...at(50, 78, 300, 14), text: '{record}' }], play(94, 'do:play', { loads: 'loading' }), ...items([['{seek}', 'do:search'], ['Play with friends', 'do:friend']], 134),
  ...Object.keys(LISTS.undead).length > 1 ? [...rows([['Map', 'undead']], 188), ...backTo('do:modes', 226)] : backTo('do:modes', 188)   // one map is no choice
]);
// Zombies with friends, see arena/party.js. The host tells the code, the others write it into a field over the screen, duel/sheet.js. Whoever is there may begin, the rest comes later
export const partyScreen = (id, name, title) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 44, 300, 38), text: title, font: 'menu-name' }], ['menu-text', { ...at(50, 84, 300, 14), text: '{friend}' }],
  ['menu-title', { name: 'Code', ...at(50, 104, 120, 34), text: '{code}', font: 'menu-name', show: 'net_code' }], play(104, 'do:play', { show: 'net_coded', loads: 'loading', ...at(176, 104, 100, 34) }), play(104, 'do:play', { show: 'net_full', loads: 'loading' }),
  ...[['Copy the code', 'do:copy', { show: 'net_code' }], ['Get a new code', 'do:friend', { show: 'net_failed' }], ['Search again', 'do:search', { show: 'net_left' }]].flatMap(i => items([i], 140)),
  ['menu-text', { ...at(50, 174, 300, 14), text: 'Or write the code of your friend', show: 'net_alone' }], ...backTo('do:alone', 242)
]);
// Before a duel: the opponent stands on the right
export const readyScreen = (id, name, title) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 44, 300, 38), text: title, font: 'menu-name' }], ['menu-text', { ...at(50, 78, 300, 14), text: '{search}' }], play(94, 'do:continue', { loads: 'loading' }), ...items([['{seek}', 'do:search'], ['Play with a friend', 'do:friend', { show: 'pair' }]], 130), ...items([['Play with friends', 'do:friend', { show: 'many' }]], 153),
  ...rows([['Players', 'players', { show: 'free' }], ['Map', 'map'], ['Opponent difficulty', 'level'], ['Points to win', 'points'], ['Weapons', 'arms']], 180), ...backTo('do:modes', 317), ...items([['Names', 'do:names']], 294)
]);
// A duel with a friend, see duel/friend.js. One tells the code to the other, who writes it into a real field over it, see duel/sheet.js. Only the host chooses
export const friendScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 44, 300, 38), text: '{whom}', font: 'menu-name' }], ['menu-text', { ...at(50, 84, 300, 14), text: '{friend}' }],
  play(104, 'do:continue', { show: 'net_full', loads: 'loading' }), play(104, 'do:continue', { show: 'net_open', loads: 'loading', ...at(176, 104, 100, 34) }), ['menu-title', { name: 'Code', ...at(50, 104, 120, 34), text: '{code}', font: 'menu-name', show: 'net_code' }],
  ...[['Copy the code', 'do:copy', { show: 'net_code' }], ['Get a new code', 'do:friend', { show: 'net_failed' }], ['Search again', 'do:search', { show: 'net_left' }]].flatMap(i => items([i], 140)),
  ...items([['{swap}', 'do:trade', { show: 'net_teams' }]], 163),
  ['menu-text', { ...at(50, 174, 300, 14), text: 'Or write the code of your friend', show: 'net_alone' }],
  ...rows([['Map', 'map', { show: 'net_host' }], ['Points to win', 'points', { show: 'net_host' }], ['Weapons', 'arms', { show: 'net_host' }]], 242), ...rows([['Players', 'players', { show: 'net_sizes' }]], 220), ...rows([['Players', '', { value: 'size', show: 'net_sized' }]], 220), ...rows([['Map', '', { value: 'place', show: 'net_guest' }], ['Points to win', '', { value: 'goal', show: 'net_guest' }], ['Weapons', '', { value: 'arms', show: 'net_guest' }]], 242),
  ...items([['Names', 'do:names']], 309), ...backTo('do:alone', 332)
]);
// How the player and the teams are called, also while a match goes on. See ui/names.js
export const NAMED = { me: 122, mine: 144, theirs: 166 };   // where the fields are
export const namesScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 44, 300, 38), text: 'Names', font: 'menu-name' }], ['menu-text', { ...at(50, 84, 300, 14), text: 'Click a name to change it' }],
  ...[['Your name', 'me', { empty: 'You' }], ['Your team', 'mine', { show: 'teams' }], ['Other team', 'theirs', { show: 'names_free' }]].map(([text, of, more]) => ['menu-field', { name: text, ...at(50, NAMED[of], 240, 21), text, value: 'name_' + of, action: 'do:name-' + of, ...more }]),
  ['menu-field', { name: 'Other team', ...at(50, NAMED.theirs, 240, 21), text: 'Other team', value: 'name_theirs', show: 'names_set' }], ['menu-note', { ...at(50, 190, 300, 12), text: 'Its players name it', show: 'names_set' }],
  ...backTo('do:back', 212)
]);
// keys = two columns for menu-keys
export const controlsScreen = (id, name, keys) => screen(id, name, [
  ['menu-back', {}], ['menu-title', { ...at(50, 48, 300, 30), text: 'Controls' }], ...items([['Back', 'do:back', { key: 'Esc' }]]),
  ...keys.map((rows, i) => ['menu-keys', { ...at(170 + i * 226, 56, 220, 260), rows }])
]);
// Who made the game and whose things are in it, from data/credits.js
export const creditsScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 48, 130, 30), text: 'Credits' }], ['credits', at(190, 40, 400, 290)], ...items([['Back', 'do:back', { key: 'Esc' }]])
]);
// The end of a game: rows = [text, key of the data], list = more items
export { CRATES };
export const overScreen = (id, name, title, rows, list = []) => screen(id, name, [
  ['menu-back', {}], ['menu-title', { ...at(50, 48, 300, 30), text: title }], ...items([['Play again', 'do:again'], ...list, ...MORE, ...LEAVE]), ['brass', { ...at(500, 24, 90, 16), right: true }],
  ...rows.map(([text, value, y, more], i) => ['menu-row', { name: text, ...at(254, y ?? 98 + i * 22, 336, 21), text, value, ...more }])
]);
// The end of a duel: how it went and its replays, films.js. again = the friend wants another one
export const resultsScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 48, 300, 30), text: '{result}' }], ['menu-text', { ...at(50, 80, 300, 12), text: '{again}' }],
  ...items([['Play again', 'do:again'], ['Replays', 'do:films', { show: 'film' }], [CRATES[0], CRATES[1], { ...CRATES[2], show: 'alone' }], ['Change map', 'do:setup'], ...MORE, ...LEAVE]),
  ['brass', { ...at(500, 24, 90, 16), right: true }], ['menu-stats', at(354, 72, 236, 214)]
]);
export const filmsScreen = (id, name) => screen(id, name, [
  ['menu-back', {}], ['menu-shade', {}], ['menu-title', { ...at(50, 48, 140, 30), text: 'Replays' }], ...items([['Back', 'do:results', { key: 'Esc' }]]),
  ['menu-films', at(200, 40, 390, 280)], ['menu-text', { ...at(200, 330, 390, 14), text: '{filmnote}' }]
]);
// The game under a menu is blurred and dark. Only dark under Graphics, so that the player sees what a choice does
// bright = it is a picture to be seen, such as both fighters after a duel
export function behind(stage, on, bright = false) { stage.canvas.style.filter = !on ? '' : bright ? NEW_MENU ? 'brightness(.9)' : 'brightness(.62)' : stage.ui.screen.endsWith('-graphics') ? 'brightness(.5)' : 'blur(6px) brightness(.42) saturate(.7)'; }
