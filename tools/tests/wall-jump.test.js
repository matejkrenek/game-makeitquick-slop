// Off a wall in the air (3d/moves/wall-jump.js and `wallJump` in 3d/person.js of the engine): when it comes, where it goes, what may follow, and what another game sees
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { STUNTS, startStunt, stuntFree } from '../../engine/3d/stunts.js';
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

const FIGHTER = { eye: 1.62, low: 1.06, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2 }, DT = 1 / 120, STILL = { x: 0, y: 0 }, AHEAD = { x: 0, y: -1 }, BACK = { x: 0, y: 1 }, RIGHT = { x: 1, y: 0 }, LEFT = { x: -1, y: 0 };
const run = (p, seconds, move = STILL, hurry = false, each) => { for (let t = 0; t < seconds; t += DT) { p.update(DT, move, false, hurry); each?.(); } };
const wall = (x0, x1, z0, z1, high = 6) => ({ min: { x: x0, y: 0, z: z0 }, max: { x: x1, y: high, z: z1 } });
const RIGHTWARD = wall(0.75, 1.05, -40, 5), LEFTWARD = wall(-1.35, -1.05, -40, 5), FRONT = wall(-3, 3, -3.8, -3.5), REAR = wall(-3, 3, 1.5, 1.8);
const someone = (...walls) => { const p = createPerson(FIGHTER); p.walls.push(...walls); return p; };
// Along the wall on the right, at the wall in front, or back against the one behind, up to the moment the key is pressed
const beside = (...more) => { const p = createPerson({ ...FIGHTER, wallruns: false }); p.walls.push(RIGHTWARD, ...more); run(p, 0.8, { x: 0.12, y: -1 }, true); p.jump(); run(p, 0.2, { x: 0.12, y: -1 }, true); return p; };
const before = () => { const p = someone(FRONT); run(p, 0.5, AHEAD, true); p.jump(); run(p, 0.22, AHEAD, true); return p; };
const behind = () => { const p = someone(REAR); run(p, 0.5, BACK); p.jump(); run(p, 0.25, BACK); return p; };
const KINDS = Object.values(STUNTS).filter(k => k.of === 'wall');
const until = (p, done, move = STILL, most = 3) => { let t = 0; while (!done() && t < most) { p.update(DT, move, false, true); t += DT; } return t; };

