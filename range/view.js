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

// Speed of the picture on the player's computer, for README: after 5 s of walking at one quality it is saved to the database as `trial/range-<quality>`
function createMeter() {
  let quality = '', time = 0, slow = 0, frames = 0;
  return (dt, { picture }) => {
    if (quality !== picture.quality) { quality = picture.quality; time = -2; frames = slow = 0; }   // the first 2 s after a change do not count
    const before = time;
    time += dt;
    if (time < 0 || before >= 5) return;
    frames++; slow = Math.max(slow, dt);
    if (time < 5) return;
    const gl = picture.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), { w, h } = picture.size;
    const doc = { fps: Math.round(frames / time), slowest: Math.round(slow * 1000), size: `${w} x ${h}`, gpu: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), at: new Date().toISOString() }, id = quality;
    window.claude?.use?.('db').then(db => db?.doc('trial/range-' + id).set(doc)).catch(console.error);
  };
}

export function createRangeStage(host) {
  return createStage3d(host, {
    live: ['range'], away: 'range-away', light: [0, 1.5, 0.1], data: { fps: 0 }, person: { x: 0, z: 0.05 },
    build: buildRange,
    frame: createMeter(),
    update(dt, s) { s.data.fps = s.loop.fps; },
    onUse(el, kind, id, s) { if (kind === 'do' && id.startsWith('quality-')) { s.setQuality(id.slice(8)); return false; } }
  });
}
export function createRangeView(root) {
  let stage = null;
  const note = Object.assign(document.createElement('p'), { textContent: 'Loading…' });   // surfaces take a few seconds to compute
  note.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;color:var(--dim)';
  root.append(note);
  return {
    show() {
      stage ??= createRangeStage(root);
      stage.start().then(() => note.remove(), e => { console.error(e); note.textContent = 'The range did not load: ' + e.message; });
    },
    hide() { stage?.stop(); }
  };
}
