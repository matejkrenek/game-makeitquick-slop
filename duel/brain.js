// What the opponent wants: where to go, where to look, when to shoot. It has the same body, weapon and controls as the player and gets only what it could see and hear.
// Only numbers, no three.js, runs in Node.
//   const brain = createBrain({ flow, solids: ground.sight, spots: ground.spots, level: 'normal' }); const wish = brain.think(dt, me, foe); brain.hear(x, z, wide);
// me = { x, z, eye: height of the eyes, yaw, pitch, aim: 0 to 1, rounds, full, busy: the hands do something, over(dx, dz, after, back) = the plan of a jump over what is that way or null, after = m it runs before, back = backwards, vaulting: it is over it now, striking: it kicks, air: it is in a jump }, foe = { x, z, eye, chest: heights of the eyes and the chest, down }
// wish = { x, z: way to go in the world, run, aim, fire, load, jump: over the thing in front, kick: id of a strike or null, crouch, lean, yaw, pitch: where to look now }
import { shovesAt } from '../arena/strikes.js';

const { abs, min, max, hypot, atan2, sin, cos, exp, sqrt, PI } = Math;
export const round = a => a - Math.round(a / (2 * PI)) * 2 * PI;

// react: s from seeing to doing, first: how far the first aim is off (rad), settle: s in which that gets smaller, wander: how much the hands sway (rad), late: s the aim is behind somebody who moves, turn: the quickest look (rad/s), gap: s between shots, still: how long it stays at one place in a fight, s, kick: s between two kicks when the other one is that near
const CLOSE = 1.35, KICKS = [['kick-front', 0.22], ['kick-side', 0.4], ['kick-low', 0.56], ['kick-knee', 0.68], ['kick-sweep', 0.76], ['kick-high', 0.86], ['kick-axe', 0.92], ['kick-spin', 1]], SHOVED = 0.45;   // m to somebody who can be kicked, a knee only when they are nearer than 0.95, which one by chance, how often somebody is pushed by the hands instead, when they are free
const CHARGE = { chance: 0.05, from: 3, to: 6.5, time: 1.3, leap: 3.5, legs: 0.1 };   // now and then it runs at somebody, jumps and goes into them with both feet: how often when it changes its mind in a fight, m, s it runs at most, m it jumps from, s after it the legs go
const kickAt = (far, r) => { const [id] = KICKS.find(([, k]) => r < k); return id === 'kick-knee' && far > 0.95 ? 'kick-front' : id; };
const SAVES = 0.3, ASIDE = [0, 0.4, -0.4], AFTER = [0, 1.2, 2.6], RETREAT = 0.35, NEAR = 4.5;   // m of the way that a jump over something has to save, ways it tries from the straight one (rad), m of a run before it, how often it goes backwards over a thing right behind it when the other one is nearer than NEAR (m)
export const LEVELS = {
  easy: { react: 0.6, first: 0.13, settle: 0.8, wander: 0.045, late: 0.3, turn: 3.2, gap: [0.5, 1], still: [0.8, 1.8], kick: [3, 6] },
  normal: { react: 0.38, first: 0.085, settle: 0.5, wander: 0.026, late: 0.17, turn: 5, gap: [0.3, 0.6], still: [0.5, 1.3], kick: [1.8, 3.6] },
  hard: { react: 0.23, first: 0.05, settle: 0.3, wander: 0.013, late: 0.08, turn: 8, gap: [0.18, 0.34], still: [0.35, 0.9], kick: [1, 2.2] }
};

