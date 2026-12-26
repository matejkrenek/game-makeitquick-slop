// What upgrades (upgrades.js) do by themselves in a game with zombies: rounds that burn, explode and jump, moves that hit whoever is near, a vest, getting up once more. What only changes a number is asked for by the shooter, the enemies and the view.
//   const powers = createPowers({ stage, shooter, upgrades, particles, say }); powers.enemies = enemies; powers.wave() when one begins; powers.saves(harm) before the player is hurt; powers.update(dt, real) in frame(), after the enemies; powers.reset()
import { Vector3 } from 'three';

const { atan2, cos, hypot, max, random, sin } = Math;
// Everything as numbers. share = of the harm of the shot that did it. least = so much harm at least, times the level
export const FIRE = { share: 0.3, least: 7, time: 3, tick: 0.25 };             // harm a second for each level, s it burns, s between two bites
export const SHOCK = { share: 0.45, far: 4.5, rest: 0.09 };                    // m to the next one, a level = one jump, s before another shot jumps
export const BLAST = { chance: 0.14, share: 1.6, least: 40, reach: 2.3, push: 5, rest: 0.18 };   // chance for each level
export const WAVE = { reach: 2.2, more: 0.9, harm: 12, push: 6.5 };            // more = m for the second level
export const WALL = { longer: 0.2, light: 1.2 };                               // share of the time for each level, how much less such a run falls
export const SWEEP = { reach: 1.15, turn: 1.2 };                               // m, rad to each side of the way
export const UP = { health: 0.5, reach: 5, harm: 30, push: 9, safe: 1.6 };     // getting up: share of the health, what it does around, s without harm
export const GUARD = 3;                                                        // s after a strike from near in which the player is hurt less
export const FURY = 4;                                                         // s after a kill from near in which weapons hurt more
export const FINISH = 0.5;                                                     // share of the health below which a strike hurts more
export const WRECK = { reach: 2.4, more: 0.6, harm: 25, push: 6 };             // around whoever dies by a strike, more = m for the second level

