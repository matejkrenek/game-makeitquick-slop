// What hangs on the walls of the hospital, its doors, and small things on the floor: only seen, nobody is stopped by it. Each kind of room has its own
//   dress(kit, plan, rnd, written)   written = places of texts on walls [{ x, z }], nothing is hung over them
import * as THREE from 'three';
import { upright } from '../../duel/maps/large/kit.js';
import { cube, cyl, drape, teddy } from './hospital-rooms.js';
import { LIT, SHEETS as S, film, lit, sheet, telly } from './hospital-pictures.js';
import { WORDS, board } from './hospital-surfaces.js';
import { FRAME, STEEL, bottle, tube } from './hospital-things.js';
import { HIGH, SOUTH, T, middle, placeOf } from './plan.js';
import { bar, pipe } from './things.js';

const { PI, sin, cos, abs, max, min, floor } = Math, DARK = '#23282b';
const some = (tint, o) => ({ tint, edge: 0, ...o }), OFF = 0.026;   // m before the wall, over the dirt on it
const paper = (kit, i, w, h, u, y, turn = 0) => kit.put('posters', sheet(i, w, h), [u, y, OFF], { uv: 'own', turn: [0, 0, turn] });
const framed = (kit, i, w, h, y, tint) => { kit.box('trim', w + 0.07, h + 0.07, 0.035, [0, y - h / 2 - 0.035, 0.018], { tint, edge: 0.006 }); kit.put('posters', sheet(i, w, h), [0, y, 0.037], { uv: 'own' }); };
const hung = (kit, rnd, tint) => { const h = rnd.of(0.8, 1.05); drape(kit, 0.42, h, [0, 1.62, 0.07], { over: 0.1, overD: 0.02, fall: 1, tint }); };
const jar = (kit, rnd, u, y) => kit.put('glass', upright([[0, 0], [0, 0.05], [0.16, 0.05], [0.19, 0.04], [0.19, 0]], 12), [u, y, 0.13], { tint: rnd.pick(['#6b7a3a', '#8a5a2a', '#5a7f7a']) });

