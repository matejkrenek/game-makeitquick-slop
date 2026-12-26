// What a pack of guard dogs does. The leader stops in front of the player, growls and stares, meanwhile the others sneak to the sides and leap from there. When the leader falls, the rest stands confused for a while until another one leads.
// Only decides: how they are moved is in enemies.js, how they look in 3d/hound.js of the engine. No three.js here, runs in Node too
//   const hounds = createHounds({ clear, voice });  hounds.join(one);  in every frame hounds.update(dt, live), then hounds.plan(one, to, dt, { far, dx, dz, seen }) for each of them
// A plan = { goal: [x, z] straight there or null = the way to the player, speed: share of its own, hunch: 0 to 1, stares: it looks at the player whatever its way is, strike: null, 'leap' or 'snap' }
import { HOUND } from './waves.js';

const { hypot, atan2, sin, cos, min, max, abs, PI } = Math;
const turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * PI)) * 2 * PI; };
const SIDES = [1.9, 1.5, 1.1, 0.75];   // rad from the leader around the player where the others go, the first one with room for them
export const legsOf = one => { const lost = [['arm', 'fore', 'hand'], ['thigh', 'shin', 'foot']].map(limb => ['L', 'R'].filter(s => limb.some(n => one.gone.has(`${n}_${s}`))).length); return { lost: lost[0] + lost[1], drags: lost[0] > 1 || lost[1] > 1 || lost[0] + lost[1] > 2 }; };

