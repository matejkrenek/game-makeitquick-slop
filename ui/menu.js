// The menu over the standing game, the same in every place: a list on the left, weapons and choices on the right.
// Places give it a list of items, `screen` makes the screens and `behind` darkens the game under them
import { createElement as E, VERSION } from 'engine';
import { keycap, silhouette, write } from './draw.js';

const INK = '#f1efe9', DIM = 'rgba(241,239,233,.5)', LINE = 'rgba(241,239,233,.3)', QUIET = { press: '', hover: '' };
export const screen = (id, name, els) => ({ id, name, under: '', pan: 0, music: '', v: VERSION, els: els.map(([type, el], i) => ({ id: `${id}-${i}`, ...E(type, el) })) });
// From the left top corner of a picture 640 x 360. It is kept in the middle of a wider or a narrower one
const at = (x, y, w, h) => ({ a: 'cc', x: x + w / 2 - 320, y: y + h / 2 - 180, w, h });
const smooth = (m, on, dt) => m.lit = Math.max(0, Math.min(1, (m.lit ?? 0) + (on ? dt * 9 : -dt * 6)));

export const elements = {
  // Takes clicks beside everything else, so that one does not start the game by mistake
  'menu-back': { name: 'Background', size: [640, 360], full: true, make: { snd: QUIET }, props: [], at: () => ({}), press() {}, draw() {} },
  'menu-title': { name: 'Title', size: [300, 30], make: { text: '', first: '' }, props: [], draw(g, b, el, { data }) { write(g, el.first && !data.begun ? el.first : el.text, b.x, b.y + b.h / 2, { font: 'menu-title', color: INK }); } },
  'menu-item': {
    name: 'Item', size: [120, 22], make: { text: '', action: '', key: '' }, props: [], step: () => false,
    draw(g, b, el, { state, memory, dt, data }) {
      const k = smooth(memory, !!state, dt), text = el.text === '{go}' ? data.begun ? 'Continue' : 'Start' : el.text;
      g.globalAlpha = 0.55 + 0.45 * k;
      write(g, text, b.x + 4 * k, b.y + b.h / 2, { font: k > 0.5 ? 'menu-on' : 'menu-item', color: INK });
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
      const lit = el.of && (state || pointer && pointer[0] >= b.x && pointer[0] < b.x + b.w && pointer[1] >= b.y && pointer[1] < b.y + b.h), k = smooth(memory, lit, dt), y = b.y + b.h / 2, right = b.x + b.w;
      if (k) { g.fillStyle = `rgba(241,239,233,${0.09 * k})`; g.fillRect(b.x - 6, b.y, b.w + 12, b.h); }
      write(g, el.text, b.x, y, { font: 'menu', color: k > 0.5 ? INK : 'rgba(241,239,233,.7)' });
      write(g, el.of ? data.shooter.choices[el.of] : data[el.value], right - 10 * k, y, { font: 'menu', color: INK, align: 1 });
      if (k) { g.globalAlpha = k; g.strokeStyle = INK; g.lineWidth = 0.9; for (const [x, way] of [[right - 2, 1], [right - 100, -1]]) { g.beginPath(); g.moveTo(x - way * 1.5, y - 3); g.lineTo(x + way * 1.5, y); g.lineTo(x - way * 1.5, y + 3); g.stroke(); } }
    }
  },
  // Keys and what they do: rows = [[[key, ...], text], ...]
  'menu-keys': {
    name: 'Keys', size: [260, 240], make: { rows: [] }, props: [],
    draw(g, b, el) {
      el.rows.forEach(([keys, text], i) => {
        const y = b.y + 9 + i * 17.5;
        let x = b.x;
        for (const key of keys) x += keycap(g, key, x, y) + 3;
        write(g, text, b.x + 92, y, { font: 'menu', color: INK });
      });
    }
  }
};

const items = list => list.map(([text, action, more], i) => ['menu-item', { name: text, ...at(50, 98 + i * 23, 130, 22), text, action, ...more }]);
export const CHOICES = [['Sight', 'sight'], ['Gloves', 'gloves'], ['Screen shake', 'effects'], ['Picture', 'quality']];
// The game stands: list = items of the place, [text, action]
export const pauseScreen = (id, name, list, weapons) => screen(id, name + ', paused', [
  ['menu-back', {}], ['menu-title', { ...at(50, 48, 300, 30), text: 'Paused', first: name }], ...items([['{go}', 'do:continue'], ...list, ['Controls', 'do:controls']]),
  ...weapons.map((w, i) => { const wide = (336 + 14) / weapons.length, high = weapons.length > 1 ? 70 : 116; return ['menu-weapon', { name: w.name, ...at(254 + i * wide, 158 - high, wide - 14, high), i, action: 'do:weapon-' + i, key: String(i + 1) }]; }),
  ...CHOICES.map(([text, of], i) => ['menu-row', { name: text, ...at(254, 186 + i * 22, 336, 21), text, of }])
]);
// keys = two columns for menu-keys
export const controlsScreen = (id, name, keys) => screen(id, name, [
  ['menu-back', {}], ['menu-title', { ...at(50, 48, 300, 30), text: 'Controls' }], ...items([['Back', 'do:back', { key: 'Esc' }]]),
  ...keys.map((rows, i) => ['menu-keys', { ...at(170 + i * 226, 56, 220, 260), rows }])
]);
// The end of a game: rows = [text, key of the data]
export const overScreen = (id, name, title, rows) => screen(id, name, [
  ['menu-back', {}], ['menu-title', { ...at(50, 48, 300, 30), text: title }], ...items([['Play again', 'do:again'], ['Controls', 'do:controls']]),
  ...rows.map(([text, value], i) => ['menu-row', { name: text, ...at(254, 98 + i * 22, 336, 21), text, value }])
]);
// The game under a menu is blurred and dark
export function behind(stage, on) { stage.canvas.style.filter = on ? 'blur(6px) brightness(.42) saturate(.7)' : ''; }
