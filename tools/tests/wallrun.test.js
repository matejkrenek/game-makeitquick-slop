// Running along a wall (3d/wallrun.js, 3d/person.js and 3d/moves/wallrun.js of the engine): when it begins and ends, that every kind comes, that nobody climbs up by it, and that the feet stay where they land
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { clearPose, createPose } from '../../engine/3d/moves/pose.js';
import { wallrun as createBody } from '../../engine/3d/moves/wallrun.js';
import { WALLRUNS, kinds, pickWallrun, startWallrun } from '../../engine/3d/wallrun.js';
import { STYLES } from '../../arena/style.js';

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

const FIGHTER = { eye: 1.62, low: 1.06, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2 }, DT = 1 / 120, AHEAD = { x: 0, y: -1 };
const box = (x0, y0, z0, x1, y1, z1) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
const RIGHT = box(0.45, 0, -40, 1.2, 4, 3), LEFT = box(-1.2, 0, -40, -0.45, 4, 3);
// Runs ahead and jumps at 0.7 s, keys(t, p) may say more
function run(walls, { hurry = true, move = AHEAD, seconds = 3, keys = () => {}, yaw = 0, ...more } = {}) {
  const p = createPerson({ ...FIGHTER, ...more }), log = { person: p, runs: [], steps: 0, ends: [], top: 0, near: 9 };
  p.yaw = yaw; p.walls.push(...walls);
  p.onWallRun = s => log.runs.push({ ...s, at: p.position.y }); p.onWallStep = () => log.steps++; p.onWallRunEnd = s => log.ends.push({ ...s });
  for (let t = 0, jumped = false; t < seconds; t += DT) {
    if (!jumped && t > 0.7) { jumped = true; p.jump(); }
    keys(t, p);
    p.update(DT, move, false, hurry);
    log.top = Math.max(log.top, p.position.y);
    for (const w of walls) log.near = Math.min(log.near, Math.max(w.min.x - p.position.x, p.position.x - w.max.x));
    assert.ok(p.position.y > -0.01 && Number.isFinite(p.position.x + p.position.y + p.position.z));
  }
  return log;
}

