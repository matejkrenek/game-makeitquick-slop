// Moves of the player on the range: reloading by the real mechanics, strength of steps, a falling magazine
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPistol } from '../../engine/weapon/index.js';
import { mechanics } from '../../weapons/glock-19/mechanics.js';
import { mechanics as rifle } from '../../weapons/ak-47/mechanics.js';
import { mechanics as colt } from '../../weapons/colt-1911/mechanics.js';
import { mechanics as eagle } from '../../weapons/desert-eagle/mechanics.js';
import { idlePistol, idleRifle } from '../../range/idle.js';
import { CLOSE, INTO, OUT, loosely, styleOf } from '../../range/reloads.js';
import { LOOK, LOOK_RIFLE, inspecting, inspectingRifle, putBack } from '../../range/inspects.js';
import { mechanics as cz, shooting as czShooting } from '../../weapons/cz-p10c/feel.js';
import { mechanics as pdp, shooting as pdpShooting } from '../../weapons/walther-pdp/feel.js';
import { classic, massive, quick, steady } from '../../range/ways.js';
import { landing, reloading, reloadingRifle, stepForce, unloading, unloadingRifle } from '../../range/moves.js';

function reload(set, moves = reloading, spec = mechanics, more = {}) {
  const weapon = createPistol(spec), said = [];
  weapon.set(set);
  weapon.on(e => said.push(e));
  if (set.open) { weapon.pull(12.5, 250); weapon.update(0.15); weapon.free(); weapon.update(0.2); said.length = 0; }
  const start = weapon.state.t, script = moves({ had: !!weapon.state.magazine, open: weapon.state.stop.held || !weapon.state.chamber, held: weapon.state.stop.held, rounds: weapon.state.magazine?.mag.count, ...more });
  // Always to the end: slow ways of a heavy pistol take over 6 s when chance makes every pause longer
  for (let i = 0, rest = 0; i < 6000 || rest < 600; i++, rest = script.length ? 0 : rest + 1) {
    while (script.length && weapon.state.t - start >= script[0][0]) {
      const [, what, value] = script.shift();
      if (what === 'insert') weapon.insert(value ? weapon.magazine(value) : said.findLast(e => e.name === 'magazine-out').magazine); else if (what === 'push') weapon.push(...value); else if (!/^(grip|hand|carry|work|tilt|ease|wrist|lay|leave|shift|settle|fling|stow|gone|show)$/.test(what)) weapon[what](...(what === 'drag' ? [value].flat() : [value]));
    }
    weapon.update(0.001);
  }
  return { state: weapon.state, said, at: name => said.find(e => e.name === name)?.t - start };
}

