// The dummies of the arena: they come out of the gates, run to the player around everything, strike, and fall where they were shot
import * as THREE from 'three';
import { createFlow, createPuppets, loadModel } from 'engine';
import { createFall } from '../sound/fall.js';
import { STRIKES } from './strikes.js';
import { KINDS, WEAPONS, harmOf } from './waves.js';
import { SIZE } from './build.js';

const { min, max, exp, hypot, atan2, PI } = Math;
const REACH = 1.8, STOP = 1.25, NEAR = 1.0, LIE = 14, MOST = 30;   // m, m, m, how many may lie on the ground, how many there are
const turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * PI)) * 2 * PI; };

// say(id, values, at) plays a sound at a place, onHurt(harm, one) = the player is struck, onHit(one, part, dead), onKill(one, part, strike: id of the one from near)
export async function createEnemies(stage, shooter, { say, onHurt, onHit, onKill }) {
  const { scene, person } = stage, live = [], dead = [], way = new THREE.Vector3();
  const flow = createFlow({ min: [-SIZE, -SIZE], max: [SIZE, SIZE], solids: person.walls, radius: 0.34 });
  const puppets = createPuppets(scene, await loadModel(new URL('../models/dummy.gltf.json', import.meta.url)), {
    most: MOST, solids: person.walls,
    onStep(one, foot, speed) { if (one.position.distanceToSquared(person.position) < 150) say('dummy-step', { force: min(1, speed / 5) * (one.data.kind.scale > 1.1 ? 1.3 : 1) }, one.position); },
    onLand(one) {
      if (one.data.thrown > 0) return;   // a kick broke it off
      const p = person.position, dx = p.x - one.position.x, dz = p.z - one.position.z;
      if (hypot(dx, dz) < REACH * one.scale && Math.abs(turnTo(one.yaw, atan2(-dx, -dz))) < 1) onHurt(one.data.kind.harm, one);
    },
    onThud(one, part, speed, at) { one.data.fall.thud(part, speed, at); }
  });
  const all = [];
  puppets.prepare(MOST, one => all.push(one));
  shooter.each((gun, { id }) => {
    const { through } = WEAPONS[id], fastest = gun.weapon.spec.bullet.speed / 1000;
    for (const one of all) for (const o of one.targets) gun.target(o, 'plastic', { through, marks: 14, onHit: hit => struck(one, o.userData.part, hit, id, min(1, hit.speed / fastest)) });
  });

  function struck(one, part, hit, weapon, slowed) {
    const d = one.data, { push, off } = WEAPONS[weapon], power = push * slowed;
    if (one.limp) { one.hit(part, hit.way, power, hit.point); return; }
    d.health -= harmOf(weapon, part, slowed);
    if (d.health > 0) {
      one.hit(part, hit.way, power * d.kind.stagger, hit.point);
      d.slow = min(0.85, d.slow + 0.45 * power * d.kind.stagger * (/thigh|shin|foot/.test(part) ? 1.5 : 1));
      onHit(one, part, false);
      return;
    }
    live.splice(live.indexOf(one), 1); dead.push(one);
    way.copy(hit.way);
    one.fall({ part, way, power: power * 1.5, at: hit.point, off: part === 'head' && Math.random() < off });
    onHit(one, part, true);
    onKill(one, part);
  }
  // A strike of the player from near, hit = as whomStrikes() of the engine gives it. Heavy ones are thrown less
  function strike({ one, part, at, way: { x, y, z } }, id) {
    const d = one.data, { push, fells, throws, stun, floors } = STRIKES[id], heavy = Math.max(0.35, d.kind.stagger) / one.scale, place = new THREE.Vector3(...at);
    way.set(x, y, z).normalize();
    d.health -= harmOf(id, part);
    if (d.health > 0) { one.hit(part, way, push * heavy, place); one.vx = x * throws * heavy; one.vz = z * throws * heavy; d.thrown = stun; if (floors) one.knock(one.vx, one.vz, [0, 0, 0].map(() => Math.random() * 2 - 1)); onHit(one, part, false, id); return; }
    live.splice(live.indexOf(one), 1); dead.push(one);
    one.fall({ part, way, power: fells * 1.3, at: place });
    onHit(one, part, true, id);
    onKill(one, part, id);
  }
  function clean(one) {
    puppets.remove(one);
    for (const gun of shooter.every) for (const o of one.targets) gun.marks.get(o)?.clear();
  }
  return {
    live, dead, flow, puppets, strike,
    add(kind, gate) {
      const K = KINDS[kind], [x, z] = gate.at, [dx, dz] = gate.way, side = (Math.random() * 2 - 1) * 0.8;
      const one = puppets.add({ x: x + dz * side, z: z + dx * side, yaw: atan2(-dx, -dz), scale: K.scale * (0.97 + Math.random() * 0.06), color: K.color });
      if (!one) return null;
      one.data = { kind: K, health: K.health, slow: 0, thrown: 0, wait: 0, pace: 0.9 + Math.random() * 0.2, wander: Math.random() * 6, fall: createFall(say) };
      live.push(one);
      return one;
    },
    clear() { for (const one of [...live, ...dead]) clean(one); live.length = dead.length = 0; },
    // chase = false: the player is dead, they stand and look
    update(dt, chase = true) {
      const p = person.position;
      flow.aim(p.x, p.z);
      for (const one of live) {
        const d = one.data, at = one.position, dx = p.x - at.x, dz = p.z - at.z, far = hypot(dx, dz) || 1e-6;
        d.slow *= exp(-dt * 1.8); d.wait -= dt; d.wander += dt;
        let [wx, wz] = flow.way(at.x, at.z);
        // Not quite straight, and not through each other
        const drift = Math.sin(d.wander * 1.3) * 0.22 * min(1, far / 6), ox = wx;
        let px = 0, pz = 0;   // pushed aside by the others, m/s
        wx += -wz * drift; wz += ox * drift;
        for (const o of live) {
          if (o === one) continue;
          const ex = at.x - o.position.x, ez = at.z - o.position.z, e = hypot(ex, ez), room = 0.42 * (one.scale + o.scale);
          if (e < room && e > 1e-4) { const k = (room - e) / room * 3.5; px += ex / e * k; pz += ez / e * k; }
        }
        const stop = STOP * one.scale, close = far < stop + 0.12 && flow.straight(at.x, at.z, p.x, p.z);
        let speed = d.kind.speed * d.pace * (1 - d.slow) * (one.striking ? 0.45 : 1);
        if (close || !chase) speed = 0;
        const long = max(1, hypot(wx, wz)), k = 1 - exp(-dt * 6);
        let vx = one.vx + (wx / long * speed + px - one.vx) * k, vz = one.vz + (wz / long * speed + pz - one.vz) * k;
        if (d.thrown > 0 || one.down) { d.thrown -= dt; const slower = exp(-dt * 2.6); vx = one.vx * slower; vz = one.vz * slower; }
        else if (far < NEAR * one.scale) { vx -= dx / far * 1.2; vz -= dz / far * 1.2; }   // the player pushes into it
        if (!flow.free(at.x + vx * dt, at.z + vz * dt) && flow.free(at.x, at.z)) {
          if (flow.free(at.x + vx * dt, at.z)) vz = 0; else if (flow.free(at.x, at.z + vz * dt)) vx = 0; else vx = vz = 0;
        }
        one.move(vx, vz, dt);
        const face = far < 3 || speed === 0 ? atan2(-dx, -dz) : atan2(-vx, -vz);
        if (!one.down) one.yaw += turnTo(one.yaw, face) * (1 - exp(-dt * 8));
        one.reach = chase && far < 3.2 ? 1 : 0;
        one.look = atan2(person.height - 1.62 * one.scale, far) * 0.6;
        if (chase && close && !one.down && d.thrown <= 0 && d.wait <= 0 && !one.striking) { one.strike(); d.wait = 1.05 + Math.random() * 0.5; say('dummy-swing', { force: min(1, d.kind.harm / 28) }, one.position); }
      }
      // Those who lie longest sink into the floor when there are too many
      dead.forEach((one, i) => { if (dead.length - i > LIE || one.sunk) one.sunk += dt * 0.35; });
      while (dead[0]?.sunk > 0.5) clean(dead.shift());
      for (const list of [live, dead]) for (const one of list) one.data.fall.update(dt);
      puppets.update(dt);
    },
    // Everybody who lies there goes away
    sweep() { for (const one of dead) one.sunk ||= 0.001; }
  };
}
