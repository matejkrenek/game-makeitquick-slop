// Range view: the player stands at the table, looks around, walks and aims
import { createElement as E, createStage3d, VERSION } from 'engine';
import { buildRange } from './build.js';

const QUALITY = ['auto', 'high', 'medium', 'low'];
const screen = (id, name, els) => ({ id, name, under: '', pan: 0, music: '', v: VERSION, els: els.map(([type, el], i) => ({ id: `${id}-${i}`, ...E(type, el) })) });
export const screens = () => [
  screen('range', 'Range', [['text', { name: 'Speed', a: 'rt', x: -8, y: 6, w: 160, h: 14, text: '{fps} fps', font: 'small', align: 1, edge: 'outline' }]]),
  screen('range-away', 'Range, paused', [
    ['text', { name: 'Start', a: 'cc', x: 0, y: -20, w: 320, h: 24, text: 'Click to walk', font: 'big', align: 0.5, edge: 'outline' }],
    ['text', { name: 'Controls', a: 'cc', x: 0, y: 4, w: 420, h: 16, text: 'WASD to walk, right button to aim, Esc to stop', font: 'small', align: 0.5, edge: 'outline' }],
    ...QUALITY.map((q, i) => ['button', { name: 'Quality ' + q, a: 'cb', x: -114 + i * 76, y: -24, w: 70, h: 20, text: q[0].toUpperCase() + q.slice(1), font: 'small', look: 'panel', align: 0.5, action: 'do:quality-' + q }])
  ])
];

export function createRangeStage(host) {
  return createStage3d(host, {
    live: ['range'], away: 'range-away', light: [0, 1.5, 0.1], data: { fps: 0 }, person: { x: 0, z: 0.05 },
    build: buildRange,
    update(dt, s) { s.data.fps = s.loop.fps; },
    onUse(el, kind, id, s) { if (kind === 'do' && id.startsWith('quality-')) { s.setQuality(id.slice(8)); return false; } }
  });
}
export function createRangeView(root) {
  let stage = null;
  return { show() { stage ??= createRangeStage(root); stage.start().catch(console.error); }, hide() { stage?.stop(); } };
}