// ---- What hangs there: [m to the sides, from, to (m over the floor), drawing]. In a drawing x goes along the wall and z out of it
export const HANG = {
  poster: [0.5, 1.3, 2.05, (kit, rnd, use) => paper(kit, use(S.body, S.hands, S.heart, S.smoking, S.missing), 0.45, 0.6, 0, 1.7, rnd() < 0.3 ? rnd.of(-0.16, 0.16) : 0)],
  eyes: [0.5, 1.2, 2.1, kit => framed(kit, S.eyes, 0.45, 0.62, 1.68, '#5a6461')],
  body: [0.6, 1.1, 2.2, kit => framed(kit, S.body, 0.6, 0.85, 1.68, '#5c4530')],
  plan: [0.5, 1.3, 2.05, kit => framed(kit, S.escape, 0.42, 0.56, 1.66, '#2f7a4f')],
  drawings: [1.5, 1.05, 1.95, (kit, rnd) => { for (let i = 0; i < 5; i++) paper(kit, rnd.pick([S.house, S.family, S.monster]), 0.24, 0.32, -0.56 + i * 0.28, rnd.of(1.3, 1.7), rnd.of(-0.2, 0.2)); }],
  picture: [0.9, 1.35, 2.15, kit => framed(kit, S.lake, 0.42, 0.56, 1.75, '#6b4d33')],
  saint: [0.7, 1.2, 2.3, kit => framed(kit, S.saint, 0.52, 0.7, 1.78, '#8a6a2c')],
  danger: [0.45, 1.3, 1.95, (kit, rnd) => paper(kit, rnd.pick([S.danger, S.danger, S.voltage]), 0.36, 0.48, 0, 1.65)],
  voltage: [0.4, 1.3, 1.9, kit => paper(kit, S.voltage, 0.3, 0.4, 0, 1.65)],
  calendar: [0.4, 1.35, 1.95, kit => paper(kit, S.calendar, 0.32, 0.43, 0, 1.68)],
  // Cork with papers pinned to it
  notices: [1.3, 1.1, 2.05, (kit, rnd) => { kit.box('trim', 1.22, 0.84, 0.025, [0, 1.17, 0.013], { tint: '#6b4d33', edge: 0.005 }); kit.box('card', 1.14, 0.76, 0.01, [0, 1.21, 0.024], some('#9a7a4e')); for (let i = 0; i < 7; i++) { const u = -0.44 + (i % 4) * 0.28 + rnd.of(-0.03, 0.03), y = (i < 4 ? 1.77 : 1.4) + rnd.of(-0.03, 0.03); if (rnd() < 0.85) { kit.put('posters', sheet(rnd.pick([S.note, S.note, S.calendar, S.missing, S.escape, S.family]), 0.2, 0.27), [u, y, 0.032 + i * 0.0006], { uv: 'own', turn: [0, 0, rnd.of(-0.12, 0.12)] }); kit.box('plastic', 0.014, 0.014, 0.01, [u, y + 0.115, 0.036], some(rnd.pick(['#a3261a', '#2f5f7a', '#c9a24a']))); } } }],
  whiteboard: [1.7, 1.0, 2.1, (kit, rnd) => { kit.box('steel', 1.6, 0.98, 0.025, [0, 1.08, 0.013], { tint: STEEL, edge: 0.004 }); kit.box('white2', 1.53, 0.91, 0.006, [0, 1.115, 0.026], some('#d6dad4')); kit.box('steel', 0.8, 0.02, 0.07, [0, 1.05, 0.05], some(STEEL)); for (let j = 0; j < 6; j++) { let u = -0.68; for (let i = 0, n = 2 + floor(rnd() * 5); i < n; i++) { const w = rnd.of(0.05, 0.2); kit.box('dark', w, 0.012, 0.002, [u + w / 2, 1.88 - j * 0.12, 0.03], { edge: 0, tint: '#fff' }); u += w + 0.035; } } paper(kit, S.note, 0.2, 0.27, 0.55, 1.5, 0.08); }],
  // X-rays on a lamp
  lightbox: [1.5, 1.2, 1.95, (kit, rnd) => { kit.box('steel', 1.4, 0.62, 0.07, [0, 1.28, 0.035], { tint: '#c3cbc8', edge: 0.012 }); for (let i = 0, first = floor(rnd() * 4); i < 3; i++) if (rnd() < 0.85) kit.put('films', film((i + first) % 4, 0.42, 0.52), [-0.45 + i * 0.45, 1.59, 0.0715], { uv: 'own' }); else kit.box('off', 0.42, 0.52, 0.002, [-0.45 + i * 0.45, 1.33, 0.0705], { edge: 0, uv: 'own' }); }],
  extinguisher: [0.4, 0.5, 1.6, kit => { kit.put('steel', upright([[0, 0], [0, 0.075], [0.4, 0.075], [0.48, 0.03], [0.52, 0.03], [0.52, 0]], 14), [0, 0.7, 0.1], { tint: '#a3261a', hit: 'metal' }); kit.box('steel', 0.13, 0.03, 0.03, [0.02, 1.23, 0.1], some(DARK)); kit.put('rubber', pipe([[0.03, 1.2, 0.1], [0.12, 1.12, 0.12], [0.1, 0.85, 0.17]], 0.011, 5, 10), [0, 0, 0], { tint: DARK }); kit.box('plastic', 0.09, 0.12, 0.003, [0, 0.85, 0.175], some('#d6d0ba')); kit.box('trim', 0.22, 0.22, 0.006, [0, 1.36, 0.028], some('#a3261a')); kit.box('white2', 0.06, 0.12, 0.003, [0, 1.41, 0.034], some('#e4e4dc')); }],
  hose: [0.8, 0.8, 1.7, (kit, rnd) => { kit.box('steel', 0.7, 0.74, 0.12, [0, 0.9, 0.06], { tint: '#8f2a20', edge: 0.01, hit: 'metal' }); const open = rnd() < 0.4; kit.box(open ? 'dark' : 'glass', 0.56, 0.58, 0.006, [0, 0.98, 0.122], { edge: 0, tint: open ? '#fff' : '#3a4a4c' }); for (let i = 0; i < 4; i++) kit.put('cloth', new THREE.TorusGeometry(0.09 + i * 0.045, 0.02, 6, 24), [0, 1.27, 0.128], { tint: '#b9ae93' }); }],
  phone: [0.4, 1.0, 1.7, (kit, rnd) => { kit.box('plastic', 0.2, 0.27, 0.06, [0, 1.25, 0.03], { tint: '#5a5f58', edge: 0.02 }); kit.box('plastic', 0.1, 0.12, 0.01, [0.035, 1.3, 0.062], some('#c9c9bc')); const o = { tint: '#1f2324', edge: 0.015 }; if (rnd() < 0.5) kit.box('plastic', 0.05, 0.22, 0.045, [-0.065, 1.28, 0.075], o); else { kit.put('rubber', pipe([[-0.05, 1.27, 0.06], [-0.1, 0.9, 0.07], [0, 0.6, 0.08], [-0.02, 0.72, 0.09]], 0.008, 5, 18), [0, 0, 0], { tint: '#1f2324' }); kit.box('plastic', 0.05, 0.22, 0.045, [-0.02, 0.5, 0.09], o); } }],
  aid: [0.5, 1.2, 1.8, kit => { kit.box('steel', 0.4, 0.44, 0.13, [0, 1.28, 0.065], { tint: '#d3d6cc', edge: 0.015, hit: 'metal' }); kit.box('trim', 0.22, 0.07, 0.004, [0, 1.465, 0.132], some('#a3261a')); kit.box('trim', 0.07, 0.22, 0.004, [0, 1.39, 0.132], some('#a3261a')); }],
  soap: [0.3, 1.0, 1.5, kit => { kit.box('plastic', 0.12, 0.23, 0.1, [0, 1.15, 0.05], { tint: '#c9cbbd', edge: 0.02 }); kit.box('dark', 0.05, 0.02, 0.05, [0, 1.13, 0.07], { edge: 0 }); }],
  // A rail with sockets for oxygen over a bed
  gases: [1.5, 1.1, 1.75, (kit, rnd) => { kit.box('steel', 1.4, 0.2, 0.06, [0, 1.35, 0.03], { tint: '#b9c4c0', edge: 0.01 }); for (let i = 0; i < 4; i++) cyl(kit, 'plastic', 0.028, 0.035, [-0.5 + i * 0.16, 1.45, 0.07], { lie: 'z', tint: ['#d8dcd6', '#2f6b8c', '#c9a24a', '#30343a'][i], seg: 10 }); for (const u of [0.25, 0.4, 0.55]) kit.box('plastic', 0.09, 0.09, 0.01, [u, 1.405, 0.062], some('#d8dcd6')); kit.put('plastic', pipe([[-0.34, 1.45, 0.09], [-0.32, 1.2, 0.14], [-0.2, 1.0, 0.1], [-0.12, 0.7, 0.08]], 0.007, 5, 14), [0, 0, 0], { tint: '#7fae9f' }); kit.box('steel', 0.5, 0.05, 0.09, [0, 1.6, 0.045], { tint: FRAME, edge: 0.01 }); }],
  cupboard: [1.7, 1.4, 2.2, (kit, rnd) => { kit.box('steel', 1.6, 0.62, 0.3, [0, 1.48, 0.15], { tint: '#92a59e', edge: 0.008, hit: 'metal' }); for (let i = 0; i < 4; i++) { const u = -0.6 + i * 0.4; if (rnd() < 0.2) { kit.box('dark', 0.36, 0.54, 0.004, [u, 1.52, 0.301], { edge: 0 }); kit.within([u - 0.18, 1.5, 0.31], -1.1, () => kit.box('steel', 0.37, 0.58, 0.014, [0.185, 0, 0], { tint: '#a7b8b1', edge: 0.003 })); } else { kit.box('steel', 0.375, 0.58, 0.014, [u, 1.5, 0.305], { tint: '#a7b8b1', edge: 0.003 }); kit.box('steel', 0.1, 0.012, 0.02, [u, 1.54, 0.32], some('#e0e4e0')); } } }],
  shelf: [1.3, 1.4, 2.1, (kit, rnd) => { kit.box('steel', 1.2, 0.025, 0.24, [0, 1.55, 0.12], { tint: '#8d99a1', edge: 0, hit: 'metal' }); for (const u of [-0.5, 0.5]) kit.put('steel', new THREE.BoxGeometry(0.02, 0.02, 0.28), [u, 1.47, 0.1], { turn: [-0.7, 0, 0], tint: '#6f7c86' }); for (let i = 0; i < 7; i++) if (rnd() < 0.75) { const u = -0.5 + i * 0.165; if (rnd() < 0.4) jar(kit, rnd, u, 1.575); else bottle(kit, rnd, [u, 1.575, 0.13]); } }],
  hooks: [1.3, 0.7, 1.9, (kit, rnd) => { kit.box('trim', 1.2, 0.1, 0.025, [0, 1.62, 0.013], { tint: '#6b4d33' }); for (let i = 0; i < 4; i++) { const u = -0.45 + i * 0.3; kit.box('steel', 0.02, 0.05, 0.07, [u, 1.62, 0.05], some(STEEL)); if (rnd() < 0.55) kit.within([u, 0, 0.02], 0, () => hung(kit, rnd, rnd.pick(['#c9ccc0', '#c9ccc0', '#5f8f86', '#8f9fae', '#4a4a42']))); } }],
  fuses: [0.7, 0.9, HIGH, (kit, rnd) => { kit.box('steel', 0.5, 0.66, 0.13, [0, 1.12, 0.065], { tint: '#7d8b83', edge: 0.01, hit: 'metal' }); kit.put('posters', sheet(S.voltage, 0.17, 0.22), [0, 1.5, 0.132], { uv: 'own' }); for (const u of [-0.14, 0.02, 0.12]) cyl(kit, 'steel', 0.016, HIGH - 1.78, [u, 1.78, 0.05], { tint: '#8d99a1', seg: 7 }); kit.box(rnd() < 0.5 ? 'lampRed' : 'lampGreen', 0.025, 0.025, 0.008, [0.16, 1.7, 0.133], { edge: 0, uv: 'own' }); }],
  pipes: [0.7, 0, HIGH, (kit, rnd) => { for (const [i, tint] of ['#8a4a36', '#9aa39c', '#5f7a6a'].entries()) { const u = -0.2 + i * 0.18, r = [0.05, 0.035, 0.06][i]; cyl(kit, 'steel', r, HIGH, [u, 0, 0.09], { tint, seg: 10, hit: 'metal' }); for (const y of [0.4, 1.9]) cyl(kit, 'steel', r + 0.016, 0.05, [u, y, 0.09], { tint: '#4a4f50', seg: 10 }); } kit.put('steel', new THREE.TorusGeometry(0.07, 0.01, 5, 14), [-0.2, 1.2, 0.17], { tint: '#a3261a' }); }],
  vent: [0.8, 2.3, 2.95, kit => { kit.box('steel', 0.66, 0.42, 0.03, [0, 2.44, 0.015], { tint: '#9aa39c', edge: 0.005 }); for (let i = 0; i < 7; i++) kit.put('dark', new THREE.BoxGeometry(0.58, 0.022, 0.006), [0, 2.5 + i * 0.05, 0.031]); }],
  tv: [0.9, 1.7, 2.6, (kit, rnd) => { bar(kit, 'steel', [0, 2.45, 0.02], [0, 2.3, 0.2], 0.02, { tint: DARK }); kit.put('plastic', new THREE.BoxGeometry(0.72, 0.46, 0.06), [0, 2.2, 0.22], { turn: [0.16, 0, 0], tint: '#1d2122', hit: 'metal' }); kit.put('telly', telly('flat', 0.66, 0.39), [0, 2.195, 0.252], { uv: 'own', turn: [0.16, 0, 0] }); }],
  cross: [0.5, 1.6, 2.4, kit => { kit.box('trim', 0.05, 0.5, 0.03, [0, 1.75, 0.02], { tint: '#4a3322' }); kit.box('trim', 0.28, 0.05, 0.03, [0, 2.06, 0.02], { tint: '#4a3322' }); }],
  glass: [1.1, 0.9, 2.6, kit => { kit.box('trim', 0.98, 1.6, 0.06, [0, 0.98, 0.03], { tint: '#4a3f36', edge: 0.01 }); kit.put('shown', lit(LIT.window, 0.86, 1.48), [0, 1.78, 0.062], { uv: 'own' }); }],
  // Walls nobody can hurt themselves on
  padding: [1.26, 0.1, 2.2, (kit, rnd) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const u = -0.31 + i * 0.62, torn = rnd() < 0.12; kit.box('leather', 0.605, 0.685, torn ? 0.05 : 0.085, [u, 0.12 + j * 0.695, 0.03], { tint: torn ? '#c9b98f' : '#b3a98c', edge: 0.035, hit: 'cloth' }); if (!torn) for (const s of [-0.15, 0.15]) for (const t of [0.17, 0.51]) cyl(kit, 'leather', 0.014, 0.006, [u + s, 0.12 + j * 0.695 + t, 0.074], { lie: 'z', tint: '#5f5846', seg: 7 }); } }],
  ladder: [1.0, 0.1, 2.5, kit => { for (const s of [-1, 0, 1]) kit.box('trim', 0.05, 2.3, 0.1, [s * 0.44, 0.1, 0.06], { tint: '#a18a66', hit: 'wood' }); for (let i = 0; i < 12; i++) cyl(kit, 'trim', 0.016, 0.88, [0, 0.28 + i * 0.18, 0.1], { lie: 'x', tint: '#b59a70', seg: 7 }); }],
  tools: [1.3, 1.0, 2.0, (kit, rnd) => { kit.box('trim', 1.2, 0.8, 0.02, [0, 1.12, 0.01], { tint: '#5c5344' }); for (let i = 0; i < 7; i++) if (rnd() < 0.8) { const u = -0.48 + i * 0.16, h = rnd.of(0.2, 0.42); kit.box('trim', 0.03, h, 0.025, [u, 1.76 - h, 0.035], { tint: rnd.pick(['#8f2a20', '#a18a66', '#c7a524']), edge: 0.008 }); kit.box('steel', rnd.of(0.03, 0.11), 0.06, 0.03, [u, 1.76, 0.035], { tint: '#7d8785', edge: 0.006 }); } }],
  arrow: [1.1, 1.75, 2.15, null]   // drawn by dress(), it shows the way to the lift
};
// What is where, the more often it is named the more of it. A corridor takes `often` for each 10 m, a room for all of its walls
export const ON = {
  shop: ['poster', 'calendar', 'fuses', 'extinguisher', 'tv', 'hooks', 'poster', 'notices', 'pipes', 'danger', 'vent', 'tools'],
  corridor: ['poster', 'notices', 'extinguisher', 'phone', 'hose', 'poster', 'aid', 'plan', 'soap', 'vent', 'picture', 'fuses', 'arrow', 'poster', 'danger', 'whiteboard', 'pipes', 'hooks'],
  foyer: ['notices', 'plan', 'poster', 'picture', 'tv', 'extinguisher', 'aid', 'phone', 'poster', 'soap'],
  ward: ['gases', 'gases', 'picture', 'calendar', 'cross', 'tv', 'poster', 'soap', 'gases', 'hooks', 'poster'], laboratory: ['cupboard', 'shelf', 'danger', 'whiteboard', 'poster', 'cupboard', 'shelf', 'aid', 'vent', 'danger'], surgery: ['lightbox', 'gases', 'cupboard', 'soap', 'whiteboard', 'body', 'vent', 'danger', 'hooks', 'gases'],
  storage: ['fuses', 'pipes', 'shelf', 'tools', 'extinguisher', 'vent', 'shelf', 'danger', 'pipes'], canteen: ['tv', 'picture', 'notices', 'poster', 'calendar', 'picture', 'poster', 'extinguisher', 'vent'], morgue: ['pipes', 'danger', 'whiteboard', 'body', 'vent', 'shelf', 'hooks', 'soap', 'pipes'], office: ['picture', 'whiteboard', 'notices', 'calendar', 'hooks', 'picture', 'cupboard', 'picture', 'poster'],
  radiology: ['lightbox', 'lightbox', 'danger', 'body', 'whiteboard', 'danger', 'lightbox', 'vent', 'hooks'], pharmacy: ['cupboard', 'shelf', 'cupboard', 'poster', 'calendar', 'shelf', 'notices', 'aid', 'danger'], care: ['gases', 'gases', 'lightbox', 'gases', 'soap', 'whiteboard', 'aid', 'gases', 'vent', 'poster'], emergency: ['gases', 'lightbox', 'aid', 'gases', 'poster', 'phone', 'whiteboard', 'soap', 'gases', 'plan'],
  children: ['drawings', 'drawings', 'picture', 'drawings', 'eyes', 'drawings', 'hooks', 'drawings', 'poster', 'drawings'], chapel: ['glass', 'glass', 'saint', 'glass', 'saint', 'cross', 'glass', 'saint', 'notices', 'glass'], laundry: ['pipes', 'hooks', 'shelf', 'pipes', 'fuses', 'vent', 'poster', 'hooks', 'vent', 'shelf'], boiler: ['pipes', 'tools', 'voltage', 'pipes', 'fuses', 'extinguisher', 'pipes', 'vent', 'tools', 'voltage', 'pipes'],
  dentist: ['lightbox', 'poster', 'cupboard', 'eyes', 'soap', 'picture', 'cupboard', 'calendar', 'poster'], washroom: ['pipes', 'soap', 'poster', 'soap', 'vent', 'pipes', 'hooks', 'vent'], therapy: ['ladder', 'ladder', 'body', 'poster', 'ladder', 'hooks', 'whiteboard', 'poster', 'tv'], archive: ['notices', 'fuses', 'picture', 'vent', 'calendar', 'pipes', 'extinguisher'], kitchen: ['cupboard', 'shelf', 'cupboard', 'poster', 'extinguisher', 'vent', 'shelf', 'calendar', 'hooks'],
  staff: ['hooks', 'notices', 'picture', 'calendar', 'cupboard', 'hooks', 'poster', 'picture', 'plan'], isolation: ['padding', 'padding', 'padding', 'padding', 'padding', 'padding', 'padding', 'padding', 'cross', 'padding', 'padding', 'padding', 'body']
};
// Things that hide the wall behind them up to this height, others about 1.1 m
const TALL = { locker: 2, wide: 2, files: 1.95, shelf: 2.1, long: 2.1, vending: 1.9, drawers: 2.3, tray: 2.3, curtain: 2.1, monitor: 1.95, fume: 3.1, stove: 3.1, xray: 2.6, bay: 2.1, care: 2, oxygen: 1.5, switchboard: 3.1, tank: 3.1, pump: 1.7, washers: 3.1, cubicles: 2.1, sinks: 2.05, urinals: 1.5, bookcase: 2.05, stacks: 2.1, stafflockers: 2, fridge: 2.05, buffet: 1.55, tv: 1.5, bunk: 1.8, kiosk: 1.7, altar: 3, stall: 3.1, armoury: 3.1, boxes: 1.65, pallet: 1.15, heap: 1.5, balls: 1.5, ventilator: 1.5, dental: 2.1, pillar: 3.1, strapped: 1.7, dollhouse: 1.5, bench: 1.35, treadmill: 1.4, sofa: 0.95, cleaning: 1.5, bedside: 1.2, bed: 1.15, restraint: 1.15 };

