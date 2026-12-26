// Runs the lines of a map made for moves with the body of the engine: const { body, follow } = onMap(plan), plan = duel/maps/<id>/plan.js. three.js is replaced by the little of it the body needs
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const fake = `
class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(o) { return this.set(o.x, o.y, o.z); } add(o) { return this.set(this.x + o.x, this.y + o.y, this.z + o.z); } }
class R { set() { return this; } copy() { return this; } setFromEuler() { return this; } multiply() { return this; } premultiply() { return this; } }
class O { constructor() { this.position = new V(); this.rotation = new R(); this.quaternion = new R(); this.layers = { set() {} }; } add() {} updateProjectionMatrix() {} updateMatrixWorld() {} }
export { V as Vector3, R as Quaternion, R as Euler, R as Matrix4, O as Group, O as PerspectiveCamera };
export class Box3 { constructor(min, max) { this.min = min; this.max = max; } copy(b) { this.min = b.min; this.max = b.max; return this; } expandByScalar() { return this; } }
export class Ray { constructor() { this.origin = new V(); this.direction = new V(); } intersectBox() { return null; } }`;
registerHooks({ resolve: (name, context, next) => name === 'three' ? { url: 'data:text/javascript,' + encodeURIComponent(fake), shortCircuit: true } : next(name, context) });
const { createPerson } = await import('../../engine/3d/person.js');
const { throughPane } = await import('../../engine/3d/pane.js');
const { createGround } = await import('../../duel/ground.js'), { createRunner } = await import('../../duel/lines.js');

export const DT = 1 / 60;
const wrap = a => a - Math.round(a / 2 / Math.PI) * 2 * Math.PI;
// Panes of glass that somebody runs into are gone, as in the game
export function crash(p) {
  const { x, y, z } = p.position, { vx, vz } = p.gait;
  for (const b of p.walls) if (b.clear && !b.gone && throughPane(b, { x, y, z, vx, vz, height: p.height, yaw: p.yaw }, DT)) { b.gone = true; b.min = { ...b.min, y: -101 }; b.max = { ...b.max, y: -100 }; }
}
export function onMap({ APART, AREA, EDGES, LINES, SPAWNS, START, THINGS, solidOf }) {
  function body(x, z, yaw) {
    const p = createPerson({ eye: 1.62, low: 1.06, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2, outside: true });
    for (const o of [...THINGS, ...EDGES]) p.solid(solidOf(o));
    p.position.set(x, 0, z); p.yaw = yaw; p.update(0.2);
    return p;
  }
  // Runs one line, done = the names of the moves in their order
  function follow(line) {
    const [[x, z], [u, v]] = line, p = body(x, z, Math.atan2(x - u, z - v)), runner = createRunner([line]), done = [], q = p.position;
    p.onSlide = () => done.push('slide'); p.onVault = () => done.push('vault'); p.onStunt = s => done.push(s.kind.of);
    runner.take(runner.lines[0]);
    let t = 0, high = 0, way = 0;
    for (let go; t < 15 && (go = runner.step(DT, { x: q.x, y: q.y, z: q.z, air: p.airborne, vaulting: !!p.vault, stunting: !!p.stunting, sliding: p.sliding, speed: p.speed, over: p.overThere })); t += DT) {
      p.yaw += Math.max(-5 * DT, Math.min(5 * DT, wrap(Math.atan2(-go.x, -go.z) - p.yaw) * 0.25));
      const s = Math.sin(p.yaw), c = Math.cos(p.yaw), over = ({ x, z }) => ({ x: x * c - z * s, y: x * s + z * c });
      if (go.slide && !p.sliding) p.duck();
      if (go.jump) p.jump();
      if (go.flip) p.flip(over(go.flip));
      if (go.roll && p.dodge(over(go.roll))) p.roll(over(go.roll));
      crash(p);
      p.update(DT, over(go), false, !p.sliding);
      high = Math.max(high, q.y); way += p.speed * DT;
    }
    return { p, done, t, high, mean: way / t };
  }
  test('Nothing is wrong with the map, and every place has the same one on the other side', () => {
    const p = body(...START, 0), ground = createGround({ area: AREA, start: START, solids: p.walls, spawns: SPAWNS, apart: APART, lines: LINES });
    assert.deepEqual(ground.problems(), []);
    const all = THINGS.map(({ min: a, max: b }) => [...a, ...b].map(v => (v + 0).toFixed(3)).join()), turned = THINGS.map(({ min: a, max: b }) => [-b[0], a[1], -b[2], -a[0], b[1], -a[2]].map(v => (v || 0).toFixed(3)).join());
    assert.deepEqual([...turned].sort(), [...all].map(s => s.replace(/-0\.000/g, '0.000')).sort());
  });

  test('Every line works out: all of its moves come, it ends on the ground at its end and hardly loses speed', () => {
    LINES.forEach((line, i) => {
      const { p, done, mean, t } = follow(line), [x, z] = line.at(-1), wanted = line.map(l => l[2]).filter(w => w && w !== 'jump').map(w => w === 'drop' ? 'roll' : w), about = `line ${i}: ${done}, ${t.toFixed(1)} s, ${mean.toFixed(1)} m/s, ends at ${p.position.x.toFixed(1)}, ${p.position.z.toFixed(1)}`;
      let at = 0;
      for (const d of done) if (d === wanted[at]) at++;
      assert.equal(at, wanted.length, about);
      assert.ok(Math.hypot(p.position.x - x, p.position.z - z) < 2.6 && p.position.y < 0.3, about);
      assert.ok(mean > 3.2, about);
    });
  });
  return { body, follow };
}