// clear(x0, z0, x1, z1) = one gets straight from place to place, voice(one, 'hound-growl' or another sound), blow(one, 'bark') = it does that
export function createHounds({ clear, voice, blow, random = Math.random }) {
  const packs = [], some = (a, b) => a + random() * (b - a);
  let number = 0;
  const open = () => packs.findLast(p => p.list.length < HOUND.pack && p.age < HOUND.gathers && p.phase === 'hunt' && !p.lost);
  const pack = one => packs.find(p => p.id === one.data.pack?.id);
  function attack(p) {
    if (p.phase === 'attack') return;
    p.phase = 'attack'; p.next = 0.25;
    if (p.leader && !p.leader.striking) blow(p.leader, 'bark');
    p.list.forEach(one => { const d = one.data.pack; d.mode = 'attack'; d.t = 0; d.waits = one === p.leader ? 1.1 : d.side > 0 ? 0 : 0.45; });
  }
  const hounds = {
    packs,
    starts: () => !open(),   // the next one leads a new pack
    join(one) {
      let p = open();
      if (!p) packs.push(p = { id: ++number, list: [], leader: null, phase: 'hunt', t: 0, age: 0, dazed: 0, next: 0, lost: 0 });
      p.list.push(one); p.leader ??= one;
      one.data.pack = { id: p.id, side: p.list.length % 2 ? -1 : 1, mode: 'hunt', t: 0, waits: 0, around: random() < 0.5 ? -1 : 1, talks: 0 };
    },
    leads: one => pack(one)?.leader === one,
    clear() { packs.length = 0; },
    update(dt, live) {
      for (let i = packs.length - 1; i >= 0; i--) {
        const p = packs[i];
        p.age += dt; p.t += dt; p.next -= dt; p.dazed -= dt;
        const left = p.list.filter(one => live.includes(one));
        if (left.length < p.list.length) p.lost++;
        p.list = left;
        if (!left.length) { packs.splice(i, 1); continue; }
        if (!left.includes(p.leader)) {   // nobody leads them
          p.leader = left[0]; p.dazed = HOUND.dazed; p.phase = 'attack'; p.woke = false;
          for (const one of left) { const d = one.data.pack; d.mode = 'circle'; d.t = 0; d.lasts = some(0.2, 1.2); if (!one.striking) voice(one, 'hound-whine'); }
        }
        if (p.dazed <= 0 && p.woke === false) { p.woke = true; if (!p.leader.striking) blow(p.leader, 'bark'); }
      }
    },
    plan(one, to, dt, { far, dx, dz, high = 0, seen, busy = false }) {
      const d = one.data.pack, p = pack(one), at = one.position, goal = to.position, { drags, lost } = legsOf(one), plan = { goal: null, speed: 1, hunch: 0, stares: false, strike: null };
      if (!p) return plan;
      d.t += dt; d.waits -= dt;
      const nose = abs(turnTo(one.yaw, atan2(-dx, -dz))), level = abs(high) < 1, reaches = level || abs(high) < 1.75 && far < 1.3, snaps = far < HOUND.snaps && reaches && nose < 0.7;
      if (busy) return { ...plan, speed: one.striking ? 1 : 0 };   // it finishes what it does
      if (drags) { plan.speed = 0.14; plan.strike = snaps ? 'snap' : null; return plan; }
      if (lost) plan.speed = 0.6;
      if (p.dazed > 0) { plan.speed = 0; plan.hunch = 0.35; plan.stares = p.dazed < 0.6; return plan; }
      const { leader } = p, first = one === leader;
      if (p.phase === 'hunt') {
        if (p.list.length < 2 && p.age > HOUND.gathers || lost) { attack(p); return plan; }
        if (first && seen && far < HOUND.meets) { p.phase = 'stalk'; p.t = 0; }
        else if (!first && seen && far < HOUND.near) attack(p);
        else return plan;
      }
      if (p.phase === 'stalk') {
        const off = hypot(goal.x - leader.position.x, goal.z - leader.position.z);
        if (off < HOUND.near || p.t > HOUND.stalks || leader.data.hurt || p.list.some(o => o.data.hurt)) attack(p);
        else if (off > HOUND.meets + 3) { p.phase = 'hunt'; return plan; }
        else if (first) {
          // Closer and closer, then it only stands there
          plan.hunch = 1; plan.stares = true; plan.speed = far > HOUND.stands ? 0.24 : 0;
          if ((d.talks -= dt) < 0) { d.talks = some(1.5, 2.4); voice(one, 'hound-growl'); }
          const others = p.list.filter(o => o !== leader);
          if (p.t > HOUND.least && others.length && others.every(o => o.data.pack.there)) attack(p);
          return plan;
        } else {
          const from = atan2(leader.position.x - goal.x, leader.position.z - goal.z);
          let place = null;
          for (const side of SIDES) { const a = from + side * d.side, x = goal.x + sin(a) * HOUND.apart, z = goal.z + cos(a) * HOUND.apart; if (clear(at.x, at.z, x, z) && clear(x, z, goal.x, goal.z)) { place = [x, z]; break; } }
          d.there = !!place && hypot(place[0] - at.x, place[1] - at.z) < 0.7 || !place && far < HOUND.apart + 1;
          plan.goal = place; plan.hunch = 0.7; plan.speed = d.there ? 0 : far > 6 ? 0.8 : 0.5; plan.stares = d.there;
          return plan;
        }
      }
      // One after another: at it, past it, around it and again
      if (d.mode === 'past') {
        if (d.t < 0.55 && d.away && clear(at.x, at.z, at.x + d.away[0] * 1.2, at.z + d.away[1] * 1.2)) { plan.goal = [at.x + d.away[0] * 3, at.z + d.away[1] * 3]; return plan; }
        d.mode = 'circle'; d.t = 0; d.lasts = some(...HOUND.rests); d.around = random() < 0.5 ? -1 : 1;
      }
      if (d.mode === 'circle' && d.t < d.lasts) {
        if (d.t < 0) return plan;   // it still bites
        const a = atan2(at.x - goal.x, at.z - goal.z);
        for (const way of [d.around, -d.around]) {
          const x = goal.x + sin(a + way * 0.7) * HOUND.apart, z = goal.z + cos(a + way * 0.7) * HOUND.apart;
          if (clear(at.x, at.z, x, z)) { d.around = way; plan.goal = [x, z]; plan.speed *= 0.62; plan.hunch = 0.15; return plan; }
        }
        if (far < 2.4) { plan.goal = [at.x - dx / far * 2, at.z - dz / far * 2]; plan.speed *= 0.5; plan.stares = true; }
        else { plan.speed = 0; plan.hunch = 0.8; plan.stares = true; }
        return plan;
      }
      if (d.mode !== 'attack') { d.mode = 'attack'; d.t = 0; }
      if (d.waits > 0) { plan.speed = 0; plan.hunch = 0.8; plan.stares = true; return plan; }
      if (!lost && seen && level && p.next <= 0 && far > HOUND.from && far < HOUND.to && nose < 0.35 && clear(at.x, at.z, goal.x, goal.z)) { plan.strike = 'leap'; p.next = HOUND.between; }
      else if (snaps && p.next <= 0) { plan.strike = 'snap'; p.next = HOUND.between; if (!lost || random() < 0.4) { d.mode = 'circle'; d.t = -0.6; d.lasts = some(...HOUND.rests) / 2; } }
      else if (!lost && seen && far > HOUND.from && far < HOUND.to && p.next > 0) { plan.speed = 0; plan.hunch = 0.8; }   // it is another one's turn
      if (far < 1 && reaches) plan.speed = 0;   // over or under somebody it goes on, up to them or off the edge
      plan.stares = far < HOUND.to;
      return plan;
    },
    // It has just struck: it runs on past the player
    struck(one, x, z) { const d = one.data.pack; if (d) { const l = hypot(x, z) || 1; d.mode = 'past'; d.t = 0; d.away = [x / l, z / l]; } }
  };
  return hounds;
}
