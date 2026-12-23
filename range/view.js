// Range view: the player stands at the table, walks, leans, aims and shoots weapons from weapons.js into the paper
import { createElement as E, createIdle, createSampler, createStage3d, createWeaponSound, openGrips, VERSION } from 'engine';
import { Euler, Quaternion, Vector3 } from 'three';
import { buildRange } from './build.js';
import { skins } from '../weapons/glock-19/grips.js';
import { createBench } from './bench.js';
import { createSwap } from './swap.js';
import { carried } from './weapons.js';
import { createDrops } from './drops.js';
import { landing, stepForce } from './moves.js';

const EFFECTS = ['off', 'mild', 'full'];   // how much shots shake the screen and make the ears ring
const QUALITY = ['auto', 'high', 'medium', 'low'];
const screen = (id, name, els) => ({ id, name, under: '', pan: 0, music: '', v: VERSION, els: els.map(([type, el], i) => ({ id: `${id}-${i}`, ...E(type, el) })) });
export const screens = () => [
  screen('range', 'Range', [['text', { name: 'Speed', a: 'rt', x: -8, y: 6, w: 160, h: 14, text: '{fps} fps', font: 'small', align: 1, edge: 'outline' }],
    ['text', { name: 'Holes', a: 'lt', x: 8, y: 6, w: 200, h: 14, text: 'Holes: {holes}', font: 'small', align: 0, edge: 'outline' }],
    ['text', { name: 'Weapon', a: 'rb', x: -8, y: -10, w: 240, h: 14, text: '{weapon}', font: 'small', align: 1, edge: 'outline' }],
    ['text', { name: 'Slow motion', a: 'cb', x: 0, y: -10, w: 300, h: 14, text: '{slow}', font: 'small', align: 0.5, edge: 'outline' }],
    ['text', { name: 'Table', a: 'cb', x: 0, y: -28, w: 600, h: 14, text: '{table}', font: 'small', align: 0.5, edge: 'outline' }]]),
  screen('range-away', 'Range, paused', [
    ['text', { name: 'Start', a: 'cc', x: 0, y: -58, w: 320, h: 24, text: 'Click to walk', font: 'big', align: 0.5, edge: 'outline' }],
    ...['WASD to walk, Shift to hurry', 'Q and E to lean, C to crouch, Space to jump', '1 for the Glock 19, 2 for the AK-47, 3 for the Desert Eagle', 'Right button to aim, left to shoot', 'B for single shots or automatic fire (AK-47)', 'R to load, X to unload, G for new paper, I to look at the Glock', 'F at the table to fill a magazine (Glock)', 'T for slow motion, wheel changes it', 'V for another sight, H for other gloves', 'Esc to stop']
      .map((text, i) => ['text', { name: 'Controls ' + (i + 1), a: 'cc', x: 0, y: -34 + i * 15, w: 420, h: 14, text, font: 'small', align: 0.5, edge: 'outline' }]),
    ...EFFECTS.map((e, i) => ['button', { name: 'Effects ' + e, a: 'ct', x: -94 + i * 94, y: 24, w: 88, h: 20, text: 'Shake: ' + e, font: 'small', look: 'panel', align: 0.5, action: 'do:effects-' + e }]),
    ...skins.map((s, i) => ['button', { name: 'Gloves ' + s.id, a: 'cb', x: -94 + i * 94, y: -50, w: 88, h: 20, text: s.name, font: 'small', look: 'panel', align: 0.5, action: 'do:gloves-' + s.id }]),
    ...QUALITY.map((q, i) => ['button', { name: 'Quality ' + q, a: 'cb', x: -114 + i * 76, y: -24, w: 70, h: 20, text: q[0].toUpperCase() + q.slice(1), font: 'small', look: 'panel', align: 0.5, action: 'do:quality-' + q }])
  ])
];

// Speed of the picture on the player's computer, for README: after 5 s of walking at one quality it is saved to the database as `trial/range-<quality>`
function createMeter() {
  let quality = '', time = 0, slow = 0, frames = 0;
  return (dt, { picture }) => {
    if (quality !== picture.quality) { quality = picture.quality; time = -2; frames = slow = 0; }   // the first 2 s after a change do not count
    const before = time;
    time += dt;
    if (time < 0 || before >= 5) return;
    frames++; slow = Math.max(slow, dt);
    if (time < 5) return;
    const gl = picture.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), { w, h } = picture.size;
    const doc = { fps: Math.round(frames / time), slowest: Math.round(slow * 1000), size: `${w} x ${h}`, gpu: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), at: new Date().toISOString() }, id = quality;
    window.claude?.use?.('db').then(db => db?.doc('trial/range-' + id).set(doc)).catch(console.error);
  };
}