// Both sides of every wall, with what is on them already: from, to, low and high
function sidesOf({ edges, zones, items, gates }, written) {
  const list = [];
  for (const e of edges) {
    if (e.open) continue;
    for (const s of [-1, 1]) {
      const zone = s < 0 ? e.low : e.high;
      if (zone < 0) continue;
      const face = e.z + s * T / 2, taken = e.holes.map(h => [h.at - h.w / 2 - (h.kind === 'gate' ? 0.75 : h.kind === 'window' ? 0.32 : 0.14), h.at + h.w / 2 + (h.kind === 'gate' ? 0.75 : h.kind === 'window' ? 0.32 : 0.14), 0, h.kind === 'window' ? 2.55 : HIGH]), [k, q] = e.turn ? [0, 1] : [1, 0];
      for (const it of items) if (it.zone === zone && (s > 0 ? it.rect[k] - face : face - it.rect[k + 2]) < 0.32) taken.push([it.rect[q] - 0.04, it.rect[q + 2] + 0.04, 0, TALL[it.id] ?? 1.1]);
      for (const o of written) if (abs((e.turn ? o.x : o.z) - face) < 0.1) { const u = e.turn ? o.z : o.x; taken.push([u - 1.35, u + 1.35, 1.6, 2.4]); }
      list.push({ e, s, zone, face, taken, from: e.from + T / 2 + 0.05, to: e.to - T / 2 - 0.05, turn: e.turn ? s * PI / 2 : s > 0 ? 0 : PI });
    }
  }
  return list;
}
const free = (o, a, b, y0, y1) => a >= o.from && b <= o.to && !o.taken.some(t => a < t[1] && b > t[0] && y0 < t[3] && y1 > t[2]);
const on = (kit, o, u, fn) => kit.within(o.e.turn ? [o.face, 0, u] : [u, 0, o.face], o.turn, fn);

