// What comes and when, as numbers. Only data and arithmetic, runs in Node
import { FIGHTERS } from '../range/fighters.js';
import { STRIKES } from './strikes.js';

const { min, max, round, floor } = Math;

// speed m/s, health, harm of one strike, scale of the size, points for the score, stagger = how much a hit slows it down, voice = half tones, bodies = models of them, see enemies.js.
// haste = how much of the speed that later waves add it takes, far = m from which it spits
export const KINDS = {
  walker: { name: 'Walker', health: 100, speed: 1.15, harm: 14, scale: 1, points: 10, stagger: 1, haste: 1, voice: 0, bodies: ['man', 'clerk', 'woman'] },
  crawler: { name: 'Crawler', health: 65, speed: 0.95, harm: 10, scale: 1, points: 15, stagger: 0.7, haste: 0.8, voice: 1, bodies: ['man', 'clerk', 'woman'] },
  runner: { name: 'Runner', health: 75, speed: 4.4, harm: 10, scale: 0.98, points: 20, stagger: 0.6, haste: 0.25, voice: 4, bodies: ['runner'] },
  spitter: { name: 'Spitter', health: 90, speed: 1.5, harm: 16, scale: 1, points: 25, stagger: 0.8, haste: 0.6, voice: 2, far: 13, bodies: ['spitter'] },
  broken: { name: 'Broken', health: 95, speed: 3.3, harm: 16, scale: 0.98, points: 30, stagger: 0.6, haste: 0.3, voice: 5, bodies: ['broken'] },   // comes along the ceiling, see ABOVE
  siren: { name: 'Siren', health: 70, speed: 1.2, harm: 9, scale: 1, points: 40, stagger: 1, haste: 0.5, voice: 7, bodies: ['siren'] },   // screams and drives the others mad, see SCREAM
  hound: { name: 'Guard dog', health: 55, speed: 6, harm: 12, scale: 1, points: 25, stagger: 1, haste: 0.15, voice: 0, beast: true, sees: 12, bodies: ['hound'] },   // three of them in a pack, see HOUND
  cast: { name: 'Plaster patient', health: 110, speed: 0.9, harm: 18, scale: 1.02, points: 40, stagger: 0.5, haste: 0.4, voice: -2, bodies: ['cast'] },   // in a crust, see CAST
  bloater: { name: 'Bloater', health: 230, speed: 1, harm: 45, scale: 1.06, points: 30, stagger: 0.35, haste: 0.7, voice: -4, bodies: ['bloater'] },   // harm = of its burst, right beside it
  shocker: { name: 'Defibrillator', health: 110, speed: 1.05, harm: 14, scale: 1, points: 35, stagger: 0.8, haste: 0.6, voice: -2, sees: 9, bodies: ['patient'] },
  brute: { name: 'Brute', health: 620, speed: 2.1, harm: 34, scale: 1.24, points: 60, stagger: 0.15, haste: 0.4, voice: -7, bodies: ['brute'] }
};
// Share of the harm of a bullet by the part it hits
export const PLACES = { head: 4, chest: 1, pelvis: 0.9, arm: 0.5, fore: 0.4, hand: 0.3, thigh: 0.7, shin: 0.55, foot: 0.4 };
// Bullets of weapons from range/weapons.js: harm into the chest at the speed from the muzzle, push = how hard they throw, through = share of the speed left behind a part, off = how often a deadly shot into the head or a limb tears it off
export const WEAPONS = {
  'glock-19': { harm: 32, push: 1, through: 0, off: 0.35 },
  'cz-p10c': { harm: 28, push: 0.85, through: 0, off: 0.3 },
  'walther-pdp': { harm: 37, push: 1.3, through: 0, off: 0.45 },
  'pump-shotgun': { harm: 17, pellets: 9, push: 0.4, through: 0, off: 0.7 },   // every one of its pellets
  'ak-47': { harm: 52, push: 1.7, through: 0.55, off: 1 },
  'desert-eagle': { harm: 115, push: 2.3, through: 0.4, off: 1 },
  'colt-1911': { harm: 48, push: 1.5, through: 0, off: 0.6 },
  'r8-revolver': { harm: 92, push: 2, through: 0.3, off: 0.9 },
  'ssg10': { harm: 150, push: 2.8, through: 0.65, off: 1 },
  'svd': { harm: 86, push: 2.2, through: 0.6, off: 1 },
  'mac-10': { harm: 30, push: 1.1, through: 0, off: 0.45 },   // eighteen of them a second
  'm249': { harm: 44, push: 1.4, through: 0.45, off: 1 },
  'saiga-12': { harm: 14, pellets: 9, push: 0.4, through: 0, off: 0.7 },   // less than of the pump, but the next shot is there at once
  'mp5': { harm: 36, push: 1.1, through: 0, off: 0.5 },
  'm4': { harm: 41, push: 1.3, through: 0.4, off: 0.8 },   // weaker than the AK-47, but quicker and more exact
  'm79': { harm: 60, push: 2.4, through: 0, off: 0.9 }   // only the blow of the grenade itself, its explosion is in BLASTS
};
// What explodes, by the id of its weapon. harm = of a player who is right in it, wherever it hits: a healthy one lives when the grenade only fell beside them, a direct hit kills because it strikes as well. zombies = the same for a zombie, own = for the one who shot it in the zombie mode.
// near and reach = m where all of it is felt and where it ends, glass = m within which panes break, push, fells, throws and stun as in STRIKES
export const BLASTS = {
  'm79': { harm: 85, zombies: 560, own: 60, near: 0.8, reach: 4.6, glass: 4, push: 2.4, fells: 4.2, throws: 5, stun: 0.4 }
};
export const blastId = weapon => weapon + '-blast', blastOf = id => id.endsWith('-blast') ? BLASTS[id.slice(0, -6)] : undefined;   // how a hit by an explosion is called where others have the id of a weapon
// Harm into a whole arm or leg, before PLACES, after which the part that is hit comes off while its owner still lives: two or three shots of a pistol, one of a strong weapon. Without a leg it crawls, without arms it only bites
export const LIMBS = { arm: 80, fore: 60, hand: 45, thigh: 85, shin: 60, foot: 45 };
export const holds = (limb, kind) => LIMBS[limb] * max(1, kind.health / 200);   // big ones have thicker limbs
export const LEGLESS = 0.3;   // the shot that takes a leg off leaves at least this share of its health, so that it is seen to crawl. Not when it had less already
// Acid of the spitter: m/s, m around the place where it lands, s it stays there, harm a second for who stands in it. Its harm in the face is that of the kind
export const SPIT = { speed: 11, wide: 0.95, stays: 4.5, burns: 11 };
// The bloater: m its burst reaches, harm for the other zombies right beside it
export const BURST = { reach: 3.6, harm: 170 };
// The Defibrillator, see defib.js: s its machine charges, m from which the shock jumps into metal, m from that metal and from it itself at which a player is hurt, how many times its harm, s between two of them, from and to, m a player may be from the metal when it begins, s between those of two of them,
// and when a bullet hits the machine: m around it, s all others there are stunned, and a boss
export const JOLT = { charges: 1.5, reach: 4, near: 0.6, own: 1.3, harm: 1.9, every: [4.5, 6.5], tempts: 1.6, apart: 0.8, stuns: 4.5, lasts: 3, boss: 1.2 };
// The broken one on a ceiling, see above.js: m/s it crawls there, m to the side from which it hangs down over the player, harm of its fall when it does not get hold of them, harm it takes up there before it falls off,
// s until it goes up for the first time and between two times, from and to, m the player has to be away then, m/s it flies to the side at most, m/s down at first and s the fall takes about, s without a step after which it comes down by itself.
// low and high = m, how low a ceiling hangs and how high it can be, under = m, what ends lower than this is not in the way up there
export const ABOVE = { speed: 3, near: 1.05, harm: 1.3, falls: 50, first: [0.8, 2.2], again: [6, 9], from: 2.2, leap: 3.4, push: 1.6, takes: 0.5, stays: 7, low: 1.95, high: 4.4, under: 1.4 };
// The crust of the plaster patient, see cast.js: health of one plate (bullets take their harm before it is counted by the part), how many times more strikes from near take, share of a blast that every plate gets, share of fire and blasts that gets through a whole crust,
// cracks = share of a plate those beside it lose when it breaks, passes = share of what was too much for one that goes on to them. half = share of the plates that have to be gone, hurt = or of the health that is left, for him to tear himself out, runs = m/s then, mad = how many times quicker he limps when a siren screams
export const CAST = { holds: 72, near: 2, blast: 0.6, leaks: 0.3, cracks: 0.25, passes: 0.7, half: 0.45, hurt: 0.55, runs: 3.4, mad: 1.6 };
export const OVER = 0.9;   // m from its place to the ceiling it hangs from, OVER of 3d/puppet.js in the engine
// A `grab` that reaches a player who stands holds them: s until they are pulled down on the back, s to the first bite and between two, share of its harm a bite and the fall take, share of what others do meanwhile and to who lies there,
// near = m between both, far = m at which it has lost them, high = m one may be over the other, drags = m/s they are pulled about, after = s before it strikes again, stun = s it does nothing when it was thrown off, rest = s before anybody may catch or throw over the same player again, late = s after which it lets go in any case, throws = m/s into the fall.
// slams = m/s with which a slam of a brute or a boss throws over whoever stands there
export const GRIP = { lasts: 2.4, first: 0.8, every: 0.85, bite: 0.35, falls: 0.5, others: 0.5, near: 0.66, far: 2.1, high: 0.45, drags: 0.3, after: 1.1, stun: 0.5, rest: 7, late: 1.5, throws: 2.2, slams: 3.2 };
// A pack of guard dogs, see hounds.js: how many are in one, s in which they come together, m at which the leader slows down, where it stops, and nearer than which they all attack at once, s it stares at least and at most, m from the player where the others go,
// from, to = m a leap goes, snaps = m from which it only bites, between = s between two of a pack, rests = s it runs around after a leap, dazed = s they stand confused when the leader falls, share of its harm a bite on the ground takes, shoves = m/s a leap pushes the player, lies = s it is down when it is hit in the air, leads = how much larger the leader is
export const HOUND = { pack: 3, gathers: 9, meets: 8.5, stands: 4.6, near: 2.7, least: 2.2, stalks: 6, apart: 3.8, from: 1.8, to: 3.7, snaps: 1.45, between: 0.55, rests: [1.4, 2.8], dazed: 2.6, snap: 0.75, shoves: 2.6, lies: 1.5, leads: 1.08 };
// The siren, see scream.js: s she breathes in and all of it takes, s the others run mad, m the scream goes along the ways between walls and m in which it goes through them, m to the player at which she stops, from which she screams, how many have to hear it, how often she does it before she comes herself, s to the first scream and between two of them,
// sprint = m/s of who was slow before, times = how many times quicker everybody gets at least and at most, crawls = the same for who has no legs, chokes = s she fights for breath when a bullet went into her throat, neck = m over the joint of the neck that count as the throat, far = m at which the player no longer minds it
export const SCREAM = { breath: 1.5, takes: 4.7, lasts: 8, reach: 18, close: 5, keeps: 9, from: 13, least: 2, most: 4, first: [2, 5], again: [13, 18], sprint: 3.4, times: [1.2, 2.8], crawls: 1.8, chokes: 2.4, neck: 0.075, far: 18 };
// m/s of one that heard it
export const madSpeed = (speed, crawls = false) => crawls ? speed * SCREAM.crawls : max(speed * SCREAM.times[0], min(SCREAM.sprint, speed * SCREAM.times[1]));
export const REST = 8;                                 // s between waves
export const PLAYER = { get health() { return FIGHTERS.player.health; }, heals: 4 };   // s from nothing to full when health comes back after a wave, which it does only with an upgrade
export const mended = (left, whole, dt) => min(left, whole / PLAYER.heals * dt);   // how much of what is still to come back comes now, whole = all the health with upgrades

