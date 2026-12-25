// Pushing somebody away with the arms: the open left palm, the left elbow when he is right at the chest, a long weapon across the body in both hands, or the right hand strikes with the pistol while the left one guards the chest.
//   const shove = createShove(stage, () => gun, () => others, () => kind);   the last one = the long weapon of weapons.js or null: others see its muzzle go up when the elbow strikes, and its `slim` = m it is further from the other one than usual when it lies across the body. others = puppets or `one` of figures it may hit: their arms are swept aside, and the hands of somebody seen from the outside go to the body that is there, no further and no shorter
//   every frame, before the weapon: shove.update(now)   now = person.striking of the engine, other strikes than these are left alone. shove.on until the weapon can be used again
//   shove.stop() lets it be at once
// No two look the same: a number, `seed`, says how high, how tilted and how spread the fingers are, see LOOSE and varyOf()
// Only what the hands do. When it lands is in SHOVES of the engine, the times below are made for that, and what it does to the other one is in arena/strikes.js
import { Box3, Object3D, Quaternion, Ray, Vector3 } from 'three';
import { palm as PALM, fist as FIST, guard as GUARD } from '../weapons/glock-19/grips.js';

const { min, max } = Math, RAD = Math.PI / 180, soft = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };

// A smooth way through [[t, x, y, ...], ...] that never goes past its points
export function way(points) {
  const n = points[0].length - 1, last = points.length - 1, d = points.map((_, i) => i < last ? points[i + 1][0] - points[i][0] : 1);
  const slope = points.map((p, i) => Array.from({ length: n }, (_, j) => {
    if (!i || i === last) return 0;
    const l = (p[j + 1] - points[i - 1][j + 1]) / d[i - 1], r = (points[i + 1][j + 1] - p[j + 1]) / d[i];
    return l * r <= 0 ? 0 : 2 * l * r / (l + r);
  }));
  return t => {
    t = max(points[0][0], min(points[last][0], t));
    let i = 0;
    while (i < last - 1 && points[i + 1][0] < t) i++;
    const h = d[i], k = (t - points[i][0]) / h, k2 = k * k, k3 = k2 * k;
    return Array.from({ length: n }, (_, j) => points[i][j + 1] * (2 * k3 - 3 * k2 + 1) + points[i + 1][j + 1] * (3 * k2 - 2 * k3) + h * (slope[i][j] * (k3 - 2 * k2 + k) + slope[i + 1][j] * (k3 - k2)));
  };
}