test('reloading after the last round takes about two seconds and ends ready', () => {
  const { state, said, at } = reload({ rounds: 0, chamber: true, open: true });
  assert.ok(state.chamber && !state.stop.held && state.magazine.seated);
  assert.equal(state.magazine.mag.count, 14);
  assert.ok(at('slide-front') > 1.65 && at('slide-front') < 2.6, String(at('slide-front')));
  assert.ok(at('magazine-start') - at('magazine-out') > 0.5 && at('magazine-seat') - at('magazine-start') > 0.2);
  assert.equal(said.some(e => e.name === 'refused'), false);
});
test('reloading with a round in the chamber leaves the slide alone', () => {
  const { state, said } = reload({ rounds: 6, chamber: true });
  assert.equal(state.magazine.mag.count, 15);
  assert.equal(said.some(e => /^(slide|refused)/.test(e.name)), false);
});
test('every way to reload ends ready and nothing is refused', () => {
  for (const out in OUT) for (const into in INTO) for (const close in CLOSE) for (const set of [{ rounds: 0, chamber: true, open: true }, { rounds: 6, chamber: true }]) {
    if (out === 'keep' && set.open) continue;
    const { state, said, at } = reload(set, reloading, mechanics, { style: { out, into, close } }), name = [out, into, close, !!set.open].join(' ');
    assert.ok(state.chamber && !state.stop.held && !state.slide.hand && state.slide.x < 0.5 && state.magazine.seated && !state.latch.press, name);
    assert.equal(state.magazine.mag.count, set.open ? 14 : 15, name);
    assert.equal(said.some(e => e.name === 'refused'), false, name);
    assert.equal(said.filter(e => e.name === 'magazine-out')[0].byHand, out === 'keep', name);
    assert.ok(at(set.open ? 'slide-front' : 'magazine-seat') < (out === 'keep' ? 3.2 : 2.9), name);
  }
});
test('in a fight only quick ways come, a magazine is kept only when there is time and rounds in it', () => {
  for (let i = 0; i < 400; i++) {
    const quick = styleOf({ had: true, open: true, held: true }), calm = styleOf({ had: true, open: false, calm: true, rounds: 0 });
    assert.ok(!INTO[quick.into].calm && quick.out !== 'keep' && calm.out !== 'keep' && calm.close === 'pull');
  }
  assert.ok(Array.from({ length: 60 }, () => styleOf({ had: true, open: false, calm: true, rounds: 5 }).out).includes('keep'));
});
test('hands are elsewhere every time and end where they belong', () => {
  const now = { had: true, open: true, held: true, style: { out: 'drop', into: 'slap', close: 'pull' } }, heights = Array.from({ length: 40 }, () => reloading(now).find(m => m[1] === 'shift')[2].at[1]);
  assert.ok(new Set(heights).size === 40 && Math.max(...heights) - Math.min(...heights) > 0.03 && heights.every(h => Math.abs(h) > 0.005 && Math.abs(h) < 0.035));
  for (const moves of [reloading(now), unloading(now), ...Object.keys(LOOK).map(style => inspecting({ ...now, open: false, style }))]) {
    const home = moves.filter(m => m[1] === 'shift').at(-1)[2];
    assert.ok(!home || [...home.at, ...home.turn].every(x => x === 0));
    assert.ok(moves.filter(m => m[1] === 'settle').at(-1)[2].at.every(x => x === 0));
    assert.ok(moves.every((m, i) => !i || m[0] >= moves[i - 1][0]));
  }
  assert.deepEqual(loosely([[0, 'tilt', [1, 0, 0]]], Math.random, 0).find(m => m[1] === 'tilt'), [0, 'tilt', [1, 0, 0]]);
});
test('the rifle: the right hand pulls the handle only when the chamber is empty, and both hands come back', () => {
  for (const [set, seconds] of [[{ rounds: 0, chamber: false }, 3.1], [{ rounds: 10, chamber: true }, 2.4], [{ magazine: false, chamber: false }, 3.1]]) {
    const { state, said, at } = reload(set, reloadingRifle, rifle);
    assert.ok(state.chamber && state.magazine.seated && state.striker.set, JSON.stringify(set));
    assert.equal(state.magazine.mag.count, set.chamber ? 30 : 29);
    assert.equal(said.some(e => e.name === 'refused'), false);
    assert.equal(said.some(e => /^slide/.test(e.name)), !set.chamber);
    assert.ok(at(set.chamber ? 'magazine-seat' : 'slide-front') < seconds, String(at('slide-front')));
  }
  const { state, said } = reload({ rounds: 10, chamber: true }, unloadingRifle, rifle);
  assert.ok(!state.magazine && !state.chamber && state.slide.x < 0.5);
  assert.equal(said.some(e => e.name === 'refused'), false);
});
test('the Desert Eagle is loaded, unloaded and looked over in all its ways', () => {
  const { out, into, close } = massive.reload.ways;
  for (const o in out) for (const i in into) for (const c in close) for (const set of [{ rounds: 0, chamber: true, open: true }, { rounds: 3, chamber: true }]) {
    if (o === 'keep' && set.open) continue;
    const { state, said, at } = reload(set, massive.reload, eagle, { style: { out: o, into: i, close: c } }), name = [o, i, c, !!set.open].join(' ');
    assert.ok(state.chamber && !state.stop.held && !state.slide.hand && state.slide.x < 0.5 && state.magazine.seated && !state.latch.press, name);
    assert.equal(state.magazine.mag.count, set.open ? 6 : 7, name);
    assert.equal(said.some(e => e.name === 'refused'), false, name);
    assert.ok(at(set.open ? 'slide-front' : 'magazine-seat') < 3.4, name);
  }
  assert.deepEqual(Object.keys(massive.inspect.ways).sort(), ['along', 'magazine', 'seated', 'sides']);
  for (const style in massive.inspect.ways) {
    const { state, said } = reload({ rounds: 3, chamber: true }, massive.inspect, eagle, { style });
    assert.ok(state.chamber?.kind === 'live' && state.slide.x < 0.01 && state.magazine.seated && state.magazine.mag.count === 3 && !said.some(e => e.name === 'refused'), style);
  }
  const { state, said } = reload({ rounds: 3, chamber: true }, massive.unload, eagle);
  assert.ok(!state.magazine && !state.chamber && !state.stop.held && state.slide.x < 0.5);
  assert.equal(said.filter(e => e.name === 'slide-grab').length, 4);
  assert.equal(said.some(e => e.name === 'slide-catch'), true);
  assert.equal(said.some(e => e.name === 'refused'), false);
});
test('the Colt loads seven rounds after the last one and all of them go out again', () => {
  const full = reload({ rounds: 0, chamber: true, open: true }, classic.reload, colt);
  assert.ok(full.state.chamber && !full.state.stop.held && full.state.magazine.seated && full.state.slide.x < 0.5);
  assert.equal(full.state.magazine.mag.count, 6);
  const { state, said } = reload({ rounds: 5, chamber: true }, classic.unload, colt);
  assert.ok(!state.magazine && !state.chamber && !state.stop.held && state.slide.x < 0.5);
  assert.ok(said.some(e => e.name === 'slide-catch'));   // open to look into the chamber
  for (const s of [full.said, said]) assert.equal(s.some(e => e.name === 'refused'), false);
});
test('steps are stronger with speed', () => {
  assert.deepEqual([0.8, 1.7, 3.05].map(v => +stepForce(v).toFixed(1)), [0.3, 0.5, 0.8]);
});
test('a magazine falls on what is under it', () => {
  const box = (a, b, surface) => ({ min: { x: a[0], y: a[1], z: a[2] }, max: { x: b[0], y: b[1], z: b[2] }, surface }), solids = [box([-3, -1, -9], [3, 0, 3], 'concrete'), box([-1, 0.9, -1.3], [1, 1, -0.6], 'wood')];
  assert.equal(landing([0, 1.4, -0.9], solids).surface, 'wood');
  const floor = landing([0, 1.4, 0], solids);
  assert.equal(floor.surface, 'concrete');
  assert.ok(Math.abs(floor.time - 0.534) < 0.01 && floor.force > 0.7);
});
test('unloading leaves the weapon empty', () => {
  const { state, said } = reload({ rounds: 6, chamber: true }, unloading), out = said.find(e => e.name === 'eject');
  assert.ok(!state.magazine && !state.chamber && !state.stop.held && state.slide.x < 0.5);
  assert.equal(out.live, true);
  assert.equal(said.filter(e => e.name === 'slide-grab').length, 4);
  assert.equal(said.find(e => e.name === 'magazine-out').byHand, true);
  assert.equal(said.some(e => e.name === 'refused'), false);
});
test('every way to look at the weapon leaves it as it was', () => {
  for (const style in LOOK) {
    const { state, said } = reload({ rounds: 6, chamber: true }, inspecting, mechanics, { style });
    assert.ok(state.chamber?.kind === 'live' && !state.slide.hand && state.slide.x < 0.01 && state.magazine.seated && !state.latch.press, style);
    assert.equal(state.magazine.mag.count, 6);
    assert.equal(said.some(e => /^(eject|refused|round-strip)/.test(e.name)), false, style);
  }
  for (let i = 0; i < 100; i++) assert.ok(inspecting({ had: false, open: true }).every(m => !/^(grab|catch|insert)$/.test(m[1])));
});
test('looking at the rifle leaves it as it was, only its handle is pulled a little', () => {
  for (const style in LOOK_RIFLE) {
    const { state, said } = reload({ rounds: 12, chamber: true }, inspectingRifle, rifle, { style });
    assert.ok(state.chamber?.kind === 'live' && !state.slide.hand && state.slide.x < 0.01 && state.striker.set, style);
    assert.equal(state.magazine.mag.count, 12);
    assert.equal(said.some(e => /^(eject|refused|round-strip)/.test(e.name)), false, style);
    assert.equal(said.some(e => e.name === 'slide-grab'), style === 'chamber');
  }
});
test('a magazine that is out goes back in when looking is broken off', () => {
  for (const [stop, out] of [[0.55, false], [2.5, true]]) {
    const moves = now => [...inspecting({ ...now, style: 'magazine' }, () => 0.5).filter(m => m[0] < stop), ...putBack(out).map(([t, ...m]) => [t + stop, ...m])];
    const { state, said, at } = reload({ rounds: 6, chamber: true }, moves);
    assert.ok(state.magazine.seated && state.magazine.mag.count === 6 && !state.latch.press);
    assert.ok(at('magazine-seat') < stop + 0.75 && !said.some(e => e.name === 'refused'));
  }
});
test('every way has a name for the Objects view and a part of a style can be chosen alone', () => {
  for (const set of [OUT, INTO, CLOSE, LOOK, LOOK_RIFLE]) for (const id in set) assert.ok(set[id].name, id);
  for (const { id, name } of [...idlePistol, ...idleRifle]) assert.ok(name, id);
  for (let i = 0; i < 20; i++) assert.ok(reloading({ had: true, open: true, held: true, rounds: 0, style: { out: 'flick' } }).some(([, what]) => what === 'fling'));
});
// The CZ and the Walther must not be a Glock in another paint, so they stay different in how they shoot, sound and move
test('the CZ, the Walther and the Colt work by their own mechanics in all their ways', () => {
  for (const [spec, way, full] of [[cz, quick, 15], [pdp, steady, 15], [colt, classic, 7]]) {
    const { out, into, close } = way.reload.ways;
    for (const o in out) for (const i in into) for (const c in close) for (const set of [{ rounds: 0, chamber: true, open: true }, { rounds: 6, chamber: true }]) {
      if (o === 'keep' && set.open) continue;
      const { state, said } = reload(set, way.reload, spec, { style: { out: o, into: i, close: c } }), name = [o, i, c, !!set.open].join(' ');
      assert.ok(state.chamber && !state.stop.held && !state.slide.hand && state.slide.x < 0.5 && state.magazine.seated && !state.latch.press, name);
      assert.equal(state.magazine.mag.count, set.open ? full - 1 : full, name);
      assert.equal(said.some(e => e.name === 'refused'), false, name);
    }
    for (const style in way.inspect.ways) {
      const { state, said } = reload({ rounds: 6, chamber: true }, way.inspect, spec, { style });
      assert.ok(state.chamber?.kind === 'live' && state.slide.x < 0.01 && state.magazine.seated && state.magazine.mag.count === 6 && !said.some(e => e.name === 'refused'), style);
    }
    const { state, said } = reload({ rounds: 6, chamber: true }, way.unload, spec);
    assert.ok(!state.magazine && !state.chamber && !state.stop.held && !said.some(e => e.name === 'refused'));
  }
});
test('the CZ is quicker and the Walther slower than the Glock, each has its own sounds', () => {
  const shot = spec => { const { said } = reload({ rounds: 9, chamber: true }, () => [[0, 'pull', spec.trigger.travel, 200]], spec), at = n => said.find(e => e.name === n)?.t; assert.ok(at('slide-rear')); return at('slide-front') - at('fire'); };
  assert.ok(shot(cz) < shot(mechanics) * 0.96 && shot(pdp) > shot(mechanics) * 1.08);
  assert.ok(czShooting.recoil.wrist.hard > 2 * pdpShooting.recoil.wrist.hard);
  const cues = readFileSync(new URL('../../sound/cues.js', import.meta.url), 'utf8'), ids = [cz, pdp].flatMap(s => Object.values(s.sounds));
  assert.ok(ids.every(id => (cues.includes(`cue('${id}'`) || cues.includes(`quiet('${id}'`) || cues.includes(`devices('${id.split('-')[0]}-'`))) && new Set(ids).size === ids.length);
});
