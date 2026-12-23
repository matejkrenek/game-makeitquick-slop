// Rules of the Glock 19, run by `npm test`. Imports the machine directly, the whole engine needs a browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS, createJournal, createPistol, magazinePose, poseOf, record } from '../../engine/weapon/index.js';
import { mechanics } from '../../weapons/glock-19/mechanics.js';

const setup = set => {
  const w = createPistol(mechanics, { random: () => 0.5 }).set(set), log = [];
  w.on(e => { assert.ok(e.name in EVENTS, 'unknown event ' + e.name); assert.ok(e.force >= 0 && e.force <= 1, e.name + ' force'); log.push(e); });
  return Object.assign(w, {
    log, names: () => log.map(e => e.name), all: name => log.filter(e => e.name === name),
    run(t) { for (let i = 0; i < Math.round(t * 60); i++) w.update(1 / 60); return w; },
    shoot() { w.pull(); w.run(0.25); w.free(); return w.run(0.1); },
    rack(to = 42) { w.grab(); w.drag(to); w.run(0.15); w.let(); return w.run(0.15); }
  });
};
const order = (names, ...wanted) => { let i = -1; for (const n of wanted) { const at = names.indexOf(n, i + 1); assert.ok(at > i, `${n} missing or early in ${names.join(' ')}`); i = at; } };

