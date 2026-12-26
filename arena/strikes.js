// What strikes from near do to somebody. Only data, runs in Node. When they hit and how the body does them is in 3d/strikes.js of the engine
// harm out of 100, reach = { far: m between the middles of both, high: m over the ground, wide: rad to each side, many: everybody there }, throws m/s, stun s without control over the steps, push = how the body gives way, like `push` of a weapon, fells = the same when it was the last blow: a dead body is heavy, floors = it knocks somebody off the feet, they get up alone (3d/falls.js of the engine), crushes = the head under it is gone and so is its owner, all but a boss, who takes `harm`
export const STRIKES = {
  'kick-front': { name: 'Front kick', harm: 15, reach: { far: 1.45, high: 1.05, wide: 0.6 }, throws: 6.8, stun: 0.5, push: 1.5, fells: 3.5 },
  'kick-low': { name: 'Low kick', harm: 12, reach: { far: 1.3, high: 0.55, wide: 0.9, many: true }, throws: 1.8, stun: 0.4, push: 1.3, fells: 2.3 },
  'kick-high': { name: 'High kick', harm: 40, reach: { far: 1.3, high: 1.55, wide: 0.9, many: true }, throws: 2.8, stun: 0.5, push: 1.6, fells: 3 },
  'kick-spin': { name: 'Back kick', harm: 35, reach: { far: 1.6, high: 1.1, wide: 0.6 }, throws: 9, stun: 0.65, push: 2.2, fells: 4.6 },
  'kick-side': { name: 'Side kick', harm: 22, reach: { far: 1.7, high: 1.1, wide: 0.55 }, throws: 7.8, stun: 0.55, push: 1.8, fells: 4 },
  'kick-knee': { name: 'Knee', harm: 24, reach: { far: 1.05, high: 0.95, wide: 0.8 }, throws: 3, stun: 0.55, push: 1.7, fells: 2.8 },
  'kick-axe': { name: 'Axe kick', harm: 45, reach: { far: 1.25, high: 1.5, wide: 0.5 }, throws: 1.2, stun: 0.75, push: 1.8, fells: 2.6 },
  'kick-sweep': { name: 'Leg sweep', harm: 8, reach: { far: 1.4, high: 0.3, wide: 0.9, many: true }, throws: 1.6, stun: 0.4, push: 1, fells: 2.3, floors: true },
  'kick-drop': { name: 'Dropkick', harm: 45, reach: { far: 1.75, high: 0.95, wide: 0.6 }, throws: 6.5, stun: 0.6, push: 2, fells: 5, floors: true },
  'kick-stomp': { name: 'Head stomp', harm: 90, reach: { far: 2, high: 0.62, wide: 0.7, low: true }, throws: 0, stun: 0.5, push: 1.6, fells: 1.2, crushes: true },   // only for zombies on the ground
  'shove-palm': { name: 'Push', harm: 5, reach: { far: 1.35, high: 1.3, wide: 0.6 }, throws: 6, stun: 0.5, push: 1.1, fells: 3.2 },
  'shove-elbow': { name: 'Elbow', harm: 20, reach: { far: 1.1, high: 1.4, wide: 0.8 }, throws: 4.2, stun: 0.55, push: 1.5, fells: 3 },
  'shove-bar': { name: 'Gun push', harm: 10, reach: { far: 1.35, high: 1.3, wide: 0.7 }, throws: 7, stun: 0.55, push: 1.4, fells: 3.8 },
  'shove-whip': { name: 'Pistol whip', harm: 20, reach: { far: 1.2, high: 1.5, wide: 0.85 }, throws: 4.2, stun: 0.55, push: 1.5, fells: 3 },
  'shove-jab': { name: 'Pistol jab', harm: 12, reach: { far: 1.35, high: 1.3, wide: 0.6 }, throws: 5.5, stun: 0.5, push: 1.3, fells: 3.2 }
};
// What it does to a person, `how` = one of STRIKES: thrown back, or off the feet
export function toss(person, { x, z }, { throws, stun, floors }) {
  if (floors) person.knock(x * throws, z * throws, [0, 0, 0].map(() => Math.random() * 2 - 1));
  else person.shove(x * throws, z * throws, stun);
}
// Hands in a crowd: a push there reaches further and to the sides, most = how many it moves at once, the others get no more than the open palm.
// lasts = times longer they stumble than a person does, off = share of a throw even the heaviest one takes when it is torn off the player whom it holds, and m/s it is at least
export const CROWD = { far: 1.6, wide: 1.05, most: 3, lasts: 1.6, off: [0.6, 6] };
// Whom a push hits in a crowd, whom(reach) = as whomStrikes() of the engine gives them, grip = who holds the player: it is always the first one, wherever the player looks. Gives [{ hit, id }]
export function pushed(id, whom, grip = null, from = null) {
  const { reach } = STRIKES[id], first = grip ? [torn(grip, from)] : whom(reach), all = [...first];
  if (id.startsWith('shove')) for (const hit of whom({ ...reach, far: Math.max(reach.far, CROWD.far), wide: CROWD.wide, many: true })) if (all.length < CROWD.most && !all.some(o => o.one === hit.one)) all.push(hit);
  return all.map((hit, i) => ({ hit, id: i ? 'shove-palm' : id }));
}
function torn(one, from) {
  const { x, z } = one.position, d = Math.hypot(x - from.x, z - from.z) || 1, way = { x: (x - from.x) / d, y: 0.08, z: (z - from.z) / d }, { chest } = one.parts;
  return { one, part: 'chest', at: [chest.x - way.x * 0.12, chest.y + 0.15, chest.z - way.z * 0.12], way, far: d };
}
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