export function dress(kit, plan, rnd, written = []) {
  const { zones, items } = plan, sides = sidesOf(plan, written), lift = [0, SOUTH - 2], seen = new Map();
  const place = (o, id, u) => {
    const [w, y0, y1, draw] = HANG[id];
    if (!free(o, u - w / 2, u + w / 2, y0, y1)) return false;
    o.taken.push([u - w / 2 - 0.12, u + w / 2 + 0.12, y0, y1]);
    // The picture that was seen here least often
    const use = (...all) => { const i = all.map(v => [(seen.get(v) ?? 0) + rnd() * 0.5, v]).sort((a, b) => a[0] - b[0])[0][1]; seen.set(i, (seen.get(i) ?? 0) + 1); return i; };
    on(kit, o, u, () => id === 'arrow' ? arrow(kit, o, u, lift) : draw(kit, rnd, use));
    return true;
  };
  doors(kit, plan, sides, rnd);
  zones.forEach((zone, i) => {
    const mine = sides.filter(o => o.zone === i), long = mine.reduce((n, o) => n + o.to - o.from, 0), list = ON[zone.type] ?? ON.office, n = Math.round(zone.kind === 'corridor' ? long / 2.6 : max(7, long / 3.4));
    if (!mine.length) return;
    // What gives oxygen belongs over a bed
    for (const it of items) if (it.zone === i && ['bed', 'bedside', 'care', 'smallbed'].includes(it.id) && zone.type !== 'children') for (const o of mine) if (o.taken.length && abs(sin(it.turn - o.turn)) < 0.1 && cos(it.turn - o.turn) > 0) { const u = it.at[o.e.turn ? 1 : 0], near = abs((o.e.turn ? it.at[0] : it.at[1]) - o.face) < 1.4; if (near && it.id !== 'care' && rnd() < 0.8) place(o, 'gases', u); }
    for (let k = 0; k < n; k++) for (let t = 0; t < 7; t++) { const o = mine[floor(rnd() * mine.length)]; if (place(o, list[k % list.length], rnd.of(o.from, o.to))) break; }
    if (zone.kind === 'corridor') for (const o of mine) rail(kit, o);
  });
  zones.forEach((zone, i) => scatter(kit, plan, zone, i, rnd));
  above(kit, plan, rnd);
}
export function handrail(kit, long) { kit.box('trim', long - 0.1, 0.11, 0.035, [0, 0.86, 0.085], { tint: '#6b5138', edge: 0.012 }); for (let k = 0, n = Math.ceil(long / 1.6) + 1; k < n; k++) kit.box('steel', 0.04, 0.05, 0.07, [(-0.5 + k / (n - 1)) * (long - 0.4), 0.89, 0.035], some('#8d9896')); }
// Something to hold on to along a corridor, wherever the wall is free
function rail(kit, o) {
  // Things along another part of the corridor are in the list too, a rail to them would go across the doors of the neighbours
  const cuts = o.taken.filter(t => t[2] < 1 && t[3] > 0.8 && t[1] > o.from && t[0] < o.to).sort((a, b) => a[0] - b[0]);
  let from = o.from;
  for (const [a, b] of [...cuts, [o.to, o.to]]) {
    const long = a - from;
    if (long > 0.9) on(kit, o, from + long / 2, () => handrail(kit, long));
    from = max(from, b);
  }
}
// The way to the lift, on a green board
function arrow(kit, o, u, [lx, lz]) {
  arrowBoard(kit, (o.e.turn ? -o.s * (lz - u) : o.s * (lx - u)) > 0 ? 1 : -1);
}
// s = 1 to the right, -1 to the left
export function arrowBoard(kit, s) {
  kit.box('steel', 1.0, 0.26, 0.02, [0, 1.82, 0.012], { tint: '#7a2a1c', edge: 0.005 }); kit.put('sign', board(WORDS.indexOf('LIFT'), 1.15, 0.17), [-s * 0.13, 1.95, 0.034], { uv: 'own', tint: '#f0e6da' });
  const g = new THREE.Shape(); g.moveTo(0.09, 0); g.lineTo(-0.05, 0.075); g.lineTo(-0.05, 0.03); g.lineTo(-0.13, 0.03); g.lineTo(-0.13, -0.03); g.lineTo(-0.05, -0.03); g.lineTo(-0.05, -0.075); kit.put('trim', new THREE.ShapeGeometry(g), [s * 0.33, 1.95, 0.0235], { tint: '#f0e6da', turn: [0, 0, s > 0 ? 0 : PI] });
}