test('one shot: everything in the right order and in a real time', () => {
  const w = setup({ rounds: 5, chamber: true }).shoot();
  order(w.names(), 'trigger-touch', 'trigger-wall', 'sear-break', 'fire', 'bullet-exit', 'barrel-unlock', 'round-extract', 'eject', 'slide-rear', 'round-strip', 'striker-set', 'round-chamber', 'barrel-lock', 'slide-front', 'trigger-reset');
  const cycle = w.all('slide-front')[0].t - w.all('fire')[0].t;
  assert.ok(cycle > 0.025 && cycle < 0.08, 'cycle ' + cycle);
  assert.equal(w.all('eject')[0].live, false);
  assert.ok(w.ready);
});
test('15 rounds and one in the chamber: 16 shots, then the slide stays open', () => {
  const w = setup({ rounds: 15, chamber: true });
  for (let i = 0; i < 16; i++) { assert.ok(w.ready, 'ready for ' + (i + 1)); w.shoot(); }
  assert.equal(w.all('fire').length, 16);
  assert.deepEqual(w.all('fire').map(e => e.last), [...Array(15).fill(false), true].map((x, i) => i >= 15));
  assert.equal(new Set(w.all('eject').map(e => e.round.id)).size, 16);
  assert.ok(w.state.stop.held);
  assert.equal(w.state.slide.x, mechanics.slide.stop);
  w.shoot();
  assert.equal(w.all('fire').length, 16);
});
test('empty magazine: a hand gets the slide caught, a full one and the slide stop load it', () => {
  const w = setup({ rounds: 0 }).rack();
  assert.ok(w.state.stop.held);
  w.catch(true); w.run(0.4); w.catch(false);
  assert.equal(w.all('magazine-out').length, 1);
  assert.ok(w.state.stop.held, 'stays open without the magazine');
  w.insert(w.magazine(15)); w.push(); w.run(0.4);
  assert.ok(w.state.magazine.seated);
  assert.equal(w.state.chamber, null);
  w.thumb(-1); w.run(0.1); w.thumb(0); w.run(0.1);
  assert.ok(w.ready);
  assert.equal(w.state.magazine.mag.count, 14);
});
test('slide pulled only halfway takes no round and throws nothing out', () => {
  const w = setup({ rounds: 5 }).rack(25);
  assert.equal(w.state.chamber, null);
  assert.equal(w.state.magazine.mag.count, 5);
  const v = setup({ rounds: 5, chamber: true }), id = v.state.chamber.id;
  v.rack(25);
  assert.equal(v.state.chamber.id, id);
  assert.equal(v.all('eject').length, 0);
});
test('slide let go slowly just before the end stays partly open, a push closes it', () => {
  const w = setup({ rounds: 5 });
  w.grab(); w.drag(42); w.run(0.1); w.drag(4, 200); w.run(0.4); w.let(); w.run(0.3);
  assert.equal(w.all('slide-stuck').length, 1);
  assert.ok(w.state.slide.x > mechanics.slide.battery);
  w.pull(); w.run(0.2); w.free(); w.run(0.1);
  assert.equal(w.all('sear-break').length, 0, 'open weapon must not fire');
  w.grab(); w.drag(0); w.run(0.1); w.let(); w.run(0.05);
  assert.ok(w.ready);
});
test('trigger without a reset does not fire again', () => {
  const w = setup({ rounds: 5, chamber: true });
  w.pull(); w.run(0.3);
  w.pull(8); w.run(0.1); w.pull(); w.run(0.2);
  assert.equal(w.all('fire').length, 1);
  w.pull(6); w.run(0.1); w.pull(); w.run(0.2);
  assert.equal(w.all('fire').length, 2);
});
test('fires without a magazine, then closes empty', () => {
  const w = setup({ magazine: false, chamber: true }).shoot();
  assert.equal(w.all('fire').length, 1);
  assert.equal(w.state.slide.x, 0);
  assert.equal(w.state.chamber, null);
  w.shoot();
  assert.equal(w.all('dry-fire').length, 1);
  assert.equal(w.state.trigger.x, mechanics.trigger.dead, 'the trigger stays back after a dry fire');
  w.rack();
  assert.equal(w.state.trigger.x, 0);
});
test('magazine that did not click in feeds nothing and falls out after a shot', () => {
  const w = setup({ magazine: false, chamber: true });
  w.insert(w.magazine(15)); w.push(2); w.run(0.4); w.letMagazine(); w.run(0.2);
  assert.equal(w.all('magazine-loose').length, 1);
  assert.ok(w.state.magazine && !w.state.magazine.seated);
  w.shoot(); w.run(0.3);
  assert.equal(w.state.chamber, null);
  assert.equal(w.state.magazine, null);
  assert.equal(w.all('magazine-slip').length, 1);
});
test('filling a magazine round by round', () => {
  const w = setup({ magazine: false }), m = w.magazine(0);
  for (let i = 0; i < 15; i++) { m.offer(); m.tuck(1); assert.equal(m.count, i); m.press(1); m.tuck(1); }
  assert.ok(m.full);
  assert.equal(m.offer(), false);
  m.take(); m.offer(); m.press(0.5);
  assert.ok(m.let());
  assert.equal(m.count, 14);
  assert.equal(w.all('round-slip').length, 1);
  const force = w.all('round-in').map(e => e.force);
  assert.ok(force.every((f, i) => !i || f > force[i - 1]), 'every round is harder');
});
test('taking apart and putting together', () => {
  const w = setup({ rounds: 3, chamber: true });
  const why = () => w.all('refused').at(-1)?.why;
  w.unlock(true); assert.equal(why(), 'magazine'); w.unlock(false);
  w.catch(true); w.run(0.4); w.catch(false);
  w.unlock(true); assert.equal(why(), 'chamber'); w.unlock(false);
  w.rack();
  assert.equal(w.all('eject')[0].live, true);
  w.unlock(true); assert.equal(why(), 'forward'); w.unlock(false);
  const open = () => { w.grab(); w.drag(3, 100); w.run(0.1); w.unlock(true); w.run(0.05); w.unlock(false); w.let(); w.run(0.2); };
  open(); assert.equal(why(), 'striker', 'the trigger must be pulled first');
  w.shoot(); open();
  assert.ok(w.state.slide.x < 0);
  assert.equal(w.take('barrel'), false);
  w.grab(); w.drag(-60); w.run(0.3);
  assert.ok(w.state.off.slide);
  assert.equal(w.take('barrel'), false, 'the spring first');
  assert.ok(w.take('recoil') && w.take('barrel'));
  assert.equal(w.put('slide'), false);
  assert.equal(w.put('recoil'), false);
  assert.ok(w.put('barrel') && w.put('recoil') && w.put('slide'));
  w.drag(42); w.run(0.3); w.let(); w.run(0.2);
  assert.deepEqual(w.state.off, {});
  assert.equal(w.state.takedown.open, false);
  w.shoot();
  assert.equal(w.all('function-check').length, 1);
});
test('pulling too far cocks the striker again', () => {
  const w = setup({ magazine: false }).shoot();
  assert.equal(w.state.striker.set, false);
  w.rack(15);
  assert.ok(w.state.striker.set);
});
test('parts follow the state', () => {
  const run = record(mechanics, mechanics.demos.find(d => d.id === 'shot'));
  const fire = run.events.find(e => e.name === 'fire').t, rear = run.events.find(e => e.name === 'slide-rear').t;
  const a = run.pose(fire - 0.001), b = run.pose(rear);
  assert.equal(a.slide.pos[2], 0);
  assert.ok(Math.abs(b.slide.pos[2] - 0.042) < 0.001);
  assert.ok(b.barrel.pos[2] < 0.005 && b.barrel.rot[0] > 0);
  assert.ok(b.recoil_spring.scale[2] < 0.6);
  assert.ok(b.trigger.rot[0] < 0);
  let last = null;
  for (let t = 0; t < run.length; t += run.step) {   // nothing jumps
    const p = run.pose(t);
    if (last) for (const part of ['slide', 'barrel', 'trigger', 'striker', 'recoil_spring', 'mag_follower']) assert.ok(Math.hypot(...p[part].pos.map((v, i) => v - last[part].pos[i])) < 0.004, `${part} jumped at ${t}`);
    last = p;
  }
});
test('what is left in the slide goes away with it', () => {
  const run = record(mechanics, mechanics.demos.find(d => d.id === 'strip'));
  const off = run.events.find(e => e.name === 'slide-off').t, a = run.pose(off + 0.01), b = run.pose(run.length);
  assert.equal(a.barrel.with, 'slide');
  assert.ok(a.barrel.off && b.barrel.off && !b.barrel.with);
});
test('every demo of the view ends as it should', () => {
  const end = id => { const r = record(mechanics, mechanics.demos.find(d => d.id === id)); return { s: r.frames.at(-1), names: r.events.map(e => e.name) }; };
  assert.ok(end('shot').s.chamber && end('last').s.stop.held && end('load').s.chamber && end('reload').s.chamber);
  assert.ok(!end('unload').s.chamber && !end('unload').s.magazine);
  assert.deepEqual(Object.keys(end('strip').s.off), ['slide', 'recoil', 'barrel']);
  assert.ok(end('put').names.includes('function-check'));
});
test('same result at any frame rate', () => {
  const run = fps => { const w = createPistol(mechanics, { random: () => 0.5 }).set({ rounds: 5, chamber: true }), log = []; w.on(e => log.push(e.name + e.t.toFixed(4))); w.pull(); for (let i = 0; i < fps * 0.5; i++) w.update(1 / fps); return log.join(); };
  assert.equal(run(30), run(144));
});
test('journal: time and precision of every step', () => {
  const w = setup({ magazine: false }), j = createJournal(w.bus);
  w.insert(w.magazine(15)); w.push(); w.run(0.3); w.rack(); w.unlock(true); w.unlock(false); w.shoot();
  assert.deepEqual(j.steps.map(s => s.step), ['magazine-seat', 'slide-front', 'sear-break']);
  assert.ok(j.steps.every(s => s.precision >= 0 && s.precision <= 1 && s.took > 0));
  assert.deepEqual(j.steps[2].errors, ['takedown:magazine']);
});
test('the magazine shows as many rounds as are left in it, in the weapon and in the hand', () => {
  const shown = pose => Array.from({ length: 15 }, (_, i) => pose[mechanics.magazine.round(i + 1)].visible).lastIndexOf(true) + 1;
  for (let shots = 0; shots <= 16; shots++) {
    const w = setup({ rounds: 15, chamber: true }), left = Math.max(0, 15 - shots);
    for (let i = 0; i < shots; i++) w.shoot();
    assert.equal(shown(poseOf(mechanics, w.state)), left, `in the weapon after ${shots}`);
    assert.equal(shown(magazinePose(mechanics, w.state.magazine.mag.state)), left, `in the hand after ${shots}`);
  }
});