// Whether nothing stands between two points [x, y, z]. solids = boxes { min, max }
export function clear(a, b, solids) {
  let boxes = packed.get(solids);
  if (!boxes || boxes.length !== solids.length * 8) packed.set(solids, boxes = pack(solids));
  const [ax, ay, az] = a, dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az;
  for (let i = 0; i < boxes.length; i += 8) {
    let from = 0, to = 1;
    if (abs(dx) < 1e-9) { if (ax < boxes[i] || ax > boxes[i + 4]) continue; } else { const s = (boxes[i] - ax) / dx, e = (boxes[i + 4] - ax) / dx; from = max(from, min(s, e)); to = min(to, max(s, e)); }
    if (from >= to) continue;
    if (abs(dz) < 1e-9) { if (az < boxes[i + 2] || az > boxes[i + 6]) continue; } else { const s = (boxes[i + 2] - az) / dz, e = (boxes[i + 6] - az) / dz; from = max(from, min(s, e)); to = min(to, max(s, e)); }
    if (from >= to) continue;
    if (abs(dy) < 1e-9) { if (ay < boxes[i + 1] || ay > boxes[i + 5]) continue; } else { const s = (boxes[i + 1] - ay) / dy, e = (boxes[i + 5] - ay) / dy; from = max(from, min(s, e)); to = min(to, max(s, e)); }
    if (from < to) return false;
  }
  return true;
}
// Asked several times in every frame, so the boxes lie in a row, each in one line of the processor's memory (64 bytes). They do not move
const packed = new WeakMap();
function pack(solids) {
  const out = new Float64Array(solids.length * 8);
  solids.forEach(({ min, max }, i) => { out.set([min.x, min.y, min.z, 0, max.x, max.y, max.z, 0], i * 8); });
  return out;
}