test('the wall says which way it goes: over to the other side, back or ahead, and always away from it', () => {
  for (const [make, move, way, away] of [[beside, { x: 0.12, y: -1 }, 'aside', p => -p.position.x], [before, AHEAD, 'back', p => p.position.z], [behind, BACK, 'ahead', p => -p.position.z]]) {
    const p = make(), from = away(p), y = p.position.y; let whole = null; p.onStuntEnd = (k, w) => whole = w;
    assert.ok(p.wallJump(move), way); assert.equal(p.stunting.kind.way, way); assert.ok(!p.stunting.kind.flips);
    until(p, () => p.stunting.off); assert.ok(p.airborne);
    let top = 0; until(p, () => !p.airborne, STILL); assert.ok(away(p) - from > 1.4, `${way} ${away(p) - from}`);
    run(p, 0.4); assert.ok(whole && !p.stunting && p.position.y === 0 && Math.abs(p.height - 1.62) < 0.03, way);
  }
});
test('each variant leaves the ground higher than a jump, never goes into the wall and the eyes never jump', () => {
  for (const kind of KINDS) {
    const p = kind.way === 'aside' ? beside() : kind.way === 'back' ? before() : behind(); let top = 0, jump = 0, was = p.position.y + p.height;
    assert.ok(p.stunt(kind.id, { move: kind.flips ? BACK : AHEAD }), kind.id);
    run(p, 1.6, STILL, false, () => { const y = p.position.y + p.height, { x, z } = p.position; top = Math.max(top, p.position.y); jump = Math.max(jump, Math.abs(y - was)); was = y; if (kind.way === 'aside') assert.ok(x < 0.75 - 0.2, `${kind.id} ${x}`); else assert.ok(kind.way === 'back' ? z > -3.5 + 0.2 : z < 1.5 - 0.2, `${kind.id} ${z}`); });
    assert.ok(top > 0.7 && top < 1.6, `${kind.id} ${top}`); assert.ok(jump < 0.12, `${kind.id} ${jump}`); assert.ok(!p.airborne && !p.stunting, kind.id);
  }
});
test('several variants come by chance and not the same one twice', () => {
  const seen = new Set(); let last = '';
  for (let i = 0; i < 40; i++) { const p = i % 2 ? before() : beside(); assert.ok(p.wallJump(AHEAD)); seen.add(p.stunting.id); }
  assert.ok(seen.size >= 4, [...seen].join());
  const p = someone(LEFTWARD, RIGHTWARD); for (let i = 0; i < 6; i++) { run(p, 0.6, RIGHT); p.jump(); run(p, 0.2, RIGHT); if (p.wallJump(RIGHT)) { assert.notEqual(p.stunting.id, last); last = p.stunting.id; } run(p, 1.2, LEFT); }
});
test('nothing without a wall, on the ground, away from it or lying', () => {
  const free = someone(); free.jump(); run(free, 0.2, AHEAD); assert.equal(free.wallJump(AHEAD), false); assert.ok(free.flip(AHEAD));
  const stands = someone(RIGHTWARD); run(stands, 0.5, RIGHT); assert.equal(stands.wallJump(RIGHT), false);
  const leaves = someone(FRONT); run(leaves, 1, AHEAD, true); run(leaves, 0.1, BACK); leaves.jump(); run(leaves, 0.2, BACK); assert.equal(leaves.wallJump(BACK), false);
  const low = someone(wall(-3, 3, -3.8, -3.5, 0.5)); run(low, 0.5, AHEAD, true); low.jump(); run(low, 0.22, AHEAD, true); low.wallJump(AHEAD); assert.notEqual(low.stunting?.kind.of, 'wall');
});
test('pressed a moment too early it waits for the wall, pulled back from it is a flip', () => {
  const p = someone(FRONT); run(p, 0.36, AHEAD, true); p.jump(); run(p, 0.1, AHEAD, true); let waited = p.wallJump(AHEAD); if (!waited) run(p, 0.2, AHEAD, true); assert.equal(p.stunting?.kind.of, 'wall');
  const flips = before(); assert.ok(flips.wallJump(BACK)); assert.equal(flips.stunting.id, 'wall-flip');
});
test('one wall does not lead up, two do, three times at most and each lower', () => {
  const one = beside(); assert.ok(one.wallJump({ x: 0.12, y: -1 })); until(one, () => one.stunting.off); run(one, 0.12, RIGHT); assert.equal(one.wallJump(RIGHT), false);
  const narrow = someone(wall(0.6, 0.9, -9, 9), wall(-0.9, -0.6, -9, 9)); let pushes = 0, top = 0, side = RIGHT; run(narrow, 0.3); narrow.jump(); run(narrow, 0.15, side);
  for (let t = 0; t < 4 && narrow.airborne; t += DT) { if (narrow.wallJump(side)) { pushes++; side = side === RIGHT ? LEFT : RIGHT; until(narrow, () => !narrow.stunting || narrow.stunting.off, side); } narrow.update(DT, side, false, true); top = Math.max(top, narrow.position.y); }
  assert.equal(pushes, 3); assert.ok(top > 1.4 && top < 2.6, `${top}`);
  run(narrow, 0.6); run(narrow, 0.4, RIGHT); narrow.jump(); until(narrow, () => narrow.airborne); run(narrow, 0.15, RIGHT); assert.ok(narrow.wallJump(RIGHT), 'on the ground it begins again');
});
test('in the air after it a flip, a dodge, a slide and a jump may follow', () => {
  const off = () => { const p = beside(); p.wallJump({ x: 0.12, y: -1 }); until(p, () => p.stunting.off && stuntFree(p.stunting), AHEAD); return p; };
  const flip = off(); assert.ok(flip.flip(AHEAD)); assert.equal(flip.stunting.kind.of, 'flip');
  const slide = off(); slide.duck(); until(slide, () => slide.sliding, AHEAD); assert.ok(slide.sliding);
  const jump = off(); until(jump, () => jump.stunting?.left < 0.08 || !jump.airborne, AHEAD); jump.jump(); until(jump, () => !jump.airborne, AHEAD); run(jump, 0.3, AHEAD, true); assert.ok(jump.airborne);
});
test('out of a run along a wall over to the other one, where the next run begins', () => {
  const p = someone(RIGHTWARD, wall(-2.4, -2.1, -40, 5)); let runs = []; p.onWallRun = r => runs.push(r.nx); run(p, 0.8, { x: 0.12, y: -1 }, true); p.jump(); until(p, () => p.wallrun, { x: 0.12, y: -1 }); run(p, 0.35, AHEAD, true);
  assert.ok(p.wallrun); assert.ok(p.wallJump(AHEAD)); assert.ok(!p.wallrun && p.stunting.kind.of === 'wall' && p.stunting.nx === -1);
  until(p, () => p.wallrun, { x: -0.35, y: -1 }, 1.2); assert.deepEqual(runs, [-1, 1]); assert.ok(p.wallJump({ x: -0.3, y: -1 })); assert.equal(p.stunting.nx, 1);
  let top = 0; until(p, () => !p.airborne, AHEAD); assert.ok(p.speed > 3);
});
test('it does not make anybody quicker than a sprint', () => {
  const p = someone(RIGHTWARD, LEFTWARD); run(p, 1, AHEAD, true); const z = p.position.z; let side = RIGHT;
  for (let t = 0, wait = 0; t < 5; t += DT) { if (!p.airborne) p.jump(); else if (p.wallJump(side)) side = side === RIGHT ? LEFT : RIGHT; p.update(DT, { x: side.x * 0.5, y: -0.86 }, false, true); }
  assert.ok((z - p.position.z) / 5 < FIGHTER.runSpeed * 1.08, `${(z - p.position.z) / 5}`);
});
test('somebody else sees the same: the variant and the way go by the seed', () => {
  const p = beside(); p.wallJump({ x: 0.12, y: -1 }); const { id, seed, x, z, vary } = p.stunting;
  const friend = someone(RIGHTWARD); friend.position.set(p.position.x, p.position.y, p.position.z); friend.yaw = p.yaw;
  friend.led = { x: p.position.x, y: p.position.y, z: p.position.z, vx: 0, vy: 0, vz: 0, air: true, yaw: 0, pitch: 0 };
  assert.ok(friend.stunt(id, { seed })); assert.equal(friend.stunting.id, id); assert.ok(Math.hypot(friend.stunting.x - x, friend.stunting.z - z) < 0.02 && friend.stunting.nx === p.stunting.nx);
  assert.ok(friend.stunting.vary.every((v, i) => Math.abs(v - vary[i]) < 0.02));
});
test('a foot is told when it meets the wall and when it leaves it', () => {
  const p = beside(), said = []; p.onWall = (s, push) => said.push(push); p.stunt('wall-steps', { move: AHEAD }); run(p, 0.5); assert.deepEqual(said, [false, false, true]);
});
test('the feet stay on their places on the wall while the body goes past, soles to it', () => {
  const size = { hip: 0.94, upper: 0.434, lower: 0.442, ankle: 0.073, thigh: 0.111, drop: 0 }, b = { own: false, aim: 0, sides: [['R', 1], ['L', -1]], size, hips: { x: 0, y: 0.92, z: 0 }, over: 1, dt: DT };
  for (const kind of KINDS) for (const side of [1, -1]) {
    const [nx, nz, tx, tz] = kind.way === 'aside' ? [-side, 0, 0, -1] : [0, kind.way === 'back' ? 1 : -1, 1, 0], t = kind.touches.at(-1) + 0.01, at = (gone, now) => {
      const p = clearPose(createPose()), s = Object.assign(startStunt(kind, { side, vary: [0, 0, 0] }), { wall: {}, nx, nz, tx, tz, slide: 2, gap: 0.45, along: gone, rise: 0, t: now }); kind.pose(p, b, s); return p;
    };
    const p = at(0, t), q = at(0.1, t), feet = ['R', 'L'].filter(f => (-p[f].x * nx - p[f].z * nz) > 0.28);
    assert.ok(feet.length >= 1, `${kind.id} ${side}`);
    for (const f of feet) { const far = 0.45 + p[f].x * nx + p[f].z * nz; assert.ok(far > 0.05 && far < 0.18, `${kind.id} ${f} ${far}`); assert.ok(Math.abs((p[f].x - q[f].x) * tx + (p[f].z - q[f].z) * tz - 0.1) < 0.02, `${kind.id} ${f}`); }
  }
});