// hand = the left wrist from the eyes: [s, right, up, back in metres, then turned up, left and rolled in degrees], seen = the same as others see it, whose arms start at real shoulders,
// thing = the weapon on top of its usual place: [s, right, up, back, then up, left, roll in radians], grip = the shape of the hand, back = s when it goes back to the weapon,
// low = how much lower others see the weapon, m: right before the eyes of the player it has to be higher than the chest it pushes,
// short = how much nearer to the body others see it when it hits, m: their arms start at real shoulders,
// raise, aside, tuck = rad others see the muzzle go up and to the right and m the weapon comes back to the shoulder, [pistol, long weapon]: it would go through who is so near,
// strikes = true: the weapon goes to the other one, not the left hand,
// wrist = how far it bends, degrees, elbow = where it points, for those who are seen
export const MOVES = {
  'shove-palm': {
    grip: PALM, back: 0.36, wrist: [75, 30], elbow: [-0.7, -0.8, 0.1],
    hand: way([[0, -0.13, -0.17, -0.27, 40, -10, 20], [0.08, -0.15, -0.15, -0.23, 62, -14, 16], [0.17, -0.035, -0.075, -0.53, 78, -6, 8], [0.23, -0.025, -0.065, -0.55, 82, -4, 6], [0.36, -0.09, -0.12, -0.38, 55, -8, 14], [0.6, -0.12, -0.17, -0.3, 40, -10, 20]]),
    seen: way([[0, -0.15, -0.3, -0.26, 40, -10, 20], [0.08, -0.17, -0.27, -0.17, 62, -14, 16], [0.17, -0.05, -0.2, -0.46, 66, -6, 8], [0.23, -0.04, -0.19, -0.47, 68, -4, 6], [0.36, -0.1, -0.25, -0.4, 55, -8, 14], [0.6, -0.14, -0.3, -0.3, 40, -10, 20]]),
    thing: way([[0, 0, 0, 0, 0, 0, 0], [0.08, 0.03, -0.02, 0.06, 0.12, 0.06, -0.08], [0.17, 0.05, -0.035, 0.12, 0.3, 0.12, -0.22], [0.3, 0.045, -0.03, 0.1, 0.26, 0.1, -0.18], [0.52, 0, 0, 0, 0, 0, 0]])
  },
  'shove-elbow': {
    raise: [0.6, 0.55], aside: [0.25, 0.5], tuck: [0.09, 0.04],
    grip: FIST, back: 0.33, wrist: [30, 24], elbow: [-0.7, 0.15, -1],
    hand: way([[0, -0.15, -0.14, -0.28, 10, -30, 10], [0.07, -0.1, -0.07, -0.25, 5, -75, 10], [0.16, 0.115, -0.035, -0.23, -6, -152, -10], [0.21, 0.13, -0.035, -0.22, -6, -162, -12], [0.35, 0, -0.1, -0.26, 0, -90, 4], [0.58, -0.13, -0.16, -0.3, 10, -30, 10]]),
    seen: way([[0, -0.18, -0.28, -0.28, 10, -30, 10], [0.07, -0.17, -0.22, -0.2, 5, -70, 10], [0.16, 0.04, -0.21, -0.16, -4, -130, -6], [0.21, 0.07, -0.21, -0.14, -4, -140, -8], [0.35, -0.06, -0.25, -0.22, 0, -80, 4], [0.58, -0.15, -0.3, -0.3, 10, -30, 10]]),
    thing: way([[0, 0, 0, 0, 0, 0, 0], [0.07, 0.03, -0.03, 0.05, 0.1, -0.08, -0.06], [0.16, 0.06, -0.06, 0.13, 0.28, -0.2, -0.2], [0.3, 0.05, -0.05, 0.1, 0.22, -0.14, -0.15], [0.5, 0, 0, 0, 0, 0, 0]])
  },
  'shove-bar': {
    low: 0.14, short: 0.17,
    thing: way([[0, 0, 0, 0, 0, 0, 0], [0.09, -0.02, 0.02, 0.15, 0.25, 0.75, 0.15], [0.18, -0.06, 0.05, -0.12, 0.32, 1.05, 0.2], [0.24, -0.06, 0.05, -0.14, 0.32, 1.05, 0.2], [0.4, -0.02, 0.01, 0.02, 0.12, 0.4, 0.06], [0.6, 0, 0, 0, 0, 0, 0]])
  },
  'shove-whip': {
    strikes: true,
    grip: GUARD, back: 0.38, wrist: [50, 30], elbow: [-0.7, -0.8, 0.1],
    hand: way([[0, -0.14, -0.17, -0.28, 40, -30, 20], [0.1, -0.12, -0.13, -0.3, 55, -35, 10], [0.2, -0.17, -0.2, -0.22, 50, -35, 10], [0.4, -0.14, -0.18, -0.28, 40, -25, 20], [0.6, -0.12, -0.17, -0.3, 40, -10, 20]]),
    seen: way([[0, -0.15, -0.3, -0.26, 40, -30, 20], [0.1, -0.13, -0.25, -0.3, 55, -35, 10], [0.2, -0.17, -0.27, -0.22, 50, -40, 10], [0.4, -0.15, -0.3, -0.27, 40, -25, 20], [0.6, -0.14, -0.3, -0.3, 40, -10, 20]]),
    thing: way([[0, 0, 0, 0, 0, 0, 0], [0.075, 0.13, 0.07, 0.05, 0.35, -0.5, -0.4], [0.165, -0.12, 0.08, -0.2, 0.08, 0.85, 0.75], [0.215, -0.26, 0.03, -0.12, -0.05, 1.25, 0.85], [0.38, -0.08, -0.01, 0, 0.05, 0.4, 0.3], [0.56, 0, 0, 0, 0, 0, 0]])
  },
  'shove-jab': {
    low: 0.14, strikes: true,
    grip: GUARD, back: 0.34, wrist: [50, 30], elbow: [-0.7, -0.8, 0.1],
    hand: way([[0, -0.14, -0.17, -0.28, 40, -30, 20], [0.08, -0.12, -0.13, -0.32, 55, -30, 10], [0.18, -0.15, -0.16, -0.22, 55, -40, 10], [0.36, -0.14, -0.18, -0.28, 40, -25, 20], [0.6, -0.12, -0.17, -0.3, 40, -10, 20]]),
    seen: way([[0, -0.15, -0.3, -0.26, 40, -30, 20], [0.08, -0.13, -0.25, -0.32, 55, -30, 10], [0.18, -0.16, -0.27, -0.2, 55, -40, 10], [0.36, -0.15, -0.3, -0.27, 40, -25, 20], [0.6, -0.14, -0.3, -0.3, 40, -10, 20]]),
    thing: way([[0, 0, 0, 0, 0, 0, 0], [0.08, 0.05, -0.02, 0.13, 0.12, 0.05, -0.15], [0.17, -0.07, 0.06, -0.24, 0.04, 0.1, 0.8], [0.22, -0.075, 0.06, -0.26, 0.02, 0.1, 0.9], [0.35, -0.02, 0.01, 0.02, 0.05, 0.05, 0.3], [0.5, 0, 0, 0, 0, 0, 0]])
  }
};

