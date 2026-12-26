// The zombies: they come out of the gates or out of the ground, find the player around everything, strike, spit and burst, lose limbs and fall where they were shot. All numbers are in waves.js
import * as THREE from 'three';
import { createCrowd, createFlow, createPuppets, loadModel } from 'engine';
import { createFall } from '../sound/fall.js';
import { createFlesh } from '../sound/flesh.js';
import { createAcid } from './acid.js';
import { STEP, createHeights } from './heights.js';
import { STRIKES } from './strikes.js';
import { BOSSES, BURST, CHARGE, KINDS, LEGLESS, LIMBS, QUAKE, SPIT, VOLLEY, WEAPONS, harmOf, holds } from './waves.js';

const { min, max, exp, hypot, atan2, abs, sin, cos, random, PI } = Math;
const STOP = 1.15, NEAR = 0.85, HIGH = 2.1, LIE = 11, MOST = 42, SAME = 16;   // m, m, m over their feet they still reach, how many may lie there, how many there are, how many of one body
const CLIMBS = 1.45, AGAIN = 0.15;   // m they climb over to somebody behind a thing, onto what the player stands on they get however high it is, s between two looks for a way
const LOST = 10, TOO_LONG = 25;   // s without a step after which one that the player cannot see, and one that they can, comes again from elsewhere
const HOLDS = 0.2, DIGS = 2.6, FUSE = 0.85;   // m in front of the middle of the player their hands go to, s out of the ground, s a bloater needs beside the player
const turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * PI)) * 2 * PI; }, pick = list => list[Math.floor(random() * list.length)], some = (a, b) => a + random() * (b - a);
// Models in models/zombie-<name>.gltf.json, made by tools/blender/zombies.py, and how each of them carries itself, see 3d/moves/undead.js of the engine
const BODIES = {
  man: { gait: 'shamble', limp: 0.95, hunch: 0.34, reach: 0.45, stiff: 0.5, droop: 0.75, neck: 0.42, twist: 0.2 }, clerk: { gait: 'shamble', limp: -0.45, hunch: 0.06, reach: 0.95, stiff: 1, droop: 0.1, neck: 0.62, wild: 0.7, sway: 0.7 }, woman: { gait: 'shamble', limp: 0.4, hunch: 0.62, reach: 0, sway: 1, stiff: 0.2, droop: 1, neck: 0.25, wild: 0.45 },
  runner: { gait: 'run', hunch: 0.35, wild: 0.8, reach: 0.2 }, spitter: { gait: 'shamble', limp: 0.3, hunch: 0.55, reach: 0.3, stiff: 0.3, droop: 0.5, neck: 0.35, wild: 0.6 }, bloater: { gait: 'shamble', limp: 0, hunch: -0.05, reach: 0.1, sway: 1.6, wide: 0.42, stiff: 0.9, droop: 0.4 }, brute: { gait: 'shamble', limp: 0, hunch: 0.36, reach: 0.12, wide: 0.32, sway: 1.2, stiff: 0.3, droop: 0.3, neck: 0.1 },
  surgeon: { gait: 'shamble', limp: 0, hunch: 0.2, reach: 0.3, wide: 0.15 }, matron: { gait: 'shamble', limp: 0.2, hunch: 0.3, reach: 0.2, sway: 1, wide: 0.15 }, patient: { gait: 'shamble', limp: 0.6, hunch: 0.46, reach: 0.4, wide: 0.25, droop: 0.6, neck: 0.4 }
};
// Their clothes and skin are never quite the same. A bit of light over 1: they have to be seen in the dark
const lit = (k, list) => list.map(c => new THREE.Color(c).multiplyScalar(k)), DYES = lit(1.7, ['#ffffff', '#ffffff', '#b9c2a4', '#93a2b8', '#bf9b86', '#8b877c', '#a8655c', '#7f9a90']), TONES = lit(1.9, ['#e4f0dc', '#d9ead6', '#cfe3cf', '#d2dfe6', '#ecdcc6', '#c0d1b4']);
// time and lands in s, far = m it reaches, turn = rad to each side
export const BLOWS = {
  swipe: { time: 1, lands: 0.44, far: 1.6, turn: 0.9 }, grab: { time: 1.25, lands: 0.56, far: 1.6, turn: 0.75 }, quick: { name: 'swipe', time: 0.72, lands: 0.3, far: 1.65, turn: 0.9 }, slam: { time: 1.6, lands: 0.8, far: 2.1, turn: 1 },
  low: { name: 'swipe', time: 1.05, lands: 0.5, far: 1.45, turn: 0.9 }, spit: { time: 1.35, lands: 0.75, far: 0, turn: 0 }, swell: { name: 'scream', time: FUSE + 0.4, lands: FUSE, far: 0, turn: 0 },
  // Of bosses: before it runs, what it does when it gets there, three of them at once, the ground, a call for others
  charge: { name: 'scream', time: 1.15, lands: 0.95, far: 0, turn: 0 }, ram: { name: 'slam', time: 1.1, lands: 0.3, far: 2.3, turn: 1.2, harm: CHARGE.harm }, volley: { name: 'spit', time: 1.6, lands: 0.95, far: 0, turn: 0 }, quake: { name: 'slam', time: 1.9, lands: 1.05, far: 0, turn: 0 }, call: { name: 'scream', time: 1.8, lands: 0.5, far: 0, turn: 0 }
};
const LEG = /^(thigh|shin|foot)/;
const ALL = { ...KINDS, ...BOSSES };