export function createPowers({ stage, shooter, upgrades, particles, say }) {
  const { person } = stage, burning = new Map(), swept = new Set(), a = new Vector3(), b = new Vector3();   // burning = one: { left, harm: a second, tick, smoke }
  let shocked = 0, blew = 0, vests = 0, used = 0, safe = 0, stunt = null, flipped = false, run = null, sliding = false, guard = 0, fury = 0;
  const wrecks = [];   // where somebody died by a strike since the last picture
  const has = what => upgrades.sum(what);
  const chest = (one, to = new Vector3()) => to.setFromMatrixPosition(one.frames.chest);
  const dot = (at, speed, more) => particles.emit({ at: at.clone(), speed, shape: 'dot', opacity: 0, ...more });

  // Whoever is around `at` gets harm, less at the edge, and is thrown away. floors = off the feet
  function push(at, { reach, harm, throws, floors = false, but = null }) {
    let n = 0;
    for (const one of [...powers.enemies.live]) {
      const dx = one.position.x - at.x, dz = one.position.z - at.z, d = hypot(dx, dz), k = 1 - d / (reach + 0.3);
      if (one === but || k <= 0 || Math.abs(one.position.y + 1 - at.y) > 2) continue;
      n++;
      powers.enemies.wound(one, harm * (0.4 + 0.6 * k), { way: new Vector3(dx / (d || 1), 0.45, dz / (d || 1)).normalize(), power: 1 + 1.5 * k, throws: throws * (0.5 + 0.5 * k), floors });
    }
    return n;
  }
  // Dust runs over the ground from `at` and whoever is there falls
  function ring({ x, y, z }, reach, does) {
    const low = new Vector3(x, y + 0.12, z);
    for (let i = 0; i < 22; i++) { const u = i / 22 * 6.283; particles.emit({ at: low.clone(), speed: new Vector3(cos(u) * reach * 2.6, 0.25, sin(u) * reach * 2.6), life: 0.55, size: [0.12, 0.5], color: [0.5, 0.47, 0.42], opacity: 0.22, fade: 1.3, drag: 3, lit: true }); }
    say('blast', { force: 0.5 }, low);
    push(new Vector3(x, y + 1, z), { reach, floors: true, ...does });
  }
  function flash(at) {
    for (let i = 0; i < 9; i++) { const u = random() * 6.3, s = 1 + random() * 2.4; particles.emit({ at: at.clone(), speed: new Vector3(cos(u) * s, random() * 2, sin(u) * s), life: 0.16 + random() * 0.14, size: [0.22, 0.65], color: [9, 4.2, 1.1], opacity: 0, shape: 'flame', fade: 1.4, drag: 5 }); }
    for (let i = 0; i < 12; i++) { const u = random() * 6.3, s = 3 + random() * 6; particles.emit({ at: at.clone(), speed: new Vector3(cos(u) * s, 1 + random() * 4, sin(u) * s), life: 0.3 + random() * 0.3, size: [0.014, 0.005], color: [12, 6, 1.6], opacity: 0, shape: 'spark', stretch: 0.02, fade: 0.6, drag: 1.5, fall: 9.8, floor: 0 }); }
    for (let i = 0; i < 5; i++) particles.emit({ at: at.clone(), speed: new Vector3((random() - 0.5) * 1.6, 0.5 + random(), (random() - 0.5) * 1.6), life: 0.8 + random() * 0.7, size: [0.25, 1.1], color: [0.16, 0.15, 0.14], opacity: 0.3, rise: 0.1, fade: 1.2, drag: 3, lit: true });
  }
  // A crooked line of light between two places
  function bolt(from, to) {
    const n = 22, way = b.subVectors(to, from).clone();
    for (let i = 0; i <= n; i++) {
      const k = i / n, off = 0.16 * sin(Math.PI * k);
      a.copy(from).addScaledVector(way, k).add(new Vector3((random() - 0.5) * off * 2, (random() - 0.5) * off * 2, (random() - 0.5) * off * 2));
      dot(a, new Vector3((random() - 0.5) * 0.6, (random() - 0.5) * 0.6, (random() - 0.5) * 0.6), { life: 0.12 + random() * 0.14, size: [0.075, 0.03], color: [4, 9, 20], fade: 0.7 });
    }
  }
  function flames(one, dt, o) {
    if ((o.smoke -= dt) > 0) return;
    o.smoke = (0.016 + random() * 0.016) * max(1, burning.size / 4);   // there is only so much room for particles, blood needs some too
    const names = ['chest', 'pelvis', 'head', 'arm_L', 'arm_R', 'thigh_L', 'thigh_R'].filter(p => !one.gone.has(p)), at = new Vector3().setFromMatrixPosition(one.frames[names[Math.floor(random() * names.length)]]);
    a.copy(person.camera.position).sub(at).setY(0).normalize();   // on the side that is seen, inside of the body nobody would see it
    at.x += a.x * 0.17 + (random() - 0.5) * 0.24; at.z += a.z * 0.17 + (random() - 0.5) * 0.24; at.y -= 0.08 + random() * 0.12;
    particles.emit({ at, speed: new Vector3((random() - 0.5) * 0.2, 0.5 + random() * 0.7, (random() - 0.5) * 0.2), life: 0.22 + random() * 0.26, size: [0.11, 0.05], color: [6, 2, 0.32], opacity: 0, shape: 'flame', stretch: 0.2, rise: 0.15, fade: 1, drag: 0.5 });
    if (random() < 0.08) particles.emit({ at: at.clone(), speed: new Vector3(0, 0.8, 0), life: 1, size: [0.08, 0.45], color: [0.1, 0.09, 0.08], opacity: 0.22, rise: 0.2, fade: 1.2, drag: 1, lit: true });
  }

  const powers = {
    enemies: null,   // from createEnemies(), which asks for the next four
    get harm() { return upgrades.harm * (has('last') && !shooter.rounds ? 1 + has('last') : 1) * (fury > 0 ? 1 + has('fury') : 1); }, get strikes() { return 2 ** has('glass') * (1 + has('blows')); },   // times the harm of bullets and of strikes from near
    // share = how much health is left in whom it hits: times the harm of a strike
    blow: share => powers.strikes * (share < FINISH ? 1 + has('finish') : 1),
    get throws() { return 1 + has('throws'); },   // times as far strikes throw
    get guard() { return guard > 0 ? 1 - has('guard') : 1; },   // share of the harm the player gets
    get furious() { return fury > 0 && has('fury') > 0; },
    // A strike of the player hit somebody
    struck() { guard = GUARD; },
    // Somebody died of it. What it does to those around waits for update(), this may be in the middle of a strike that hits more of them
    slain(one) {
      const { data } = stage;
      guard = GUARD; fury = FURY;
      if (data.hp > 0) data.hp = Math.min(data.max_hp, data.hp + has('drinks'));
      if (has('wreck')) wrecks.push(one.position.clone());
    },
    get boot() { return has('boot') > 0; },
    // Share of the speed that is left behind a body
    through: usual => 1 - (1 - usual) * 0.5 ** has('pierce'),
    // A bullet of the player hit `one`, who may have died of it. harm = what it did
    hit(one, { point }, harm) {
      const { enemies } = powers, fire = has('fire'), shock = has('shock'), blast = has('blast');
      if (fire && enemies.live.includes(one)) {
        const old = burning.get(one), hot = max(FIRE.least, FIRE.share * harm) * fire;
        burning.set(one, { left: FIRE.time, harm: max(hot, old?.harm ?? 0), tick: old?.tick ?? FIRE.tick, smoke: 0 });
        if (!old) say('fire-catch', { force: 0.8 }, point);
      }
      if (shock && shocked <= 0) {
        shocked = SHOCK.rest;
        const met = new Set([one]);
        for (let i = 0, from = one, at = point; i < shock; i++) {
          const next = enemies.live.filter(o => !met.has(o) && o.climb >= 1).map(o => ({ o, d: o.position.distanceTo(from.position) })).filter(({ d }) => d < SHOCK.far).sort((p, q) => p.d - q.d)[0]?.o;
          if (!next) break;
          const to = chest(next);
          bolt(at, to); if (!i) say('shock', { force: 1 }, to);
          met.add(next); from = next; at = to;
          enemies.wound(next, harm * SHOCK.share, { way: new Vector3(random() - 0.5, 0, random() - 0.5).normalize(), power: 0.7 });
        }
      }
      if (blast && blew <= 0 && random() < BLAST.chance * blast) {
        blew = BLAST.rest;
        flash(point); say('blast', { force: 1 }, point);
        const near = 1 - person.position.distanceTo(point) / 9;
        if (near > 0) stage.senses?.feel({ shake: [0.4, 0.25, 0.4], punch: 0.5 }, near);
        push(point, { reach: BLAST.reach, harm: max(BLAST.least * upgrades.harm, harm * BLAST.share), throws: BLAST.push });
      }
    },
    // A wave begins: vests are whole again
    wave() { stage.data.shields = vests = has('shield'); },
    get safe() { return safe > 0; },
    // Whether a blow does nothing: right after getting up, or it stays in the vest
    saves(sharp = true) {
      if (safe > 0) return true;
      if (!sharp || !vests) return false;
      stage.data.shields = --vests;
      safe = 0.25;   // two arms at once are one hit
      shooter.sfx.play('vest-hit', { force: 1 });
      stage.senses?.feel({ shake: [0.3, 0.2, 0.3], punch: 0.4 }, 0.7);
      return true;
    },
    // The player would be dead. true = not yet
    rises() {
      if (used >= has('lives')) return false;
      used++; safe = UP.safe;
      const { data } = stage;
      data.hp = Math.ceil(data.max_hp * UP.health);
      a.copy(person.position); a.y += 1;
      push(a.clone(), { reach: UP.reach, harm: UP.harm, throws: UP.push, floors: true });
      shooter.sfx.play('second-chance', {});
      stage.senses?.feel({ shake: [0.7, 0.4, 0.7], punch: 1 }, 1);
      return true;
    },
    reset() { burning.clear(); swept.clear(); shocked = blew = vests = used = safe = guard = fury = 0; wrecks.length = 0; stage.data.shields = 0; stunt = run = null; flipped = sliding = false; },
    // dt = time of the world, after the enemies moved
    update(dt) {
      const { enemies } = powers;
      shocked -= dt; blew -= dt; safe -= dt; guard -= dt; fury -= dt;
      for (const at of wrecks.splice(0)) {
        ring(at, WRECK.reach + WRECK.more * (has('wreck') - 1), { harm: WRECK.harm * has('wreck'), throws: WRECK.push });
      }
      for (const [one, o] of burning) {
        if (!enemies.live.includes(one) || (o.left -= dt) <= 0) { burning.delete(one); continue; }
        flames(one, dt, o);
        if ((o.tick -= dt) > 0) continue;
        o.tick += FIRE.tick;
        enemies.wound(one, o.harm * FIRE.tick, { way: new Vector3(sin(person.yaw), 0, cos(person.yaw)).negate(), power: 0 });
      }
      // Moves
      const act = person.stunting;
      if (act && act !== stunt) {
        if (act.kind.of === 'wall' && has('rebound') && shooter.refill() !== false) shooter.sfx.play('rebound', {});
        flipped = act.kind.of === 'flip' || !!act.kind.flips;
      }
      stunt = act;
      if (flipped && !act && !person.airborne) {
        flipped = false;
        const n = has('wave');
        if (n && !person.lying && !person.tumble) {
          const reach = WAVE.reach + WAVE.more * (n - 1);
          ring(person.position, reach, { harm: WAVE.harm * n, throws: WAVE.push });
        }
      }
      if (person.wallrun && person.wallrun !== run && has('wall')) { const k = 1 + WALL.longer * has('wall'); person.wallrun.time *= k; person.wallrun.light = k ** -WALL.light; }
      run = person.wallrun;
      if (person.sliding && !sliding) swept.clear();
      sliding = !!person.sliding;
      if (sliding && has('sweep')) {
        const { vx, vz } = person.gait, way = atan2(vx, vz), p = person.position;
        for (const one of [...enemies.live]) {
          const dx = one.position.x - p.x, dz = one.position.z - p.z, d = hypot(dx, dz), off = Math.abs((atan2(dx, dz) - way + 9.4248) % 6.2832 - 3.1416);
          if (d > SWEEP.reach || off > SWEEP.turn || swept.has(one) || one.climb < 1 || Math.abs(one.position.y - p.y) > 0.6) continue;
          swept.add(one);
          enemies.strike({ one, part: one.gone.has('shin_L') ? 'pelvis' : 'shin_L', at: [one.position.x, p.y + 0.25, one.position.z], way: { x: dx / (d || 1), y: 0.2, z: dz / (d || 1) } }, 'kick-sweep');
          say('kick-hit', { force: 0.8, place: 'body' }, one.position);
        }
      }
    }
  };
  return powers;
}
