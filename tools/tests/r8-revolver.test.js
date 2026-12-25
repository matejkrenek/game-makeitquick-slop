// Rules of the R8 revolver and of what hands do with it, run by `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createWeapon, poseOf, record } from '../../engine/weapon/index.js';
import { OUT as OPEN, mechanics as spec } from '../../weapons/r8-revolver/mechanics.js';
import { shooting } from '../../weapons/r8-revolver/shooting.js';
import { wheelgun } from '../../range/revolver.js';

const run = id => record(spec, spec.demos.find(d => d.id === id)), times = (r, name) => r.events.filter(e => e.name === name).map(e => e.t);
const nodes = new Set(JSON.parse(readFileSync(new URL('../../models/r8-revolver.gltf.json', import.meta.url))).nodes.map(n => n.name));
const made = (set = {}) => { const said = [], w = createWeapon(spec).set({ rounds: 8, ...set }); w.on(e => said.push(e)); return { w, said, names: () => said.map(e => e.name), pull(t = 0.3) { w.pull(14, 150); w.update(t); w.free(); w.update(0.2); } }; };
const kinds = w => w.state.chambers.map(c => c?.kind ?? 'none');

test('it moves only parts that the model has', () => {
  for (const { part } of spec.moves) assert.ok(nodes.has(part), part);
  for (let i = 1; i <= 8; i++) assert.ok(nodes.has(spec.magazine.round(i)) && nodes.has(spec.loader.round(i)));
  for (const n of [shooting.muzzle, shooting.port, spec.loader.part]) assert.ok(nodes.has(n), n);
});
test('a pull brings the next chamber behind the barrel before the hammer falls', () => {
  const r = run('shot'), order = ['cylinder-start', 'cylinder-lock', 'sear-break', 'fire'].map(n => times(r, n));
  assert.ok(order.every(t => t.length === 1), JSON.stringify(order));
  assert.ok(order.every(([t], i) => !i || t >= order[i - 1][0]));
});
test('eight shots, then it only clicks and the cylinder goes on turning', () => {
  const g = made();
  for (let i = 0; i < 10; i++) g.pull();
  assert.equal(g.w.state.shots, 8);
  assert.equal(g.names().filter(n => n === 'dry-fire').length, 2);
  assert.equal(g.w.state.cylinder.index, 10);
  assert.deepEqual(kinds(g.w), Array(8).fill('case'));
});
test('a pull that is let go too early shoots nothing, the next one goes on', () => {
  const g = made();
  g.w.pull(7, 150); g.w.update(0.2); g.w.free(); g.w.update(0.2);
  assert.equal(g.w.state.shots, 0);
  g.pull();
  assert.equal(g.w.state.shots, 1);
});
test('a cocked hammer makes the pull short, a thumb lets it down without a shot', () => {
  const way = cocked => { const g = made(); if (cocked) { g.w.cock(); g.w.update(0.3); assert.ok(g.w.state.hammer.cocked); } const from = g.w.state.trigger.x; g.w.pull(14, 100); while (!g.w.state.shots) g.w.update(0.001); return g.w.state.trigger.x - from; };
  assert.ok(way(true) < way(false) / 4);
  const g = made();
  g.w.cock(); g.w.update(0.3); g.w.lower(); g.w.update(0.5);
  assert.ok(!g.w.state.hammer.cocked && g.w.state.hammer.x === 0 && !g.w.state.shots);
  g.pull();
  assert.equal(g.w.state.shots, 1);
});
test('the cylinder needs the latch, and does not go with a cocked hammer', () => {
  const g = made();
  assert.ok(!g.w.swing(1));
  g.w.cock(); g.w.update(0.3); g.w.catch(true); g.w.update(0.1);
  assert.ok(!g.w.swing(1));
  g.w.lower(); g.w.update(0.5); g.w.swing(1); g.w.update(0.5);
  assert.equal(g.w.state.crane.x, 1);
  assert.ok(Math.abs(Math.abs(poseOf(spec, g.w.state).crane.rot[2]) - OPEN * Math.PI / 180) < 1e-6);
  g.pull();
  assert.equal(g.w.state.shots, 0, 'it does not shoot open');
});
test('the rod throws everything out only when it is pushed quickly', () => {
  const g = made({ rounds: 3, open: true });
  g.w.rod(27, 100); g.w.update(0.6); g.w.let(); g.w.update(0.3);
  assert.ok(!kinds(g.w).includes('none'));
  g.w.rod(27, 900); g.w.update(0.2);
  const out = g.said.find(e => e.name === 'rounds-out');
  assert.ok(out.count === 8 && out.live);
  assert.deepEqual(kinds(g.w), Array(8).fill('none'));
});
test('a speedloader does not go into a full cylinder', () => {
  const g = made({ open: true });
  g.w.loader(8); g.w.feed(0, 900); g.w.update(1);
  assert.ok(g.w.state.load.at >= spec.loader.nose - 1e-6 && !g.w.release());
});