test('a jump beside a wall in a hurry goes on along it and ends on the ground', () => {
  for (const [walls, side] of [[[RIGHT], 1], [[LEFT], -1]]) {
    const { runs, steps, ends, top, near, person } = run(walls);
    assert.equal(runs.length, 1); assert.equal(runs[0].side, side); assert.equal(ends.length, 1);
    assert.ok(steps >= 3 && steps <= 7, `${steps} steps`); assert.ok(ends[0].gone > 3.5 && ends[0].gone < 7.5, `${ends[0].gone} m`);
    assert.ok(top > 0.4 && top < 1.1, `${top} m up`); assert.ok(near > 0.27, `${near} m from the wall`);
    assert.ok(!person.airborne && !person.wallrun);
  }
});
test('it needs a wall, a hurry and a way along it', () => {
  assert.equal(run([]).runs.length, 0);
  assert.equal(run([RIGHT], { hurry: false }).runs.length, 0);
  assert.equal(run([box(0.45, 0, -40, 1.2, 1.1, 3)]).runs.length, 0);                   // too low, that is for the vault
  assert.equal(run([box(0.45, 2.4, -40, 1.2, 4, 3)]).runs.length, 0);                   // nothing for the feet
  assert.equal(run([box(-5, 0, -4.6, 5, 4, -4)]).runs.length, 0);                       // straight at it
  assert.equal(run([box(1.4, 0, -40, 2, 4, 3)]).runs.length, 0);                        // too far
  assert.equal(run([RIGHT], { wallruns: false }).runs.length, 0);
});
test('it ends where the wall does, when the controls go away and by the keys', () => {
  const short = run([box(0.45, 0, -6, 1.2, 4, 3)]); assert.ok(short.ends[0].gone < 3.2 && short.person.position.z < -7);
  const away = run([RIGHT], { keys: (t, p) => { if (t > 1.1) p.yaw = 1.2; } }); assert.ok(away.ends[0].t < 0.6);
  const off = run([RIGHT], { keys: (t, p) => { if (t > 1.1 && p.wallrun) p.jump(); } }); assert.ok(off.ends[0].t < 0.45); assert.ok(off.person.position.x < -0.5, 'away from the wall');
  const down = run([RIGHT], { keys: (t, p) => { if (t > 1.1 && p.wallrun) p.duck(); } }); assert.ok(down.ends[0].t < 0.45);
});
test('nobody gets up a wall by it: each one only once until the ground', () => {
  for (const walls of [[RIGHT], [box(0.45, 0, -60, 1.2, 9, 3), box(-1.2, 0, -60, -0.45, 9, 3)]]) {
    const log = run(walls, { seconds: 8, keys: (t, p) => { if (t > 1 && Math.floor(t * 12) !== Math.floor((t - DT) * 12)) p.flip(AHEAD) || p.jump(); } });
    assert.ok(log.top < 2.6, `${log.top} m`);
  }
});
test('every kind comes, never the same twice, the hand on the wall only on the left and the arm out only on the right', () => {
  const seen = new Set();
  for (const side of [1, -1]) for (const low of [false, true]) {
    let last = '';
    for (let i = 0; i < 400; i++) {
      const k = pickWallrun({ side, speed: 5.5, low, fell: 0 }, last);
      assert.notEqual(k.id, last); assert.ok(k.hand !== 'wall' || side < 0); assert.ok(k.hand !== 'out' || side > 0);
      seen.add(last = k.id);
    }
  }
  assert.equal(seen.size, kinds.length); assert.ok(kinds.length >= 6); assert.ok(STYLES.wallrun.combo > 0);
});
test('a friend sees the same run at the same place', () => {
  const a = createPerson(FIGHTER), b = createPerson({ ...FIGHTER, outside: true }); a.walls.push(LEFT); b.walls.push(LEFT);
  let most = 0, told = null, seen = 0; a.onWallRun = s => { told = [s.id, s.seed]; };
  for (let t = 0; t < 2.6; t += DT) {
    if (t <= 0.7 && t + DT > 0.7) a.jump();
    a.update(DT, AHEAD, false, true);
    const { x, y, z } = a.position; b.led = { x, y, z, vx: a.gait.vx, vy: a.vy, vz: a.gait.vz, crouching: false, leaning: 0, air: a.airborne, walling: !!a.wallrun };
    if (a.wallrun && a.wallrun.t > 0.05 && told) { assert.ok(b.wallRun(told[0], { seed: told[1] })); told = null; }   // the word comes a little later than the place
    b.update(DT, AHEAD, false, true);
    if (a.wallrun && b.wallrun && !told) { seen++; assert.equal(b.wallrun.id, a.wallrun.id); most = Math.max(most, Math.abs(a.wallrun.steps - b.wallrun.steps)); }
  }
  assert.ok(seen > 60); assert.ok(most < 0.1, `${most} steps apart`); assert.equal(b.wallrun, null);
});
test('a foot on the wall stays where it landed, in every kind and on both sides', () => {
  const size = { hip: 0.94, upper: 0.434, lower: 0.442, ankle: 0.073, eyes: 1.62, thigh: 0.09, drop: -0.06 };
  for (const kind of kinds) for (const side of [1, -1]) {
    const body = createBody(), p = createPose(), s = { ...startWallrun(kind, { nx: -side, nz: 0, d: kind.off, x: 0, z: -1, side, top: 3, ahead: 20 }, { speed: 5.4, seed: 0.3 }), y: 0.5 };
    const b = { dt: DT, time: 0, aim: 0, pitch: 0, own: true, wallrun: s, size, hips: { x: 0.08 * side, y: 0.78, z: 0 }, sides: [['R', 1], ['L', -1]] };
    let slip = 0, planted = 0; const at = {};
    for (let t = 0; t < 1; t += DT) {
      s.t = t; s.steps += 5.4 * DT / s.stride; s.gone += 5.4 * DT;
      body.weight(b); clearPose(p); body.pose(p, b);
      for (const name of ['R', 'L']) {
        const f = p[name], z = f.z - s.gone;
        assert.ok(Math.hypot(f.x - b.hips.x, f.y + size.ankle - b.hips.y, f.z) < 1.05, `${kind.id} reaches ${name}`);
        assert.ok(f.x * side < kind.off, `${kind.id} in the wall`);
        if (f.limb === 0 && Math.abs(f.x * side - (kind.off - 0.1)) < 0.0004) { if (at[name] !== undefined) { slip = Math.max(slip, Math.abs(z - at[name])); planted++; } at[name] = z; } else delete at[name];
      }
    }
    assert.ok(planted > 30, `${kind.id} stands on the wall for ${planted} frames`); assert.ok(slip < 0.03, `${kind.id} slips by ${slip} m a frame`);
  }
  assert.ok(WALLRUNS['wall-run']);
});
