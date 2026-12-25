// What strikes from near do to somebody. Only data, runs in Node. When they hit and how the body does them is in 3d/strikes.js of the engine
// harm out of 100, reach = { far: m between the middles of both, high: m over the ground, wide: rad to each side, many: everybody there }, throws m/s, stun s without control over the steps, push = how the body gives way, like `push` of a weapon, fells = the same when it was the last blow: a dead body is heavy
export const STRIKES = {
  'kick-front': { name: 'Front kick', harm: 15, reach: { far: 1.45, high: 1.05, wide: 0.6 }, throws: 6.8, stun: 0.5, push: 1.5, fells: 3.5 },
  'kick-low': { name: 'Low kick', harm: 12, reach: { far: 1.3, high: 0.55, wide: 0.9, many: true }, throws: 1.8, stun: 0.4, push: 1.3, fells: 2.3 },
  'kick-high': { name: 'High kick', harm: 40, reach: { far: 1.3, high: 1.55, wide: 0.9, many: true }, throws: 2.8, stun: 0.5, push: 1.6, fells: 3 },
  'kick-spin': { name: 'Back kick', harm: 35, reach: { far: 1.6, high: 1.1, wide: 0.6 }, throws: 9, stun: 0.65, push: 2.2, fells: 4.6 },
  'shove-palm': { name: 'Push', harm: 5, reach: { far: 1.35, high: 1.3, wide: 0.6 }, throws: 6, stun: 0.5, push: 1.1, fells: 3.2 },
  'shove-elbow': { name: 'Elbow', harm: 20, reach: { far: 1.1, high: 1.4, wide: 0.8 }, throws: 4.2, stun: 0.55, push: 1.5, fells: 3 },
  'shove-bar': { name: 'Gun push', harm: 10, reach: { far: 1.35, high: 1.3, wide: 0.7 }, throws: 7, stun: 0.55, push: 1.4, fells: 3.8 },
  'shove-whip': { name: 'Pistol whip', harm: 20, reach: { far: 1.2, high: 1.5, wide: 0.85 }, throws: 4.2, stun: 0.55, push: 1.5, fells: 3 },
  'shove-jab': { name: 'Pistol jab', harm: 12, reach: { far: 1.35, high: 1.3, wide: 0.6 }, throws: 5.5, stun: 0.5, push: 1.3, fells: 3.2 }
};
const CHEST = 0.95;   // m between the middles of both, nearer there is no room to stretch an arm

// The nearest one in front, null = nobody
function ahead({ position: p, yaw }, others, least = 2.4) {
  let near = null;
  for (const one of others) {
    const dx = one.position.x - p.x, dz = one.position.z - p.z, d = Math.hypot(dx, dz);
    if (!one.limp && d < least && -(dx * Math.sin(yaw) + dz * Math.cos(yaw)) > d * 0.7) { near = one; least = d; }
  }
  return near && { one: near, far: least };
}
// Pushes that fit somebody `far` m away, the hands take turns in them
const RIGHT = ['shove-whip', 'shove-jab'];
export function shovesAt(far, long = false) {
  if (long) return far < CHEST ? ['shove-elbow', 'shove-bar'] : ['shove-bar'];
  return far < CHEST ? ['shove-elbow', 'shove-whip'] : far < STRIKES['shove-whip'].reach.far || far === Infinity ? ['shove-palm', 'shove-jab', 'shove-whip'] : ['shove-palm', 'shove-jab'];
}
// Which push, by chance and never the same one twice while there is another: the elbow only for somebody right at the chest, a long weapon pushes with both hands.
// last = the one before, again = this one comes right after it, so the other hand does it
export function shoveOf(person, others, { long = false, again = false, last = '', random = Math.random } = {}) {
  const all = shovesAt(ahead(person, others)?.far ?? Infinity, long), other = all.filter(id => id !== last), hand = again ? other.filter(id => RIGHT.includes(id) !== RIGHT.includes(last)) : [], from = hand.length ? hand : other.length ? other : all;
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))];
}

// Which kick: where the player looks says how high, on the run and in the air it is the one that pushes, and one right after another (`again`) turns around.
// others = as in whomStrikes() of the engine
export function kickOf(person, others, again = false) {
  const { position: p, pitch, height, speed, airborne } = person;
  if (airborne || speed > 3.6) return 'kick-front';
  if (again) return 'kick-spin';
  const { one: near, far: least } = ahead(person, others) ?? {};
  if (!near) return pitch > 0.12 ? 'kick-high' : pitch < -0.35 ? 'kick-low' : 'kick-front';
  const y = p.y + height + Math.tan(pitch) * least, { head, pelvis } = near.parts;
  if (y > head.y - 0.1) return head.y - p.y > 1.2 ? 'kick-high' : 'kick-front';   // over somebody who crouches it would go past
  return y < pelvis.y - 0.12 ? 'kick-low' : 'kick-front';
}
