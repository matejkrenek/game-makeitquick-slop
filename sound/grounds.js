// What is under the feet: which ground is where in a place, and how steps, jumps, slides and vaults sound on each of them. Concrete is in cues.js, the rest is made of the table SOUNDS here
export const GROUNDS = ['concrete', 'asphalt', 'marble', 'tile', 'gravel', 'sand', 'snow', 'dirt', 'mud', 'puddle', 'grass', 'leaves', 'wood', 'metal', 'carpet', 'rubber'];
// Other names of the same: of old maps and of what bullets find in a thing
const SAME = { floor: 'concrete', stone: 'concrete', clay: 'concrete', cloth: 'carpet', paper: 'carpet', mat: 'rubber', foam: 'rubber', plastic: 'rubber' };
// Anything unknown is concrete
export const groundOf = name => GROUNDS.includes(name) ? name : SAME[name] ?? 'concrete';

// The ground of a place at x, z. place = { ground, floors: [{ ground, min: [x, z], max: [x, z] } or { ground, at: [x, z], r: radius or [rx, rz] }] }, the last one that is there counts
export function groundAt({ ground, floors = [] }, x, z) {
  for (let i = floors.length - 1; i >= 0; i--) if (covers(floors[i], x, z)) return groundOf(floors[i].ground);
  return groundOf(ground);
}
function covers({ min, max, at, r }, x, z) {
  if (!at) return x >= min[0] && x <= max[0] && z >= min[1] && z <= max[1];
  const [rx, rz] = Array.isArray(r) ? r : [r, r];
  return ((x - at[0]) / rx) ** 2 + ((z - at[1]) / rz) ** 2 <= 1;
}
// Under somebody: a thing they stand on, or the ground of the place
export function underfoot(place, person) {
  const { on, position } = person;
  return on?.surface ? groundOf(on.surface) : groundAt(place, position.x, position.z);
}
// What is wrong in the floors of a map, in words
export function floorProblems({ ground, floors = [] }) {
  const name = g => GROUNDS.includes(g) || g in SAME, pair = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite), wrong = [];
  if (ground !== undefined && !name(ground)) wrong.push(`ground: unknown '${ground}'`);
  floors.forEach((f, i) => {
    if (!name(f.ground)) wrong.push(`floor ${i}: unknown '${f.ground}'`);
    if (f.at ? !pair(f.at) || !(f.r > 0 || pair(f.r) && f.r.every(v => v > 0)) : !pair(f.min) || !pair(f.max) || f.min[0] >= f.max[0] || f.min[1] >= f.max[1]) wrong.push(`floor ${i}: needs min and max, or at and r`);
  });
  return wrong;
}