// How far each of the numbers above may go aside when it hits, in their units. A hand has one more, how far the whole of it leans to the left as the player sees it: of a hand that points up nothing else tells. Before the blow it goes aside in another way, so it also comes from elsewhere
const LOOSE = {
  'shove-palm': { hand: [0.045, 0.055, 0.02, 7, 8, 10, 26], thing: [0.015, 0.02, 0.02, 0.08, 0.08, 0.16] },
  'shove-elbow': { hand: [0.02, 0.035, 0.02, 9, 10, 14, 8], thing: [0.015, 0.02, 0.02, 0.09, 0.1, 0.16] },
  'shove-bar': { thing: [0.025, 0.035, 0.025, 0.12, 0.16, 0.22] },
  'shove-whip': { hand: [0.02, 0.025, 0.03, 12, 12, 16, 12], thing: [0.025, 0.045, 0.025, 0.14, 0.18, 0.42] },
  'shove-jab': { hand: [0.02, 0.025, 0.03, 12, 12, 16, 12], thing: [0.03, 0.04, 0.02, 0.08, 0.1, 0.45] }
};
// The same numbers from the same seed, in every browser
const chance = seed => { let a = Math.floor(Math.abs(seed % 1) * 4294967296); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const FINGERS = ['index', 'middle', 'ring', 'little'];

// What a strike of the hands (`how` of the engine) gets on top of its kind: `vary` for the body, `view` for the head of the player, `seed` for the hands
export function varyOf({ view }, seed) {
  const random = chance(seed), off = () => random() * 2 - 1;
  return { seed, vary: [off(), off(), off()], view: view.map(v => v * (1 + 0.35 * off())) };
}
// One way of a move, made from its seed: { hand(t), thing(t), grip }. Nothing is changed where the weapon starts and ends
export function styleOf(id, seed) {
  const how = MOVES[id], loose = LOOSE[id], random = chance(seed + 0.5), off = k => (random() * 2 - 1) * k;
  // Never in the middle: at least a third of the way to one side, so that one time can be told from another
  const aside = k => { const x = off(k * 2 / 3); return x + Math.sign(x) * k / 3; };
  const change = ks => { const wind = ks.map(k => off(k)), hit = ks.map(aside); return t => { const k = soft((t - 0.06) / 0.09), end = 1 - soft((t - 0.24) / 0.26), s = soft(t / 0.06) * end; return ks.map((_, i) => (wind[i] + (hit[i] - wind[i]) * k) * s); }; };
  const by = change(loose.thing), hand = loose.hand && change(loose.hand), add = (list, more) => more.map((x, i) => x + (list[i] ?? 0));
  const style = { ...how, thing: t => add(how.thing(t), by(t)) };
  if (hand) {
    style.hand = t => add(how.hand(t), hand(t)); style.seen = t => add(how.seen(t), hand(t));
    // The fingers: from close together to wide apart, stretched or a little bent, each by itself
    const apart = how.grip === FIST ? 1 : 1 + aside(0.85), bent = how.grip === FIST ? off(5) : 6 + off(9), fingers = {}, { thumb } = how.grip.fingers;
    for (const f of FINGERS) { const [a, b, c, side, roll] = how.grip.fingers[f], own = off(5); fingers[f] = [a + bent * 0.6 + own, b + bent + own, c + bent * 0.7 + own * 0.6, side * apart + (how.grip === FIST ? 0 : off(2)), roll]; }
    fingers.thumb = how.grip === FIST ? thumb : [thumb[0] + off(8), thumb[1] + off(8), thumb[2] + off(10), thumb[3] + aside(14), thumb[4]];
    style.grip = { ...how.grip, fingers };
  }
  return style;
}

// How it meets the other one, all of it seen only from the outside: part = where it goes, high = m of that place over the joint of the part, thick = m from there to its front, at = [right, up] from the eyes where it hits without anybody there, reach, least, most = m from the eyes it comes to by itself, and how much the body and then the hand can do about it,
// sweep = [to his left, up] rad his arms are swept aside
const MEETS = {
  'shove-palm': { part: 'chest', high: 0.2, thick: 0.13, at: [-0.04, -0.2], reach: 0.79, sweep: [0.5, 0.2] },
  'shove-elbow': { part: 'chest', high: 0.24, thick: 0.13, at: [0, -0.2], reach: 0.52, sweep: [0.55, 0.15] },
  'shove-bar': { part: 'chest', high: 0.18, thick: 0.14, at: [0, -0.2], reach: 0.72, sweep: [0.2, 0.62] },
  'shove-whip': { part: 'head', high: 0.1, thick: 0.1, at: [-0.05, -0.05], reach: 0.84, sweep: [-0.5, -0.1] },
  'shove-jab': { part: 'chest', high: 0.2, thick: 0.13, at: [0.05, -0.12], reach: 0.98, sweep: [-0.45, 0.15] }
};
const NEAR = 1.9, ASIDE = 0.72, LESS = 0.16, SIDE = 0.12, UP = 0.12, DOWN = 0.34, BACK = 0.24, MORE = 0.32, OUT = 0.04, WALL = 0.36, LEVEL = 0.6;   // m and the cosine of the angle to who is meant, m the body does by itself, see moves/shove.js of the engine, m the hand goes to the side, up, down and back for him, m the body does more by itself, m the hand goes further, m it stays back before a wall, how much of the look up or down a blow forgets

export function createShove(stage, gunOf, others = () => [], long = () => null) {
  const { person } = stage, node = new Object3D(), leans = new Quaternion(), AHEAD = new Vector3(0, 0, 1), to = new Vector3(), meets = { x: 0, y: 0, z: 0, wall: 0 }, grip = new Vector3(), moved = new Vector3(), ACROSS = new Vector3(1, 0, 0), ray = new Ray(), box = new Box3(), hit = new Vector3();
  node.rotation.order = 'YXZ';
  person.hand.add(node);
  let now = 0, how = null, gun = null, held = false, was = null;   // now = the number of the strike, how = the way it is done this time
  function free() {
    if (was) { Object.assign(gun.hands.arms.left, was); was = null; }
    if (held && gun.hands.gripOf('left')?.startsWith('shove')) gun.hands.hold('left', 'support', { time: 0.22, free: true });
    held = false;
  }
  // Who is in front, the nearest one
  function whom() {
    const { position: p, yaw } = person;
    let near = null, least = NEAR;
    for (const one of others()) {
      const dx = one.position.x - p.x, dz = one.position.z - p.z, d = Math.hypot(dx, dz);
      if (!one.limp && d < least && Math.abs(one.position.y - p.y) < 1 && -(dx * Math.sin(yaw) + dz * Math.cos(yaw)) > d * ASIDE) { near = one; least = d; }
    }
    return near;
  }
  // m to a wall in front of the chest
  function roomOf() {
    const { position: p, yaw, height } = person;
    let d = 2;
    ray.origin.set(p.x, p.y + height * 0.8, p.z); ray.direction.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    for (const b of person.walls) if (ray.intersectBox(box.copy(b), hit)) d = min(d, hit.distanceTo(ray.origin));
    return d;
  }
  function meet(blow) {
    const { t, kind } = blow, { part, high, thick, at, reach, sweep } = MEETS[kind.id], one = blow.landed ? null : whom();
    if (one && t > 0.05) one.brushed = { yaw: sweep[0], pitch: sweep[1] };
    if (!bodied()) return;
    blow.room = roomOf();
    if (!blow.landed) meets.wall = 0;
    if (one?.parts[part]) {
      const { x, y, z } = one.parts[part], left = max(0, kind.lands - t) * (kind.go ?? 1) * 0.75;   // m the body still goes until then
      person.hand.updateWorldMatrix(true, false);
      person.hand.worldToLocal(to.set(x, y + high, z)).applyAxisAngle(ACROSS, person.pitch * LEVEL);
      blow.far = -to.z - thick - left + (kind.id === 'shove-bar' ? (long()?.slim ?? 0) / 2 : 0);
      meets.x = max(-SIDE, min(SIDE, to.x - at[0])); meets.y = max(-DOWN, min(UP, to.y - at[1])); meets.z = min(BACK, max(0, reach - LESS - blow.far)) - max(0, min(OUT, blow.far - reach - MORE));
    } else if (!blow.landed) { meets.x = meets.y = meets.z = 0; blow.far = undefined; }
    // A wall is hit as if somebody stood there
    if (!blow.landed && blow.room < min(1.3, blow.far ?? 9)) { blow.far = blow.room; meets.z = 0; meets.wall = max(0, min(WALL, reach - LESS - blow.far)); }
  }
  const bodied = () => !!stage.outside || person.embodied;   // the hands belong to a body: somebody who is seen, or true first person
  const shove = {
    get on() { return !!now; },
    stop() { if (!now) return; free(); person.shift(null); now = 0; },
    update(blow) {
      if (!MOVES[blow?.kind.id]) { shove.stop(); return; }
      const { t } = blow;
      meet(blow);
      if (now !== blow.n) {
        shove.stop();
        now = blow.n; gun = gunOf(); how = styleOf(blow.kind.id, blow.kind.seed ?? 0);
        if (bodied()) { person.hand.updateWorldMatrix(true, false); person.hand.worldToLocal(gun.hands.arms.right.bones.hand.getWorldPosition(grip)); }
        if (how.hand) {
          const { hands } = gun, arm = hands.arms.left;
          hands.add(how.grip); gun.instead.shove = node;
          was = { wrist: arm.wrist };
          arm.wrist = how.wrist;
          if (bodied()) { was.elbow = arm.elbow; arm.elbow = arm.elbow.clone().set(...how.elbow); }
          place(t);
          hands.hold('left', how.grip.id, { time: 0.09, free: true });
          held = true;
        }
      }
      if (held) { place(t); if (t >= how.back) free(); }
      // tight = less of it with a long weapon right at a wall, which has turned it aside already
      const k = near(t), right = how.hand && !how.strikes ? 0 : k, tight = bodied() && long() ? 0.35 + 0.65 * soft((blow.room - 0.4) / 0.25) : 1, [x, y, z, up, left, roll] = how.thing(t).map(v => v * tight), raised = how.raise && bodied() ? soft(t / 0.08) * (1 - soft((t - 0.28) / 0.24)) * soft((blow.room - 0.4) / 0.18) : 0, size = long() ? 1 : 0, low = bodied() ? how.low ?? 0 : 0;
      const sinks = -person.pitch * LEVEL * level(t), yaw = left - (how.aside?.[size] ?? 0) * raised;
      moved.set(x + meets.x * right + 0.04 * size * raised, y - low * max(Math.abs(left), Math.abs(roll)) + meets.y * right, z + meets.z * right + meets.wall * (how.short ? 0.6 * stays(t) : right) + (how.short ? how.short - (long()?.slim ?? 0) / 2 : 0) * k + (how.tuck?.[size] ?? 0) * raised);
      if (sinks) moved.add(grip).applyAxisAngle(ACROSS, sinks).sub(grip);
      person.shift({ at: moved.toArray(), turn: [up + (how.raise?.[size] ?? 0) * raised + sinks * Math.cos(yaw), yaw, roll + sinks * Math.sin(yaw)], time: 0.045 });
    }
  };
  // How much of the way to the other one there is: all of it when it hits, nothing at both ends
  const near = t => bodied() ? soft((t - 0.04) / 0.11) * (1 - soft((t - 0.24) / 0.16)) : 0;
  // The same for a wall, which is still there when the hand comes back
  const stays = t => bodied() ? soft((t - 0.04) / 0.11) * (1 - soft((t - 0.4) / 0.14)) : 0;
  // Those who are seen strike straight ahead, wherever they look: how much of that there is
  const level = t => bodied() ? soft(t / 0.1) * (1 - soft((t - 0.28) / 0.24)) : 0;
  // From the eyes, as the weapon in the hand
  function place(t) {
    const [x, y, z, up, left, roll, lean] = (bodied() ? how.seen : how.hand)(t), k = how.strikes ? 0 : near(t);
    node.position.set(x + meets.x * k, y + meets.y * k, z + meets.z * k + meets.wall * stays(t)); node.rotation.set(up * RAD, left * RAD, roll * RAD);
    node.quaternion.premultiply(leans.setFromAxisAngle(AHEAD, lean * RAD));
    const sinks = -person.pitch * LEVEL * level(t);
    if (sinks) { node.position.applyAxisAngle(ACROSS, sinks); node.quaternion.premultiply(leans.setFromAxisAngle(ACROSS, sinks)); }
  }
  return shove;
}