// ---- Doors that stand open along the wall, and one here and there that hangs or lies
export function leaf(kit, w, tint) {
  kit.box('trim', w, 2.26, 0.045, [0, 0.02, 0.02], { tint, hit: 'wood', edge: 0.006 }); kit.box('steel', w - 0.06, 0.26, 0.004, [0, 0.06, 0.044], some('#9aa39f')); kit.box('steel', 0.07, 0.3, 0.004, [0, 1.0, 0.044], some('#9aa39f'));
  cyl(kit, 'steel', 0.17, 0.012, [0, 1.62, 0.046], { lie: 'z', tint: '#8d9896', seg: 22 }); cyl(kit, 'glass', 0.14, 0.006, [0, 1.62, 0.053], { lie: 'z', tint: '#2a3a3c', seg: 22 });
}
function doors(kit, { edges, zones }, sides, rnd) {
  for (const e of edges) for (const h of e.holes) {
    if (h.kind !== 'door' || h.w > 1.8 || rnd() < 0.15) continue;
    const both = sides.filter(o => o.e === e), room = both.filter(o => zones[o.zone].kind !== 'corridor'), o = rnd.pick(room.length ? room : both), tint = { children: '#b98a3a', boiler: '#5f6664', chapel: '#5f4530', isolation: '#8a8f8a' }[zones[o.zone].type] ?? rnd.pick(['#6f8f94', '#8a7f62', '#7f9a86']), w = h.w / 2 - 0.02;
    for (const s of [-1, 1]) {
      const a = h.at + s * (h.w / 2 + 0.1), b = a + s * w;
      if (rnd() < 0.12 || !free({ ...o, taken: o.taken.filter(t => !(t[0] < h.at && t[1] > h.at)) }, min(a, b), max(a, b), 0, 2.3)) continue;
      o.taken.push([min(a, b), max(a, b) + 0.02, 0, 2.35]);
      on(kit, o, (a + b) / 2, () => kit.within([0, 0, 0.035], rnd() < 0.3 ? rnd.of(-0.03, 0.03) : 0, () => {
        leaf(kit, w, tint);
      }));
    }
  }
}