test('nothing leads out of a room with a low ceiling, whatever is pressed in it', () => {
  const box = (x0, y0, z0, x1, y1, z1) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } }), { random } = Math;
  let seed = 5;
  Math.random = () => (seed = seed * 1664525 + 1013904223 >>> 0) / 2 ** 32;
  try {
    // As the range: 5 x 17 m, the ceiling at 2.85 m, so a push off a wall takes the head to it
    const p = someone(box(-2.5, 2.85, -14, 2.5, 3.05, 3), box(-2.7, -0.1, -14, -2.5, 2.9, 3), box(2.5, -0.1, -14, 2.7, 2.9, 3), box(-2.7, -0.1, 3, 2.7, 2.9, 3.2), box(-2.7, -0.1, -14.2, 2.7, 2.9, -14));
    let move = AHEAD, hurry = true, wait = 0, pushes = 0, high = 0;
    p.onStunt = ({ kind }) => { pushes += kind.of === 'wall'; };
    for (let i = 0; i < 60 * 240; i++) {
      if (Math.random() < 0.03) { const a = Math.floor(Math.random() * 8) * Math.PI / 4; move = { x: Math.sin(a), y: -Math.cos(a) }; hurry = Math.random() < 0.7; p.yaw += Math.random() - 0.5; }
      if ((wait -= 1 / 60) < 0) { wait = 0.15 + Math.random() * 0.5; p.wallJump(move) || p.flip(move) || p.jump(); }
      p.update(1 / 60, move, false, hurry);
      const { x, y, z } = p.position;
      high = Math.max(high, y);
      assert.ok(Math.abs(x) < 2.5 && z < 3 && z > -14 && y < 1.8, `out at ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`);
    }
    assert.ok(pushes > 50 && high > 1.1, `${pushes} pushes, up to ${high}`);
  } finally { Math.random = random; }
});