// weapon = also the id of a strike from near, which takes the same wherever it hits
export const harmOf = (weapon, part, slowed = 1) => STRIKES[weapon] ? STRIKES[weapon].harm * slowed : blastOf(weapon) ? blastOf(weapon).harm * slowed : WEAPONS[weapon].harm * PLACES[part.split('_')[0]] * slowed;

export const pushOf = (weapon, deadly = false) => { const it = STRIKES[weapon] ?? blastOf(weapon) ?? WEAPONS[weapon]; return deadly && it?.fells || it?.push; };

// Zombies grow with the waves. Each number is what one more wave adds, 0.025 = 2.5 % of wave 1. Only a little: waves are also larger and have worse kinds, and all of it multiplies. Health has no end, but it takes 40 waves to double. Harm has one, so that nothing kills a healthy player at once.
// haste = how much quicker they walk, eager = how much sooner they strike and spit again, the strike itself takes as long as ever and can be seen coming
export const GROWS = { health: 0.025, harm: 0.015, haste: 0.035, eager: 0.02, mostHarm: 1.4, mostHaste: 1.5, mostEager: 1.5 };
const BRUTES = 0.2;   // at most this part of a wave

// Wave n from 1: { list: kinds in the order they come, alive: the most at once, gap: s between two of them, haste, health, harm, eager: how many times quicker, tougher, stronger and more eager they are than in wave 1 }
// Each kind has the wave where it is met first, one alone, and then its share
const COMES = { crawler: [1, 0.08, 0.01, 0.14], runner: [2, 0.1, 0.025, 0.24], spitter: [3, 0.05, 0.012, 0.12], broken: [3, 0.04, 0.008, 0.1], cast: [4, 0.04, 0.008, 0.08], bloater: [4, 0.04, 0.01, 0.11], siren: [5, 0.03, 0.005, 0.07], shocker: [7, 0.03, 0.005, 0.05] };
const PACKS = { first: 6, every: 4, most: 4, often: 0.65 };   // packs of dogs: the wave of the first one, in how many waves there may be one more, how many at most, how often each of them comes
export function waveOf(n, random = Math.random) {
  const count = min(90, 16 + 4 * n), brutes = n < 5 ? 0 : min(floor(count * BRUTES), max(n % 5 ? 0 : 1, floor((n - 3) / 3))), list = [];
  for (let i = 0; i < count - brutes; i++) {
    let r = random(), kind = 'walker';
    for (const [id, [first, share, more, most]] of Object.entries(COMES)) { if (n <= first) continue; const part = min(most, share + more * (n - first)); if (r < part) { kind = id; break; } r -= part; }
    list.push(kind);
  }
  Object.entries(COMES).filter(([, [first]]) => n === first).forEach(([id], i) => { list[floor(list.length / 2) + i * 3] = id; });
  // Dogs come in the place of others, a whole pack right after each other
  for (let i = 0; i < min(PACKS.most, floor((n - PACKS.first) / PACKS.every) + 1); i++) if (n === PACKS.first || random() < PACKS.often) {
    const at = floor(list.length * (0.3 + 0.2 * i));
    if (list.slice(at, at + HOUND.pack).every(id => id === 'walker' || id === 'crawler' || id === 'runner') && at + HOUND.pack <= list.length) list.splice(at, HOUND.pack, ...Array(HOUND.pack).fill('hound'));
    else { for (let k = 0; k < HOUND.pack; k++) list.splice(max(0, list.lastIndexOf('walker')), 1); list.splice(at, 0, ...Array(HOUND.pack).fill('hound')); }
  }
  for (let i = 0; i < brutes; i++) list.splice(round(list.length * (i + 1) / (brutes + 1)), 0, 'brute');
  return { list, alive: min(28, 10 + 2 * n), gap: max(0.35, 1.1 - 0.08 * n), haste: min(GROWS.mostHaste, 1 + GROWS.haste * (n - 1)), health: 1 + GROWS.health * (n - 1), harm: min(GROWS.mostHarm, 1 + GROWS.harm * (n - 1)), eager: min(GROWS.mostEager, 1 + GROWS.eager * (n - 1)) };
}