// What the mouse does at the table, by what the left hand is doing
const TAKE = 'Hold left to take a round, Space does it for you, F to stop';
const HINTS = { free: TAKE, reach: TAKE, carry: 'Bring it over the magazine', offer: 'Down to press, then right to slide it in' };
const SLOW = [5, 10, 25, 50, 100, 200];   // how many times slower

export function createRangeStage(host) {
  const meter = createMeter(), sfx = createSampler({ room: 'range' }), before = {};
  let range = null, voice = null, now = 0, gun = null, kind = carried[0], swap = null, slow = 0, last = 2, script = null, looking = false, carry = null, laid = null, wrist = null, busy = 0, late = 0, drops = null, bench = null, idles = [];
  // Read every frame, not in the fixed steps, those are rare in slow motion
  const pressed = (s, action) => { const now = s.input.down(action), was = before[action]; before[action] = now; return now && !was; };
  function begin(moves) {
    if (looking && moves !== kind.inspect) stopLooking();
    if (script) return;
    const { state } = gun.weapon;
    looking = moves === kind.inspect;
    script = moves({ had: !!state.magazine, open: state.stop.held || !state.chamber }).map(([t, ...rest]) => [state.t + t, ...rest]);
  }
  // Looking at the weapon can be broken off at any moment, everything goes on from where it is
  function stopLooking() {
    const { weapon, hands } = gun;
    script = null; looking = false;
    weapon.let(); bend(null);
    stage.person.tilt = [0, 0, 0]; stage.person.working = false;
    hands.hold('left', 'support', { time: 0.3 });
  }
  function bend(to) { const arm = gun.hands.arms.right; wrist ??= arm.wrist; arm.wrist = to ?? wrist; }
  // Where the magazine goes after unloading: onto the table in front of the player, otherwise it is thrown aside
  function layTo() {
    const { person } = stage, { x, z } = person.position, s = Math.sin(person.yaw), c = Math.cos(person.yaw), place = (side, ahead) => [x + side * c - ahead * s, 1.3, z - side * s - ahead * c];
    for (let ahead = 0.4; ahead < 0.85; ahead += 0.05) {
      const near = landing(place(-0.13, ahead - 0.08), gun.bodies.solids), p = place(-0.13, ahead), there = landing(p, gun.bodies.solids);
      if (Math.min(near.y, there.y) > 0.6) return { at: new Vector3(p[0], there.y + 0.05, p[2]), turn: new Quaternion().setFromEuler(new Euler(0, person.yaw + 0.9, -Math.PI / 2, 'YXZ')), table: true };
    }
    const p = place(-0.42, 0.34);
    return { at: new Vector3(p[0], person.position.y + person.height - 0.56, p[2]), turn: new Quaternion().setFromEuler(new Euler(0.5, person.yaw + 0.7, 0.6, 'YXZ')), table: false, way: new Vector3(-1.5 * c - 0.5 * s, 0.9, 1.5 * s - 0.5 * c) };
  }
  // Sights of every weapon one after another, the first one is its own. They are loaded when they are first wanted
  const optics = carried.map(() => ({ at: 0, built: new Map() }));
  async function nextSight() {
    const o = optics[now], { sights } = kind, target = gun, at = o.at = (o.at + 1) % (sights.length + 1), option = sights[at - 1];
    if (option && !o.built.has(option)) o.built.set(option, option.build());
    const object = option ? await o.built.get(option) : null;
    if (o.at === at) target.attach('sight', option ?? null, object);
  }
  // Another weapon into the hand. The sound follows the one that is held
  function hold(i) {
    now = i; kind = carried[i]; gun = range.gun = range.guns[i];
    gun.take();
    if (voice) { voice.stop(); voice = createWeaponSound(gun.weapon, sfx); }
  }
  function play(weapon) {
    while (script?.length && weapon.state.t >= script[0][0]) {
      const [, what, value] = script.shift();
      if (what === 'work') stage.person.working = value;
      else if (what === 'ease') gun.ease(...value);
      else if (what === 'tilt') stage.person.tilt = value;
      else if (what === 'grip') sfx.play('glove-grip', { force: value });
      else if (what === 'hand') { const [grip, time, free, side = 'left'] = value; gun.hands.hold(side, grip, { time, free }); }
      else if (what === 'carry') gun.carried = carry = { magazine: kind.fills && bench.take() || weapon.magazine(kind.full), at: kind.from, from: weapon.state.t, time: value };
      else if (what === 'insert') weapon.insert(carry.magazine);
      else if (what === 'push') weapon.push(...value);
      else if (what === 'wrist') bend(value);
      else if (what === 'lay') laid = { ...layTo(), time: value };
      else if (what === 'leave') leave();
      else if (what === 'drag') weapon.drag(...[value].flat());
      else weapon[what](value);
    }
    if (script?.length === 0) { script = null; looking = false; }
    if (laid && carry) {
      const { root, nodes } = gun, { position, quaternion } = nodes.magazine;
      if (laid.from === undefined) Object.assign(laid, { from: weapon.state.t, start: position.clone(), rest: quaternion.clone().invert() });
      const t = Math.min(1, (weapon.state.t - laid.from) / laid.time), k = t * t * (3 - 2 * t);
      root.updateWorldMatrix(true, false);
      const to = root.worldToLocal(laid.at.clone()).sub(laid.start), turn = laid.rest.clone().multiply(root.getWorldQuaternion(new Quaternion()).invert()).multiply(laid.turn);
      // Straight down out of the grip first, then to its place
      carry.at = [to.x, to.y, to.z].map((x, i) => k * k * x + 2 * k * (1 - k) * kind.under[i]);
      const e = new Euler().setFromQuaternion(new Quaternion().slerp(turn, k), 'YXZ');
      carry.turn = [e.x, e.y, e.z];
    } else if (carry?.time) {
      const t = Math.min(1, (weapon.state.t - carry.from) / carry.time), k = t * t * (3 - 2 * t);
      carry.at = kind.from.map((x, i) => (1 - k) ** 2 * x + 2 * k * (1 - k) * kind.under[i]);   // the end of the way is straight up into the weapon
      const lean = Math.max(0, 1 - k / 0.92) ** 1.4;                                      // the wrist turns it up on the way
      carry.turn = [0.75 * lean, 0.35 * lean, -0.5 * lean + 0.12 * Math.sin(Math.PI * Math.min(1, k / 0.92))];
      if (t === 1 && weapon.state.magazine?.seated) gun.carried = carry = null;
    }
  }
  // The hand lets the magazine go
  function leave() {
    if (!carry) return;
    const { table, way } = laid, node = gun.nodes.magazine;
    fall(node, table ? new Vector3(0, -0.2, 0) : way, table ? new Vector3() : new Vector3(3, 2, 4), carry.magazine.count);
    gun.carried = carry = laid = null;
  }
  // The magazine falls out along its way and is heard where it lands
  function drop(gun, e) {
    const node = gun.nodes.magazine, q = node.getWorldQuaternion(node.quaternion.clone()), turned = (x, y, z) => node.position.clone().set(x, y, z).applyQuaternion(q);
    fall(node, turned(0, -1.1, 0), turned(1.6 + Math.random() * 1.5, 0.6, (Math.random() - 0.5) * 5), e.rounds);
  }
  function fall(node, velocity, spin, rounds) {
    const load = rounds / gun.weapon.spec.magazine.rounds;
    drops.add(node, velocity, spin, (at, land) => {
      const p = at.applyMatrix4(stage.person.camera.matrixWorldInverse), distance = p.length();
      sfx.play('magazine-land', { force: land.force, load, surface: land.surface, distance }, { pan: distance ? 0.8 * p.x / distance : 0 });
    });
  }
  const stage = createStage3d(host, {
    live: ['range'], away: 'range-away', light: [0, 1.5, 0.1], data: { fps: 0, holes: 0, slow: '', table: '', weapon: '' }, person: { x: 0, z: 0.05 },
    actions: { fire: ['Mouse0', 'Pad7'], load: ['KeyR', 'Pad2'], paper: ['KeyG', 'Pad3'], slow: ['KeyT', 'Pad1'], unload: ['KeyX', 'Pad13'], table: ['KeyF', 'Pad12'], help: ['Space', 'Pad0'], gloves: ['KeyH', 'Pad8'], sight: ['KeyV', 'Pad11'], inspect: ['KeyI'], mode: ['KeyB', 'Pad14'], next: ['Pad15'], ...Object.fromEntries(carried.map((c, i) => ['weapon' + i, ['Digit' + (i + 1)]])) },
    async build(s) {
      range = stage.range = await buildRange(s);
      gun = range.gun = range.guns[0];
      swap = createSwap(s.person, hold);
      drops = createDrops(s, gun.bodies.solids);
      bench = stage.bench = await createBench(s, gun, { onGrip: force => sfx.play('glove-grip', { force }) });
      sfx.prepare();
      idles = stage.idles = range.guns.map((g, i) => createIdle(carried[i].idle ?? [], { person: s.person, hands: g.hands, onGrip: force => sfx.play('glove-grip', { force }) }));
      range.guns.forEach((g, i) => {
        openGrips(carried[i].id, carried[i].data.hands.grips, list => list.forEach(g.hands.add));   // as they were changed in the Objects view
        g.weapon.on(e => {
          if (e.name !== 'magazine-out') return;
          if (!e.byHand) return drop(g, e);
          g.carried = carry = { magazine: e.magazine, at: [0, 0, 0] };   // the hand has it now
        });
      });
      s.person.onStep = (foot, speed) => sfx.play(s.person.crouch > 0.5 ? 'step-low' : 'step', { force: stepForce(speed) }, { pan: foot ? 0.15 : -0.15 });
      s.person.onJump = () => sfx.play('jump', {});
      s.person.onLand = speed => sfx.play('jump-land', { force: Math.min(1, speed / 4) });
    },
    frame(dt, s) {
      const real = dt / s.loop.speed;
      meter(real, s);
      const idle = () => !script && !carry && !bench.on && !swap.on;
      if (looking && (s.input.down('fire') || s.input.down('aim'))) stopLooking();
      carried.forEach((c, i) => { if (pressed(s, 'weapon' + i) && i !== now) { if (looking) stopLooking(); if (idle()) swap.to(i); } });
      if (pressed(s, 'next') && idle()) swap.to((now + 1) % carried.length);
      swap.update(dt);
      if (pressed(s, 'mode') && kind.modes && idle()) { gun.weapon.state.auto = !gun.weapon.state.auto; sfx.play('selector', {}); }
      if (pressed(s, 'load') && !bench.on && !swap.on) begin(kind.reload);
      if (pressed(s, 'unload') && !bench.on && !swap.on) begin(kind.unload);
      if (pressed(s, 'inspect') && kind.inspect && !bench.on && !swap.on) begin(kind.inspect);
      if (pressed(s, 'table') && kind.fills && !swap.on) { if (looking) stopLooking(); if (!script) bench.toggle(); }
      bench.update(dt, { hold: s.input.down('fire'), push: s.input.down('aim'), help: s.input.down('help') });
      if (pressed(s, 'paper')) range.newPaper();
      if (pressed(s, 'gloves')) gun.skin.next();
      if (pressed(s, 'sight') && idle()) nextSight().catch(console.error);
      if (pressed(s, 'slow')) slow = slow ? 0 : SLOW[last];
      if (s.input.wheel && slow) { last = Math.max(0, Math.min(SLOW.length - 1, last - Math.sign(s.input.wheel))); slow = SLOW[last]; }
      s.input.wheel = 0;
      // In a hurry the weapon is lowered: a press of the trigger brings it up first and the shot follows
      const wanted = s.input.down('fire') && idle(), up = s.person.carry < 0.12 && s.person.work < 0.1;
      if (wanted && !up) late = 0.12; else if (up) late -= dt;
      const fire = up && (wanted || late > 0) && idle();
      s.person.ready = wanted || late > 0 || busy > 0 || !!script || swap.on;
      gun.trigger(fire);
      busy = fire ? 0.6 : busy - dt;
      gun.hands.finger = idle() && (busy > 0 || s.person.aim > 0.3);   // otherwise straight along the frame
      play(gun.weapon);
      // A firmer hold now and then, when nothing else goes on
      const { person } = s, needed = !idle() || busy > 0 || wanted || person.aim > 0.02 || person.carry > 0.1 || person.airborne;
      idles[now].update(dt, person.speed < 0.3, needed);
      range.update(dt);
      for (const g of range.guns) g.update(dt);
      drops.update(dt);
      voice?.update(real);
      if (voice) sfx.ears(s.senses.ears);
      s.loop.speed = slow ? 1 / slow : 1;
      s.data.holes = range.holes().length;
      s.data.slow = slow ? `Time runs ${slow} times slower` : '';
      s.data.table = bench.on ? `${bench.count} of ${kind.full}.  ${HINTS[bench.phase] ?? ''}` : bench.near && kind.fills && !script ? 'F to fill a magazine' : '';
      s.data.weapon = kind.name + (kind.modes ? gun.weapon.state.auto ? ', automatic' : ', single shots' : '');
      s.data.fps = s.loop.fps;
    },
    onScreen(id) { if (id !== 'range') { gun?.trigger(false); sfx.ears(0); } },
    onUse(el, kind, id, s) {
      if (kind !== 'do') return;
      if (id.startsWith('quality-')) { s.setQuality(id.slice(8)); return false; }
      if (id.startsWith('effects-')) { s.senses.setLevel(id.slice(8)); return false; }
      if (id.startsWith('gloves-')) { gun?.skin.pick(id.slice(7)); return false; }
    }
  });
  return Object.assign(stage, {
    sound(on) {
      voice?.stop(); voice = null;
      if (on) voice = createWeaponSound(gun.weapon, sfx); else sfx.stop();
    }
  });
}
export function createRangeView(root) {
  let stage = null;
  const note = Object.assign(document.createElement('p'), { textContent: 'Loading…' });   // surfaces take a few seconds to compute
  note.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;color:var(--dim)';
  root.append(note);
  return {
    show() {
      stage ??= createRangeStage(root);
      stage.start().then(() => { note.remove(); stage.sound(true); }, e => { console.error(e); note.textContent = 'The range did not load: ' + e.message; });
    },
    hide() { stage?.sound(false); stage?.stop(); }
  };
}