// ---- Sounds
// step = layers of one step: [set of recordings, loudness, { pitch, lp: treble of a quick step in Hz, hp, room, at }], the first one is the foot, the others go with it
// land = the same for a landing, before the two feet. slide = what the body rubs on, knees = how hard they are heard and their treble, cloth = how much the trousers are
const SOUNDS = {
  asphalt: { step: [['on-asphalt', 0.17, { lp: 9000 }], ['on-gravel', 0.035, { hp: 2600, pitch: 3 }]], land: [['step-floor', 0.28, { pitch: -3 }]], slide: [['drag', 0.17, { pitch: -1, lp: 1700 }], ['slip-gravel', 0.045, { hp: 1800, pitch: 3 }]], knees: [1, 20000], cloth: 1 },
  marble: { step: [['on-marble', 0.22, { lp: 14000, room: 1 }]], land: [['step-floor', 0.28, { pitch: -1, room: 1 }]], slide: [['cloth-rub', 0.13, { pitch: 1, lp: 6500, at: 0.05 }]], knees: [1.1, 20000], cloth: 0.9 },
  tile: { step: [['on-tile', 0.24, { lp: 15000, room: 0.8 }]], land: [['step-floor', 0.26, { pitch: 1, room: 0.9 }]], slide: [['cloth-rub', 0.14, { pitch: 2, lp: 7500, at: 0.05 }]], knees: [1.05, 20000], cloth: 0.9 },
  gravel: { step: [['on-gravel', 0.2, { lp: 15000, room: 0.35 }]], land: [['land-dirt', 0.21, { pitch: -2, lp: 2500 }]], slide: [['slip-gravel', 0.3, { lp: 13000 }]], knees: [0.7, 2500], cloth: 0.35 },
  sand: { step: [['on-sand', 0.105, { lp: 6500, room: 0.2 }]], land: [['mat', 0.26, { pitch: -5, lp: 1500 }]], slide: [['slip-sand', 0.21, { lp: 6000 }]], knees: [0.55, 900], cloth: 0.4 },
  snow: { step: [['on-snow', 0.21, { lp: 9000, room: 0.2 }]], land: [['land-snow', 0.29, { lp: 9000 }]], slide: [['slip-snow', 0.26, { lp: 7500 }]], knees: [0.5, 900], cloth: 0.4 },
  dirt: { step: [['on-dirt', 0.185, { lp: 9000, room: 0.3 }]], land: [['land-dirt', 0.29, { lp: 9000 }]], slide: [['slip-dirt', 0.27, { lp: 8000 }]], knees: [0.75, 1800], cloth: 0.6 },
  mud: { step: [['on-mud', 0.15, { lp: 7000, pitch: -3, room: 0.2 }], ['mat', 0.09, { pitch: -5, lp: 1300 }]], land: [['mat', 0.29, { pitch: -6, lp: 1400 }]], slide: [['slip-mud', 0.28, { lp: 6000, pitch: -3 }]], knees: [0.5, 800], cloth: 0.3 },
  puddle: { step: [['on-puddle', 0.22, { lp: 14000, room: 0.4 }], ['step-floor', 0.08, { pitch: -2, lp: 2500 }]], land: [['on-puddle', 0.29, { pitch: -4 }], ['step-floor', 0.21, { pitch: -3, lp: 3000 }]], slide: [['slip-puddle', 0.3, { lp: 14000 }]], knees: [0.75, 2500], cloth: 0.5 },
  grass: { step: [['on-grass', 0.2, { lp: 7000, room: 0.2 }]], land: [['land-grass', 0.29, { lp: 7500 }]], slide: [['slip-grass', 0.24, { lp: 6500 }]], knees: [0.5, 1000], cloth: 0.55 },
  leaves: { step: [['on-leaves', 0.165, { lp: 14000, room: 0.2 }]], land: [['land-grass', 0.24, { lp: 3000 }]], slide: [['slip-leaves', 0.27, { lp: 13000 }]], knees: [0.5, 1000], cloth: 0.4 },
  wood: { step: [['on-wood', 0.24, { lp: 9000, room: 0.6 }]], land: [['land-wood', 0.35, { room: 0.7 }]], slide: [['cloth-rub', 0.15, { pitch: -2, lp: 4500, at: 0.05 }], ['on-wood', 0.14, { pitch: -4, lp: 900, at: 0.05 }], ['on-wood', 0.07, { pitch: -5, lp: 800, at: 0.36 }]], knees: [0.9, 6000], cloth: 1 },
  metal: { step: [['on-metal', 0.24, { lp: 12000, room: 0.8 }]], land: [['land-metal', 0.36, { room: 0.9 }]], slide: [['cloth-rub', 0.14, { pitch: 1, lp: 5500, at: 0.05 }], ['on-metal', 0.22, { at: 0.004, pitch: -1 }], ['on-metal', 0.09, { pitch: -3, at: 0.3, lp: 2500 }]], knees: [0.9, 9000], cloth: 0.9 },
  carpet: { step: [['on-carpet', 0.15, { lp: 2600, pitch: -2, room: 0.2 }]], land: [['mat', 0.24, { pitch: -4, lp: 1600 }]], slide: [['cloth-rub', 0.22, { pitch: -2, lp: 3000, at: 0.05 }]], knees: [0.55, 1100], cloth: 1.2 },
  rubber: { step: [['on-carpet', 0.16, { lp: 3500, room: 0.3 }], ['mat', 0.08, { pitch: -1, lp: 2600 }]], land: [['mat', 0.29, { pitch: -3, lp: 2200 }]], slide: [['cloth-rub', 0.18, { pitch: -3, lp: 2600, at: 0.05 }]], knees: [0.6, 1500], cloth: 1 }
};
// How a palm that leans on a thing is heard besides the glove
const PALMS = {
  wood: ['on-wood', 0.13, { pitch: 3, lp: 2200 }], metal: ['on-metal', 0.16, { pitch: 2, lp: 5000 }], snow: ['on-snow', 0.12, { pitch: 2, lp: 5000 }], sand: ['on-sand', 0.1, { pitch: 2, lp: 4000 }], dirt: ['on-dirt', 0.09, { pitch: 2, lp: 5000 }],
  concrete: ['step-floor', 0.08, { pitch: 3, lp: 1600 }], marble: ['step-floor', 0.08, { pitch: 4, lp: 2200 }], tile: ['step-floor', 0.08, { pitch: 4, lp: 2200 }], asphalt: ['step-floor', 0.08, { pitch: 3, lp: 1600 }]
};
const SOFT = { value: 'force', to: 'vol', curve: [[0, 0.35], [0.3, 0.7], [1, 1]] };
const word = g => g[0].toUpperCase() + g.slice(1);
const layer = ground => ([take, vol, { lp = 20000, hp = 20, pitch = 0, room = 0.4, at = 0 } = {}], name, { by = [SOFT], loud = 2, vary = 1.2, when = {} } = {}) =>
  ({ take, vol, name: `${word(ground)}, ${name}`, lp, hp, pitch, room, at, vary, loud, by, when: { ground, ...when } });
