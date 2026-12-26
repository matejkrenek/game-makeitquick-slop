// The zombies: they come out of the gates or out of the ground, find the player around everything, strike, spit and burst, lose limbs and fall where they were shot. All numbers are in waves.js
import * as THREE from 'three';
import { LOW, UNDER, createCrowd, createFlow, createHounds, createPuppets, loadModel, mountAt } from 'engine';
import { createFall } from '../sound/fall.js';
import { createFlesh } from '../sound/flesh.js';
import { createAbove } from './above.js';
import { createAcid } from './acid.js';
import { FREE, createCasts } from './cast.js';
import { createDefib } from './defib.js';
import { STEP, createHeights } from './heights.js';
import { createHold, stands } from './hold.js';
import { createHounds as createPacks } from './hounds.js';
import { SILL } from './maps/things.js';
import { metalOf } from './metal.js';
import { createScreams } from './scream.js';
import { CROWD, STRIKES } from './strikes.js';
import { ABOVE, BOSSES, BURST, CAST, CHARGE, GRIP, HOUND, JOLT, KINDS, LEGLESS, LIMBS, QUAKE, SCREAM, SPIT, VOLLEY, WEAPONS, harmOf, holds, madSpeed } from './waves.js';

const { min, max, exp, hypot, atan2, abs, sin, cos, random, PI } = Math;
const STOP = 1.15, NEAR = 0.85, HIGH = 2.1, BOARDS = 2.7, LIE = 11, MOST = 42, SAME = 16, DOGS = 12, TOSS = 1.7, DEEP = 30;   // m, m, m over their feet they still reach, the same after a while right under somebody, how many may lie there, how many there are, how many of one body, how many on four legs, m from the edge from which a kick throws one over it, m down where it is taken away
const CLIMBS = 1.45, AGAIN = 0.15, THINKS = 0.1, RIM = 0.3;   // m they climb over to somebody behind a thing, onto what the player stands on they get however high it is, s between two looks for a way, s between two thoughts of a dog, m over the rim of a thing where the player still stands on it
const LOST = 10, TOO_LONG = 25;   // s without a step after which one that the player cannot see, and one that they can, comes again from elsewhere
const HOLDS = 0.2, DIGS = 2.6, FUSE = 0.85;   // m in front of the middle of the player their hands go to, s out of the ground, s a bloater needs beside the player
const turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * PI)) * 2 * PI; }, pick = list => list[Math.floor(random() * list.length)], some = (a, b) => a + random() * (b - a);
// Models in models/zombie-<name>.gltf.json, made by tools/blender/zombies.py, and how each of them carries itself, see 3d/moves/undead.js of the engine
const BODIES = {
  man: { gait: 'shamble', limp: 0.95, hunch: 0.34, reach: 0.45, stiff: 0.5, droop: 0.75, neck: 0.42, twist: 0.2 }, clerk: { gait: 'shamble', limp: -0.45, hunch: 0.06, reach: 0.95, stiff: 1, droop: 0.1, neck: 0.62, wild: 0.7, sway: 0.7 }, woman: { gait: 'shamble', limp: 0.4, hunch: 0.62, reach: 0, sway: 1, stiff: 0.2, droop: 1, neck: 0.25, wild: 0.45 },
  runner: { gait: 'run', hunch: 0.35, wild: 0.8, reach: 0.2 }, spitter: { gait: 'shamble', limp: 0.3, hunch: 0.55, reach: 0.3, stiff: 0.3, droop: 0.5, neck: 0.35, wild: 0.6 }, bloater: { gait: 'shamble', limp: 0, hunch: -0.05, reach: 0.1, sway: 1.6, wide: 0.42, stiff: 0.9, droop: 0.4 }, brute: { gait: 'shamble', limp: 0, hunch: 0.36, reach: 0.12, wide: 0.32, sway: 1.2, stiff: 0.3, droop: 0.3, neck: 0.1 },
  broken: { gait: 'spider', limp: 0.5, hunch: 0.3, reach: 0.3, wild: 0.9, sway: 1, stiff: 0.2, droop: 0.4, neck: 0.5 },
  siren: { gait: 'shamble', limp: 0.5, hunch: 0.02, reach: 0, sway: 0.9, stiff: 0.8, droop: 1, neck: 0.55, wild: 0.9, wide: 0.07 },
  surgeon: { gait: 'shamble', limp: 0, hunch: 0.2, reach: 0.3, wide: 0.15 }, matron: { gait: 'shamble', limp: 0.2, hunch: 0.3, reach: 0.2, sway: 1, wide: 0.15 }, patient: { gait: 'shamble', limp: 0.6, hunch: 0.46, reach: 0.4, wide: 0.25, droop: 0.6, neck: 0.4 },
  cast: { gait: 'shamble', limp: 0.12, hunch: 0.03, reach: 0.25, stiff: 1, droop: 0.12, sway: 0.8, neck: 0.1, wild: 0.1, cast: 1, splint: -1 },   // in plaster, until it is free, see cast.js
  hound: { gait: 'hound', hunch: 0 }   // on four legs, see 3d/hound.js of the engine
};
// Who carries itself differently from others with the same body: a Defibrillator leans into the weight it hauls, its arms hang with the paddles and are pulled back by the cables
const HABITS = { shocker: { limp: 0.75, hunch: 0.6, reach: 0.12, sway: 0.75, wide: 0.2, stiff: 0.35, droop: 0.5, neck: 0.3, twist: 0.28 } };
const GROWLS = { 'zombie-groan': 'hound-growl', 'zombie-snarl': 'hound-snarl', 'zombie-howl': 'hound-bark', 'zombie-die': 'hound-whine' }, EYES = 0.72;   // what a dog is heard with instead, m its eyes are over the ground
// Their clothes and skin are never quite the same. A bit of light over 1: they have to be seen in the dark
const lit = (k, list) => list.map(c => new THREE.Color(c).multiplyScalar(k)), DYES = lit(1.7, ['#ffffff', '#ffffff', '#b9c2a4', '#93a2b8', '#bf9b86', '#8b877c', '#a8655c', '#7f9a90']), TONES = lit(1.9, ['#e4f0dc', '#d9ead6', '#cfe3cf', '#d2dfe6', '#ecdcc6', '#c0d1b4']);
// time and lands in s, far = m it reaches, turn = rad to each side, floors = whoever stands there is thrown over
export const BLOWS = {
  swipe: { time: 1, lands: 0.44, far: 1.6, turn: 0.9 }, grab: { time: 1.25, lands: 0.56, far: 1.6, turn: 0.75 }, quick: { name: 'swipe', time: 0.72, lands: 0.3, far: 1.65, turn: 0.9 }, slam: { time: 1.6, lands: 0.8, far: 2.1, turn: 1, floors: true },
  low: { name: 'swipe', time: 1.05, lands: 0.5, far: 1.45, turn: 0.9 }, spit: { time: 1.35, lands: 0.75, far: 0, turn: 0 }, swell: { name: 'scream', time: FUSE + 0.4, lands: FUSE, far: 0, turn: 0 }, loose: { name: 'scream', time: 0.95, lands: 0.4, far: 0, turn: 0 }, shock: { name: 'slam', time: JOLT.charges + 0.6, lands: JOLT.charges, far: 0, turn: 0 },
  // Of one that holds somebody, see hold.js
  bite: { time: 0.8, lands: 0.4, far: 0, turn: 0 }, pull: { time: 0.7, lands: 0.35, far: 0, turn: 0 },
  // From the ceiling: it hangs down and reaches for the player, then it falls on them
  dangle: { time: 0.62, lands: 0.55, far: 0, turn: 0 }, pounce: { time: 0.95, lands: 0.5, far: 1.2, turn: 4, harm: ABOVE.harm },
  // Of the siren
  shriek: { time: SCREAM.takes, lands: SCREAM.breath, far: 0, turn: 0 }, choke: { time: SCREAM.chokes, lands: 0.3, far: 0, turn: 0 },
  // Of bosses: before it runs, what it does when it gets there, three of them at once, the ground, a call for others
  charge: { name: 'scream', time: 1.15, lands: 0.95, far: 0, turn: 0 }, ram: { name: 'slam', time: 1.1, lands: 0.3, far: 2.3, turn: 1.2, harm: CHARGE.harm, floors: true }, volley: { name: 'spit', time: 1.6, lands: 0.95, far: 0, turn: 0 }, quake: { name: 'slam', time: 1.9, lands: 1.05, far: 0, turn: 0 }, call: { name: 'scream', time: 1.8, lands: 0.5, far: 0, turn: 0 },
  // Of dogs: go = s when it leaves the ground, until then it still turns to the player, speed = the least and the most m/s in the air, short = m before the player it comes down
  leap: { name: 'pounce', time: 1.05, lands: 0.6, go: 0.3, speed: [4, 9], short: 0.7, far: 1.35, turn: 1.1, high: 1.3 }, snap: { time: 0.75, lands: 0.32, far: 1.6, turn: 0.8, high: 1.75, harm: HOUND.snap }, bark: { time: 0.6, lands: 0.15, far: 0, turn: 0 }
};
const STUNNED = { time: 0, lands: 0, far: 0, turn: 0 };   // in the place of a blow that never lands
const LEG = /^(thigh|shin|foot)/;
const whole = part => part.replace(/^(thigh|shin|foot)/, 'leg').replace(/^(fore|hand)/, 'arm');   // the arm or leg it belongs to
const ALL = { ...KINDS, ...BOSSES };