// ---- Small things on the floor. What lies in each kind of room
const chunk = (kit, rnd, x, z, tint = '#b3b5a6') => kit.put('plaster', new THREE.DodecahedronGeometry(rnd.of(0.02, 0.07), 0), [x, 0.02, z], { turn: [rnd() * 3, rnd() * 3, 0], tint, scale: [1, 0.6, 1] });
export const LIE = {
  rubble: (kit, rnd) => { for (let i = 0; i < 12; i++) { const a = rnd() * 6.3, d = rnd() ** 0.6 * 0.55; chunk(kit, rnd, cos(a) * d, sin(a) * d); } kit.put('panels', new THREE.BoxGeometry(0.4, 0.02, 0.32), [0.05, 0.05, 0], { turn: [0.12, rnd() * 3, 0.08], tint: '#b9bbae' }); },
  shards: (kit, rnd) => { for (let i = 0; i < 14; i++) { const a = rnd() * 6.3, d = rnd() ** 0.7 * 0.45, g = new THREE.CircleGeometry(rnd.of(0.015, 0.05), 3).rotateX(-PI / 2); kit.put('glass', g, [cos(a) * d, 0.009, sin(a) * d], { uv: 'own', turn: rnd() * 6, tint: '#a9c3c4' }); } },
  bottles: (kit, rnd) => { for (let i = 0; i < 4; i++) { const h = rnd.of(0.12, 0.22), r = rnd.of(0.025, 0.04), g = upright([[0, 0], [0, r], [h * 0.65, r], [h * 0.8, r * 0.4], [h, r * 0.4], [h, 0]], 10).rotateZ(PI / 2); kit.put('glass', g, [rnd.of(-0.35, 0.35), r, rnd.of(-0.35, 0.35)], { turn: rnd() * 6, tint: rnd.pick(['#4a2a12', '#7c8f86', '#2f6b52']) }); } },
  pills: (kit, rnd) => { const h = 0.1, g = new THREE.CylinderGeometry(0.03, 0.03, h, 10).rotateZ(PI / 2); kit.put('plastic', g, [0, 0.03, 0], { tint: '#b8642a' }); kit.put('white2', new THREE.CylinderGeometry(0.032, 0.032, 0.02, 10), [0.13, 0.01, 0.07], { tint: '#dcdcd2' }); for (let i = 0; i < 12; i++) kit.put('white2', new THREE.CylinderGeometry(0.009, 0.009, 0.006, 6), [0.08 + rnd() * 0.25, 0.005, rnd.of(-0.12, 0.12)], { tint: rnd.pick(['#dcdcd2', '#dcdcd2', '#a3483a']) }); },
  linen: (kit, rnd) => { const g = new THREE.PlaneGeometry(0.9, 0.7, 12, 10).rotateX(-PI / 2), p = g.attributes.position, k = rnd() * 9; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = max(0, 1 - (x / 0.45) ** 2) * max(0, 1 - (z / 0.35) ** 2); p.setY(i, 0.008 + e * (0.07 + 0.05 * sin(x * 21 + k) * cos(z * 17 + k))); } g.computeVertexNormals(); kit.put('cloth', g, [0, 0, 0], { tint: rnd.pick(['#c9ccc0', '#b9beb0', '#8fae9f', '#7a3a34']) }); },
  files: (kit, rnd) => { for (let i = 0; i < 9; i++) kit.put('paper', new THREE.PlaneGeometry(0.21, 0.297).rotateX(-PI / 2), [rnd.of(-0.45, 0.45), 0.01 + i * 0.0015, rnd.of(-0.4, 0.4)], { uv: 'own', turn: rnd() * 6, tint: rnd.pick(['#c9c7b8', '#d6d5cb', '#c9b98f']) }); for (let i = 0; i < 3; i++) kit.box('card', 0.24, 0.02, 0.31, [rnd.of(-0.3, 0.3), 0.006, rnd.of(-0.3, 0.3)], some(rnd.pick(['#a8854a', '#54616b', '#6d3a30']), { turn: rnd() * 6 })); },
  toys: (kit, rnd) => { for (let i = 0; i < 7; i++) cube(kit, rnd, [rnd.of(-0.45, 0.45), 0, rnd.of(-0.45, 0.45)]); teddy(kit, [rnd.of(-0.2, 0.2), 0, rnd.of(-0.2, 0.2)], rnd() * 6, rnd.pick(['#8a5f38', '#b39a86', '#6b6f78'])); },
  ball: (kit, rnd) => { kit.put('rubber', new THREE.SphereGeometry(0.11, 16, 10), [0, 0.11, 0], { tint: rnd.pick(['#8f3a2e', '#2f5f7a', '#a8842c']) }); kit.put('posters', sheet(rnd.pick([S.house, S.family, S.monster]), 0.24, 0.32).rotateX(-PI / 2), [0.35, 0.01, 0.1], { uv: 'own', turn: rnd() * 6 }); },
  shoes: (kit, rnd) => { for (const s of [0, 1]) kit.within([s * 0.13 + rnd.of(-0.05, 0.05), 0, rnd.of(-0.1, 0.1)], rnd.of(-0.8, 0.8), () => { const tint = '#c9c7b8'; kit.box('rubber', 0.085, 0.022, 0.26, [0, 0, 0], { tint: '#3a3f40', edge: 0.008 }); kit.box('leather', 0.08, 0.05, 0.13, [0, 0.02, 0.06], { tint, edge: 0.02 }); }); },
  crutches: (kit, rnd) => { for (const s of [0, 1]) kit.within([s * 0.25, 0.02, s * 0.1], rnd.of(-0.4, 0.4), () => { tube(kit, [[-0.03, 0, -0.6], [-0.03, 0, 0.2], [0, 0, 0.6]], 0.011); tube(kit, [[0.09, 0, -0.6], [0.09, 0, 0.2], [0.03, 0, 0.6]], 0.011); kit.box('rubber', 0.18, 0.04, 0.05, [0.03, -0.01, -0.61], { tint: DARK }); }); },
  fallen: kit => { kit.put('steel', new THREE.CylinderGeometry(0.012, 0.012, 1.8, 7).rotateX(PI / 2), [0, 0.1, 0], { tint: STEEL }); for (let i = 0; i < 5; i++) { const a = i * 1.2566; bar(kit, 'steel', [0, 0.14, 0.9], [cos(a) * 0.24, 0.24 + sin(a) * 0.22, 0.96], 0.011, { tint: STEEL }); } kit.box('plastic', 0.13, 0.03, 0.2, [0.12, 0, -0.85], { tint: '#cfd8d2', edge: 0.012 }); kit.put('wet', new THREE.PlaneGeometry(0.9, 0.7).rotateX(-PI / 2), [0.2, 0.005, -0.8], { uv: 'own' }); },
  cable: (kit, rnd) => { const p = Array.from({ length: 7 }, (_, i) => [-0.9 + i * 0.3, 0.014, rnd.of(-0.28, 0.28)]); kit.put('rubber', pipe(p, 0.012, 5, 30), [0, 0, 0], { tint: rnd.pick(['#17191a', '#8f2a20', '#b08a1c']) }); },
  cans: (kit, rnd) => { for (let i = 0; i < 5; i++) { const up = rnd() < 0.4, r = 0.035; cyl(kit, 'steel', r, 0.11, [rnd.of(-0.35, 0.35), up ? 0 : r, rnd.of(-0.35, 0.35)], { ...up ? {} : { lie: rnd.pick(['x', 'z']) }, tint: rnd.pick(['#a3261a', '#2f5f7a', '#9aa3a3', '#7a8a3a']), seg: 10 }); } kit.box('plastic', 0.42, 0.015, 0.3, [0.1, 0, 0.05], { tint: '#8a5a3c', edge: 0.005, turn: rnd() * 3 }); },
  bucket: (kit, rnd) => { kit.put('plastic', upright([[0, 0], [0, 0.11], [0.26, 0.145], [0.26, 0.135], [0.02, 0.1], [0.02, 0]], 16).rotateZ(PI / 2), [0.1, 0.13, 0], { tint: '#2f5f7a' }); kit.put('wet', new THREE.PlaneGeometry(1.4, 1).rotateX(-PI / 2), [-0.5, 0.005, 0], { uv: 'own' }); },
  bones: (kit, rnd) => { for (let i = 0; i < 6; i++) kit.box('steel', 0.012, 0.006, rnd.of(0.12, 0.2), [rnd.of(-0.3, 0.3), 0.006, rnd.of(-0.3, 0.3)], some('#d3d9d6', { turn: rnd() * 6 })); kit.put('steel', upright([[0, 0], [0, 0.1], [0.05, 0.16], [0.055, 0.16], [0.01, 0.09], [0.01, 0]], 16), [0.1, 0, 0.1], { tint: STEEL }); kit.box('cloth', 0.24, 0.012, 0.16, [-0.1, 0, 0.12], { tint: '#6a1712', edge: 0.005, turn: rnd() * 3 }); }
};
export const FLOOR = {
  shop: ['cans', 'files', 'cable', 'cans'],
  corridor: ['rubble', 'files', 'linen', 'shards', 'fallen', 'shoes', 'crutches', 'cable', 'bottles'], foyer: ['files', 'files', 'rubble', 'cans', 'shoes', 'crutches'], ward: ['linen', 'pills', 'fallen', 'shoes', 'linen', 'crutches', 'bones'], laboratory: ['shards', 'bottles', 'files', 'shards'], surgery: ['bones', 'bones', 'linen', 'shards', 'fallen'], storage: ['rubble', 'files', 'cans', 'cable', 'linen'],
  canteen: ['cans', 'cans', 'shards', 'cans', 'files'], morgue: ['linen', 'bones', 'shoes', 'bucket'], office: ['files', 'files', 'files', 'cans', 'cable'], radiology: ['cable', 'files', 'linen', 'cable'], pharmacy: ['pills', 'pills', 'bottles', 'shards', 'pills', 'files'], care: ['fallen', 'linen', 'cable', 'pills', 'bones'], emergency: ['linen', 'bones', 'fallen', 'shards', 'crutches', 'shoes'], children: ['toys', 'toys', 'ball', 'toys', 'linen', 'ball'],
  chapel: ['files', 'rubble', 'shards', 'files'], laundry: ['linen', 'linen', 'linen', 'bucket', 'linen'], boiler: ['rubble', 'cable', 'cans', 'bucket', 'rubble'], dentist: ['bones', 'files', 'shards', 'pills'], washroom: ['bucket', 'shards', 'linen', 'rubble'], therapy: ['ball', 'crutches', 'ball', 'linen', 'shoes', 'crutches'], archive: ['files', 'files', 'files', 'files', 'rubble'], kitchen: ['cans', 'shards', 'bottles', 'cans', 'bucket'], staff: ['cans', 'shoes', 'files', 'cans', 'bottles'], isolation: ['linen', 'shoes', 'rubble', 'pills']
};
function scatter(kit, { items, edges }, { rect: [x0, z0, x1, z1], type }, i, rnd) {
  const size = (x1 - x0) * (z1 - z0), list = FLOOR[type] ?? FLOOR.office, off = floor(rnd() * list.length), put = [];
  for (let k = 0, n = Math.round(min(9, size / 11)); k < n; k++) for (let t = 0; t < 8; t++) {
    // Rather along walls than where everybody walks
    let x = rnd.of(x0 + 0.65, x1 - 0.65), z = rnd.of(z0 + 0.65, z1 - 0.65);
    if (rnd() < 0.55) { if (rnd() < 0.5) x = rnd() < 0.5 ? x0 + 0.7 : x1 - 0.7; else z = rnd() < 0.5 ? z0 + 0.7 : z1 - 0.7; }
    if (items.some(it => it.zone === i && x > it.rect[0] - 0.42 && x < it.rect[2] + 0.42 && z > it.rect[1] - 0.42 && z < it.rect[3] + 0.42) || put.some(p => abs(p[0] - x) + abs(p[1] - z) < 1.4)) continue;
    if (edges.some(e => e.holes.some(h => { const [u, v] = placeOf(e, h.at); return abs(u - x) < 1.1 && abs(v - z) < 1.1; }))) continue;
    put.push([x, z]); kit.within([x, 0, z], rnd() * 6, () => LIE[list[(k + off) % list.length]](kit, rnd)); break;
  }
}