export function createBrain({ flow, solids, level = 'normal', spots = null, half = 10.4, random = Math.random }) {
  const between = ([a, b]) => a + (b - a) * random();
  const tall = solids => solids.filter(s => s.max.y > 0.5);
  let high = tall(solids);
  // Places to run to, a metre and a half apart: those of the map, see ground.js, or a square
  if (!spots) { spots = []; for (let x = -half; x <= half; x += 1.5) for (let z = -half; z <= half; z += 1.5) if (flow.free(x, z)) spots.push([x, z]); }
  let L = LEVELS[level], seen = 0, unseen = 9, known = null, aimed = null, off = [0, 0], shot = 0, strafe = 1, change = 0, low = false, lean = 0, goal = null, time = 0, vy = 0, vp = 0, press = 0, stuck = 0, last = null, to = null, hop = null, flee = null, tried = 0, rested = 0, pushed = null, charge = 0, flown = 0;

  function reset() { seen = 0; unseen = 9; known = aimed = null; off = [0, 0]; shot = 0.3; change = 0; low = false; lean = 0; goal = null; vy = vp = press = stuck = charge = 0; last = to = hop = flee = null; }
  // The nearest place that the other one does not see
  function cover(me, foe) {
    let best = null, least = Infinity;
    for (const [x, z] of spots) {
      const d = hypot(x - me.x, z - me.z) + (hypot(x - foe.x, z - foe.z) < 4 ? 8 : 0);
      if (d < least && !clear([foe.x, 1.6, foe.z], [x, 1.2, z], high)) { best = [x, z]; least = d; }
    }
    return best;
  }
  const goTo = (me, [x, z]) => { to = [x, z]; flow.aim(x, z); return hypot(x - me.x, z - me.z) < 0.2 ? [0, 0] : flow.way(me.x, me.z); };

  // Something in the way that is quicker to jump over than to walk around, { x, z } = which way
  function shortcut(me) {
    const straight = atan2(to[0] - me.x, to[1] - me.z), round = flow.distance(me.x, me.z);
    for (const a of ASIDE) {
      const x = sin(straight + a), z = cos(straight + a);
      for (const after of AFTER) {
        if (after && !flow.straight(me.x, me.z, me.x + x * after, me.z + z * after)) break;
        const plan = me.over(x, z, after);
        if (!plan) continue;
        const far = after + plan.land, there = [me.x + x * far, me.z + z * far];
        if (plan.kind !== 'climb' && flow.free(...there) && flow.distance(...there) + far + SAVES < round) return { x, z, now: !after };
        break;
      }
    }
    return null;
  }

  // Something right behind it that it gets over with its eyes on the other one, { x, z } = which way. Then it stands between them
  function retreat(me, x, z) {
    const plan = random() < RETREAT ? me.over(x, z, 0, true) : null;
    return plan && plan.kind !== 'climb' && flow.free(me.x + x * plan.land, me.z + z * plan.land) ? { x, z } : null;
  }

  return {
    reset,
    get known() { return known; },         // where it believes the other one is, null = no idea
    get sees() { return seen > 0; },
    set level(id) { L = LEVELS[id]; },
    // Another map, as in the options
    move(map) { ({ flow, spots } = map); high = tall(map.solids); reset(); },
    // A noise from somewhere: it knows about where it was, somewhere in a square `wide` metres large
    hear(x, z, wide = 2) { if (seen > 0) return; known = { x: x + (random() - 0.5) * wide, z: z + (random() - 0.5) * wide }; unseen = min(unseen, 2.5); goal = null; },
    think(dt, me, foe) {
      time += dt; shot -= dt; change -= dt; rested -= dt; charge -= dt;
      const dx = foe.x - me.x, dz = foe.z - me.z, far = hypot(dx, dz) || 1e-6, side = abs(round(atan2(-dx, -dz) - me.yaw)), eyes = [me.x, me.eye, me.z];
      const head = clear(eyes, [foe.x, foe.eye, foe.z], high), chest = clear(eyes, [foe.x, foe.chest, foe.z], high), sees = !foe.down && (head || chest) && (side < 1.15 || far < 2.5);
      if (sees) {
        if (seen === 0) { const a = random() * 2 * PI, k = L.first * (0.6 + 0.8 * random()) * min(1, 0.4 + unseen / 3); off = [cos(a) * k, sin(a) * k * 0.6]; aimed = { x: foe.x, z: foe.z }; }
        seen += dt; unseen = 0;
        const q = 1 - exp(-dt / L.late);
        aimed.x += (foe.x - aimed.x) * q; aimed.z += (foe.z - aimed.z) * q;
        if (seen > L.react * 0.5) known = { x: foe.x, z: foe.z };
      } else { unseen += dt; if (unseen > 0.25) seen = 0; }
      const fight = seen > L.react, empty = me.rounds === 0, spare = me.rounds < me.full * 0.4 && unseen > 1.8;
      const wish = { x: 0, z: 0, run: false, aim: false, fire: false, load: (empty || spare) && !me.busy && press <= 0, jump: false, kick: null, crouch: false, lean: 0, yaw: me.yaw, pitch: me.pitch };
      press = wish.load ? 0.3 : press - dt;   // a key is pressed, not held
      let look = null;
      to = null;

      if (empty || me.busy) {
        // Nothing to shoot with: out of sight
        if (!goal || goal.why !== 'hide' || time > goal.till) { const c = known && cover(me, known); goal = { why: 'hide', at: c ?? [me.x, me.z], till: time + 0.7 }; }
        const [x, z] = goTo(me, goal.at);
        wish.x = x; wish.z = z; wish.run = sees && !me.busy;
        wish.crouch = !x && !z;
        look = known;
      } else if (fight) {
        goal = null;
        if (change <= 0) { change = between(L.still); const r = random(); strafe = r < 0.4 ? -strafe : r < 0.6 ? 0 : strafe || 1; low = far > 4 && random() < 0.25; lean = !strafe && random() < 0.5 ? (random() < 0.5 ? -1 : 1) : 0;
          if (far > CHARGE.from && far < CHARGE.to && !me.down && random() < CHARGE.chance && clear([me.x, 0.6, me.z], [foe.x, 0.6, foe.z], high)) { charge = CHARGE.time; change = max(change, charge); }
        }
        // Aside, and not too near and not too far
        const near = far < NEAR ? -0.8 : far > 10 ? 0.7 : 0, x = dx / far, z = dz / far;
        wish.x = -z * strafe + x * near; wish.z = x * strafe + z * near;
        if (!flow.free(me.x + wish.x * 0.6, me.z + wish.z * 0.6)) { strafe = -strafe; wish.x = wish.z = 0; }
        wish.crouch = low; wish.lean = lean; wish.aim = true;
        if (charge > 0) {
          Object.assign(wish, { x, z, run: true, aim: false, crouch: false, lean: 0 });
          flown = me.air ? flown + dt : 0;
          if (far < 1.5 || me.striking) charge = 0;
          else if (flown >= CHARGE.legs) { charge = 0; if (side < 0.4) { wish.kick = 'kick-drop'; rested = between(L.kick); } }
          else if (far < CHARGE.leap && side < 0.4) wish.jump = !me.air;
        }
        look = foe;
      } else if (known) {
        // To where the other one was, carefully when it was a moment ago
        const gone = hypot(known.x - me.x, known.z - me.z);
        [wish.x, wish.z] = goTo(me, [known.x, known.z]);
        const shut = !wish.x && !wish.z;   // there or no way there
        wish.aim = unseen < 3 || gone < 5; wish.run = !wish.aim && unseen > 4;
        look = wish.aim ? known : null;
        if ((gone < 1.2 || shut) && !sees) known = null;
      } else {
        // Around the map, from one place to another
        if (!goal || goal.why !== 'look' || hypot(goal.at[0] - me.x, goal.at[1] - me.z) < 1) goal = { why: 'look', at: spots[Math.floor(random() * spots.length)] };
        [wish.x, wish.z] = goTo(me, goal.at);
        if (!wish.x && !wish.z) goal = null;
        else wish.run = hypot(goal.at[0] - me.x, goal.at[1] - me.z) > 6;
      }
      // Pressed against something for a while: another way
      if (last && (wish.x || wish.z) && hypot(me.x - last[0], me.z - last[1]) < 0.15 * dt) { if ((stuck += dt) > 0.7) { stuck = 0; strafe = -strafe || 1; goal = { why: 'look', at: spots[Math.floor(random() * spots.length)] }; if (!sees) known = null; } } else stuck = 0;
      last = [me.x, me.z];
      const leap = !!flee && !me.vaulting;   // asked for in the last frame, so it goes that way already
      if (!me.vaulting && (tried -= dt) <= 0) { tried = 0.2; flee = me.over && fight && sees && far < NEAR ? retreat(me, -dx / far, -dz / far) : null; hop = me.over && to && (wish.x || wish.z) ? shortcut(me) : null; }
      if (hop) { Object.assign(wish, { x: hop.x, z: hop.z, run: true, aim: false, crouch: false, lean: 0 }); look = null; }
      if (flee) Object.assign(wish, { x: flee.x, z: flee.z, crouch: false, lean: 0 });

      // Where to look: at the one it sees with an error that gets smaller, at the place where he was, or where it goes
      const k = exp(-dt / L.settle);
      off = [off[0] * k, off[1] * k];
      let yaw = me.yaw, pitch = 0;
      if (look && (look !== foe || sees)) {
        const at = look === foe ? aimed : look, x = at.x - me.x, z = at.z - me.z, d = max(0.5, hypot(x, z)), high = look === foe ? (chest ? foe.chest + 0.1 : foe.eye) : 1.3, sway = L.wander * (look === foe ? 1 : 0);
        yaw = atan2(-x, -z) + off[0] + sway * (sin(time * 1.9) + 0.7 * sin(time * 3.7 + 1)); pitch = atan2(high - me.eye, d) + off[1] + sway * 0.7 * (sin(time * 2.3 + 2) + 0.6 * sin(time * 4.1));
      } else if (wish.x || wish.z) yaw = atan2(-wish.x, -wish.z) + (wish.run ? 0 : 0.5 * sin(time * 1.3));
      // The head has weight: it speeds up and slows down
      const left = round(yaw - me.yaw), up = pitch - me.pitch, K = fight ? 220 : 90, D = 2 * sqrt(K);
      vy += (left * K - vy * D) * dt; vp += (up * K - vp * D) * dt;
      vy = max(-L.turn, min(L.turn, vy)); vp = max(-L.turn, min(L.turn, vp));
      wish.yaw = me.yaw + vy * dt; wish.pitch = max(-1.2, min(1.2, me.pitch + vp * dt));

      wish.jump ||= !!hop?.now && !me.vaulting && abs(left) < 0.7 || leap && !!flee;
      // Somebody right in front of it is kicked, also while the hands load, or pushed away
      if (fight && sees && far < CLOSE && side < 0.5 && rested <= 0 && !me.vaulting && !flee && !me.striking) {
        const r = random(), pushes = shovesAt(far).filter(id => id !== pushed);
        wish.kick = !me.busy && random() < SHOVED ? pushed = pushes[Math.floor(random() * pushes.length)] : kickAt(far, r);
        rested = between(L.kick);
      }
      if (fight && sees && !empty && !me.busy && me.aim > 0.9 && shot <= 0) {
        const wide = 0.2 / far + 0.004 + 0.6 * L.wander;   // it shoots when it believes to be right: it does not know its own error
        if (abs(left) < wide && abs(up) < wide * 1.5) { wish.fire = !me.down; shot = between(L.gap) * (far < 4 ? 0.7 : 1); }
      }
      return wish;
    }
  };
}
