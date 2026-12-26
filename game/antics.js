// What the man in front of the main menu (acrobat.js) does all the time: he walks about, stops, looks at the player, looks his weapon over, and now and then comes a flip, a roll, a kick or a slide. Only what he wants, no three.js, runs in Node.
//   const antics = createAntics(); every picture: const keys = antics.next(dt, { x, z, yaw, busy: a move of the whole body goes on, hands: they do something, down: he lies there after a flip that went wrong }, half)
//   half = m from the middle of the picture to its edge, 1 m from the camera. The camera is at 0, 0 and looks to -z, the menu is on the left, so he never goes there
//   keys = { move, run, aim, crouch, turn: rad/s to the left, sees: he looks at the player, low: the weapon is down, he is at ease } and those that are only once: stunt, strike: ids of the engine, jump, duck, lie, dodge, inspect, clumsy: the flip goes wrong
//   antics.again() = from the beginning: he runs in from the right, antics.start(half) = where
// A new thing = a line in CALM or TRICKS, the number is how often it comes. All of them come in turns, none twice in a row
const { PI, abs, atan2, hypot, max, min, sign } = Math;
const NEAR = 3.5, FAR = 5.6, LEFT = 0.08, RIGHT = 0.8, OUT = 1.6;   // m from the camera, the part of the half of the picture he keeps to, m behind the edge where he is not seen
const WALK = 0.62, JOG = 0.57, TURNS = 3.4, LOST = 7;              // share of the speed of a walk and of a run in a duel, a flip out of a full run would go over the whole picture. rad/s at most, s after which he gives up a place
const HOME = { x: 0, y: 0 }, AHEAD = { x: 0, y: -1 }, JOGS = { x: 0, y: -JOG }, BACK = { x: 0, y: 1 };
const wrap = a => a - Math.round(a / (2 * PI)) * 2 * PI, mix = (a, b, k) => a + (b - a) * k;
export const yawTo = (dx, dz) => atan2(-dx, -dz);
const ACROSS = way => yawTo(way, 0), TO_US = PI, AT_EASE = { sees: true, low: true };

// Every one of a list as often as it says, in an order by chance, never one twice in a row
function bag(all, random) {
  let left = [], last = null;
  return () => {
    if (!left.length) left = Object.entries(all).flatMap(([id, [often]]) => Array(often).fill(id));
    const other = left.filter(id => id !== last), from = other.length ? other : left, id = from[Math.floor(random() * from.length)];
    left.splice(left.indexOf(id), 1);
    return last = id;
  };
}