// say(id, values, at) plays a sound at a place, ear(point) = { distance, pan }, onHurt(harm, one) = the player is struck, onHit(one, part, dead, strike), onKill(one, part, strike: id of the one from near, how: what it was doing, null = the burst of another one did it), onBurst(one, kills, mine: the player killed it before), onLost(id, health) = one that could not get to the player is gone, it should come again, onCall(n) = a boss calls others, onShake(force) = the ground shook, powers = what upgrades of the player do, see powers.js, kinds = only these will come, their models are loaded, most = how many there are at once
export async function createEnemies(stage, shooter, blood, { say, ear, onHurt, onHit, onKill, onBurst, onLost = () => {}, onCall = () => {}, onShake = () => {}, powers, kinds = Object.keys(ALL), most = MOST }) {
  const { scene, person } = stage, live = [], dead = [], v = new THREE.Vector3(), w = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
  let flow = null, hush = 0, wave = { haste: 1, health: 1, harm: 1, eager: 1 }, last = false, stood = null;   // stood = where the player was when they last looked for the way there
  const url = name => new URL(`../models/${name}.gltf.json`, import.meta.url), names = Object.keys(BODIES).filter(name => kinds.some(id => ALL[id].bodies.includes(name))), [bones, ...shapes] = await Promise.all([loadModel(url('dummy')), ...names.map(n => loadModel(url('zombie-' + n)))]);
  const puppets = createPuppets(scene, bones, {
    draw: false, most, solids: person.walls,
    onStep(one, foot, speed) { if (one.position.distanceToSquared(person.position) < 150) say('zombie-step', { force: min(1, 0.35 + speed / 5), weight: one.data.kind.scale > 1.1 ? 1 : 0, way: one.data.crawls ? 'crawl' : 'walk' }, one.position); },
    onLand: land,
    onThud(one, part, speed, at) { one.data.fall.thud(part, speed, at); }
  });
  const crowd = createCrowd(scene, Object.fromEntries(names.map((n, i) => [n, shapes[i]])), { rest: puppets.rest, most: SAME });
  const flesh = createFlesh({ play: (...how) => shooter.sfx.play(...how), ear }), heights = createHeights(() => person.walls), acid = createAcid(scene, { heights, walls: person.walls, particles: blood.particles, onHit: onHurt, say });
  const all = [];
  puppets.prepare(most, one => { all.push(one); blood.follow(one); flesh.follow(one); });
  shooter.each((gun, { id }) => {
    const through = () => powers.through(WEAPONS[id].through);
    for (const one of all) for (const o of one.targets) gun.target(o, 'foam', { through, marks: 0, onHit: hit => struck(one, o.userData.part, hit, id, min(1, hit.speed * 1000 / gun.weapon.spec.bullet.speed)) });
  });
  const drop = (speed, at) => say('gore', { force: min(1, speed / 5), size: 0 }, at);

  // A limb or the head comes off. What is left goes on without it
  function tear(one, part, way, power) {
    const { data: d } = one;
    if (one.gone.has(part)) return;
    const at = v.setFromMatrixPosition(one.frames[part]).clone(), up = w.set(way.x * 0.4, 0.8, way.z * 0.4).normalize().clone();
    d.body.sever(part, way, power, { onLand: drop });
    blood.hit(one, { part: LEG.test(part) ? 'pelvis' : 'chest', at, normal: up, way, power: 1.6, limp: one.limp });
    say('gore', { force: 1, size: 1 }, at);
    if (one.limp || !LEG.test(part)) return;
    d.crawls = true; d.thrown = max(d.thrown, 0.45);
    one.manner = { gait: 'crawl', wild: one.manner.wild };
  }
  function mark(one, part, point, power) { one.data.body.wound(part, point, 0.017 + 0.012 * min(2.4, power)); }
  function die(one, part, how, strike, { way, power, at, tears = null, blown = false }) {
    const d = one.data, doing = blown ? null : { legless: d.crawls && d.kind !== KINDS.crawler, window: !!d.up?.window, spits: !!one.striking && d.blow === BLOWS.spit };
    live.splice(live.indexOf(one), 1); dead.push(one);
    one.sunk = one.climb < 1 ? one.sunk : 0;
    if (tears) tear(one, tears, way, power);
    one.fall({ part, way, power: how, at });
    if (d.body.off.has('head')) say('gore', { force: 0.8, size: 1 }, one.position); else say('zombie-die', { voice: d.voice, force: 0.8 }, one.position);
    if (d.kind === KINDS.bloater && !d.burst) d.fuse = 0.06;
    onHit(one, part, true, strike);
    onKill(one, part, strike, doing);
  }
  function struck(one, part, hit, weapon, slowed) {
    const d = one.data, { push, off } = WEAPONS[weapon], power = push * slowed, limb = part.split('_')[0], raw = WEAPONS[weapon].harm * slowed * powers.harm, all = part.replace(/^(thigh|shin|foot)/, 'leg').replace(/^(fore|hand)/, 'arm');
    if (one.gone.has(part)) return;   // another pellet of the same shot took it already
    d.lost[all] = (d.lost[all] ?? 0) + raw;
    const torn = LIMBS[limb] && d.lost[all] >= holds(limb, d.kind) && (one.limp || !d.kind.boss), spared = d.health - d.kind.health * d.grown.health * LEGLESS;
    let harm = harmOf(weapon, part, slowed) * powers.harm;
    if (torn && !one.limp && !d.crawls && LEG.test(part)) harm = min(harm, max(spared, 0) || harm);
    mark(one, part, hit.point, power);
    const e = { part, at: hit.point, normal: hit.normal, way: hit.way, power, deadly: false, limp: one.limp };
    if (one.limp) { one.hit(part, hit.way, power, hit.point); one.onHit(e); if (torn || part === 'head' && d.lost[all] > 130) tear(one, part, hit.way, power); return; }
    d.health -= harm; d.awake = true;
    e.deadly = d.health <= 0;
    one.onHit(e);
    if (e.deadly) { die(one, part, power * 1.5, null, { way: v.copy(hit.way).clone(), power, at: hit.point, tears: torn || (part === 'head' || LIMBS[limb]) && random() < off ? part : null }); powers.hit(one, hit, harm); return; }
    one.hit(part, hit.way, power * d.kind.stagger, hit.point);
    d.slow = min(0.85, d.slow + 0.45 * power * d.kind.stagger * (LEG.test(part) ? 1.5 : 1));
    if (torn) tear(one, part, hit.way, power);
    if (random() < (d.kind.boss ? 0.06 : 0.25)) voice(one, 'zombie-snarl', 0.6);
    onHit(one, part, false);
    powers.hit(one, hit, harm);
  }
  // Harm by something else than a bullet or a blow: fire, a flash, a push of air. throws = m/s it is thrown away, floors = off its feet. true = it died of it
  function wound(one, harm, { way, power = 1, throws = 0, floors = false }) {
    const d = one.data, heavy = max(0.3, d.kind.stagger) / one.scale;
    if (!live.includes(one)) return false;
    d.health -= harm; d.awake = true;
    if (d.health <= 0) { die(one, 'chest', power * 1.5, null, { way, power, at: null, blown: true, tears: power > 1.5 && random() < 0.5 ? pick(['arm_L', 'arm_R', 'shin_L', 'shin_R']) : null }); return true; }
    if (power) one.hit('chest', way, power * d.kind.stagger);
    if (throws && one.climb >= 1 && !d.up) { one.vx = way.x * throws * heavy; one.vz = way.z * throws * heavy; d.thrown = 0.45; if (floors && !d.crawls && d.kind.stagger > 0.2) one.knock(one.vx, one.vz, [0, 0, 0].map(() => some(-1, 1))); }
    return false;
  }
  // A strike of the player from near, hit = as whomStrikes() of the engine gives it. Heavy ones are thrown less
  function strike({ one, part, at, way: { x, y, z } }, id) {
    const d = one.data, { push, fells, throws, stun, floors } = STRIKES[id], heavy = max(0.3, d.kind.stagger) / one.scale, place = new THREE.Vector3(...at), way = new THREE.Vector3(x, y, z).normalize();
    d.health -= powers.boot && id.startsWith('kick') && d.kind.health <= 100 ? Infinity : harmOf(id, part) * powers.strikes; d.awake = true;
    if (d.health <= 0) { die(one, part, fells * 1.3, id, { way, power: 1, at: place, tears: part === 'head' && STRIKES[id].harm >= 35 && random() < 0.5 ? 'head' : null }); return; }
    one.hit(part, way, push * heavy, place); one.vx = x * throws * heavy; one.vz = z * throws * heavy; d.thrown = stun;
    if (floors && !d.crawls && one.climb >= 1 && d.kind.stagger > 0.2) one.knock(one.vx, one.vz, [0, 0, 0].map(() => some(-1, 1)));
    onHit(one, part, false, id);
  }
  // A bloater goes off: whoever is near gets its share
  function burst(one) {
    const d = one.data, { chest } = one.frames, at = new THREE.Vector3().setFromMatrixPosition(chest);
    if (d.burst) return;
    const mine = one.limp;
    d.burst = true;
    if (!one.limp) { d.health = 0; live.splice(live.indexOf(one), 1); dead.push(one); one.fall({ part: 'chest', way: DOWN, power: 1 }); }
    for (const part of ['head', 'arm_L', 'arm_R']) if (!one.gone.has(part)) d.body.sever(part, v.set(some(-1, 1), 0.7, some(-1, 1)).normalize(), 2.4, { onLand: drop });
    for (let i = 0; i < 4; i++) d.body.wound(i < 3 ? 'chest' : 'pelvis', v.set((i - 1) * 0.09, 0.1 + 0.1 * (i % 2), -0.16).applyMatrix4(one.frames[i < 3 ? 'chest' : 'pelvis']), 0.15);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + random(); blood.hit(one, { part: 'chest', at, normal: null, way: new THREE.Vector3(cos(a), some(-0.25, 0.5), sin(a)).normalize(), power: 1.7, limp: true }); }
    acid.puff(at, 40, { spread: 2.2, up: 1.6, life: 0.9 });
    say('burst', { force: 1 }, at);
    const far = o => hypot(o.x - at.x, o.z - at.z), p = person.position, near = far(p);
    if (near < BURST.reach && abs(p.y - one.position.y) < 2.6) onHurt(d.kind.harm * d.grown.harm * min(1, 1.25 * (1 - near / BURST.reach)), one);
    const before = dead.length;
    for (const o of [...live]) {
      const k = 1 - far(o.position) / BURST.reach;
      if (k <= 0) continue;
      const way = v.subVectors(o.position, one.position).setY(0.5).normalize().clone();
      o.data.health -= BURST.harm * d.grown.health * k;
      if (o.data.health <= 0) die(o, 'chest', 2.5 * k + 1, null, { way, power: 2, at: null, blown: true, tears: random() < k ? pick(['arm_L', 'arm_R', 'shin_L', 'shin_R']) : null }); else { o.hit('chest', way, 2 * k * o.data.kind.stagger); o.vx += way.x * 5 * k; o.vz += way.z * 5 * k; o.data.thrown = 0.4; }
    }
    onBurst(one, dead.length - before, mine);
  }
  function voice(one, id, force = 0.8) { if (hush > 0 && id !== 'zombie-howl') return; hush = 0.28; one.data.talks = some(3.5, 10); say(id, { voice: one.data.voice, force }, one.position); }

  // A blow is where it goes
  function land(one) {
    const d = one.data, b = d.blow, p = person.position, dx = p.x - one.position.x, dz = p.z - one.position.z;
    if (b === BLOWS.swell) { burst(one); return; }
    if (d.thrown > 0 || !b || d.calm) return;
    if (b === BLOWS.spit) {
      v.set(0, 0.06, -0.14).applyMatrix4(one.frames.head);
      const late = hypot(dx, dz) / SPIT.speed * 0.55, { vx, vz } = person.gait;   // it guesses where the player will be, not quite well
      acid.throw(one, v, w.set(p.x + vx * late + some(-0.25, 0.25), p.y + person.height * 0.72, p.z + vz * late + some(-0.25, 0.25)), d.kind.harm * d.grown.harm);
      return;
    }
    if (b === BLOWS.charge) { d.charge = { t: 0, x: dx, z: dz }; return; }
    if (b === BLOWS.call) { onCall(QUAKE.calls); return; }
    if (b === BLOWS.volley) {
      const far = hypot(dx, dz) || 1, late = far / SPIT.speed * 0.5, { vx, vz } = person.gait;
      for (let i = 0; i < VOLLEY.balls; i++) {
        const side = (i - (VOLLEY.balls - 1) / 2) * VOLLEY.apart;
        v.set(0, 0.06, -0.14).applyMatrix4(one.frames.head);
        acid.throw(one, v, w.set(p.x + vx * late - dz / far * side, p.y + person.height * 0.6, p.z + vz * late + dx / far * side), d.kind.harm * VOLLEY.harm * d.grown.harm);
      }
      return;
    }
    if (b === BLOWS.quake) { quake(one, hypot(dx, dz)); return; }
    if (b === BLOWS.slam || b === BLOWS.ram) say('body-fall', { force: 1 }, one.position);
    if (hypot(dx, dz) > b.far * one.scale + (p.y > one.position.y + 0.4 ? 0.2 : 0) || p.y - one.position.y > HIGH || one.position.y - p.y > 1.6 || abs(turnTo(one.yaw, atan2(-dx, -dz))) > b.turn) return;
    const arms = ['L', 'R'].filter(s => !one.gone.has('fore_' + s)).length;
    onHurt((d.kind === KINDS.bloater || d.kind === KINDS.spitter ? 10 : d.kind.harm * (b.harm ?? 1) * (arms ? 1 : 0.6)) * d.grown.harm, one);
  }
  // The ground jumps: whoever stands on it near is hurt, whoever is in the air is not
  function quake(one, far) {
    const p = person.position, { x, y, z } = one.position, near = 1 - far / QUAKE.reach;
    say('quake', { force: 1 }, one.position);
    onShake(max(0, 1 - far / 14));
    for (let i = 0; i < 46; i++) {
      const a = i * 0.137 * PI + random() * 0.2, r = some(0.4, 1), at = new THREE.Vector3(x + cos(a) * r, y + 0.05, z + sin(a) * r), k = some(3, 7.5);
      blood.particles.emit({ at, speed: new THREE.Vector3(cos(a) * k, some(0.2, 1.1), sin(a) * k), life: some(0.5, 1), size: [0.12, some(0.5, 0.9)], color: [0.3, 0.29, 0.26], opacity: 0.32, fade: 1.2, drag: 3.2, lit: true });
    }
    if (near > 0 && p.y - y < QUAKE.high && y - p.y < 1 && heights.sight(x, y + 1, z, p.x, p.y + 1, p.z)) onHurt(one.data.kind.harm * QUAKE.harm * (0.5 + 0.5 * near) * one.data.grown.harm, one);
  }
  // What only a boss does. Returns whether it began
  function trick(one, far) {
    const d = one.data, { trick, every, sees } = d.kind, at = one.position, p = person.position, again = some(...every) / d.grown.eager;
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
    say('quake', { force: 0.6 }, one.position); onShake(0.4); voice(one, 'zombie-snarl', 1);
  }
  function blow(one, b, again) {
    const d = one.data;
    d.blow = b; d.wait = b.time + again / d.grown.eager;
    one.strike({ name: b.name ?? Object.keys(BLOWS).find(k => BLOWS[k] === b), time: b.time, lands: b.lands });
    if (b === BLOWS.charge || b === BLOWS.call) voice(one, 'zombie-howl', 1); else if (b === BLOWS.spit || b === BLOWS.volley) say('zombie-spit', { force: 1 }, one.position); else if (b === BLOWS.swell) say('bloater-swell', { force: 1 }, one.position); else { say('zombie-swing', { force: min(1, d.kind.harm / 28) }, one.position); if (random() < 0.6) voice(one, 'zombie-snarl'); }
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
    const d = one.data, { x, y, z } = one.position, p = person.position;
    if (!d.stays || d.seen || hypot(x - d.stays.x, z - d.stays.z) > 0.6) { d.stays = { x, z, time: 0 }; return false; }
    if ((d.stays.time += dt) < LOST || far < 3) return false;
    return d.stays.time > TOO_LONG || !heights.sight(x, y + 1.5, z, p.x, p.y + person.height, p.z);
  }
  function clean(one) { one.data.body?.remove(); puppets.remove(one); }
  function bodyOf(kind, one, { name: only = null, dye = kind.boss ? DYES[0] : pick(DYES), tone = pick(TONES) }) {
    const names = only ? [only] : [...kind.bodies].sort(() => random() - 0.5);
    for (const name of names) { const body = crowd.add(name, one, { dye, tone, glow: (kind.boss ? 1.5 : kind === KINDS.runner ? 0.9 : 0.4) * min(2.5, wave.health) }); if (body) return body; }
    return null;
  }
  // Where they go. Somebody on a thing or in a gap too narrow for them is reached from the nearest place on the ground from which it goes straight there
  function aim(p) {
    const up = heights.top(p.x, p.z, p.y + 0.1, 0.2), hidden = up > STEP || !flow.free(p.x, p.z), limit = up > STEP ? max(CLIMBS, up + 0.05) : CLIMBS;
    if (!hidden) { flow.aim(p.x, p.z); stood = null; return limit; }
    if (stood && stood.up === up && hypot(stood.x - p.x, stood.z - p.z) < 0.3) return limit;
    stood = { x: p.x, z: p.z, up };
    const from = live.find(o => flow.free(o.position.x, o.position.z))?.position;
    let tries = 0;
    for (const [x, z] of heights.feet(p.x, p.z, limit, flow.free)) { flow.aim(x, z); if (!from || flow.distance(from.x, from.z) < Infinity || ++tries > 5) return limit; }
    if (!tries) flow.aim(p.x, p.z);
    return limit;
  }
  // Up onto a thing: it reaches for the edge, pulls itself up beside it and leans over it. A blow throws it down again
  function rise(one, dt) {
    const d = one.data, c = d.up, k = min(1, (c.t += dt) / c.time), over = max(0, (k - 0.55) / 0.45), up = min(1, max(0, (k - 0.12) / 0.6));
    if (!c.window && (d.thrown > 0 || one.down)) { d.up = null; one.climb = 1; return false; }
    if (!d.crawls) one.climb = min(1, 0.42 + 0.58 * max(0, (k - 0.3) / 0.7));
    one.position.y = c.from + (c.to - c.from) * up * up * (3 - 2 * up);
    one.yaw += turnTo(one.yaw, atan2(-c.x, -c.z)) * (1 - exp(-dt * 9));
    const go = over * over * (3 - 2 * over) * c.far, step = go - c.gone; c.gone = go;
    one.move(0, 0, dt); one.position.x += c.x * step; one.position.z += c.z * step;
    if (c.window) one.manner.hunch = c.hunch + 1.15 * min(1, max(0, (k - 0.25) / 0.25)) * min(1, (1 - k) / 0.12);   // folded over the sill, under the frame
    if (k >= 1) { d.up = null; one.climb = 1; }
    return true;
  }
  function begin(one, x, z, limit) {
    const d = one.data, at = one.position, q = 0.42, to = heights.top(at.x + x * q, at.z + z * q, limit, 0.06);
    if (one.striking || to <= at.y + STEP || heights.blocked(at.x + x * 0.5, at.z + z * 0.5, to, 0.1)) return false;
    d.up = { x, z, from: at.y, to, t: 0, gone: 0, far: 0.55, time: (0.7 + 0.55 * (to - at.y)) / (d.kind === KINDS.runner ? 1.7 : 1) };
    voice(one, 'zombie-snarl', 0.6);
    return true;
  }
  // Down where there is nothing under it
  function fall(one, dt) {
    const d = one.data, at = one.position, under = heights.top(at.x, at.z, at.y + STEP);
    if (at.y > under) { d.falls = (d.falls ?? 0) + 9.8 * dt; at.y = max(under, at.y - d.falls * dt); } else { at.y = under; d.falls = 0; }
  }
  const enemies = {
    tame: false,   // true = they come to the player, but do not attack
    live, dead, puppets, crowd, strike, wound, burst, acid, get flow() { return flow; },
    // Another map: { area, ... } with the walls of the player already changed
    enter({ area }) { enemies.clear(); flow = createFlow({ ...area, solids: person.walls, radius: 0.34 }); },
    set wave(w) { wave = w; },   // how they have grown, see waveOf() in waves.js. Whoever is already there stays as it came
    set last(yes) { last = yes; },   // nobody else comes in this wave: spitters stop keeping their distance, so that nobody has to look for them
    blow, begin, fall, tear, stopCharge,   // for steer() in update()
    // looks = { name of the body, dye, tone }, what is not said comes by chance
    add(id, { at: [x, z], way: [dx, dz], wide = 0.5, kind: from = 'door', into = 0 }, looks = {}) {
      const kind = ALL[id], side = some(-wide, wide);
      if (live.length + dead.length >= most) return null;
      const one = puppets.add({ x: x - dz * side, z: z + dx * side, yaw: atan2(-dx, -dz), scale: kind.scale * some(0.96, 1.04) });
      if (!one) return null;
      const body = bodyOf(kind, one, looks);
      if (!body) {   // too many of that model: those of it who lie there make room
        puppets.remove(one);
        const old = dead.find(o => !o.sunk && !(o.data.fuse > 0) && kind.bodies.includes(o.data.body.name));
        if (old) old.sunk = 0.001;
        return null;
      }
      const shape = BODIES[body.name], crawls = id === 'crawler';
      one.manner = crawls ? { gait: 'crawl', wild: 0.4 } : { ...shape, limp: (shape.limp ?? 0) * some(0.7, 1.25) * (random() < 0.5 ? -1 : 1), hunch: shape.hunch + some(-0.08, 0.1), reach: shape.reach * some(0.6, 1.2), ...shape.neck && { neck: shape.neck * some(0.5, 1.15) * (random() < 0.5 ? -1 : 1) }, ...shape.twist && { twist: shape.twist * some(-1, 1) }, stiff: (shape.stiff ?? 0.5) * some(0.7, 1.1) };
      one.data = { id, kind, body, tired: some(2, 4), dazed: 0, charge: null, health: kind.health * wave.health, grown: wave, crawls, slow: 0, thrown: 0, wait: some(0, 0.6), pace: some(0.88, 1.14) * (1 + (wave.haste - 1) * kind.haste), wander: random() * 6, voice: kind.voice + some(-1.5, 1.5) + (body.name === 'woman' ? 4 : 0), talks: some(0.5, 5), lost: {}, burst: false, fuse: 0, digs: 0, fall: createFall(say) };
      if (crawls) for (const part of pick([['thigh_L', 'shin_R'], ['shin_L', 'thigh_R'], ['shin_L', 'shin_R']])) body.sever(part, null, 1, { flies: false });
      if (from === 'ground') { one.climb = 0.02; one.sunk = 1.85 * one.scale; one.data.digs = 0.01; say('dig', { force: 1 }, one.position); dirt(one, 24); }
      if (from === 'window') {   // over the sill and down on the other side
        const at = one.position;
        one.data.up = { x: dx, z: dz, from: 0, to: 0.7, t: 0, gone: 0, far: into, time: kind === KINDS.runner ? 1.3 : 2.1, window: true, hunch: one.manner.hunch ?? 0 };
        one.data.fx = at.x + dx * into; one.data.fz = at.z + dz * into;
        voice(one, 'zombie-groan', 1);
      }
      live.push(one);
      if (id === 'runner' || kind.boss || id === 'brute') voice(one, 'zombie-howl', 1);
      return one;
    },
    clear() { stood = null; for (const one of [...live, ...dead]) clean(one); live.length = dead.length = 0; crowd.clear(); acid.clear(); },
    // chase = false: the player is dead or not there yet, they only stand. steer(one, dt) = somebody else says where each of them goes and what it does, see exhibit.js
    update(dt, chase = true, steer = null) {
      const p = person.position;
      hush -= dt;
      const limit = flow && chase && !steer ? aim(p) : 0;
      for (const one of [...live]) {
        const d = one.data, at = one.position, K = d.kind, dx = p.x - at.x, dz = p.z - at.z, far = hypot(dx, dz) || 1e-6;
        if (!live.includes(one)) continue;   // a burst took it in this very frame
        if (chase && !steer && !d.digs && !d.up && isLost(one, dt, far)) { live.splice(live.indexOf(one), 1); clean(one); onLost(d.id, d.health); continue; }
        d.slow *= exp(-dt * 1.8); d.wait -= dt; d.wander += dt; d.calm = !chase || enemies.tame; d.tired -= dt; d.dazed -= dt; if (d.called) d.called -= dt;
        if (d.digs) {
          d.digs += dt; one.climb = min(1, d.digs / DIGS); one.sunk = 1.85 * one.scale * (1 - min(1, one.climb * 1.1));
          if (random() < dt * 14 * (1 - one.climb)) dirt(one, 5);
          if (one.climb >= 1) { d.digs = 0; one.sunk = 0; }
          one.move(0, 0, dt); continue;
        }
        if (d.up && rise(one, dt)) continue;
        if (steer) { steer(one, dt); continue; }
        if (chase && (d.talks -= dt) < 0) voice(one, far < 5 && random() < 0.5 ? 'zombie-snarl' : 'zombie-groan', 0.75);
        // Straight to the player where that goes over things, else along the ground. Who is off the way the others walk goes back to where it left it
        const open = flow.free(at.x, at.z), low = at.y < 0.05, off = !open || !low;
        if (!off) { d.fx = at.x; d.fz = at.z; }
        if (!chase) d.hunts = false; else if ((d.looks = (d.looks ?? random() * AGAIN) - dt) < 0) { d.looks = AGAIN; d.hunts = (off || !!stood) && far < 7 && heights.over(at.x, at.z, p.x, p.z, max(limit, at.y + 0.05)); d.seen = far < max(3, K.far ?? K.sees ?? 0) && heights.sight(at.x, at.y + (d.crawls ? 0.6 : 1.5 * one.scale), at.z, p.x, p.y + person.height * 0.45, p.z); }
        const bx = d.fx - at.x, bz = d.fz - at.z, back = hypot(bx, bz);
        let [wx, wz] = d.hunts ? [dx / far, dz / far] : off && back > 0.1 && chase ? [bx / back, bz / back] : flow.way(at.x, at.z);
        const tx = wx, tz = wz;
        // Not quite straight, and not through each other
        const drift = sin(d.wander * 1.3) * 0.22 * min(1, far / 6), ox = wx;
        let px = 0, pz = 0;   // pushed aside by the others, m/s
        wx += -wz * drift; wz += ox * drift;
        for (const o of live) {
          if (o === one) continue;
          const ex = at.x - o.position.x, ez = at.z - o.position.z, room = 0.4 * (one.scale + o.scale);
          if (abs(ex) > room || abs(ez) > room) continue;
          const e = hypot(ex, ez);
          if (e < room && e > 1e-4) { const k = (room - e) / room * 3.5; px += ex / e * k; pz += ez / e * k; }
        }
        const sees = d.seen && far < (K.far ?? 3), high = p.y - at.y, stop = (d.crawls ? 0.95 : STOP) * one.scale, close = sees && far < stop + 0.12 + (high > 0.4 ? 0.2 : 0) && high < (d.crawls ? 0.9 : HIGH) && high > -1.6, spits = K.far && !one.gone.has('head') && !d.crawls && sees && far > 3.2;
        let speed = (d.crawls ? min(K.speed, KINDS.crawler.speed) * (one.gone.has('fore_L') || one.gone.has('fore_R') ? 0.55 : 1) : K.speed) * d.pace * (1 - d.slow) * (one.striking ? d.blow === BLOWS.quick ? 0.6 : 0.3 : 1);
        if (close || !chase || spits && (far < (last ? 3.6 : 7) || one.striking) || d.dazed > 0 || one.striking && !d.blow.far) speed = 0;
        const { charge } = d;
        if (charge && d.calm) stopCharge(one, false);
        else if (charge && !one.striking) {   // straight on, it hardly turns: a step aside is enough
          const aim = atan2(-dx, -dz), now = atan2(-charge.x, -charge.z), turned = now + max(-1, min(1, turnTo(now, aim))) * 0.9 * dt;
          charge.x = -sin(turned); charge.z = -cos(turned); wx = charge.x; wz = charge.z; px = pz = 0; speed = CHARGE.speed; one.manner.gait = 'run';
          if (far < BLOWS.ram.far * one.scale * 0.85 && abs(turnTo(now, aim)) < 1.2) { stopCharge(one, false); blow(one, BLOWS.ram, 0.8); } else if ((charge.t += dt) > CHARGE.lasts) stopCharge(one, false);
        }
        const long = max(1, hypot(wx, wz)), k = 1 - exp(-dt * 6);
        let vx = one.vx + (wx / long * speed + px - one.vx) * k, vz = one.vz + (wz / long * speed + pz - one.vz) * k;
        if (d.thrown > 0 || one.down) { d.thrown -= dt; const slower = exp(-dt * 2.6); vx = one.vx * slower; vz = one.vz * slower; } else if (far < NEAR * one.scale) { vx -= dx / far * 1.2; vz -= dz / far * 1.2; }   // the player pushes into it
        const wide = d.hunts || off, fits = (x, z) => wide ? !heights.blocked(x, z, at.y) : flow.free(x, z);
        if (!fits(at.x + vx * dt, at.z + vz * dt) && (wide || open)) {
          if (d.charge?.t > 0.15) { stopCharge(one, true); one.move(0, 0, dt); continue; }
          if (wide && speed > 0 && d.thrown <= 0 && !one.down && begin(one, tx, tz, limit)) { one.move(0, 0, dt); continue; }
          // Whoever is already in a wall gets out of it
          if (wide && !fits(at.x, at.z)) { d.stuck = (d.stuck ?? 0) + dt; if (d.stuck < 0.6) vx = vz = 0; } else if (fits(at.x + vx * dt, at.z)) vz = 0; else if (fits(at.x, at.z + vz * dt)) vx = 0; else vx = vz = 0;
        } else d.stuck = 0;
        one.move(vx, vz, dt);
        if (at.y > 0 || d.hunts) fall(one, dt);
        const face = d.charge ? atan2(-d.charge.x, -d.charge.z) : chase && (sees && far < 3.5 || spits || speed === 0) ? atan2(-dx, -dz) : chase && hypot(vx, vz) > 0.1 ? atan2(-vx, -vz) : one.yaw;
        if (!one.down) one.yaw += turnTo(one.yaw, face) * (1 - exp(-dt * (K === KINDS.runner ? 8 : 4.5)));
        one.reach = chase && far < 3 && !d.crawls ? 1 : 0;
        if (far < 3) (one.prey ??= new THREE.Vector3()).set(p.x - dx / far * HOLDS, p.y + (d.crawls ? 0.3 : person.height * 0.8), p.z - dz / far * HOLDS); else one.prey = null;
        one.look = atan2(high + person.height - (d.crawls ? 0.35 : 1.62 * one.scale), far) * 0.6;
        if (d.calm || one.down || d.thrown > 0 || d.wait > 0 || d.dazed > 0 || d.charge || one.striking) continue;
        if (K.boss && d.tired <= 0 && trick(one, far)) continue;
        if (K === KINDS.bloater && far < 1.9 && high < HIGH) blow(one, BLOWS.swell, 9);
        else if (close) blow(one, d.crawls ? BLOWS.low : K === KINDS.runner ? BLOWS.quick : K === KINDS.brute || K.boss ? random() < 0.6 ? BLOWS.slam : BLOWS.swipe : random() < 0.4 ? BLOWS.grab : BLOWS.swipe, some(0.15, 0.7));
        else if (spits) blow(one, BLOWS.spit, some(1.8, 3.4));
      }
      for (const one of [...dead]) if (one.data.fuse > 0 && (one.data.fuse -= dt) <= 0) burst(one);
      // Those who lie longest sink into the ground when there are too many
      dead.forEach((one, i) => { if (dead.length - i > LIE || one.sunk) one.sunk += dt * 0.35; });
      for (let i = dead.length - 1; i >= 0; i--) if (dead[i].sunk > 0.5) clean(dead.splice(i, 1)[0]);
      for (const list of [live, dead]) for (const one of list) one.data.fall.update(dt);
      acid.update(dt, person, harm => onHurt(harm * wave.harm, null, 'acid'));
      puppets.update(dt); crowd.update(dt); flesh.update(dt);
    },
    // Everybody who lies there goes away
    sweep() { for (const one of dead) one.sunk ||= 0.001; }
  };
  return enemies;
}