// ---- Bosses. After every STAGE waves one of them comes, alone but for a few who help it, and whoever kills it goes on to the next floor. They take turns, each has its own `trick`, see enemies.js. They grow with the waves as everybody else.
// sees = m from which it does its trick, every = s between two of them, from and to
export const STAGE = 5;
export const BOSSES = {
  surgeon: { boss: true, name: 'The Surgeon', health: 2000, speed: 2.1, harm: 30, scale: 1.28, points: 500, stagger: 0.05, haste: 0.3, voice: -8, bodies: ['surgeon'], trick: 'charge', sees: 15, every: [5, 8] },
  patient: { boss: true, name: 'Patient Zero', health: 2300, speed: 1.9, harm: 32, scale: 1.32, points: 500, stagger: 0.04, haste: 0.3, voice: -10, bodies: ['patient'], trick: 'quake', sees: 16, every: [4, 6.5] },
  matron: { boss: true, name: 'The Matron', health: 1900, speed: 1.7, harm: 26, scale: 1.26, points: 500, stagger: 0.05, haste: 0.3, voice: -4, bodies: ['matron'], trick: 'volley', sees: 15, every: [3, 4.6] }
};
// The surgeon howls and runs straight at the player: m/s, s at most, m from which it does so, how many times its harm, s it stands dazed when it ran into something
export const CHARGE = { speed: 7.8, lasts: 2, near: 3.6, harm: 1.3, dazed: 1.8 };
// The matron spits so many at once, m between the places where they land, and each is so much of its harm
export const VOLLEY = { balls: 3, apart: 1.7, harm: 0.55, near: 3.4 };
// The patient strikes the ground: m around it, how many times its harm right beside it, m a player has to be off the ground to be missed. From further away it calls others, so many at once
export const QUAKE = { reach: 4.6, harm: 1, high: 0.3, near: 4, calls: 3 };
export const isBossAfter = n => n > 0 && n % STAGE === 0;
// The round after wave n: the boss first. helpers = how many others are there with it at once, they come again and again until it falls
export function bossRound(n, random = Math.random) {
  const k = round(n / STAGE), ids = Object.keys(BOSSES), boss = ids[(k - 1) % ids.length], w = waveOf(n, random);
  return { ...w, boss, list: [boss], others: w.list.filter(id => !['brute', 'bloater', 'shocker', 'siren'].includes(id)), helpers: min(12, 3 + 2 * k), alive: min(28, 6 + 2 * k), gap: 2.4 };
}

