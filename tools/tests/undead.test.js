// The dead walk, crawl and strike without a joint that a human does not have, and their feet stay on the ground
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPuppets, PARTS } from '../../engine/3d/puppet.js';
import { over } from '../../engine/3d/joints.js';

const AT = { pelvis: [0, 0.9426, 0.0039], chest: [0, 0.2321, 0.0081], head: [0, 0.3565, -0.029], arm_L: [-0.1901, 0.2389, -0.0336], arm_R: [0.1901, 0.2389, -0.0336], fore: [0, -0.2568, 0], hand: [0, -0.265, 0], thigh_L: [-0.1109, 0, 0], thigh_R: [0.1109, 0, 0], shin: [0, -0.4339, 0], foot: [0, -0.4416, 0] };
const shape = new THREE.BoxGeometry(0.08, 0.0671, 0.2).translate(0, -0.0335, 0);
const model = { part: n => { const o = new THREE.Mesh(shape); o.position.set(...(AT[n] ?? AT[n.split('_')[0]])); return o; } };
const HUNG = [['chest', 'back', 'pelvis'], ['head', 'neck', 'chest'], ...['L', 'R'].flatMap(s => [['arm', 'shoulder', 'chest'], ['fore', 'elbow', 'arm'], ['thigh', 'hip', 'pelvis'], ['shin', 'knee', 'thigh']].map(([n, j, p]) => [`${n}_${s}`, j, p === 'chest' || p === 'pelvis' ? p : `${p}_${s}`]))];

function live(manner, speed, strike, seconds = 3) {
  const puppets = createPuppets(new THREE.Scene(), model, { draw: false }), one = puppets.add({}), seen = { low: Infinity, high: -Infinity, worst: 0, jaw: 0, landed: 0 };
  one.manner = manner;
  for (let t = 0; t < seconds; t += 1 / 60) {
    one.move(0, -speed, 1 / 60);
    if (strike && t > 0.5 && !one.striking) one.strike(strike);
    puppets.update(1 / 60);
    if (t < 0.6) continue;
    for (const p of PARTS) assert.ok(Number.isFinite(one.parts[p].x + one.turns[p].w), p);
    seen.low = Math.min(seen.low, one.parts.foot_L.y, one.parts.foot_R.y); seen.high = Math.max(seen.high, one.parts.head.y); seen.jaw = Math.max(seen.jaw, one.jaw);
    for (const [p, joint, on] of HUNG) seen.worst = Math.max(seen.worst, over(joint, p.endsWith('_L') ? -1 : 1, one.turns[on], one.turns[p]));
  }
  return seen;
}

test('Every gait keeps the joints of a human and the feet on the ground', () => {
  for (const [name, manner, speed] of [['shuffle', { gait: 'shamble', limp: 0.9, hunch: 0.4, reach: 0.6 }, 1], ['stand', { gait: 'shamble', limp: -0.5 }, 0], ['run', { gait: 'run', hunch: 0.35, wild: 0.9 }, 4.8], ['crawl', { gait: 'crawl' }, 0.7]]) {
    const seen = live(manner, speed);
    assert.ok(seen.worst < 0.02, `${name}: ${seen.worst} rad over`);
    assert.ok(seen.low > 0.03, `${name}: a foot at ${seen.low} m`);
    if (name === 'crawl') assert.ok(seen.high < 0.6, `head at ${seen.high} m`); else assert.ok(seen.high > 1.2, `${name}: head at ${seen.high} m`);
  }
});
test('Every strike keeps them too, and a bite opens the mouth', () => {
  for (const name of ['swipe', 'grab', 'slam', 'spit', 'scream']) for (const gait of ['shamble', 'crawl']) {
    const seen = live({ gait, hunch: 0.3 }, 0, { name, time: 1, lands: 0.5 });
    assert.ok(seen.worst < 0.02, `${name}: ${seen.worst} rad over`);
    if (gait === 'shamble' && name !== 'swipe') assert.ok(seen.jaw > 0.3, `${name}: ${seen.jaw}`);
  }
});
