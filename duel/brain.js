// What the opponent wants: where to go, where to look, when to shoot. It has the same body, weapon and controls as the player and gets only what it could see and hear.
// Only numbers, no three.js, runs in Node.
//   const brain = createBrain({ flow, solids: ground.sight, spots: ground.spots, level: 'normal' }); const wish = brain.think(dt, me, foe); brain.hear(x, z, wide); brain.alarm() = somebody shoots;
// me = { x, y: of the feet, z, eye: height of the eyes, yaw, pitch, aim: 0 to 1, rounds, full, busy: the hands do something, over(dx, dz, after, back) = the plan of a jump over what is that way or null, after = m it runs before, back = backwards, beside(dx, dz, reach, long) = a wall it could run along or null, walling: it does, vaulting: it is over it now, speed: m/s over the ground, sliding: it is in a slide, lying: it is on the ground, dodging: null or its dodge { t: s since the beginning }, thrown: it has no control now, striking: it kicks, air: it is in a jump, stunting: it is in a roll or a flip }, foe = { x, z, eye, chest: heights of the eyes and the chest, down }
// wish = { x, z: way to go in the world, run, aim, fire, load, jump: over the thing in front, slide: down into a slide out of this run, or after this jump, dodge: { x, z } a quick step that way or null, flip, roll: { x, z } a flip out of this jump or a roll that way or null, wall: { x, z } off a wall in this jump, if there is one beside it, or null, lie: down on the ground, or up again, kick: id of a strike or null, crouch, lean, yaw, pitch: where to look now }
import { shovesAt } from '../arena/strikes.js';
import { createRunner } from './lines.js';

const { abs, min, max, hypot, atan2, sin, cos, exp, sqrt, PI } = Math;
export const round = a => a - Math.round(a / (2 * PI)) * 2 * PI;

// react: s from seeing to doing, first: how far the first aim is off (rad), settle: s in which that gets smaller, wander: how much the hands sway (rad), late: s the aim is behind somebody who moves, turn: the quickest look (rad/s), gap: s between shots, still: how long it stays at one place in a fight, s, slide: how often it slides when it changes its mind in a fight, twice as often when it has to get out of sight or meets somebody on the run, chain: how often it jumps out of a slide into the next one, or slides out of a dodge, dodge: how often it dodges when somebody shoots at it, lie: how often it lies down when it changes its mind in a fight, rest: s between two of these, kick: s between two kicks when the other one is that near, line: how often it takes a line of the map when it changes its mind in a fight, commit: how often it stays on one when it sees somebody, wall: how often it runs along a wall that it passes, and pushes off one that it jumps at
const CLOSE = 1.35, KICKS = [['kick-front', 0.22], ['kick-side', 0.4], ['kick-low', 0.56], ['kick-knee', 0.68], ['kick-sweep', 0.76], ['kick-high', 0.86], ['kick-axe', 0.92], ['kick-spin', 1]], SHOVED = 0.45;   // m to somebody who can be kicked, a knee only when they are nearer than 0.95, which one by chance, how often somebody is pushed by the hands instead, when they are free
const CHARGE = { chance: 0.05, from: 3, to: 6.5, time: 1.3, leap: 3.5, legs: 0.1 };   // now and then it runs at somebody, jumps and goes into them with both feet: how often when it changes its mind in a fight, m, s it runs at most, m it jumps from, s after it the legs go
const kickAt = (far, r) => { const [id] = KICKS.find(([, k]) => r < k); return id === 'kick-knee' && far > 0.95 ? 'kick-front' : id; };
const SAVES = 0.3, ASIDE = [0, 0.4, -0.4], AFTER = [0, 1.2, 2.6], RETREAT = 0.35, NEAR = 4.5;   // m of the way that a jump over something has to save, ways it tries from the straight one (rad), m of a run before it, how often it goes backwards over a thing right behind it when the other one is nearer than NEAR (m)
// A slide starts with a run, only then there is speed for it. at = m/s it goes down from, run = s the run takes at most, way = m of both together, wide = ways past the other one (rad from straight at them), room = m to them at least, rest = s from one to the next.
// Out of a slide it may jump and slide on, which keeps the speed: hop = s after it went down, on = m that have to be free then, bend = ways it turns meanwhile (rad)
const SLIDE = { at: 4.6, run: 1, way: 5, wide: [0.55, 0.85, 1.15], room: 1.3, rest: 2.5, hop: 0.4, on: 6, bend: [0, 0.3, -0.3] };
// A dodge answers a shot of somebody it sees, never the first moment: after = share of the time to react, way = m that have to be free, slide = m for a dodge that goes over into a slide (`chain`), down = s after which it does
const DODGE = { after: 0.6, way: 2.2, slide: 5.5, down: 0.14, ways: [PI / 2, PI / 2 + 0.35, PI / 2 - 0.35] };
// Along a wall: every = s between two looks for one, rest = s after one, reach = m to it, long = m of it, along = how much of its way goes along it at least, jumps = m it is from it then, press = how much of its way goes into the wall, time = s for all of it
const WALL = { every: 0.5, rest: 4, reach: 1.1, long: 4.5, along: 0.85, jumps: 0.5, press: 0.3, time: 2.6 };
// It lies down only far away and where it sees the other one from the ground too, m, and gets up when somebody comes near, after a while (s) or when there is nobody to see, s
const DAZED = { lasts: 0.6, sway: 0.06 };   // s, rad the aim wanders more with a light in the eyes
const LIE = { from: 6, near: 4, stays: [1.6, 3.5], gone: 0.8, eye: 0.35, rest: 6 };
export const LEVELS = {
  easy: { react: 0.6, first: 0.13, settle: 0.8, wander: 0.045, late: 0.3, turn: 3.2, gap: [0.5, 1], still: [0.8, 1.8], slide: 0.1, chain: 0, dodge: 0.05, lie: 0.03, rest: [3, 5], kick: [3, 6], line: 0.06, commit: 0.2, wall: 0.1 },
  normal: { react: 0.38, first: 0.085, settle: 0.5, wander: 0.026, late: 0.17, turn: 5, gap: [0.3, 0.6], still: [0.5, 1.3], slide: 0.35, chain: 0.3, dodge: 0.3, lie: 0.07, rest: [1.6, 3], kick: [1.8, 3.6], line: 0.15, commit: 0.35, wall: 0.35 },
  hard: { react: 0.23, first: 0.05, settle: 0.3, wander: 0.013, late: 0.08, turn: 8, gap: [0.18, 0.34], still: [0.35, 0.9], slide: 0.6, chain: 0.6, dodge: 0.55, lie: 0.1, rest: [0.9, 1.8], kick: [1, 2.2], line: 0.25, commit: 0.6, wall: 0.6 }
};