export function createAntics(random = Math.random) {
  let me = null, half = 0.7, step = 0, life = null, doing = '';
  const between = (a, b) => mix(a, b, random()), side = () => random() < 0.5 ? 1 : -1;
  const within = (part, d) => part * half * d, middle = d => within((LEFT + RIGHT) / 2, d), wide = d => within(RIGHT - LEFT, d);
  const freely = () => wide(FAR) > 2.8 ? side() : 1;   // which way a trick goes: in a narrow picture never towards the menu
  const turn = yaw => max(-TURNS, min(TURNS, wrap(yaw - me.yaw) * 5));

  // Parts of everything: each gives the keys of one picture after another
  function* wait(s, keys = {}) { for (let t = 0; t < s; t += step) yield typeof keys === 'function' ? keys(t) : keys; }
  function* face(yaw, keys = {}) { for (let t = 0; t < 2.5 && abs(wrap(yaw - me.yaw)) > 0.08; t += step) yield { ...keys, turn: turn(yaw) }; }
  function* go(x, z, { run = false, near = 0.3 } = {}) {   // the weapon is down unless he runs
    for (let t = 0; t < LOST; t += step) {
      const dx = x - me.x, dz = z - me.z, far = hypot(dx, dz), yaw = yawTo(dx, dz), off = abs(wrap(yaw - me.yaw));
      if (far < near) return;
      yield { low: !run, turn: turn(yaw), run: run && off < 0.6, move: off > 1 ? HOME : { x: 0, y: run ? -JOG : -WALK * min(1, 0.45 + far) } };
    }
  }
  // Once, and then until it is over. meanwhile = the keys he holds in it
  function* once(keys, meanwhile = {}, most = 5) {
    yield { ...meanwhile, ...keys };
    for (let t = 0; t < most && (me.busy || t < 0.15); t += step) yield meanwhile;
  }
  // To a place from which he has `long` m of the picture before him, or behind him, way = where he looks: 1 to the right, -1 to the left
  function* place(way, long, behind = false) {
    const d = max(NEAR + 0.5, min(FAR, long / ((RIGHT - LEFT) * half)));
    yield* go(middle(d) - (behind ? -way : way) * min(long, wide(d)) / 2, -d);
    yield* face(ACROSS(way));
  }
  // Back from the edge after a trick
  function* inside() { const d = max(NEAR, min(FAR, -me.z)), x = me.x / d / half; if (x > RIGHT + 0.04 || x < LEFT - 0.04 || d !== -me.z) yield* go(within(between(LEFT + 0.15, RIGHT - 0.15), d), -d); }
  function* off() { const d = between(4.6, FAR); yield* go(max(within(1, d), within(LEFT, d) + 3.5) + OUT + 0.4, -d, { run: true, near: 0.5 }); }

  const CALM = {
    stroll: [4, function* () { for (let n = random() < 0.4 ? 2 : 1; n--;) { const d = between(NEAR, FAR); yield* go(within(between(LEFT, RIGHT), d), -d); yield* wait(between(0.4, 1.4), { low: true }); } }],
    player: [2, function* () { yield* face(yawTo(-me.x, -me.z) + 0.25 * side(), AT_EASE); yield* wait(between(1.6, 3), AT_EASE); }],
    weapon: [2, function* () { yield* face(TO_US + between(0.3, 0.9) * side()); yield { inspect: true }; for (let t = 0; t < 7 && (me.hands || t < 0.3); t += step) yield {}; }],
    guard: [1, function* () {   // the weapon up, he looks to one side and to the other and goes on sideways
      const way = me.x > middle(-me.z) ? -1 : 1, yaw = ACROSS(way);
      yield* face(yaw, { aim: true }); yield* wait(0.7, { aim: true });
      yield* wait(1.3, { aim: true, move: { x: 0, y: -0.8 } });
      for (const to of [yaw + 0.7, yaw - 0.7]) { yield* face(to, { aim: true }); yield* wait(0.5, { aim: true }); }
    }],
    kneel: [1, function* () { yield* face(ACROSS(side()) + 0.5 * side(), { crouch: true }); yield* wait(between(1.4, 2.2), { crouch: true }); }]
  };
  const TRICKS = {
    backflip: [2, function* () { yield* place(-freely(), 2, true); yield* wait(0.3); yield* once({ stunt: 'flip-back', move: BACK }); }],
    frontflip: [2, function* () { const way = freely(); yield* place(way, 3); yield* wait(0.2, { move: AHEAD }); yield* once({ stunt: 'flip-front', move: AHEAD }); }],
    sideflip: [2, function* () { const way = freely(); yield* place(way, 2.2); yield* face(TO_US); yield* once({ stunt: 'flip-side', move: { x: -way, y: 0 } }); }],
    roll: [1, function* () { const way = freely(); yield* place(way, 3); yield* wait(0.2, { move: AHEAD }); yield* once({ stunt: random() < 0.5 ? 'roll-front' : 'roll-knee', move: AHEAD }); yield* wait(0.8, { aim: true }); }],
    backroll: [1, function* () { yield* place(-freely(), 2.4, true); yield* once({ stunt: 'roll-back', move: BACK }); yield* wait(0.9, { aim: true }); }],
    kicks: [2, function* () {
      yield* place(freely(), 2.4); if (random() < 0.5) yield* face(me.yaw + 0.6 * side());
      const all = [['kick-high', 'kick-spin'], ['kick-low', 'kick-high'], ['kick-side', 'kick-axe'], ['kick-sweep', 'kick-spin'], ['kick-knee', 'kick-front', 'kick-spin']];
      for (const strike of all[Math.floor(random() * all.length)]) yield* once({ strike });
    }],
    jump: [1, function* () { yield* place(side(), 1.6); yield* once({ jump: true }); yield* once({ strike: 'kick-spin' }); }],
    slide: [1, function* () { yield* off(); yield* go(max(within(1, FAR) + OUT + 1, within(LEFT, FAR) + 7), -FAR, { run: true }); yield* face(ACROSS(-1)); yield* wait(0.45, { run: true, move: AHEAD }); yield* once({ duck: true, run: true, move: AHEAD }, {}, 2); yield* wait(0.4); }],
    // Out of the picture and back in the air
    dash: [2, function* () { yield* off(); yield* enter(); }],
    // Towards the player from afar
    at: [1, function* () { const d = FAR + 2.2; yield* go(middle(d), -d); yield* face(TO_US, AT_EASE); yield* wait(0.5, AT_EASE); yield* wait(0.4, { move: AHEAD }); yield* once({ stunt: 'flip-front', move: AHEAD }); yield* wait(1, AT_EASE); }],
    // Nobody is perfect
    fail: [1, function* () { yield* place(-freely(), 2.4, true); yield* once({ stunt: 'flip-back', move: BACK, clumsy: true }, {}, 3); yield* wait(1.3); if (me.down) yield { lie: true }; yield* wait(1.6); yield* face(TO_US, AT_EASE); yield* wait(1, AT_EASE); }]
  };
  function* enter() {
    const d = max(4.6, min(FAR, -me.z)), flips = random() < 0.6;
    yield* face(ACROSS(-1));
    for (let t = 0; t < 3 && me.x > max(within(1, d) + 0.5, within(LEFT, d) + 4); t += step) yield { run: true, move: JOGS, turn: turn(ACROSS(-1)) };
    yield* once({ stunt: flips ? 'flip-front' : 'roll-front', move: AHEAD }, { move: HOME });
    yield* wait(0.3); yield* face(TO_US, AT_EASE); yield* wait(1.4, AT_EASE);
  }
  function* living() {
    const calm = bag(CALM, random), trick = bag(TRICKS, random);
    doing = 'enter'; yield* enter();
    for (;;) {
      for (let n = random() < 0.35 ? 2 : 1; n--;) { doing = calm(); yield* CALM[doing][1](); }
      doing = trick(); yield* TRICKS[doing][1]();
      doing = ''; yield* inside(); yield* wait(between(0.4, 1), { low: true });
    }
  }
  const antics = {
    get doing() { return doing; }, tricks: Object.keys(TRICKS), calms: Object.keys(CALM),
    start: half => ({ x: max(half * 4.8, 3.5) + OUT, z: -4.8, yaw: ACROSS(-1) }),
    again() { life = living(); },
    next(dt, now, wide) { step = dt; me = now; half = wide; return life.next().value; }
  };
  antics.again();
  return antics;
}