// ---- More players in one game, see party.js. Each of them after the first adds so much: zombies in a wave, those who are there at once, how much sooner the next one comes, health of a boss
export const TOGETHER = { list: 0.5, alive: 0.25, gap: 0.4, tough: 0.6 };
// More of the same ones at random places of the list. times = 1.5 is a half more
export function longer(list, times, random = Math.random) {
  for (let n = round(list.length * (times - 1)); n > 0; n--) list.splice(floor(random() * (list.length + 1)), 0, list[floor(random() * list.length)]);
  return list;
}
export function forPlayers(wave, players, random = Math.random) {
  const m = players - 1;
  if (m < 1) return wave;
  const more = { alive: min(28, round(wave.alive * (1 + TOGETHER.alive * m))), gap: wave.gap / (1 + TOGETHER.gap * m) };
  return wave.boss ? { ...wave, ...more, tough: 1 + TOGETHER.tough * m, helpers: wave.helpers + m } : { ...wave, ...more, list: longer([...wave.list], 1 + TOGETHER.list * m, random) };
}
// Who falls while others stand lies there until one of them comes: m from the body, s it takes, share of the health they get up with, and after a cleared wave. A player who comes later or falls does not stop the others for longer than `waits` s
export const RISES = { near: 1.4, takes: 3, health: 0.4, cleared: 0.5, waits: 30, blends: 0.5 };
