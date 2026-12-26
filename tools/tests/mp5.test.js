// Rules of the MP5, run by `npm test`: its cocking handle hangs in a notch and only a hand puts it there
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPistol, poseOf } from '../../engine/weapon/index.js';
import { slapped } from '../../range/slap.js';
import { NOTCH, mechanics as spec } from '../../weapons/mp5/mechanics.js';
import { shooting } from '../../weapons/mp5/shooting.js';

const nodes = new Set(JSON.parse(readFileSync(new URL('../../models/mp5.gltf.json', import.meta.url))).nodes.map(n => n.name));
const shooter = set => { const w = createPistol(spec, { random: () => 0.5 }).set(set), said = []; w.on(e => said.push(e)); return { w, said, count: name => said.filter(e => e.name === name).length }; };

test('it moves only parts that the model has', () => {
  for (const { part } of spec.moves) assert.ok(nodes.has(part), part);
  for (let i = 1; i <= spec.magazine.rounds; i++) assert.ok(nodes.has(spec.magazine.round(i)), String(i));
  for (const n of [shooting.muzzle, shooting.port]) assert.ok(nodes.has(n), n);
});
test('one pull is one shot, on automatic it shoots about thirteen rounds a second', () => {
  const one = shooter({ rounds: 30, chamber: true }); one.w.pull(); one.w.update(0.6);
  assert.equal(one.count('fire'), 1);
  const { w, said, count } = shooter({ rounds: 30, chamber: true, auto: true }); w.pull();
  for (let i = 0; i < 3500; i++) w.update(0.001);
  const shots = said.filter(e => e.name === 'fire').map(e => e.t), rate = 30 / (shots.at(-1) - shots[0]);
  assert.equal(shots.length, 31);
  assert.ok(rate > 12.5 && rate < 14.2, rate.toFixed(1));
  assert.equal(count('eject'), 31); assert.equal(count('round-chamber'), 30);
});
test('it closes after the last round, nothing hangs the handle up and the next pull only clicks', () => {
  const { w, count } = shooter({ rounds: 1, chamber: true });
  for (let i = 0; i < 3; i++) { w.pull(); w.update(0.4); w.free(); w.update(0.2); }
  assert.equal(count('fire'), 2); assert.equal(count('slide-catch'), 0); assert.equal(count('dry-fire'), 1);
  assert.equal(w.state.slide.x, 0);
});
test('the handle stays in front while it shoots', () => {
  const { w } = shooter({ rounds: 5, chamber: true }), at = () => poseOf(spec, w.state).cocking_handle?.pos?.[2] ?? 0; w.pull();
  for (let i = 0; i < 100; i++) { w.update(0.001); assert.ok(Math.abs(at()) < 1e-6); }
});

function perform(set, moves, more = {}) {
  const { w, said } = shooter(set), names = () => said.map(e => e.name), script = moves({ had: !!w.state.magazine, open: !w.state.chamber, rounds: w.state.magazine?.mag.count, ...more }), length = script.at(-1)[0] + 0.6;
  let hung = 0;
  for (let t = 0; t < length; t += 0.001) {
    while (script.length && t >= script[0][0]) {
      const [, what, value] = script.shift();
      if (what === 'insert') w.insert(w.magazine(value ?? 5)); else if (what === 'push') w.push(...value); else if (/^(catch|letMagazine|grab|drag|let|thumb|pull|free)$/.test(what)) w[what](...[value].flat());
    }
    w.update(0.001);
    if (w.state.stop.held) { hung++; assert.ok(Math.abs(w.state.slide.x - NOTCH) < 0.5, 'it hangs in the notch'); }
  }
  return { w, said: names(), hung };
}
test('every way to reload ends ready to shoot, the handle is hung up and slapped only with an empty chamber', () => {
  const { out: OUT, into: INTO, close: CLOSE } = slapped.reload.ways;
  for (const out in OUT) for (const into in INTO) for (const close in CLOSE) for (const pace of [1, 1.35]) for (const set of [{ rounds: 0 }, { rounds: 7, chamber: true }, { magazine: false }]) {
    if (out === 'keep' && set.magazine === false) continue;
    const { w, said, hung } = perform(set, slapped.reload, { style: { out, into, close }, pace }), name = [out, into, close, pace, JSON.stringify(set)].join(' '), empty = !set.chamber;
    assert.ok(w.ready && !w.state.slide.hand && w.state.slide.x === 0 && w.state.chamber && w.state.magazine.seated, name);
    assert.equal(w.state.magazine.mag.count, empty ? 29 : 30, name);
    assert.ok(!said.includes('refused') && !said.includes('fire'), name);
    assert.equal(said.includes('slide-drop'), empty, name); assert.equal(hung > 0, empty, name);
  }
});
test('it is unloaded without a shot', () => {
  for (const set of [{ rounds: 9, chamber: true }, { rounds: 0 }, { magazine: false }, { magazine: false, chamber: true }]) {
    const { w, said } = perform(set, slapped.unload), name = JSON.stringify(set);
    assert.ok(!w.state.magazine && !w.state.chamber && w.state.slide.x === 0 && !w.state.slide.hand, name);
    assert.ok(!said.some(e => /^fire|refused/.test(e)), `${name} ${said}`);
  }
});