// On a map with lines (lines.js) it runs them: tours = how often instead of walking to a place, for = m to where the other one was, from which on a line may be a way there, more = m that way may be longer, near = m to the beginning of one that it takes in a fight, perch = s it stays up on something to shoot
const LINE = { tours: 0.8, for: 7, more: 9, near: 3.2, perch: 2, high: 0.3 };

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

export function createBrain({ flow, solids, level = 'normal', spots = null, lines = [], half = 10.4, random = Math.random }) {
  const between = ([a, b]) => a + (b - a) * random();
  const tall = solids => solids.filter(s => s.max.y > 0.5);
  let high = tall(solids), every = solids;
  // Places to run to, a metre and a half apart: those of the map, see ground.js, or a square
  if (!spots) { spots = []; for (let x = -half; x <= half; x += 1.5) for (let z = -half; z <= half; z += 1.5) if (flow.free(x, z)) spots.push([x, z]); }
  let L = LEVELS[level], seen = 0, unseen = 9, known = null, aimed = null, off = [0, 0], shot = 0, strafe = 1, change = 0, low = false, lean = 0, goal = null, time = 0, vy = 0, vp = 0, blind = 0, press = 0, stuck = 0, last = null, to = null, hop = null, flee = null, tried = 0, rested = 0, pushed = null, charge = 0, flown = 0, dash = null, slid = 0, ran = null, evade = 0, fresh = 0, laid = 0, runner = createRunner(lines), entry = null, asked = 0, perch = 0, ledge = null, strip = null, sought = 0, pushes = false, bounce = 0, bounced = false;   // pushes = it wants to push off a wall in this jump, bounce = s until it looks for one, bounced = it jumps because of one, strip = the wall it runs along, sought = s until it looks for one,  entry = a line whose beginning it goes to

  function reset() { seen = 0; unseen = 9; known = aimed = null; off = [0, 0]; shot = 0.3; change = 0; low = false; lean = 0; goal = null; vy = vp = blind = press = stuck = charge = 0; last = to = hop = flee = dash = ran = null; slid = evade = fresh = laid = asked = perch = 0; entry = ledge = strip = null; sought = bounce = 0; pushes = bounced = false; runner.stop(); }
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

  // A run and a slide that way, as far as there is room and never into the other one. eyes = whom it looks at, null = where it goes
  function slideTo(me, x, z, eyes, way = SLIDE.way) {
    const ex = me.x + x * way, ez = me.z + z * way;
    if (me.speed === undefined || !flow.free(ex, ez) || !flow.straight(me.x, me.z, ex, ez)) return false;
    if (eyes) { const along = max(0, min(way, (eyes.x - me.x) * x + (eyes.z - me.z) * z)); if (hypot(me.x + x * along - eyes.x, me.z + z * along - eyes.z) < SLIDE.room) return false; }
    dash = { x, z, eyes: !!eyes, left: SLIDE.run, down: false, hop: 0 }; slid = SLIDE.rest; charge = 0;
    return true;
  }
  // To the side of the line between them, { x, z } = which way, null = no room
  function dodgeWay(me, foe) {
    const straight = atan2(foe.x - me.x, foe.z - me.z), first = random() < 0.5 ? 1 : -1, slides = random() < L.chain;
    for (const a of DODGE.ways) for (const side of [first, -first]) {
      const x = sin(straight + a * side), z = cos(straight + a * side), ex = me.x + x * DODGE.way, ez = me.z + z * DODGE.way;
      if (!flow.free(ex, ez) || !flow.straight(me.x, me.z, ex, ez)) continue;
      if (slides && slid <= 0) slideTo(me, x, z, foe, DODGE.slide);
      return { x, z };
    }
    return null;
  }
  // Out of this slide into another one, where there is room for the jump and most of the slide
  function onward(me) {
    const straight = atan2(dash.x, dash.z);
    return SLIDE.bend.some(a => {
      const x = sin(straight + a), z = cos(straight + a), ex = me.x + x * SLIDE.on, ez = me.z + z * SLIDE.on;
      if (!flow.free(ex, ez) || !flow.straight(me.x, me.z, ex, ez)) return false;
      dash.x = x; dash.z = z;
      return true;
    });
  }
  // Past the other one on either side
  function slidePast(me, foe) {
    const straight = atan2(foe.x - me.x, foe.z - me.z), side = random() < 0.5 ? 1 : -1;
    return SLIDE.wide.some(wide => [side, -side].some(s => slideTo(me, sin(straight + wide * s), cos(straight + wide * s), foe)));
  }
  // Out of sight, when that is far enough for a slide
  function slideAway(me, [x, z]) {
    const far = hypot(x - me.x, z - me.z);
    return far > 2.5 && slideTo(me, (x - me.x) / far, (z - me.z) / far, null, min(far, SLIDE.way));
  }

  // A line of the map whose beginning is that near, any of the first few, or one that goes to `to`
  function lineFor(me, most, to = null) {
    const list = runner.from(me.x, me.z, most).filter(l => flow.free(...l.start) && (!to || hypot(l.start[0] - me.x, l.start[1] - me.z) + l.long + hypot(l.end[0] - to.x, l.end[1] - to.z) < hypot(to.x - me.x, to.z - me.z) + LINE.more));
    return list[Math.floor(random() * min(3, list.length))] ?? null;
  }

  return {
    reset,
    get known() { return known; },         // where it believes the other one is, null = no idea
    get sees() { return seen > 0; },
    set level(id) { L = LEVELS[id]; },
    // Somebody else is the other one from now on: it has to react and to aim again
    turn() { seen = 0; aimed = null; dash = flee = null; charge = 0; },
    // Another map, as in the options
    move(map) { ({ flow, spots } = map); runner = createRunner(map.lines); every = map.solids; high = tall(every); reset(); },
    // A noise from somewhere: it knows about where it was, somewhere in a square `wide` metres large
    hear(x, z, wide = 2) { if (seen > 0) return; known = { x: x + (random() - 0.5) * wide, z: z + (random() - 0.5) * wide }; unseen = min(unseen, 2.5); goal = null; },
    // A shot: if it sees who shoots, it may dodge the next one
    alarm() { if (seen > 0 && evade <= 0 && fresh <= 0) { fresh = 0.3; if (random() < L.dodge) evade = L.react * DODGE.after; } },
    think(dt, me, foe) {
      time += dt; shot -= dt; change -= dt; rested -= dt; charge -= dt; slid -= dt; fresh -= dt; laid -= dt; asked -= dt;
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
      const wish = { x: 0, z: 0, run: false, aim: false, fire: false, load: (empty || spare) && !me.busy && press <= 0, jump: false, slide: false, dodge: null, flip: null, roll: null, wall: null, lie: false, kick: null, crouch: false, lean: 0, yaw: me.yaw, pitch: me.pitch };
      press = wish.load ? 0.3 : press - dt;   // a key is pressed, not held
      let look = null;
      const raised = me.y > LINE.high && !me.air;
      to = null;
      // Met on the run: down at once and on that way
      if (sees && ran && seen > L.react * 0.5 && slid <= 0 && !dash && me.speed > SLIDE.at) { slid = SLIDE.rest; const long = hypot(...ran); if (random() < L.slide * 2) slideTo(me, ran[0] / long, ran[1] / long, foe, 3); }

      if (empty || me.busy) {
        // Nothing to shoot with: out of sight
        if (!goal || goal.why !== 'hide' || time > goal.till) { const c = known && cover(me, known); goal = { why: 'hide', at: c ?? [me.x, me.z], till: time + 0.7 }; }
        const [x, z] = goTo(me, goal.at);
        wish.x = x; wish.z = z; wish.run = sees && !me.busy;
        wish.crouch = !x && !z;
        if (sees && slid <= 0 && !dash && !me.down) { slid = SLIDE.rest; if (random() < L.slide * 2) slideAway(me, goal.at); }
        look = known;
      } else if (fight) {
        goal = null;
        if (change <= 0) { change = between(L.still); const r = random(); strafe = r < 0.4 ? -strafe : r < 0.6 ? 0 : strafe || 1; low = far > 4 && random() < 0.25; lean = !strafe && random() < 0.5 ? (random() < 0.5 ? -1 : 1) : 0;
          if (far > CHARGE.from && far < CHARGE.to && !me.down && random() < CHARGE.chance && clear([me.x, 0.6, me.z], [foe.x, 0.6, foe.z], high)) { charge = CHARGE.time; change = max(change, charge); }
          else if (far > 3 && slid <= 0 && !dash && !me.down && random() < L.slide) slidePast(me, foe);
          else if (me.lying === false && far > LIE.from && laid < -LIE.rest && !dash && !me.down && !me.air && !me.sliding && random() < L.lie && clear([me.x, LIE.eye, me.z], [foe.x, foe.chest, foe.z], every)) { wish.lie = true; laid = between(LIE.stays); }
          else if (!runner.on && far > 4 && !me.down && random() < L.line) entry = lineFor(me, LINE.near);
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
        if (!runner.on && !entry && gone > LINE.for && unseen > 0.8 && asked <= 0) { asked = 1; if (random() < LINE.tours) entry = lineFor(me, 6, known); }
        if ((gone < 1.2 || shut) && !sees) known = null;
      } else {
        // Around the map, from one place to another
        if (!goal || goal.why !== 'look' || hypot(goal.at[0] - me.x, goal.at[1] - me.z) < 1) { goal = { why: 'look', at: spots[Math.floor(random() * spots.length)] }; if (!runner.on && random() < LINE.tours) entry = lineFor(me, Infinity); }
        [wish.x, wish.z] = goTo(me, goal.at);
        if (!wish.x && !wish.z) goal = null;
        else wish.run = hypot(goal.at[0] - me.x, goal.at[1] - me.z) > 6;
      }
      // To the beginning of a line and then along it. Whoever sees somebody may stop as long as nothing has begun
      if (sees && seen === dt && (entry || runner.loose) && random() > L.commit) { entry = null; if (runner.loose) runner.stop(); }
      if (me.down || me.lying || me.thrown || me.striking) { entry = null; runner.stop(); }
      if (entry && !runner.on) {
        const [x, z] = goTo(me, entry.start);
        Object.assign(wish, { x, z, run: true, aim: false, crouch: false, lean: 0 }); look = null;
        if (!x && !z || hypot(entry.start[0] - me.x, entry.start[1] - me.z) < 0.5) { runner.take(entry); entry = null; }
      }
      const line = runner.step(dt, me);
      if (line) {
        const flies = me.sliding || me.air || me.stunting;
        Object.assign(wish, line, { run: !me.sliding, aim: !!flies && sees && !empty && !me.busy, crouch: false, lean: 0 });
        look = flies && sees ? foe : null; to = dash = null; charge = evade = 0; ledge = null;
      } else if (raised) {
        // Up on something the ways of the ground do not count: it shoots from there for a while, then the nearest way down
        perch = fight ? perch + dt : LINE.perch;
        if (perch >= LINE.perch) {
          if (!ledge) { ledge = spots[0]; for (const s of spots) if (hypot(s[0] - me.x, s[1] - me.z) < hypot(ledge[0] - me.x, ledge[1] - me.z)) ledge = s; }
          const x = ledge[0] - me.x, z = ledge[1] - me.z, d = hypot(x, z) || 1;
          Object.assign(wish, { x: x / d, z: z / d, run: !fight, crouch: false, lean: 0 }); to = null;
        }
      } else if (!me.air) { perch = 0; ledge = null; }
      // Pressed against something for a while: another way
      if (last && (wish.x || wish.z) && hypot(me.x - last[0], me.z - last[1]) < 0.15 * dt) { if ((stuck += dt) > 0.7) { stuck = 0; strafe = -strafe || 1; goal = { why: 'look', at: spots[Math.floor(random() * spots.length)] }; if (!sees) known = null; entry = null; runner.stop(); if (ledge) ledge = goal.at; } } else stuck = 0;
      last = [me.x, me.z];
      const leap = !!flee && !me.vaulting;   // asked for in the last frame, so it goes that way already
      if (line) hop = flee = null;
      else if (!me.vaulting && (tried -= dt) <= 0) { tried = 0.2; flee = me.over && fight && sees && far < NEAR ? retreat(me, -dx / far, -dz / far) : null; hop = me.over && to && (wish.x || wish.z) ? shortcut(me) : null; }
      // The run, then the slide with the weapon up, and maybe a jump into another one. It ends by itself
      if (dash && (me.vaulting || hop || flee || me.down || me.lying || me.striking || me.thrown || (dash.left -= dt) <= 0 || dash.down && !me.sliding && !dash.hop)) dash = null;
      if (dash) {
        const up = me.sliding || !!me.air;
        Object.assign(wish, { x: dash.x, z: dash.z, run: !up, aim: up && !me.busy && !empty, jump: false, crouch: false, lean: 0 });
        if (!dash.eyes) look = up ? known : null; else if (sees) look = foe;
        if (dash.hop === 1) { if (me.air) { dash.hop = 2; wish.slide = true; } }
        else if (me.sliding) {
          if (!dash.down || dash.hop) { dash.down = true; dash.hop = 0; dash.left = 2; dash.till = random() < L.chain ? dash.left - SLIDE.hop : -1; }
          if (dash.left <= dash.till) { dash.till = -1; if (me.air !== undefined && onward(me)) { dash.hop = 1; dash.left = 1.2; wish.jump = true; } }
        } else if (!dash.down) wish.slide = me.dodging ? me.dodging.t > DODGE.down : me.speed > SLIDE.at && abs(round(atan2(-dash.x, -dash.z) - me.yaw)) < 1.6;
      }
      // Along a wall on its way: to it, a jump, and on it the weapon is free. It ends by itself
      if (strip && (line || dash || hop || flee || me.vaulting || me.down || me.lying || me.striking || me.thrown || (strip.left -= dt) <= 0 || strip.on && !me.walling)) { strip = null; sought = WALL.rest; }
      if (!strip && (sought -= dt) <= 0 && me.beside && wish.run && !line && !dash && !hop && !flee && charge <= 0 && !me.air && !me.sliding && !me.vaulting && me.speed > SLIDE.at) {
        sought = WALL.every;
        const long = hypot(wish.x, wish.z) || 1, wall = random() < L.wall ? me.beside(wish.x / long, wish.z / long, WALL.reach, WALL.long) : null;
        if (wall && (wall.x * wish.x + wall.z * wish.z) / long > WALL.along) strip = { ...wall, left: WALL.time, on: false };
      }
      if (strip) {
        if (me.walling) strip.on = true;
        const { x, z, nx, nz, on } = strip, near = on ? null : me.beside(x, z, WALL.reach, 1), p = on ? 0 : WALL.press;
        if (!on && !near && !me.air) { strip = null; sought = WALL.rest; } else {
          Object.assign(wish, { x: x - nx * p, z: z - nz * p, run: true, aim: on && sees && !me.busy && !empty, crouch: false, lean: 0, slide: false, jump: !me.air && near?.d < WALL.jumps });
          look = on && sees ? foe : null;
        }
      }
      if (evade > 0 && (evade -= dt) <= 0 && sees && me.dodging === null && !dash && !strip && !hop && !flee && charge <= 0 && !me.vaulting && !me.sliding && !me.air && !me.down && !me.thrown && !me.striking) {
        wish.dodge = dodgeWay(me, foe);
        if (wish.dodge) { fresh = between(L.rest); low = false; }
      }
      if (me.dodging || wish.dodge) wish.crouch = false;
      if (hop) { Object.assign(wish, { x: hop.x, z: hop.z, run: true, aim: false, crouch: false, lean: 0 }); look = null; }
      if (flee) Object.assign(wish, { x: flee.x, z: flee.z, crouch: false, lean: 0 });

      // On the ground it does not run, crouch or jump over things, and it gets up by the same key
      if (me.lying) {
        if (laid <= 0 || far < LIE.near || unseen > LIE.gone || empty && !me.busy) { wish.lie = !me.rising; laid = 0; }
        Object.assign(wish, { run: false, crouch: false, lean: 0, jump: false, slide: false, kick: null });
        hop = flee = null; charge = 0;
      }
      ran = wish.run ? [wish.x, wish.z] : null;

      // Where to look: at the one it sees with an error that gets smaller, at the place where he was, or where it goes
      const k = exp(-dt / L.settle);
      off = [off[0] * k, off[1] * k];
      // A light in its eyes: the aim is gone at once and comes back slowly
      blind = max(blind * exp(-dt / DAZED.lasts), sees ? me.dazed ?? 0 : 0);
      let yaw = me.yaw, pitch = 0;
      if (look && (look !== foe || sees)) {
        const at = look === foe ? aimed : look, x = at.x - me.x, z = at.z - me.z, d = max(0.5, hypot(x, z)), high = look === foe ? (chest ? foe.chest + 0.1 : foe.eye) : 1.3, sway = (L.wander + DAZED.sway * blind) * (look === foe ? 1 : 0);
        yaw = atan2(-x, -z) + off[0] + sway * (sin(time * 1.9) + 0.7 * sin(time * 3.7 + 1)); pitch = atan2(high - me.eye, d) + off[1] + sway * 0.7 * (sin(time * 2.3 + 2) + 0.6 * sin(time * 4.1));
      } else if (wish.x || wish.z) yaw = atan2(-wish.x, -wish.z) + (wish.run ? 0 : 0.5 * sin(time * 1.3));
      // The head has weight: it speeds up and slows down
      const left = round(yaw - me.yaw), up = pitch - me.pitch, K = fight ? 220 : 90, D = 2 * sqrt(K);
      vy += (left * K - vy * D) * dt; vp += (up * K - vp * D) * dt;
      vy = max(-L.turn, min(L.turn, vy)); vp = max(-L.turn, min(L.turn, vp));
      wish.yaw = me.yaw + vy * dt; wish.pitch = max(-1.2, min(1.2, me.pitch + vp * dt));

      wish.jump ||= !line && !!hop?.now && !me.vaulting && abs(left) < 0.7 || leap && !!flee;
      // Hard to hit: beside a wall it jumps to push off it
      if (fight && sees && (bounce -= dt) <= 0 && me.beside && !strip && !line && !entry && !hop && !flee && !ledge && !dash && charge <= 0 && !me.air && !me.sliding && !me.vaulting && !me.lying && !me.down && !me.thrown && !me.striking && (wish.x || wish.z)) {
        const long = hypot(wish.x, wish.z);
        bounce = WALL.every;
        if (random() < L.wall && me.beside(wish.x / long, wish.z / long, WALL.reach, 1.5)) { wish.jump = bounced = true; bounce = WALL.rest; }
      }
      // Off a wall that happens to be there, never on a line or on the way over something: those jumps have to end where they were meant to
      if (!me.air) { pushes = bounced || random() < L.wall; if (!wish.jump) bounced = false; } else if (me.stunting) pushes = false; else if (pushes && !strip && !line && !entry && !hop && !flee && !ledge && charge <= 0 && !me.vaulting && (wish.x || wish.z)) wish.wall = { x: wish.x, z: wish.z };
      // Somebody right in front of it is kicked, also while the hands load, or pushed away
      if (fight && sees && far < CLOSE && side < 0.5 && rested <= 0 && !me.lying && !me.vaulting && !flee && !me.striking) {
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
