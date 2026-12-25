// Jumping again and again (3d/person.js and 3d/moves/jump.js of the engine): every landing is seen, and the same flip does not go around and around
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { jump as createJump } from '../../engine/3d/moves/jump.js';
import { clearPose, createPose } from '../../engine/3d/moves/pose.js';

const fake = `
class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(o) { return this.set(o.x, o.y, o.z); } add(o) { return this.set(this.x + o.x, this.y + o.y, this.z + o.z); } }
class Q { copy() { return this; } setFromEuler() { return this; } multiply() { return this; } premultiply() { return this; } }
class R { set() { return this; } }
class O { constructor() { this.position = new V(); this.rotation = new R(); this.quaternion = new Q(); this.layers = { set() {} }; } add() {} updateProjectionMatrix() {} updateMatrixWorld() {} }
export { V as Vector3, Q as Quaternion, R as Euler, R as Matrix4, O as Group, O as PerspectiveCamera };
export class Box3 { constructor(min, max) { this.min = min; this.max = max; } copy() { return this; } expandByScalar() { return this; } }
export class Ray { constructor() { this.origin = new V(); this.direction = new V(); } intersectBox() { return null; } }`;
registerHooks({ resolve: (name, context, next) => name === 'three' ? { url: 'data:text/javascript,' + encodeURIComponent(fake), shortCircuit: true } : next(name, context) });
const { createPerson } = await import('../../engine/3d/person.js');

const FIGHTER = { eye: 1.62, low: 1.06, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2 }, DT = 1 / 120;
const WAYS = { still: [{ x: 0, y: 0 }], walk: [{ x: 0, y: -1 }], run: [{ x: 0, y: -1 }, true], back: [{ x: 0, y: 1 }], side: [{ x: 1, y: 0 }, true] };
// The key every so many s, as stage.js reads it
function hammer(every, [move, hurry = false], seconds = 10) {
  const p = createPerson(FIGHTER), log = [], waits = []; let down = -1, next = 0.5;
  p.onStunt = s => log.push(s.kind.way); p.onJump = () => { if (down >= 0) waits.push(t - down); log.push('jump'); }; p.onLand = () => { down = t; };
  let t = 0; for (; t < seconds; t += DT) { if (t >= next) { next += every; p.flip(move) || p.jump(); } p.update(DT, move, false, hurry); }
  return { log, waits };
}

test('whoever hammers the key lands with the whole body before every jump, and still goes on jumping', () => {
  for (const [name, way] of Object.entries(WAYS)) for (const every of [0.08, 0.13, 0.2, 0.28]) {
    const { waits } = hammer(every, way), said = `${name} ${every}: ${Math.min(...waits)} to ${Math.max(...waits)}`;
    assert.ok(waits.length > 7 && Math.min(...waits) > 0.14 && Math.max(...waits) < 0.55, said);
  }
});
test('the same way of a flip comes only after jumps without one, another way at once', () => {
  for (const [name, way] of Object.entries(WAYS)) { const { log } = hammer(0.13, way), said = log.join(' '); assert.ok(/ahead|back|aside/.test(said) && !/(ahead|back|aside) jump \1/.test(said), `${name}: ${said}`); }
  const p = createPerson(FIGHTER), go = (s, move) => { for (let t = 0; t < s; t += DT) p.update(DT, move); }, [ahead] = WAYS.walk, [back] = WAYS.back;
  p.jump(); go(0.1, ahead); assert.ok(p.flip(ahead)); go(1.3, ahead); assert.ok(!p.stunting && !p.airborne);
  p.jump(); go(0.1, ahead); assert.ok(!p.flip(ahead) && p.flip(back));
  go(4, back); p.jump(); go(0.1, back); assert.ok(p.flip(back));
});
test('a jump out of a slide does not wait', () => {
  const p = createPerson(FIGHTER), go = s => { for (let t = 0; t < s; t += DT) p.update(DT, { x: 0, y: -1 }, false, true); };
  go(1.5); p.jump(); go(0.2); p.duck(); while (p.airborne) go(DT); go(0.03); assert.ok(p.sliding); p.jump(); go(0.03); assert.ok(p.airborne);
});

// The body itself, jumping five times with SETTLE between
function body(speed, times = 5) {
  const move = createJump(), p = createPose(), SIDES = [['R', 1], ['L', -1]], dt = 1 / 60, tops = [], seen = [];
  const b = { dt, sides: SIDES, size: { upper: 0.43, lower: 0.42, ankle: 0.075, thigh: 0.09, drop: 0 }, speed, vx: 0, vz: -speed, gx: 0, gz: -1, phase: 1, skip: 0, flying: false, airTime: 0, vy: 0, over: 0, landed: 9, fell: 0, hips: { x: 0, y: 0.9, z: 0.02 }, feet: { R: { x: 0.13, y: 0.075, z: 0.23 }, L: { x: -0.13, y: 0.075, z: -0.02 } } };
  const step = (air, vy, y) => {
    if (air) { b.airTime = b.flying ? b.airTime + dt : dt; b.vy = vy; b.over = y; b.fell = Math.max(0, -vy); } else { b.landed = b.flying ? 0 : b.landed + dt; b.vy = b.over = 0; }
    b.flying = air; clearPose(p); for (const [s, o] of SIDES) { p[s].x = o * 0.13; p[s].z = o * 0.125 + 0.1; }
    if (move.weight(b)) move.pose(p, b);
    b.hips.y = 0.9 + p.eyes.y;
    for (const [s] of SIDES) Object.assign(b.feet[s], { x: p[s].x, y: p[s].y + 0.075, z: p[s].z });
    seen.push({ y: y + p.eyes.y, bow: p.chest.pitch, R: p.R.y + y, L: p.L.y + y });
  };
  step(false, 0, 0);
  for (let i = 0; i < times; i++) {
    for (let vy = 2.9 - 9.81 * dt, y = vy * dt; y > 0; vy -= 9.81 * dt, y += vy * dt) { step(true, vy, y); if (Math.abs(vy) < 9.81 * dt / 2) tops.push([p.R.y, p.R.z, p.L.y, p.L.z]); }
    for (let t = 0; t < (speed ? 0.15 : 0.2); t += dt) step(false, 0, 0);
  }
  return { seen, tops };
}
test('no two jumps in a row look the same, and nothing jumps from one into the other', () => {
  for (const speed of [0, 5.6]) for (let n = 0; n < 20; n++) {
    const { seen, tops } = body(speed); assert.equal(tops.length, 5);
    tops.forEach((a, i) => i && assert.ok(Math.max(...a.map((v, j) => Math.abs(v - tops[i - 1][j]))) > 0.05, `${speed}: ${i}`));
    seen.forEach((s, i) => { if (!i) return; const was = seen[i - 1]; assert.ok(Math.abs(s.y - was.y) < 0.1 && Math.abs(s.bow - was.bow) < 0.12 && Math.min(s.R, s.L) > -0.001, `${speed}: frame ${i}, ${s.y - was.y}, ${s.bow - was.bow}, ${s.R} ${s.L}`); });
  }
});