// A slow step is dull, a quick one has the whole treble
const opens = (lp, slow, quick = 1) => ({ value: 'force', to: 'lp', curve: [[0, lp * slow], [0.5, lp * (slow + quick) / 2], [1, lp * quick]] });
const all = make => Object.entries(SOUNDS).flatMap(([ground, s]) => make(s, layer(ground)));
const moved = ([take, vol, o = {}], louder, pitch = 0, more) => [take, vol * louder, { ...o, pitch: (o.pitch ?? 0) + pitch, ...more }];

// Layers for the sounds in cues.js, everything but concrete
export const groundLayers = {
  step: all(({ step }, l) => step.map((s, i) => l(s, i ? 'under it' : 'foot', { by: [SOFT, opens(s[2].lp ?? 20000, 0.35)] }))),
  // Laid down slowly: quieter, lower and without the edge
  low: all(({ step }, l) => step.map((s, i) => l(moved(s, 0.55, -2), i ? 'under it' : 'foot', { by: [SOFT, opens(s[2].lp ?? 20000, 0.18, 0.5)] }))),
  jump: all(({ step }, l) => step.map((s, i) => l(moved(s, 0.85, 1), i ? 'under it' : 'toes', { by: [] }))),
  push: all(({ step }, l) => step.map((s, i) => l(moved(s, 1.1, 1), i ? 'under it' : 'toes'))),
  land: all(({ step, land }, l) => [...land.map(s => l(s, 'weight', { loud: 1.5, vary: 0.8 })), l(moved(step[0], 1.25, -2), 'first foot', { loud: 1.5 }), l(moved(step[0], 0.95, -1, { at: 0.04 }), 'second foot', { loud: 1.5 })]),
  // What the ground adds under a whole body, without feet. Soles on something hard are left out
  fall: all(({ land }, l) => land.filter(([take]) => take !== 'step-floor').map(s => l(moved(s, 0.8, -2), 'under a body', { loud: 1.5, vary: 0.8 }))),
  slide: all(({ slide, knees: [hard, lp], cloth }, l) => [
    l(['knee', 0.42 * hard, { lp, room: 0.5 }], 'first knee', { by: [], loud: 1.5, vary: 0.8 }), l(['knee', 0.3 * hard, { lp, room: 0.5, at: 0.07, pitch: -1.5 }], 'second knee', { by: [], loud: 1.5, vary: 0.8 }),
    ...slide.map((s, i) => l(moved(s, 1, 0, { at: s[2].at ?? 0.03 }), i ? 'with it' : 'way', { by: [], loud: 1.5, vary: 0.8 })),
    ...[['Trousers', 0.24, -4, 3200, 0.04], ['Trousers, slower', 0.19, -5, 2600, 0.34], ['Trousers, at the end', 0.11, -6, 2000, 0.62]].map(([name, vol, pitch, lp, at]) => l(['cloth-rub', vol * cloth, { pitch, lp, at, room: 0.25 }], name.toLowerCase(), { by: [], loud: 1.5, vary: 0.8 }))]),
  palm: Object.entries(PALMS).map(([top, [take, vol, o]]) => ({ take, vol, name: `Palm on ${top}`, room: 0.5, vary: 1, loud: 2, at: 0.13, ...o, by: [SOFT], when: { hand: true, top } }))
};