// ---- Under the ceiling: fans, ducts, cables
export function fan(kit, rnd) { cyl(kit, 'steel', 0.015, 0.36, [0, HIGH - 0.36, 0], { tint: '#6b5138', seg: 7 }); cyl(kit, 'steel', 0.09, 0.1, [0, HIGH - 0.45, 0], { tint: '#6b5138', seg: 16 }); for (let i = 0; i < 4; i++) if (rnd() < 0.9) kit.within([0, HIGH - 0.41, 0], i * PI / 2, () => kit.put('trim', new THREE.BoxGeometry(0.55, 0.012, 0.13), [0.38, 0, 0], { turn: [0.2, 0, rnd() < 0.15 ? -0.4 : 0], tint: '#7d6a50' })); }
export function duct(kit, long, z) { cyl(kit, 'steel', 0.19, long, [0, HIGH - 0.27, z], { lie: 'x', tint: '#9aa39f', seg: 16 }); for (let u = -long / 2 + 0.6; u < long / 2; u += 1.5) cyl(kit, 'steel', 0.205, 0.05, [u, HIGH - 0.27, z], { lie: 'x', tint: '#7d8785', seg: 16 }); }
export function hotPipes(kit, long, z) { for (const [i, tint] of ['#8a4a36', '#5f7a6a', '#8a4a36', '#b08a1c'].entries()) cyl(kit, 'steel', [0.07, 0.05, 0.045, 0.03][i], long, [0, HIGH - 0.14 - (i % 2) * 0.1, z + i * 0.24], { lie: 'x', tint, seg: 10 }); }
// Cables hang out of it in three places between x0 and x1
export function cableTray(kit, x0, x1, z, rnd) { kit.box('steel', x1 - x0 - 0.3, 0.05, 0.22, [(x0 + x1) / 2, HIGH - 0.13, z], some('#6f7c86')); for (let i = 0; i < 3; i++) { const u = rnd.of(x0 + 2, x1 - 2), l = rnd.of(0.5, 1); kit.put('rubber', pipe([[u - l, HIGH - 0.1, z], [u - l * 0.4, HIGH - 0.34, z - 0.04], [u + l * 0.4, HIGH - 0.38, z], [u + l, HIGH - 0.1, z]], 0.013, 5, 16), [0, 0, 0], { tint: '#17191a' }); } }
function above(kit, { zones }, rnd) {
  for (const o of zones) {
    const [x0, z0, x1, z1] = o.rect, w = x1 - x0, d = z1 - z0, far = w > d, [cx, cz] = middle(o.rect);
    if (['canteen', 'ward', 'chapel', 'staff', 'therapy'].includes(o.type)) for (const s of [-1, 1]) kit.within([cx + (far ? s * w * 0.27 : 0), 0, cz + (far ? 0 : s * d * 0.27)], rnd() * 3, () => fan(kit, rnd));
    if (['boiler', 'laundry', 'kitchen', 'laboratory', 'storage', 'morgue'].includes(o.type)) kit.within([cx, 0, cz], far ? 0 : PI / 2, () => {
      const long = max(w, d) - 0.3, side = min(w, d) / 2 - 0.55;
      duct(kit, long, side);
      if (o.type === 'boiler') hotPipes(kit, long, -side);
    });
    // A tray with cables on the other side of a corridor than the pipes
    if (o.kind === 'corridor' && far) cableTray(kit, x0, x1, z1 - 0.3, rnd);
  }
}