// say(id, values, at) plays a sound at a place, at = a zombie: it goes with it, ear(point) = { distance, pan }, onHurt(harm, one) = the player is struck, onHit(one, part, dead, strike), onKill(one, part, strike: id of the one from near, how: what it was doing, null = the burst of another one did it), onBurst(one, kills, mine: the player killed it before), onLost(id, health) = one that could not get to the player is gone, it should come again, onCall(n) = a boss calls others, onShake(force) = the ground shook, onScream(force, first) = the player hears a siren, again and again while she screams, onHold(one) = it has caught the player, null = they are free again, powers = what upgrades of the player do, see powers.js, kinds = only these will come, their models are loaded, most = how many there are at once.
// More players (party.js): shared = { led: the zombies of another game are only shown here, preys() = persons whom they may go after, say(type, data) = the others should know, zombies() = where they are in the game that leads them, onStrange() = there are some this game knows nothing of }.
// `by` in onHit and onKill = null: this player did it, or the seat of another one. Every game decides about the harm to its own player: a blow lands on whom it reaches there
export async function createEnemies(stage, shooter, blood, { say, ear, onHurt, onHit, onKill, onBurst, onLost = () => {}, onCall = () => {}, onShake = () => {}, onScream = () => {}, onHold = () => {}, powers, shared = {}, kinds = Object.keys(ALL), most = MOST }) {
  const { scene, person } = stage, live = [], dead = [], v = new THREE.Vector3(), w = new THREE.Vector3(), m = new THREE.Matrix4(), DOWN = new THREE.Vector3(0, -1, 0);
  const { say: tell = () => {}, preys: whom = () => [person], zombies = () => new Map(), onStrange = () => {} } = shared, late = [];   // late = those the host has and there was no room for yet
  const eyes = { x: 0, z: 0 };   // where the player had them when it was found out who can be seen. From another place others are
  let rooms = null, edge = null, flow = null, hush = 0, count = 0, strange = 0, wave = { haste: 1, health: 1, harm: 1, eager: 1 }, last = false, aims = new Map();   // aims = by persons where they were when they last looked for the way there, see aim(). count = the number of the last one that came
  const url = name => new URL(`../models/${name}.gltf.json`, import.meta.url), names = Object.keys(BODIES).filter(name => kinds.some(id => ALL[id].bodies.includes(name))), [bones, ...shapes] = await Promise.all([loadModel(url('dummy')), ...names.map(n => loadModel(url('zombie-' + n)))]);
  const moved = {
    solids: person.walls,
    onStep(one, foot, speed) { if (one.position.distanceToSquared(person.position) < 150) if (one.data.kind.beast) { if (speed < 3 || foot < 2) say('hound-step', { force: min(1, 0.3 + speed / 7) }, one); } else say('zombie-step', { force: min(1, 0.35 + speed / 5), weight: one.data.kind.scale > 1.1 ? 1 : 0, way: one.manner?.gait === 'spider' ? 'claw' : one.data.crawls ? 'crawl' : one.data.crust && !one.data.crust.loose ? 'plaster' : 'walk' }, one); },
    onLand: land,
    onThud(one, part, speed, at) { one.data.fall.thud(part, speed, at); }
  };
  const puppets = createPuppets(scene, bones, { draw: false, most, ...moved }), dogs = names.includes('hound') ? createHounds(shapes[names.indexOf('hound')], { most: DOGS, ...moved }) : null, movedBy = kind => kind.beast ? dogs : puppets;
  const crowd = createCrowd(scene, Object.fromEntries(names.map((n, i) => [n, shapes[i]])), { rest: puppets.rest, most: SAME });
  const flesh = createFlesh({ play: (...how) => shooter.sfx.play(...how), ear }), heights = createHeights(() => person.walls), acid = createAcid(scene, { heights, walls: person.walls, particles: blood.particles, onHit: onHurt, say });
  const defib = kinds.includes('shocker') ? createDefib(scene, { person, heights, particles: blood.particles, say, hush: () => shooter.sfx.fade?.('defib-charge', 0.1), onHurt: (share, one) => { if (!one.data.calm) onHurt(one.data.kind.harm * share * one.data.grown.harm, one); }, onStun: stun }) : null;
  const all = [];
  const meet = one => { all.push(one); blood.follow(one); flesh.follow(one); };
  puppets.prepare(most, meet); dogs?.prepare(min(most, DOGS), meet);
  shooter.each((gun, { id }) => {
    const through = () => powers.through(WEAPONS[id].through);
    for (const one of all) for (const o of one.targets) gun.target(o, 'foam', { through, marks: 0, onHit: hit => struck(one, o.userData.part, hit, id, min(1, hit.speed * 1000 / gun.weapon.spec.bullet.speed)) });
  });
  if (defib) shooter.each(gun => { for (const o of defib.targets) gun.target(o.mesh, 'metal', { marks: 0, onHit: hit => { const one = defib.struck(o, hit); if (one) short(one); } }); });
  const hold = createHold({
    person, live, preys: () => whom(), blocked: (x, z, y) => heights.blocked(x, z, y), led: () => !!shared.led, onHold,
    tell: (net, on) => tell('grip', { net, on }), hurt: (share, one) => onHurt(one.data.kind.harm * share * one.data.grown.harm, one),
    strike(one, what) { one.data.blow = BLOWS[what]; one.strike({ name: what, ...BLOWS[what] }); voice(one, 'zombie-snarl', 1); },
    onDown: (one, x, z) => floor(x, z, GRIP.throws)
  });
  const straight = (x0, z0, x1, z1) => flow.free(x1, z1) && heights.over(x0, z0, x1, z1, STEP + 0.05), packs = createPacks({ clear: straight, voice: (one, id) => voice(one, id, 1), blow: (one, id) => blow(one, BLOWS[id], 0) });
  const above = createAbove({ createFlow, walls: () => person.walls, heights, blow: (one, id) => blow(one, BLOWS[id], 0), drop: (one, dt) => fall(one, dt), crack: (one, force) => say('joints', { force }, one) });
  const casts = createCasts({ say, particles: blood.particles, frees(one) {
    one.manner = { ...FREE };
    if (one.limp) return;
    if (!shared.led && !one.striking && !one.down && one.data.thrown <= 0) blow(one, BLOWS.loose, 0); else voice(one, 'zombie-howl', 1);
  } });
  const screams = createScreams({ flow: () => flow, blow: one => blow(one, BLOWS.shriek, 1.2) });
  // m from where it is to its eyes
  const eyeOf = one => one.data.kind.beast ? EYES * one.scale : one.over > 0.5 ? 0.1 : one.data.crawls ? 0.35 : one.manner.gait === 'spider' ? 0.7 : 1.62 * one.scale;
  // On all fours, but upright while it holds somebody
  function carry(one) { if (one.data.kind === KINDS.broken && !one.data.crawls) one.manner.gait = one.data.holds || one.hold > 0.05 ? 'shamble' : 'spider'; }
  // Off the feet, on the back or on the chest by where it comes from
  function floor(x, z, speed) { hold.rested(); person.knock(x * speed, z * speed, [0, 0, 0].map(() => some(-1, 1))); onShake(0.5); }
  const drop = (speed, at) => say('gore', { force: min(1, speed / 5), size: 0 }, at);

  // A limb or the head comes off. What is left goes on without it
  function tear(one, part, way, power, crushed = false) {
    const { data: d } = one;
    if (one.gone.has(part)) return;
    if (d.crust) casts.bare(one, UNDER[part], way, !crushed);
    const at = v.setFromMatrixPosition(one.frames[part]).clone(), up = w.set(way.x * 0.4, 0.8, way.z * 0.4).normalize().clone();
    d.body.sever(part, way, power, { flies: !crushed, onLand: drop });
    if (crushed) splash(one, at);
    blood.hit(one, { part: LEG.test(part) ? 'pelvis' : 'chest', at, normal: up, way, power: 1.6, limp: one.limp });
    say('gore', { force: 1, size: 1 }, at);
    if (one.limp || d.kind.beast || !LEG.test(part)) return;
    d.crawls = true; d.thrown = max(d.thrown, 0.45);
    one.manner = { gait: 'crawl', wild: one.manner.wild };
  }
  // What was under a sole goes to all sides, low over the ground
  function splash(one, at) {
    const turn = random() * 6.3, floor = one.position.y + 0.01;
    for (let i = 0; i < 5; i++) { const a = turn + i * 1.26; blood.hit(one, { part: 'chest', at, normal: null, way: new THREE.Vector3(cos(a), some(0, 0.3), sin(a)).normalize(), power: 1.3, limp: true }); }
    for (let i = 0; i < 22; i++) { const a = random() * 6.3, k = some(0.6, 3); blood.particles.emit({ at: at.clone(), speed: new THREE.Vector3(cos(a) * k, some(0.4, 2.2), sin(a) * k), life: some(0.5, 1.1), size: [some(0.006, 0.02), 0.006], color: i % 4 ? [0.15, 0.012, 0.01] : [0.42, 0.36, 0.28], opacity: 1, shape: 'scrap', spin: some(-9, 9), fade: 0.2, fall: 9.8, drag: 0.6, lit: true, floor }); }
  }
  function mark(one, part, point, power) { one.data.body.wound(part, point, 0.017 + 0.012 * min(2.4, power)); }
  function die(one, part, how, strike, { way, power, at, tears = null, crushed = false, blown = false, tossed = false }, by = null) {
    const d = one.data, doing = blown ? null : { legless: d.crawls && d.kind !== KINDS.crawler, window: !!d.up?.window, spits: !!one.striking && d.blow === BLOWS.spit };
    live.splice(live.indexOf(one), 1); dead.push(one); d.by = by;
    one.sunk = one.climb < 1 ? one.sunk : 0; one.mount = null;
    const cut = !!d.voiced;
    quiet(one);
    if (tears) tear(one, tears, way, power, crushed);
    one.fall({ part, way, power: how, at, deep: tossed }); d.tossed = tossed;
    if (d.body.off.has('head')) say('gore', { force: 0.8, size: 1 }, one); else say(d.kind.beast ? 'hound-whine' : cut ? 'shriek-choke' : 'zombie-die', { voice: d.voice, force: 0.8 }, one);
    if (d.kind === KINDS.bloater && !d.burst && !tossed && !shared.led) d.fuse = 0.06;
    onHit(one, part, true, strike, by);
    onKill(one, part, strike, doing, by);
  }
  // Harm from anywhere, and all it does to its body. h = { part, harm, raw: before it is counted by the part, power: of the shot, for blood and wounds, push: how it moves who survives, fall: how it throws who does not, way, at: or null, tears: a part that comes off, crushed: it does not fly away, nothing is left of it, throws: m/s it flies away, stun: s it does nothing, floors: off its feet, tossed: over the edge of the map and down,
  // with: id of the weapon or of the strike, blown: it was neither, dead: it is dead for whoever did it }. by = who did it, see above. true = it died of it
  function take(one, h, by = null) {
    const d = one.data, { part, way, at, power } = h, shot = !!WEAPONS[h.with], strike = STRIKES[h.with] ? h.with : null, e = { part, at, normal: h.normal ?? w.copy(way).negate().clone(), way, power, deadly: false, limp: one.limp }, held = !!d.crust && casts.wears(one, h);   // held = the crust took it, the body hardly felt it
    d.lost[whole(part)] = (d.lost[whole(part)] ?? 0) + (held ? 0 : h.raw);
    if (shot && at && !held && !one.gone.has(part)) mark(one, part, at, power);
    if (one.limp) { if (shot && at) { one.hit(part, way, power, at); if (!held) one.onHit(e); if (h.tears) tear(one, h.tears, way, power); } return false; }
    d.health -= h.harm; d.awake = true;
    e.deadly = d.health <= 0 || !!h.dead;
    if (shot && at && !held) one.onHit(e);
    if (e.deadly) { d.health = min(0, d.health); die(one, part, h.fall, strike, { way, power, at, tears: h.tears, crushed: h.crushed, blown: h.blown, tossed: h.tossed }, by); return true; }
    if (h.push) one.hit(part, way, h.push, at);
    if (d.kind.beast) { d.hurt = true; if (one.lift > 0.08 && !one.down) { d.leap = null; d.thrown = HOUND.lies; one.knock(way.x * 2.2 + one.vx * 0.3, way.z * 2.2 + one.vz * 0.3, [0, 0, 0].map(() => some(-1, 1))); voice(one, 'hound-whine', 1); } }   // out of the air it falls on its side
    if (d.kind === KINDS.siren && one.striking && d.blow === BLOWS.shriek && (h.throws || part === 'head' && at && v.copy(at).applyMatrix4(m.copy(one.frames.head).invert()).y < SCREAM.neck)) chokes(one);
    if (shot && !held && !(d.rage > 0)) d.slow = min(0.85, d.slow + 0.45 * power * d.kind.stagger * (LEG.test(part) ? 1.5 : 1));
    if (h.throws) { one.vx = way.x * h.throws; one.vz = way.z * h.throws; d.thrown = h.stun; if (h.floors && !d.up?.window) one.knock(one.vx, one.vz, [0, 0, 0].map(() => some(-1, 1))); }
    if (h.tears && !d.kind.boss) tear(one, h.tears, way, power);
    if (one.over > 0.5 && !d.crawls && ((d.shaken = (d.shaken ?? 0) + h.harm) >= ABOVE.falls || h.throws)) {   // shot down from the ceiling, on its back
      const { yaw } = one, push = h.throws ? 0 : 1.3;
      d.shaken = 0; d.thrown = max(d.thrown, 0.3); one.knock(sin(yaw) * push + way.x * (h.throws ?? 0), cos(yaw) * push + way.z * (h.throws ?? 0), [0, 0, 0].map(() => some(-1, 1))); voice(one, 'zombie-snarl', 1);
    }
    if (shot && random() < (d.kind.boss ? 0.06 : held ? 0.1 : 0.25)) voice(one, 'zombie-snarl', 0.6);
    if (!h.blown) onHit(one, part, false, strike, by);
    return false;
  }
  // The same, done by this player or, with `by`, by somebody else in this game: the others hear of it. Those who lie there are everybody's own
  function harm(one, h, by = null, face = null) {
    if (one.data.crust) casts.meets(one, h, face);
    const limp = one.limp, died = take(one, h, by), { normal, ...rest } = h;
    if (!limp) tell('harm', { ...rest, net: one.data.net, dead: died, way: h.way.toArray(), at: h.at?.toArray() ?? null, ...by !== null && { seat: by } });
    return died;
  }
  function struck(one, part, hit, weapon, slowed) {
    const d = one.data, { push, off } = WEAPONS[weapon], power = push * slowed, limb = part.split('_')[0], raw = WEAPONS[weapon].harm * slowed * powers.harm;
    if (one.gone.has(part)) return;   // another pellet of the same shot took it already
    const lost = (d.lost[whole(part)] ?? 0) + raw, limp = one.limp;
    const torn = LIMBS[limb] && lost >= holds(limb, d.kind) && (limp || !d.kind.boss), spared = d.health - d.kind.health * d.grown.health * LEGLESS;
    let much = harmOf(weapon, part, slowed) * powers.harm;
    if (torn && !limp && !d.crawls && (d.kind.beast || LEG.test(part))) much = min(much, max(spared, 0) || much);
    const comes = torn || (limp ? part === 'head' && lost > 130 : d.health <= much && (part === 'head' || LIMBS[limb]) && random() < off);
    const h = { part, harm: much, raw, power, push: power * d.kind.stagger, fall: power * 1.5, way: v.copy(hit.way).clone(), at: hit.point, normal: hit.normal, tears: comes ? part : null, with: weapon };
    harm(one, h, null, hit.face ?? null);
    if (!limp) powers.hit(one, hit, h.harm);
  }
  // Harm by something else than a bullet or a blow: fire, a flash, a push of air. throws = m/s it is thrown away, floors = off its feet. true = it died of it
  function wound(one, much, { way, power = 1, throws = 0, floors = false }) {
    const d = one.data, heavy = max(0.3, d.kind.stagger) / one.scale, flies = throws && one.climb >= 1 && !d.up;
    if (!live.includes(one)) return false;
    return harm(one, { part: 'chest', harm: much, raw: 0, power, push: power * d.kind.stagger, fall: power * 1.5, way, at: null, blown: true, tears: d.health <= much && power > 1.5 && random() < 0.5 ? pick(['arm_L', 'arm_R', 'shin_L', 'shin_R']) : null, throws: flies ? throws * heavy : 0, stun: 0.45, floors: floors && !d.crawls && d.kind.stagger > 0.2 });
  }
  // Whether somebody thrown this way flies over the edge of a map that has one, `edge` = [x0, z0, x1, z1] and only where it is open
  function overEdge(one, x, z, speed) {
    const { x: a, z: b } = one.position, long = hypot(x, z) || 1;
    return !!edge && speed > 3 && !one.data.kind.boss && one.climb >= 1 && !one.data.up && [[a - edge[0], -x], [edge[2] - a, x], [b - edge[1], -z], [edge[3] - b, z]].some(([far, out]) => far < TOSS && out / long > 0.5);
  }
  // A strike of the player from near, hit = as whomStrikes() of the engine gives it. Heavy ones are thrown less, but whoever holds the player always lets go
  function strike({ one, part, at, way: { x, y, z } }, id) {
    const d = one.data, { push, fells, throws, stun, floors, crushes = false } = STRIKES[id], crushed = crushes && !d.kind.boss, held = one === enemies.held, heavy = max(held ? CROWD.off[0] : 0.3, d.kind.stagger) / one.scale, speed = max(throws, held ? CROWD.off[1] : 0) * heavy * powers.throws, much = crushed || powers.boot && id.startsWith('kick') && d.kind.health <= 100 ? 1e6 : harmOf(id, part) * powers.blow(d.health / (d.kind.health * d.grown.health));
    if (held) enemies.free(one, { way: { x, z }, throws: speed });
    if (!crushed && overEdge(one, x, z, speed)) { harm(one, { part: 'chest', harm: max(much, d.health), raw: 0, power: 1, fall: 8, way: new THREE.Vector3(x, 0.55 * hypot(x, z), z).normalize(), at: null, tossed: true, with: id }); return; }
    harm(one, { part, harm: much, raw: 0, power: 1, push: push * heavy, fall: fells * 1.3, way: new THREE.Vector3(x, y, z).normalize(), at: new THREE.Vector3(...at), tears: crushed || d.health <= much && part === 'head' && STRIKES[id].harm >= 35 && random() < 0.5 ? 'head' : null, crushed, throws: speed * hypot(x, y, z), stun: stun * (held || id.startsWith('shove') ? CROWD.lasts : 1), floors: floors && !d.crawls && one.climb >= 1 && d.kind.stagger > 0.2, with: id });
  }
  // The machine of a Defibrillator is shorted, by this player or by another one. The others hear of it from whoever did it
  function short(one, mine = true) { defib.short(one, live); if (mine) tell('short', { net: one.data.net }); }
  function stun(one, s) {
    const d = one.data;
    if (d.charge) stopCharge(one, false);
    d.dazed = max(d.dazed, s); d.leap = null; if (one.striking) d.blow = STUNNED;
    if (one === hold.one) hold.free(one);
  }
  // A bloater goes off: whoever is near gets its share
  function burst(one) {
    const d = one.data, { chest } = one.frames, at = new THREE.Vector3().setFromMatrixPosition(chest);
    if (d.burst) return;
    const mine = one.limp && d.by === null;
    d.burst = true; tell('burst', { net: d.net });
    if (!one.limp) { d.health = 0; live.splice(live.indexOf(one), 1); dead.push(one); one.fall({ part: 'chest', way: DOWN, power: 1 }); }
    for (const part of ['head', 'arm_L', 'arm_R']) if (!one.gone.has(part)) d.body.sever(part, v.set(some(-1, 1), 0.7, some(-1, 1)).normalize(), 2.4, { onLand: drop });
    for (let i = 0; i < 4; i++) d.body.wound(i < 3 ? 'chest' : 'pelvis', v.set((i - 1) * 0.09, 0.1 + 0.1 * (i % 2), -0.16).applyMatrix4(one.frames[i < 3 ? 'chest' : 'pelvis']), 0.15);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + random(); blood.hit(one, { part: 'chest', at, normal: null, way: new THREE.Vector3(cos(a), some(-0.25, 0.5), sin(a)).normalize(), power: 1.7, limp: true }); }
    acid.puff(at, 40, { spread: 2.2, up: 1.6, life: 0.9 });
    say('burst', { force: 1 }, at);
    const far = o => hypot(o.x - at.x, o.z - at.z), p = person.position, near = far(p);
    if (near < BURST.reach && abs(p.y - one.position.y) < 2.6) onHurt(d.kind.harm * d.grown.harm * min(1, 1.25 * (1 - near / BURST.reach)), one);
    if (shared.led) return;   // the host says what it did to others
    const before = dead.length;
    for (const o of [...live]) {
      const k = 1 - far(o.position) / BURST.reach, much = BURST.harm * d.grown.health * k;
      if (k <= 0) continue;
      const way = v.subVectors(o.position, one.position).setY(0.5).normalize().clone();
      harm(o, { part: 'chest', harm: much, raw: 0, power: 2, push: 2 * k * o.data.kind.stagger, fall: 2.5 * k + 1, way, at: null, blown: true, tears: o.data.health <= much && random() < k ? pick(['arm_L', 'arm_R', 'shin_L', 'shin_R']) : null, throws: 5 * k, stun: 0.4 }, d.by ?? null);
    }
    onBurst(one, dead.length - before, mine);
  }
  function voice(one, id, force = 0.8) { if (one.data.kind.beast) id = GROWLS[id] ?? id; if (hush > 0 && id !== 'zombie-howl' && id !== 'hound-bark') return; hush = 0.28; one.data.talks = some(3.5, 10); say(id, { voice: one.data.voice, force }, one); }

  // A blow is where it goes. What flies, runs or bursts after it is up to the game that leads them
  function land(one) {
    const d = one.data, b = d.blow, p = person.position, dx = p.x - one.position.x, dz = p.z - one.position.z;
    if (b === BLOWS.swell) { if (!shared.led) burst(one); return; }
    if (b === BLOWS.shriek) { cry(one); return; }
    if (b === BLOWS.choke) return;
    if (b === BLOWS.shock) { defib.fires(one); return; }
    if (d.thrown > 0 || !b || b === STUNNED || d.calm || b === BLOWS.loose || b === BLOWS.dangle) return;
    if (b === BLOWS.bite || b === BLOWS.pull) { hold.lands(one, b === BLOWS.bite ? 'bite' : 'pull'); return; }
    if (!b.far && b !== BLOWS.quake) { if (!shared.led) act(one, b); return; }
    if (b === BLOWS.quake) { quake(one, hypot(dx, dz)); return; }
    if (b === BLOWS.slam || b === BLOWS.ram) say('body-fall', { force: 1 }, one);
    if (d.kind.beast && abs(p.y - one.position.y) > b.high) return;
    if (hypot(dx, dz) > b.far * one.scale + (p.y > one.position.y + 0.4 ? 0.2 : 0) || p.y - one.position.y > (d.below > 1 ? BOARDS : HIGH) || one.position.y - p.y > 1.6 || abs(turnTo(one.yaw, atan2(-dx, -dz))) > b.turn) return;
    if ((b === BLOWS.grab || b === BLOWS.pounce) && hold.take(one)) return;
    if (b === BLOWS.leap && !hold.one && stands(person)) { const far = hypot(dx, dz) || 1; person.shove(dx / far * HOUND.shoves, dz / far * HOUND.shoves, 0.15); }
    const arms = d.kind.beast ? 2 : ['L', 'R'].filter(s => !one.gone.has('fore_' + s)).length, mercy = hold.one || person.tumble ? GRIP.others : 1;
    if (b.floors && !hold.rests && !hold.one && stands(person)) floor(dx / (hypot(dx, dz) || 1), dz / (hypot(dx, dz) || 1), GRIP.slams);
    onHurt(mercy * (d.kind === KINDS.bloater || d.kind === KINDS.spitter ? 10 : d.kind.harm * (b.harm ?? 1) * (arms ? 1 : 0.6)) * d.grown.harm, one);
  }
  function act(one, b) {
    const d = one.data, to = d.prey ?? person, p = to.position, dx = p.x - one.position.x, dz = p.z - one.position.z;
    if (b === BLOWS.charge) { d.charge = { t: 0, x: dx, z: dz }; return; }
    if (b === BLOWS.call) { onCall(QUAKE.calls); return; }
    if (d.kind.beast) return;
    const many = b === BLOWS.volley, far = hypot(dx, dz) || 1, late = far / SPIT.speed * (many ? 0.5 : 0.55), { vx, vz } = to.gait, much = d.kind.harm * d.grown.harm * (many ? VOLLEY.harm : 1);   // it guesses where the player will be, not quite well
    const balls = Array.from({ length: many ? VOLLEY.balls : 1 }, (_, i) => {
      const side = many ? (i - (VOLLEY.balls - 1) / 2) * VOLLEY.apart : 0, off = many ? 0 : 0.25;
      return [v.set(0, 0.06, -0.14).applyMatrix4(one.frames.head).toArray(), [p.x + vx * late - dz / far * side + some(-off, off), p.y + to.height * (many ? 0.6 : 0.72), p.z + vz * late + dx / far * side + some(-off, off)]];
    });
    spit(one, balls, much);
    tell('spit', { net: d.net, balls, harm: much });
  }
  function spit(one, balls, much) { for (const [from, to] of balls) acid.throw(one, v.set(...from), w.set(...to), much); }
  // The ground jumps: whoever stands on it near is hurt, whoever is in the air is not
  function quake(one, far) {
    const p = person.position, { x, y, z } = one.position, near = 1 - far / QUAKE.reach;
    say('quake', { force: 1 }, one);
    onShake(max(0, 1 - far / 14));
    for (let i = 0; i < 46; i++) {
      const a = i * 0.137 * PI + random() * 0.2, r = some(0.4, 1), at = new THREE.Vector3(x + cos(a) * r, y + 0.05, z + sin(a) * r), k = some(3, 7.5);
      blood.particles.emit({ at, speed: new THREE.Vector3(cos(a) * k, some(0.2, 1.1), sin(a) * k), life: some(0.5, 1), size: [0.12, some(0.5, 0.9)], color: [0.3, 0.29, 0.26], opacity: 0.32, fade: 1.2, drag: 3.2, lit: true });
    }
    if (near > 0 && p.y - y < QUAKE.high && y - p.y < 1 && heights.sight(x, y + 1, z, p.x, p.y + 1, p.z)) onHurt(one.data.kind.harm * QUAKE.harm * (0.5 + 0.5 * near) * one.data.grown.harm, one);
  }
  // What only a boss does. Returns whether it began
  function trick(one, far) {
    const d = one.data, { trick, every, sees } = d.kind, at = one.position, p = d.prey.position, again = some(...every) / d.grown.eager;
    if (!d.seen || far > sees) return false;
    if (trick === 'charge') { if (far < CHARGE.near || !heights.over(at.x, at.z, p.x, p.z, STEP + 0.05)) return false; blow(one, BLOWS.charge, 0); }
    else if (trick === 'volley') { if (far < VOLLEY.near) return false; blow(one, BLOWS.volley, 0); }
    else if (far < QUAKE.near) blow(one, BLOWS.quake, 0.4);
    else if ((d.called ?? 0) <= 0) { blow(one, BLOWS.call, 0); d.called = 15; }
    else return false;
    d.tired = again;
    return true;
  }
  function stopCharge(one, crashed) {
    const d = one.data;
    d.charge = null; one.manner = { ...one.manner, gait: 'shamble' };
    if (!crashed) return;
    d.dazed = CHARGE.dazed; one.vx *= -0.3; one.vz *= -0.3;
    one.hit('chest', v.set(sin(one.yaw), 0.1, cos(one.yaw)).normalize(), 2.4);
    say('quake', { force: 0.6 }, one); onShake(0.4); voice(one, 'zombie-snarl', 1);
  }
  // --- The siren
  const crying = one => one.striking && one.data.blow === BLOWS.shriek;
  // The breath is out: all who hear it are mad from now on
  function cry(one) {
    say('shriek', { voice: some(-1, 1), force: 1 }, one);
    one.data.cries = 0;
    if (shared.led) return;
    const all = screams.heard(one, live).map(o => o.data.net);
    enrage(all); tell('rage', { all });
  }
  // nets = numbers of those who heard it
  function enrage(nets) { for (const one of live) if (nets.includes(one.data.net)) { if (!(one.data.rage > 0)) { one.data.calmly = one.data.body.glow; voice(one, 'zombie-howl', 0.7); } one.data.rage = SCREAM.lasts; one.data.slow = 0; } }
  // Whoever is mad runs, does not mind bullets and its eyes burn
  function raves(one, dt) {
    const d = one.data, { gait } = one.manner, on = (d.rage -= dt) > 0;
    d.body.glow = d.calmly * (on ? 3.5 : 1);
    if (on) d.slow = 0;
    if (!shared.led && !d.crawls && !d.charge && (gait === 'shamble' || gait === 'run') && d.kind !== KINDS.runner && d.kind !== KINDS.broken && !d.crust) one.manner.gait = on && !d.holds ? 'run' : 'shamble';
  }
  // A bullet in the throat, or a kick, while she breathes in or screams
  function chokes(one) { if (one.striking && one.data.blow === BLOWS.choke) return; one.halt(); blow(one, BLOWS.choke, 1); one.data.cry && (one.data.cry.again = max(one.data.cry.again, SCREAM.again[0])); }
  // Her voice stops with her
  function quiet(one) { if (one.data.kind !== KINDS.siren || !one.data.voiced) return; one.data.voiced = false; if (!live.some(o => o !== one && crying(o))) for (const id of ['shriek', 'shriek-breath']) shooter.sfx.fade?.(id, 0.16); }
  // In every frame of every game: what the player here has of it
  function screamsOn(one, dt) {
    const d = one.data;
    if (d.voiced && !crying(one)) { if (d.sung < SCREAM.takes - 0.25) quiet(one); d.voiced = false; }
    if (!d.voiced) return;
    d.sung += dt;
    if (d.sung < SCREAM.breath || d.sung > SCREAM.takes - 0.4 || (d.cries -= dt) > 0) return;
    const first = !d.rang, { x, y, z } = one.position, p = person.position, force = 1 - hypot(p.x - x, p.y - y, p.z - z) / SCREAM.far;
    d.cries = 0.12; d.rang = true;
    if (force > 0) onScream(min(1, 0.3 + force), first);
  }
  function blow(one, b, again) {
    const d = one.data;
    const id = Object.keys(BLOWS).find(k => BLOWS[k] === b);
    d.blow = b; d.wait = b.time + again / d.grown.eager;
    if (!shared.led) tell('blow', { net: d.net, blow: id });
    one.strike({ name: b.name ?? id, time: b.time, lands: b.lands, go: b.go });
    if (b === BLOWS.shriek) { d.voiced = true; d.rang = false; d.sung = d.cries = 0; say('shriek-breath', { force: 1 }, one); return; }
    if (b === BLOWS.choke) { say('shriek-choke', { force: 1 }, one); return; }
    if (d.kind.beast) voice(one, b === BLOWS.bark ? 'hound-bark' : 'hound-snarl', 1); else if (b === BLOWS.charge || b === BLOWS.call || b === BLOWS.loose) voice(one, 'zombie-howl', 1); else if (b === BLOWS.spit || b === BLOWS.volley) say('zombie-spit', { force: 1 }, one); else if (b === BLOWS.dangle) { say('joints', { force: 1 }, one); voice(one, 'zombie-howl', 0.8); } else if (b === BLOWS.shock) { defib.begins(one); voice(one, 'zombie-snarl', 0.8); } else if (b === BLOWS.swell) say('bloater-swell', { force: 1 }, one); else { say('zombie-swing', { force: min(1, d.kind.harm / 28) }, one); if (random() < 0.6) voice(one, 'zombie-snarl'); }
  }
  // Earth that is thrown up where one digs itself out
  function dirt(one, n) {
    for (let i = 0; i < n; i++) {
      const a = random() * 6.3, r = some(0.05, 0.35), at = new THREE.Vector3(one.position.x + cos(a) * r, 0.03, one.position.z + sin(a) * r);
      if (i % 3) blood.particles.emit({ at, speed: new THREE.Vector3(cos(a) * some(0.2, 1), some(0.8, 2.6), sin(a) * some(0.2, 1)), life: some(0.4, 0.9), size: [some(0.008, 0.03), 0.01], color: [0.07, 0.05, 0.035], opacity: 1, shape: 'scrap', spin: some(-9, 9), fade: 0.2, fall: 9.8, drag: 0.4, lit: true, floor: 0 });
      else blood.particles.emit({ at, speed: new THREE.Vector3(cos(a) * 0.4, some(0.2, 0.6), sin(a) * 0.4), life: some(0.7, 1.4), size: [0.1, 0.5], color: [0.16, 0.13, 0.1], opacity: 0.3, fade: 1.2, drag: 2.5, lit: true });
    }
  }
  // Whether it has been on one place for so long that it will hardly ever get to the player. A wave would wait for it for ever
  function isLost(one, dt, far) {
    const d = one.data, { x, y, z } = one.position, to = d.prey, p = to.position;
    if (!d.stays || d.seen || hypot(x - d.stays.x, z - d.stays.z) > 0.6) { d.stays = { x, z, time: 0 }; return false; }
    if ((d.stays.time += dt) < LOST || far < 3) return false;
    return d.stays.time > TOO_LONG || !heights.sight(x, y + 1.5, z, p.x, p.y + to.height, p.z);
  }
  function clean(one) { defib?.leave(one); one.data.body?.remove(); movedBy(one.data.kind).remove(one); }
  // What it wears, each number is a place in DYES and TONES
  function bodyOf(name, one, kind, tough, dye, tone) { return crowd.add(name, one, { dye: DYES[dye] ?? DYES[0], tone: TONES[tone] ?? TONES[0], glow: (kind.boss || kind.beast ? 1.5 : kind === KINDS.runner || kind === KINDS.broken ? 0.9 : 0.4) * min(2.5, tough) }); }
  const any = list => Math.floor(random() * list.length);
  // Whose eyes it watches
  function eyesOf(one) { const { position: { x, y, z }, height } = one.data.prey ?? person; return w.set(x, y + height, z); }
  function dataOf(id, kind, body, more) { return { id, kind, body, prey: person, by: null, tired: some(2, 4), dazed: 0, charge: null, slow: 0, thrown: 0, wait: some(0, 0.6), wander: random() * 6, talks: some(0.5, 5), lost: {}, burst: false, fuse: 0, digs: 0, fall: createFall(say), ...more }; }
  // It is there: what is heard and seen of it
  function comes(one, from) {
    const { id, kind } = one.data;
    if (kind === KINDS.broken) above.start(one);
    if (kind === KINDS.siren) screams.start(one);
    if (from === 'ground') { one.climb = 0.02; one.sunk = 1.85 * one.scale; one.data.digs = 0.01; say('dig', { force: 1 }, one); dirt(one, 24); }
    if (from === 'window') voice(one, 'zombie-groan', 1);
    live.push(one);
    if (kind === KINDS.shocker) defib.join(one);
    if (from !== 'here' && (id === 'runner' || kind.boss || id === 'brute')) voice(one, 'zombie-howl', 1);
  }
  // All that another game needs to have the same one, see lookOf() in party.js
  function describe(one, from = 'here') {
    const { id, net, body, dye, tone, health, grown: { haste, health: tough, harm, eager }, crawls, pace, voice } = one.data, { x, y, z } = one.position;
    return { net, id, x, y, z, yaw: one.yaw, scale: one.scale, body: body.name, dye, tone, health: max(0, health), grown: { haste, health: tough, harm, eager }, crawls, pace, voice, manner: one.manner, gone: [...one.gone].filter(part => body.off.has(part)), bare: body.broken ?? 0, from: from === 'here' && one.data.digs ? 'ground' : from, broken: one.data.kind === KINDS.shocker && !defib.works(one) };
  }
  // One that the host has. false = there is no room for it now
  function spawn(look) {
    const kind = KINDS[look.id] ?? BOSSES[look.id];
    if (find(look.net)) return true;
    const room = of => { const old = dead.find(o => !(o.data.fuse > 0) && (!of || o.data.body.name === of)); if (!old) return false; dead.splice(dead.indexOf(old), 1); clean(old); return true; };
    if (live.length + dead.length >= most && !room()) return false;
    const from = { x: look.x, z: look.z, yaw: look.yaw, scale: look.scale }, { beast } = kind, one = movedBy(kind).add(from) ?? (beast && room(look.body) ? dogs.add(from) : null);
    if (!one) return false;
    let body = null;
    do body = BODIES[look.body] && bodyOf(look.body, one, kind, look.grown.health, look.dye, look.tone); while (!body && BODIES[look.body] && room(look.body));
    if (!body) { movedBy(kind).remove(one); return !BODIES[look.body]; }
    one.position.y = look.y; one.manner = { ...look.manner };
    one.data = dataOf(look.id, kind, body, { net: look.net, dye: look.dye, tone: look.tone, health: look.health, grown: look.grown, crawls: look.crawls, pace: look.pace, voice: look.voice, missing: 0 });
    casts.dress(one, look.grown.health, look.bare);
    for (const part of look.gone) if (!one.gone.has(part)) body.sever(part, null, 1, { flies: false });
    comes(one, look.from);
    if (look.broken) defib?.short(one, [], true);
    return true;
  }
  const find = net => live.find(o => o.data.net === net) ?? dead.find(o => o.data.net === net);
  function lose(one) { live.splice(live.indexOf(one), 1); clean(one); }
  // Where they go. Somebody on a thing or in a gap too narrow for them is reached from the nearest place on the ground from which it goes straight there.
  // Everybody they go after has an own aim: { x, z: where the way along the ground ends, limit: m they climb, stood: null or where they were when it was found, on: the place on the thing they stand on, up: m how high that is }
  function aim({ position: p }, to) {
    const up = heights.top(p.x, p.z, p.y + 0.1, RIM), hidden = up > STEP || !flow.free(p.x, p.z), limit = to.limit = up > STEP ? max(CLIMBS, up + 0.05) : CLIMBS, { stood } = to, ends = (x, z) => { to.x = x; to.z = z; flow.aim(x, z); };
    to.on = up > STEP ? heights.onto(p.x, p.z, up, 0.3) : null; to.up = up;
    if (!hidden) { ends(p.x, p.z); to.stood = null; return; }
    if (stood && stood.up === up && hypot(stood.x - p.x, stood.z - p.z) < 0.3) return;
    to.stood = { x: p.x, z: p.z, up };
    const from = live.find(o => flow.free(o.position.x, o.position.z))?.position;
    let tries = 0;
    for (const [x, z] of heights.feet(p.x, p.z, limit, flow.free)) { ends(x, z); if (!from || flow.distance(from.x, from.z) < Infinity || ++tries > 5) return; }
    if (!tries) ends(p.x, p.z);
  }
  // Whom it goes after: the nearest by the way it has to walk, but it does not change its mind at once
  // Where the hands go when somebody is near: to the shoulders, from the ground to the ankles
  function handsFor(one, who, far) {
    if (!who || far > 3) { one.prey = null; return; }
    const { position: p, height } = who, k = HOLDS / max(far, HOLDS);
    (one.prey ??= new THREE.Vector3()).set(p.x + (one.position.x - p.x) * k, p.y + (one.data.crawls ? 0.3 : height * 0.8), p.z + (one.position.z - p.z) * k);
  }
  function preyOf(one, dt, all) {
    const d = one.data, { x, z } = one.position;
    if (all.length < 2) return d.prey = all[0] ?? person;
    if (all.includes(d.prey) && ((d.picks = (d.picks ?? 0) - dt) > 0 || d.charge || one.striking)) return d.prey;
    d.picks = some(0.4, 0.9);
    let best = Infinity, now = all[0];
    for (const who of all) { const { x: a, z: b } = aims.get(who), p = who.position, straight = hypot(p.x - x, p.z - z); flow.aim(a, b); const way = flow.distance(x, z), far = (way < Infinity ? max(way, straight) : straight + 60) * (who === d.prey ? 0.7 : 1); if (far < best) { best = far; now = who; } }
    return d.prey = now;
  }
  // The zombies of the host: they are where it says
  function follow(dt) {
    const all = zombies(), preys = whom();
    for (let i = late.length - 1; i >= 0; i--) if (spawn(late[i])) late.splice(i, 1);
    let unknown = false;
    for (const net of all.keys()) if (!find(net) && !late.some(l => l.net === net)) unknown = true;
    strange = unknown ? strange + dt : 0;
    if (strange > 2) { strange = -2; onStrange(); }
    for (const one of [...live]) {
      const d = one.data, s = all.get(d.net), at = one.position;
      d.thrown -= dt; d.slow *= exp(-dt * 1.8); d.calm = !preys.length;
      const holds = hold.step(one, dt);
      if (!s) { one.move(0, 0, dt); if ((d.missing += dt) > 2.5) lose(one); continue; }   // nobody told that it is gone, but it is
      d.missing = 0;
      one.move(s.vx, s.vz, dt); at.set(s.x, s.y, s.z);
      if (!one.down) one.yaw = s.yaw;
      one.mount = s.mount ? { k: s.climb, ...s.mount, leap: !!d.kind.beast } : null; one.climb = s.mount ? 1 : s.climb;
      if (d.digs) { one.sunk = 1.85 * one.scale * (1 - min(1, s.climb * 1.1)); if (random() < dt * 14 * (1 - s.climb)) dirt(one, 5); if (s.climb >= 1) d.digs = one.sunk = 0; }
      one.over = d.crawls || one.down ? 0 : s.over; one.leaps = s.leaps; carry(one);
      if (d.rage > 0) raves(one, dt);
      screamsOn(one, dt);
      if (!d.crawls) { one.manner.hunch = s.hunch; if (one.manner.gait === 'shamble' || one.manner.gait === 'run') one.manner.gait = s.runs ? 'run' : 'shamble'; }
      let p = null, far = Infinity;
      for (const who of preys) { const off = hypot(who.position.x - at.x, who.position.z - at.z); if (off < far) { far = off; p = who; } }
      one.reach = (far < 3 || holds) && !d.crawls ? 1 : 0;
      handsFor(one, d.holds?.who ?? p, far);
      one.look = p ? atan2(p.position.y - at.y + p.height - eyeOf(one), far) * 0.6 : 0;
      if (p && (d.talks -= dt) < 0) voice(one, far < 5 && random() < 0.5 ? 'zombie-snarl' : 'zombie-groan', 0.75);
    }
  }
  // Up onto a thing, over it or in through a window, planned by begin(). How the body does that is in 3d/moves/clamber.js of the engine. A blow throws it down again
  function rise(one, dt) {
    const d = one.data, c = d.up, m = one.mount, at = one.position;
    if (!c.window && (d.thrown > 0 || one.down)) { drops(one); return false; }
    m.k = min(1, m.k + dt / c.time);
    const { y, z } = mountAt(m), step = z - c.gone; c.gone = z;
    one.yaw += turnTo(one.yaw, atan2(-c.x, -c.z)) * (1 - exp(-dt * 9));
    one.move(0, 0, dt); at.y = c.from + y; at.x += c.x * step; at.z += c.z * step;
    if (m.k >= 1) { d.up = one.mount = null; d.falls = 0; }
    return true;
  }
  // It lets go of the thing
  function drops(one) { one.data.up = one.mount = null; one.data.falls = 0; if (!one.down) one.blend(0.2); }
  // On all fours or without legs: its head is far ahead of its middle
  const flat = one => one.data.crawls || one.data.kind.beast || one.manner.gait === 'spider';
  function begin(one, x, z, limit) {
    const d = one.data, at = one.position, long = flat(one), r = d.kind.beast ? 0.8 : long ? 0.62 : 0.42, to = (long ? [r, 0.6, 0.42, 0.25] : [0.28, r]).map(q => heights.top(at.x + x * q, at.z + z * q, limit, 0.06)).reduce((a, y) => long && a > at.y + STEP ? a : max(a, y), 0), topAt = q => heights.top(at.x + x * q, at.z + z * q, limit, 0.02);
    if (one.striking || d.falls > 0 || to <= at.y + STEP) return false;
    const { edge, deep } = heights.shape(at.x, at.z, x, z, to, r), behind = [0.35, 0.22, 0.1], fits = q => !heights.blocked(at.x + x * q, at.z + z * q, to, 0.1);
    // Over a narrow thing and down behind it at once, when nobody stands on it and there is room for the whole of it
    const past = edge + deep + 0.62, over = !d.crawls && !d.kind.beast && to - at.y > 0.6 && to - at.y < 1.3 && deep < 0.5 && !d.onto && at.y < 0.05 && fits(edge + deep / 2) && [0.25, 0.5, 0.8].every(q => topAt(edge + deep + q) < 0.05) && !heights.blocked(at.x + x * past, at.z + z * past, 0, 0.3) && fits(past);
    const far = over ? past : (long ? [edge + 0.6, ...behind.map(q => edge + q)] : behind.map(q => edge + q)).find(q => fits(q) && topAt(q) >= to - STEP) ?? (fits(0.5) ? 0.55 : 0);
    if (!far) return false;
    mount(one, { x, z, high: to - at.y, edge, far, over, deep });
    voice(one, 'zombie-snarl', 0.6);
    return true;
  }
  function mount(one, { x, z, high, edge, far, over = false, deep = 0, window = false }) {
    const { kind, crawls } = one.data, quick = kind === KINDS.runner ? 1.7 : kind.beast ? 2.1 : kind === KINDS.broken ? 1.6 : 1;
    one.data.up = { x, z, from: one.position.y, gone: 0, window, time: (high < 0 ? 1 - 0.55 * high : over ? 1.5 + 0.7 * high : high <= LOW ? 1.05 : crawls ? 1.1 + 0.7 * high : 0.95 + 0.65 * high) / quick };
    one.mount = { k: 0, high, edge, far, over, deep, leap: !!kind.beast };
  }
  // Down from an edge with the head first, where there is room for all of it. (x, z) = the way
  function descend(one, x, z) {
    const at = one.position, down = (q, from = at.y + STEP) => heights.top(at.x + x * q, at.z + z * q, from, 0.02);
    let edge = 0;
    while (edge < 0.3 && down(edge) > at.y - STEP) edge += 0.02;
    const to = down(edge + 0.3), far = edge + 1.3;
    if (one.striking || at.y - to < STEP || [0.05, 0.3, 0.6, 0.9, 1.2, 1.4].some(q => abs(down(edge + q) - to) > 0.05) || heights.blocked(at.x + x * far, at.z + z * far, to, 0.25)) return false;
    mount(one, { x, z, high: to - at.y, edge, far });
    return true;
  }
  // Down where there is nothing under it, and up what is too low to climb
  function fall(one, dt) {
    const d = one.data, at = one.position, under = heights.top(at.x, at.z, at.y + STEP);
    if (at.y > under) { d.falls = (d.falls ?? 0) + 9.8 * dt; at.y = max(under, at.y - d.falls * dt); if (at.y === under) lands(one, d.falls); } else { at.y = min(under, at.y + 2.4 * dt); d.falls = 0; }
  }
  // It needs a moment to get up from its knees
  function lands(one, speed) {
    const d = one.data;
    d.falls = 0; d.leaves = null;
    if (speed < 2 || one.down) return;
    d.slow = max(d.slow, min(0.85, speed * 0.17)); say('body-fall', { force: min(0.7, speed / 8) }, one);
  }
  const enemies = {
    tame: false,   // true = they come to the player, but do not attack
    // Who holds the player: null, or { one, t: s since it began, left: s until it pulls them down }. held = only the zombie, free(one, { way, throws }) = off with it
    get grip() { const { one } = hold; return one && { one, t: one.data.holds.t, left: hold.left }; }, get held() { return hold.one; }, free: (...how) => hold.free(...how),
    live, dead, all, packs, crowd, casts, strike, wound, burst, acid, defib, get flow() { return flow; },
    // Another map: { area, ... } with the walls of the player already changed. seen = its rooms, see createRooms() of the engine, for those behind walls, metal = boxes a shock jumps into, null = whatever of the walls is of metal
    enter({ area, edge: open = null }, seen = null, metal = null) { enemies.clear(); edge = open; above.enter(area); if (defib) defib.metal = metal ?? metalOf(person.walls); if (rooms) rooms.others = null; rooms = seen; if (rooms) rooms.others = (leave, x, z) => { if (hypot(x - eyes.x, z - eyes.z) < 0.5) crowd.leaveUnseen(leave); }; flow = createFlow({ ...area, solids: person.walls, radius: 0.34 }); },
    set wave(w) { wave = w; },   // how they have grown, see waveOf() in waves.js. Whoever is already there stays as it came
    set last(yes) { last = yes; },   // nobody else comes in this wave: spitters stop keeping their distance, so that nobody has to look for them
    blow, begin, descend, fall, tear, stopCharge, short, carry, enrage, chokes,   // for steer() in update()
    // looks = { name of the body, dye and tone: places in DYES and TONES }, what is not said comes by chance
    add(id, { at: [x, z], way: [dx, dz], wide = 0.5, kind: from = 'door', into = 0 }, looks = {}) {
      const kind = ALL[id], side = some(-wide, wide);
      if (live.length + dead.length >= most) return null;
      const first = kind.beast && packs.starts(), one = movedBy(kind).add({ x: x - dz * side, z: z + dx * side, yaw: atan2(-dx, -dz), scale: kind.scale * some(0.96, 1.04) * (first ? HOUND.leads : 1) });
      const room = () => { const old = dead.find(o => !o.sunk && !(o.data.fuse > 0) && kind.bodies.includes(o.data.body.name)); if (old) old.sunk = 0.001; return null; };   // too many of that model: those of it who lie there make room
      if (!one) return room();
      const { name: only = null, dye = kind.boss || id === 'broken' || id === 'siren' || id === 'cast' ? 0 : any(DYES), tone = any(TONES) } = looks;
      let body = null;
      for (const name of only ? [only] : [...kind.bodies].sort(() => random() - 0.5)) if (body = bodyOf(name, one, kind, wave.health, dye, tone)) break;
      if (!body) { movedBy(kind).remove(one); return room(); }
      const shape = { ...BODIES[body.name], ...HABITS[id] }, crawls = id === 'crawler';
      one.manner = kind.beast ? { ...shape } : crawls ? { gait: 'crawl', wild: 0.4 } : { ...shape, limp: (shape.limp ?? 0) * some(0.7, 1.25) * (random() < 0.5 ? -1 : 1), hunch: shape.hunch + some(-0.08, 0.1), reach: shape.reach * some(0.6, 1.2), ...shape.neck && { neck: shape.neck * some(0.5, 1.15) * (random() < 0.5 ? -1 : 1) }, ...shape.twist && { twist: shape.twist * some(-1, 1) }, stiff: (shape.stiff ?? 0.5) * some(0.7, 1.1) };
      one.data = dataOf(id, kind, body, { net: ++count, dye, tone, health: kind.health * wave.health * (kind.boss ? wave.tough ?? 1 : 1), grown: wave, crawls, pace: some(0.88, 1.14) * (1 + (wave.haste - 1) * kind.haste), voice: kind.voice + some(-1.5, 1.5) + (body.name === 'woman' ? 4 : 0) });
      if (crawls) for (const part of pick([['thigh_L', 'shin_R'], ['shin_L', 'thigh_R'], ['shin_L', 'shin_R']])) body.sever(part, null, 1, { flies: false });
      if (from === 'window') {   // over the sill and down on the other side
        const at = one.position;
        mount(one, { x: dx, z: dz, high: SILL, edge: 0.4, far: into, over: true, deep: 0.3, window: true });
        one.data.fx = at.x + dx * into; one.data.fz = at.z + dz * into;
      }
      if (kind.beast) packs.join(one);
      casts.dress(one, wave.health);
      comes(one, from);
      tell('add', describe(one, from));
      return one;
    },
    // ---- What the host says to the others, and what others did, h = as WORDS.harm of party.js let it in. by = null: it counts as done by this player
    describe: () => live.map(one => describe(one)),
    come(look) { if (!spawn(look)) late.push(look); },
    gone(net) { const one = live.find(o => o.data.net === net), i = late.findIndex(l => l.net === net); if (one) lose(one); if (i >= 0) late.splice(i, 1); },
    blown(net, id) { const one = live.find(o => o.data.net === net); if (one && id === 'choke') chokes(one); else if (one && BLOWS[id]) blow(one, BLOWS[id], 0); },
    maddens(nets) { enrage(nets); },   // a siren screamed and these heard it
    grips(net, who) { const one = find(net); if (one) hold.others(one, who); },   // it caught that person, null = nobody any more
    spits(net, balls, much) { const one = find(net); if (one) spit(one, balls, much); },
    bursts(net) { const one = find(net); if (one) burst(one); },
    shorted(net) { const one = find(net); if (one && defib) short(one, false); },
    harmed(h, by) { const one = find(h.net); if (one) take(one, { ...h, way: new THREE.Vector3(...h.way), at: h.at && new THREE.Vector3(...h.at) }, by); },
    // For pack() of herd.js
    where: () => live.map(o => ({ net: o.data.net, x: o.position.x, y: o.position.y, z: o.position.z, yaw: o.yaw, climb: o.mount?.k ?? o.climb, mount: o.mount, hunch: o.manner.hunch, runs: o.manner.gait === 'run', over: o.over, leaps: o.leaps })),
    clear() { hold.clear(); aims = new Map(); late.length = 0; strange = 0; for (const one of [...live, ...dead]) clean(one); packs.clear(); live.length = dead.length = 0; crowd.clear(); acid.clear(); defib?.clear(); },
    // chase = false: the player is dead or not there yet, they only stand. steer(one, dt) = somebody else says where each of them goes and what it does, see exhibit.js
    update(dt, chase = true, steer = null) {
      hush -= dt; hold.update(dt);
      const preys = whom();
      chase &&= (!!flow || !!steer) && preys.length > 0;
      if (shared.led) follow(dt);
      else if (chase && !steer) { for (const who of aims.keys()) if (!preys.includes(who)) aims.delete(who); for (const who of preys) { if (!aims.has(who)) aims.set(who, { stood: null }); aim(who, aims.get(who)); } }
      if (!shared.led) packs.update(dt, live);
      if (!shared.led) for (const one of [...live]) {
        const d = one.data, at = one.position, K = d.kind, to = preyOf(one, dt, preys), p = to.position, { x: goalX, z: goalZ, limit = 0, stood = null, on = null, up = 0 } = aims.get(to) ?? {}, dx = p.x - at.x, dz = p.z - at.z, far = hypot(dx, dz) || 1e-6;
        if (!live.includes(one)) continue;   // a burst took it in this very frame
        if (chase && !steer && !d.digs && !d.up && isLost(one, dt, far)) { lose(one); tell('gone', { net: d.net }); onLost(d.id, d.health); continue; }
        d.slow *= exp(-dt * 1.8); d.wait -= dt; d.wander += dt; d.calm = !chase || enemies.tame; d.tired -= dt; d.dazed -= dt; if (K === KINDS.shocker) d.rests = (d.rests ?? 1) - dt; if (d.called) d.called -= dt;
        if (d.rage > 0) raves(one, dt);
        screamsOn(one, dt);
        if (d.digs) {
          d.digs += dt; one.climb = min(1, d.digs / DIGS); one.sunk = 1.85 * one.scale * (1 - min(1, one.climb * 1.1));
          if (random() < dt * 14 * (1 - one.climb)) dirt(one, 5);
          if (one.climb >= 1) { d.digs = 0; one.sunk = 0; }
          one.move(0, 0, dt); continue;
        }
        if (d.up && rise(one, dt)) continue;
        if (steer) { steer(one, dt); continue; }
        handsFor(one, to, far); carry(one);
        if (hold.step(one, dt)) { one.over = one.leaps = 0; if (at.y > 0) fall(one, dt); continue; }
        if (chase && (d.talks -= dt) < 0) voice(one, far < 5 && random() < 0.5 ? 'zombie-snarl' : 'zombie-groan', 0.75);
        if (d.roof && above.step(one, dt, to, chase, live, flow)) { one.look = atan2(p.y - at.y + to.height - eyeOf(one), far) * 0.6; continue; }
        // Straight to the player where that goes over things, else along the ground. Who is off the way the others walk goes back to where it left it
        const open = flow.free(at.x, at.z), low = at.y < 0.05, off = !open || !low;
        if (!off) { d.fx = at.x; d.fz = at.z; }
        if (!chase) d.hunts = false; else if ((d.looks = (d.looks ?? random() * AGAIN) - dt) < 0) { d.looks = AGAIN; d.hunts = (off || !!stood) && far < 7 && (heights.over(at.x, at.z, p.x, p.z, max(limit, at.y + 0.05)) || d.seen && flat(one) && far < 1.8 && p.y - at.y > STEP); d.seen = far < max(3, K.far ?? K.sees ?? 0) && heights.sight(at.x, at.y + (flat(one) && far < 1.8 && p.y - at.y > 0.9 ? 1.45 : d.crawls || K.beast ? 0.6 : d.roof ? 0.8 : 1.5 * one.scale), at.z, p.x, p.y + to.height * 0.45, p.z) || d.hunts && !!on && far < 1 && at.y < up - 1.6; }   // from under a scaffold they reach between the boards, one on all fours lifts itself on its hands to look over an edge
        if (chase) flow.aim(goalX, goalZ);
        let waits = false;   // a siren behind the others
        if (d.cry && chase && !d.calm) { waits = screams.step(one, dt, max(far, flow.distance(at.x, at.z)), live, last); if (waits) d.stays = null; flow.aim(goalX, goalZ); }
        if (K.beast) { if (chase && d.pack && (d.thinks = (d.thinks ?? random() * THINKS) - dt) < 0) { d.plan = packs.plan(one, to, THINKS - d.thinks, { far, dx, dz, high: p.y - at.y, seen: d.seen, busy: one.striking || one.down || d.thrown > 0 || d.wait > 0 }); d.thinks = THINKS; } else if (d.plan) d.plan.strike = null; }
        const plan = chase && K.beast ? d.plan ?? null : null;
        const bx = d.fx - at.x, bz = d.fz - at.z, back = hypot(bx, bz);
        const mount = d.hunts && on && at.y < up - STEP ? hypot(on.x - at.x, on.z - at.z) : 0;   // up the thing first, who stands on its rim is beside it
        let [wx, wz] = mount > 0.05 ? [(on.x - at.x) / mount, (on.z - at.z) / mount] : d.hunts ? [dx / far, dz / far] : off && back > 0.1 && chase ? [bx / back, bz / back] : flow.way(at.x, at.z);
        if (off && !wx && !wz && chase) { wx = dx / far; wz = dz / far; }   // shut in behind something, where no way leads: straight on, over it
        if (plan?.goal) { const gx = plan.goal[0] - at.x, gz = plan.goal[1] - at.z, g = max(0.3, hypot(gx, gz)); wx = gx / g; wz = gz / g; }
        const tx = wx, tz = wz;
        // Not quite straight, and not through each other
        const drift = sin(d.wander * 1.3) * 0.22 * min(1, far / 6), ox = wx;
        let px = 0, pz = 0;   // pushed aside by the others, m/s
        wx += -wz * drift; wz += ox * drift;
        for (const o of live) {
          if (o === one || o.over > 0.5) continue;
          const ex = at.x - o.position.x, ez = at.z - o.position.z, room = (K.beast && o.data.kind.beast ? 0.55 : 0.4) * (one.scale + o.scale);
          if (abs(ex) > room || abs(ez) > room) continue;
          const e = hypot(ex, ez);
          if (e < room && e > 1e-4) { const k = (room - e) / room * 3.5; px += ex / e * k; pz += ez / e * k; }
        }
        const high = p.y - at.y;
        d.below = high >= (d.crawls ? 0.9 : HIGH) && far < STOP * one.scale ? (d.below ?? 0) + dt : 0;   // s it has been under somebody whom it cannot climb to: then it reaches up for the feet, between the boards of a scaffold too
        const sees = d.seen && far < (K.far ?? 3), stop = (d.crawls ? 0.95 : STOP) * one.scale, close = sees && far < stop + 0.12 + (high > 0.4 ? 0.2 : 0) && high < (d.below > 1 ? BOARDS : d.crawls ? 0.9 : HIGH) && high > -1.6, spits = K.far && !one.gone.has('head') && !d.crawls && sees && far > 3.2;
        const quick = d.rage > 0 ? d.crust && !d.crust.loose && !d.crawls ? K.speed * CAST.mad : madSpeed(d.crawls ? min(K.speed, KINDS.crawler.speed) : d.crust ? CAST.runs : K.speed, d.crawls) : 0;
        let speed = (quick || (d.crawls ? min(K.speed, KINDS.crawler.speed) * (one.gone.has('fore_L') || one.gone.has('fore_R') ? 0.55 : 1) : d.crust?.loose ? CAST.runs : K.speed)) * d.pace * (1 - d.slow) * (one.striking ? d.blow === BLOWS.quick ? 0.6 : 0.3 : 1);
        if (close || waits || !chase || spits && (far < (last ? 3.6 : 7) || one.striking) || d.dazed > 0 || one.striking && !d.blow.far) speed = 0;
        if (plan) { speed = d.dazed > 0 ? 0 : d.calm ? K.speed * 0.5 * d.pace * (far < 2.5 ? 0 : 1) : one.striking ? d.blow === BLOWS.snap ? 1 : 0 : (quick || K.speed) * d.pace * (1 - d.slow) * plan.speed; one.manner.hunch += (plan.hunch - one.manner.hunch) * (1 - exp(-dt * 5)); }
        const { charge } = d, treads = d.crawls && far < 2.8 && !!to.striking?.at;   // a foot comes down on somebody here, so it is not pushed away
        if (charge && d.calm) stopCharge(one, false);
        else if (charge && !one.striking) {   // straight on, it hardly turns: a step aside is enough
          const aim = atan2(-dx, -dz), now = atan2(-charge.x, -charge.z), turned = now + max(-1, min(1, turnTo(now, aim))) * 0.9 * dt;
          charge.x = -sin(turned); charge.z = -cos(turned); wx = charge.x; wz = charge.z; px = pz = 0; speed = CHARGE.speed; one.manner.gait = 'run';
          if (far < BLOWS.ram.far * one.scale * 0.85 && abs(turnTo(now, aim)) < 1.2) { stopCharge(one, false); blow(one, BLOWS.ram, 0.8); } else if ((charge.t += dt) > CHARGE.lasts) stopCharge(one, false);
        }
        const long = max(1, hypot(wx, wz)), k = 1 - exp(-dt * (K.beast ? 9 : 6));
        let vx = one.vx + (wx / long * speed + px - one.vx) * k, vz = one.vz + (wz / long * speed + pz - one.vz) * k;
        // Off an edge it goes on to the front until it lands, so that it does not come down along the thing
        d.onto = high > STEP && far < 1.3;
        if (at.y > STEP && !d.falls && d.thrown <= 0 && !one.down && hypot(vx, vz) > 0.1) { const s = hypot(vx, vz), a = vx / s, b = vz / s; d.leaves = heights.top(at.x + a * 0.2, at.z + b * 0.2, at.y + STEP) < at.y - STEP ? [a, b] : null; if (d.leaves && flat(one) && !K.beast && descend(one, a, b)) { one.move(0, 0, dt); continue; } }
        if (d.thrown > 0 || one.down) { d.thrown -= dt; const slower = exp(-dt * 2.6); vx = one.vx * slower; vz = one.vz * slower; } else if (treads) vx = vz = 0; else if (far < NEAR * one.scale && high < (d.crawls ? 0.9 : HIGH)) { if (at.y <= STEP) { vx -= dx / far * 1.2; vz -= dz / far * 1.2; } else vx = vz = 0; }   // the player pushes into it, but on a thing it stands its ground, else it would fall off, climb up and fall again
        if (d.leap && d.thrown <= 0) { const { leap } = d, { t } = leap, { go, lands, speed: [least, most], short } = BLOWS.leap; leap.t += dt; if (t < go) { leap.x = dx / far; leap.z = dz / far; leap.speed = min(most, max(least, (far - short) / (lands - go))); } const flies = t < go ? 0 : t < lands ? leap.speed : 2.5, aside = t > lands && far < NEAR ? 3 : 0; if (one.striking) { vx = leap.x * flies - dx / far * aside; vz = leap.z * flies - dz / far * aside; } else { packs.struck(one, d.leap.x, d.leap.z); d.leap = null; } }
        if (d.falls > 0 && d.leaves && d.thrown <= 0 && !one.down) { const s = max(flat(one) ? 2.6 : 1.5, speed); vx = d.leaves[0] * s; vz = d.leaves[1] * s; }
        const wide = d.hunts || off, fits = (x, z) => wide ? !heights.blocked(x, z, at.y) : flow.free(x, z);
        if (flat(one) && wide && speed > 0 && d.thrown <= 0 && heights.blocked(at.x + tx * (K.beast ? 0.65 : 0.42), at.z + tz * (K.beast ? 0.65 : 0.42), at.y, 0.12) && !one.down && !plan?.goal && !d.leap && begin(one, tx, tz, limit)) { one.move(0, 0, dt); continue; }
        if (!fits(at.x + vx * dt, at.z + vz * dt) && (wide || open)) {
          if (d.charge?.t > 0.15) { stopCharge(one, true); one.move(0, 0, dt); continue; }
          if (wide && speed > 0 && d.thrown <= 0 && !one.down && !plan?.goal && !d.leap && begin(one, tx, tz, limit)) { one.move(0, 0, dt); continue; }
          // Whoever is already in a wall gets out of it
          if (wide && !fits(at.x, at.z)) { d.stuck = (d.stuck ?? 0) + dt; if (d.stuck < 0.6) vx = vz = 0; } else if (fits(at.x + vx * dt, at.z)) vz = 0; else if (fits(at.x, at.z + vz * dt)) vx = 0; else {
            // It only brushes the corner of a thing: a step aside, away from it
            const side = d.hunts && speed > 0 && !one.striking ? [1, -1].find(s => fits(at.x - tz * s * 0.15, at.z + tx * s * 0.15)) : 0;
            vx = side ? -tz * side * speed * 0.5 : 0; vz = side ? tx * side * speed * 0.5 : 0;
          }
        } else d.stuck = 0;
        one.move(vx, vz, dt);
        if (at.y > 0 || d.hunts) fall(one, dt);
        const face = d.leap ? atan2(-d.leap.x, -d.leap.z) : plan && !d.calm ? plan.stares || one.striking ? atan2(-dx, -dz) : hypot(vx, vz) > 0.3 ? atan2(-vx, -vz) : one.yaw : d.charge ? atan2(-d.charge.x, -d.charge.z) : chase && (sees && far < 3.5 || spits || speed === 0) ? atan2(-dx, -dz) : chase && hypot(vx, vz) > 0.1 ? atan2(-vx, -vz) : one.yaw;
        if (!one.down) one.yaw += turnTo(one.yaw, face) * (1 - exp(-dt * (K === KINDS.runner || K.beast || d.roof || d.rage > 0 || d.crust?.loose ? 8 : 4.5)));
        one.reach = chase && far < 3 && !d.crawls ? 1 : 0;
        one.look = atan2(high + to.height - eyeOf(one), far) * 0.6;
        if (d.calm || one.down || d.thrown > 0 || d.wait > 0 || d.dazed > 0 || d.charge || one.striking) continue;
        if (K.beast) { if (plan?.strike) { blow(one, BLOWS[plan.strike], 0); if (plan.strike === 'leap') d.leap = { t: 0, x: dx / far, z: dz / far, speed: 0 }; } continue; }
        if (K.boss && d.tired <= 0 && trick(one, far)) continue;
        if (K === KINDS.shocker && d.rests < 0 && d.seen && far < K.sees) { if (defib.tempts(one, p)) { d.rests = some(...JOLT.every) / d.grown.eager; blow(one, BLOWS.shock, 0.3); continue; } d.rests = AGAIN; }
        if (K === KINDS.bloater && far < 1.9 && high < HIGH) blow(one, BLOWS.swell, 9);
        else if (close) blow(one, d.crawls ? BLOWS.low : K === KINDS.runner || d.roof || d.crust?.loose ? BLOWS.quick : K === KINDS.brute || K.boss ? random() < 0.6 ? BLOWS.slam : BLOWS.swipe : d.crust ? BLOWS.swipe : d.rage > 0 ? BLOWS.quick : K !== KINDS.siren && random() < 0.4 ? BLOWS.grab : BLOWS.swipe, K === KINDS.siren ? some(1.4, 2.6) : some(0.15, 0.7));
        else if (spits) blow(one, BLOWS.spit, some(1.8, 3.4));
      }
      for (const one of [...dead]) if (one.data.fuse > 0 && (one.data.fuse -= dt) <= 0) burst(one);
      // Those who lie longest sink into the ground when there are too many
      dead.forEach((one, i) => { if (dead.length - i > LIE || one.sunk) one.sunk += dt * 0.35; });
      for (let i = dead.length - 1; i >= 0; i--) if (dead[i].sunk > 0.5 || dead[i].data.tossed && dead[i].frames.pelvis.elements[13] < -DEEP) clean(dead.splice(i, 1)[0]);
      for (const list of [live, dead]) for (const one of list) one.data.fall.update(dt);
      acid.update(dt, person, harm => onHurt(harm * wave.harm, null, 'acid'));
      // To all sides, so that whoever turns around at once finds them there. A little further than they reach: until the next picture everybody moves
      let sees = null;
      if (rooms) { const { x, z } = person.camera.position; eyes.x = x; eyes.z = z; rooms.look(x, z); sees = one => rooms.sees(one.position.x, one.position.z, 1.4 * one.scale); }
      puppets.update(dt, sees); dogs?.update(dt, sees); defib?.update(dt, live, sees); crowd.update(dt, { watch: eyesOf, sees }); flesh.update(dt);
    },
    // What they stand on has moved `by` m up: who climbs there climbs further, who lies there goes away. Who stands there follows by itself, see fall()
    lifted({ min: a, max: b }, by) {
      const on = (x, z) => x > a.x - 0.1 && x < b.x + 0.1 && z > a.z - 0.1 && z < b.z + 0.1;
      for (const { position: p, mount: m, data: { up: c } } of live) if (m && c && !c.window) { const q = m.edge + 0.25 - c.gone; if (m.high < 0 ? on(p.x - c.x * c.gone, p.z - c.z * c.gone) : on(p.x + c.x * q, p.z + c.z * q)) { if (m.high < 0) { c.from += by; m.high -= by; } else m.high = max(0.05, m.high + by); } }
      for (const one of dead) if (one.position.y > 0.5 && on(one.position.x, one.position.z)) one.sunk ||= 0.001;
    },
    // Everybody who lies there goes away
    sweep() { for (const one of dead) one.sunk ||= 0.001; for (const p of crowd.pieces) p.age = Infinity; },
    // What is left after that: limbs, acid and sparks
    tidy() { crowd.pieces.length = 0; acid.clear(); defib?.tidy(); }
  };
  return enemies;
}
