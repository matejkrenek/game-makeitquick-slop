// Flips and vaults that go wrong (`clumsy` of the engine): how one lands, stays lying, gets up, and what another game sees
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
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

const FIGHTER = { eye: 1.62, low: 1.06, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2 }, DT = 1 / 120, STILL = { x: 0, y: 0 }, AHEAD = { x: 0, y: -1 }, BACK = { x: 0, y: 1 }, RIGHT = { x: 1, y: 0 };
const run = (p, seconds, move = STILL, hurry = false, each) => { for (let t = 0; t < seconds; t += DT) { p.update(DT, move, false, hurry); each?.(); } };
const FLIPS = [['flip-front', AHEAD], ['flip-back', BACK], ['flip-back-step', BACK], ['flip-side', RIGHT], ['flip-side', { x: -1, y: 0 }]];
const eyeOf = p => p.position.y + p.height;

test('a flip that goes wrong ends lying where it says, the eyes never jump, and it gets up as ever', () => {
  for (const [id, move] of FLIPS) for (const onto of ['back', 'belly']) for (const fast of [false, true]) {
    const p = createPerson(FIGHTER), name = `${id} ${onto} ${fast}`, said = []; let was, jump = 0;
    p.clumsy = { flip: 1, onto }; p.onFall = n => said.push(n); run(p, 1, fast ? move : STILL, fast); was = eyeOf(p);
    assert.ok(p.stunt(id, { move }), name); assert.ok(p.stunting.fails, name); if (id !== 'flip-side') assert.equal(p.stunting.lands, onto, name);
    run(p, 1.4, move, true, () => { jump = Math.max(jump, Math.abs(eyeOf(p) - was)); was = eyeOf(p); if (p.dazed) { p.jump(); p.lie(); p.duck(); } });   // nothing gets it up at once
    run(p, 1.5); assert.deepEqual(said, ['crash'], name);
    assert.ok(p.lying?.on && !p.dazed && p.tucked < 0.05 && p.height < 0.55 && p.position.y === 0, name); assert.ok(jump < 0.13, `${name} ${jump}`);
    assert.ok(id === 'flip-side' ? ['left', 'right'].includes(p.lying.side) : p.lying.side === onto, `${name} ${p.lying.side}`);
    p.lie(); run(p, 1.2); assert.ok(!p.lying && Math.abs(p.height - 1.62) < 0.02, name);
  }
});
test('over a thing it ends lying behind it', () => {
  for (const [deep, fast, move, onto] of [[0.3, true, AHEAD, 'belly'], [0.3, true, AHEAD, 'back'], [0.9, false, AHEAD, 'belly'], [0.9, false, AHEAD, 'back'], [0.35, false, BACK, 'belly']]) {
    const p = createPerson(FIGHTER), name = `${deep} ${fast} ${move.y} ${onto}`, ahead = -move.y, near = fast ? 3 : 1.2, z = [-ahead * near, -ahead * (near + deep)];
    p.clumsy = { vault: 1, onto }; p.solid({ min: [-2, 0, Math.min(...z)], max: [2, 0.95, Math.max(...z)] });
    for (let t = 0; t < 4 && !p.vault; t += DT) { p.update(DT, move, false, fast); if (Math.abs(p.position.z) > near - 1) p.jump(); }
    assert.ok(p.vault?.fails, name); run(p, 3);
    assert.ok(p.lying?.on && p.position.y === 0 && !p.tumble, name); assert.ok(-p.position.z * ahead > near + deep + 0.28, `${name} ${p.position.z}`);
    assert.equal(p.lying.side, move === BACK ? 'back' : onto, name);
  }
});
test('it comes now and then, never twice in a row, and never without `clumsy`', () => {
  const p = createPerson(FIGHTER); let last = false, fell = 0;
  const flip = () => { p.stunt('flip-front', { move: AHEAD }); const f = !!p.stunting.fails; run(p, 2); if (p.lying) { p.lie(); run(p, 1); } return f; };
  for (let i = 0; i < 20; i++) assert.equal(flip(), false);
  p.clumsy = { flip: 0.5 };
  for (let i = 0; i < 60; i++) { const now = flip(); assert.ok(!(now && last)); last = now; fell += now; }
  assert.ok(fell > 5 && fell < 31, `${fell}`);
});
test('a friend sees the same fall', () => {
  for (const [what, onto] of [['flip-front', 'back'], ['flip-back', 'belly'], ['flip-side', 'back'], ['vault', 'belly'], ['vault', 'back']]) for (const late of [0, 6]) {
    const p = createPerson(FIGHTER), q = createPerson({ ...FIGHTER, outside: true }), name = `${what} ${onto} ${late}`, states = [], led = {}; let most = 0, seed = null;
    p.clumsy = { flip: 1, vault: 1, onto }; q.led = led;
    if (what === 'vault') for (const o of [p, q]) o.solid({ min: [-2, 0, -3.3], max: [2, 0.95, -3] });
    p.onStunt = s => { seed = [states.length + late, s.seed]; };
    for (let i = 0; i < 480; i++) {
      if (what !== 'vault' && i === 60) p.stunt(what, { move: what === 'flip-side' ? RIGHT : what === 'flip-back' ? BACK : AHEAD });
      const hurry = what === 'vault' && i < 100; if (hurry && p.position.z < -1.7 && !p.vault) p.jump();
      p.update(DT, hurry ? AHEAD : STILL, false, hurry);
      const { gait, lying, position: { x, y, z } } = p;
      states.push({ x, y, z, vx: gait.vx, vy: p.vy, vz: gait.vz, crouching: p.crouching, leaning: 0, air: p.airborne, sliding: p.sliding, dodging: false, vaulting: !!p.vault, thrown: p.thrown, falls: !!p.tumble, onBack: !!p.tumble && p.tumble.name !== 'front', lying: !!lying?.on, axis: lying?.axis ?? 0, spin: 0, h: y + p.height });
      const now = states[Math.max(0, i - 2)];   // the flags may come a little sooner or later than the seed
      Object.assign(led, now); if (seed && i >= seed[0]) { q.stunt(what, { seed: seed[1] }); seed = null; }
      q.update(DT); if (i > 5) most = Math.max(most, Math.abs(q.position.y + q.height - now.h));
    }
    assert.ok(p.lying?.on && q.lying?.on && p.lying.side === q.lying.side, `${name} ${p.lying?.side} ${q.lying?.side}`); assert.ok(most < 0.5, `${name} ${most}`);
  }
});