// The moves of the hands as shooter.js plays them, on the machine alone
const MACHINE = { catch: 1, swing: 2, rod: 2, feed: 2, spin: 1, loader: 1, release: 0, toss: 0, let: 0, cock: 1, lower: 1 };
function play(w, moves, until = Infinity) {
  const t0 = w.state.t;
  for (const [t, what, value] of moves) {
    if (t > until) break;
    w.update(Math.max(0, t0 + t - w.state.t));
    if (what in MACHINE) w[what](...[value].flat());
  }
  if (until === Infinity) w.update(0.6);
}
const now = w => ({ had: true, rounds: w.state.magazine.mag.count, filled: w.state.chambers.some(Boolean), cocked: w.state.hammer.cocked });
const shut = w => w.state.crane.x === 0 && !w.state.load && !w.state.hammer.cocked && w.state.rod.x === 0;

test('every way of loading ends with eight rounds in a shut cylinder, whatever chance does', () => {
  const { out, into, close } = wheelgun.reload.ways;
  for (const o in out) for (const i in into) for (const c in close) for (const luck of [0.02, 0.5, 0.98]) for (const set of [{ rounds: 0 }, { rounds: 3 }, { rounds: 0, empty: true }, { rounds: 5, cocked: true }]) {
    const { w, names } = made(set), id = [o, i, c, luck, JSON.stringify(set)].join(' ');
    play(w, wheelgun.reload({ ...now(w), style: { out: o, into: i, close: c } }, () => luck));
    assert.deepEqual(kinds(w), Array(8).fill('live'), id);
    assert.ok(shut(w) && !names().includes('refused'), id);
  }
  assert.deepEqual(wheelgun.reload({ rounds: 8 }), []);
});
test('unloading takes everything out, looking takes nothing', () => {
  for (const luck of [0.1, 0.5, 0.9]) {
    const { w } = made({ rounds: 5 });
    play(w, wheelgun.unload(now(w), () => luck));
    assert.ok(shut(w) && !w.state.chambers.some(Boolean));
    for (const style in wheelgun.inspect.ways) for (const cocked of [false, true]) {
      const { w, names } = made({ rounds: 6, cocked });
      play(w, wheelgun.inspect({ ...now(w), style }, () => luck));
      assert.ok(shut(w) && w.state.magazine.mag.count === 6 && !names().includes('refused') && !w.state.shots, style);
    }
  }
});
test('broken off at any moment it is put together again', () => {
  for (const moves of [w => wheelgun.reload(now(w), () => 0.4), ...Object.keys(wheelgun.inspect.ways).map(style => w => wheelgun.inspect({ ...now(w), style }, () => 0.4))]) for (let t = 0.05; t < 2.4; t += 0.11) {
    const { w } = made({ rounds: 2 });
    play(w, moves(w), t);
    w.let(); w.catch(false);
    play(w, wheelgun.mend(w.state) ?? []);
    assert.ok(w.state.crane.x === 0 && !w.state.load, t.toFixed(2));
  }
});