// Kicks for a height, and how often each comes. Never the same one twice while there is another
const KICKS = { high: [['kick-high', 0.65], ['kick-axe', 0.35]], middle: [['kick-front', 0.55], ['kick-side', 0.45]], near: [['kick-knee', 0.75], ['kick-front', 0.25]], low: [['kick-low', 0.7], ['kick-sweep', 0.3]], fly: [['kick-front', 0.55], ['kick-side', 0.45]] };
const SPRINT = 4.4, DROP = 0.2, KNEE = 0.9;   // m/s: a kick in a jump that goes so fast may be a dropkick, how often it is, m: nearer a knee is the best
const DOWN = -0.45, UPRIGHT = 0.9;   // rad from which the player looks at the ground, m over it the head of somebody who stands is at least
// How the body gets to a head `far` m away in the time until the foot lands: it stops where the leg reaches it best. m, m/s, and the share of that time in which it really goes so fast, see person.js
export const STAND = 0.5;
const QUICK = [-0.8, 5.6], RUNS = 0.75;
export const stepTo = (far, lands) => Math.max(QUICK[0], Math.min(QUICK[1], (far - STAND) / (lands * RUNS)));
function draw(all, last, random) {
  const some = all.filter(([id]) => id !== last), list = some.length ? some : all;
  let left = random() * list.reduce((sum, [, k]) => sum + k, 0);
  return (list.find(([, k]) => (left -= k) < 0) ?? list[0])[0];
}
// Which kick: where the player looks says how high, what comes there is chance. In a jump out of a sprint it is now and then a dropkick, never twice in a row, mostly a front one or one to the side. Otherwise on the run and in the air it is the one that pushes, and one right after another (`again`) turns around.
// others = as in whomStrikes() of the engine, last = the kick before, low = true: there is a head on the ground within reach. It is stamped on when the player looks down or nobody else stands there
export function kickOf(person, others, { again = false, last = '', low = false, random = Math.random } = {}) {
  const { position: p, pitch, height, speed, airborne } = person, { one: near, far } = ahead(person, others) ?? {};
  if (low && !airborne && (pitch < DOWN || !ahead(person, others.filter(one => one.parts.head.y - p.y > UPRIGHT)))) return 'kick-stomp';
  if (airborne && speed > SPRINT) return last !== 'kick-drop' && random() < DROP ? 'kick-drop' : draw(KICKS.fly, last, random);
  if (airborne || speed > 3.6) return 'kick-front';
  if (again) return 'kick-spin';
  const of = height => draw(KICKS[height], last, random);
  if (!near || far > 2.4) return of(pitch > 0.12 ? 'high' : pitch < -0.35 ? 'low' : 'middle');
  const y = p.y + height + Math.tan(pitch) * far, { head, pelvis } = near.parts, middle = far < KNEE ? 'near' : 'middle';
  if (y > head.y - 0.1) return of(head.y - p.y > 1.2 ? 'high' : middle);   // over somebody who crouches it would go past
  return of(y < pelvis.y - 0.12 ? 'low' : middle);
}
