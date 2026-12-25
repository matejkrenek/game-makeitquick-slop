// The whole routine with a Glock 19 at the table as a score (score.js): it is cleared, taken apart, put together, checked, loaded. Metres in the world, x to the right, y up, z to the player; degrees [yaw, pitch, roll], see score.js.
// chance() = 0 to 1, no two times are the same: things lie a little elsewhere, hands wait and the fingers tap otherwise. The weapon lies downrange all the time, as anybody at a range wants it
import { createScore } from './score.js';

const TOP = 0.9825, BACK = 42, RAIL = 60, OPEN = 39;   // the mat; mm of the slide: all the way, off its rails, where the stop holds it
export const START = { rounds: 8, chamber: true }, ROUNDS = 7;
const IN = [0, 0, 0], NONE = [0, 0, 0];

// Quaternions as [x, y, z, w]: a turn around a level axis that points `yaw` degrees to the left from downrange
const mul = ([a, b, c, d], [e, f, g, h]) => [d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g];
const half = deg => deg * Math.PI / 360, axis = (x, y, z, deg) => { const s = Math.sin(half(deg)); return [x * s, y * s, z * s, Math.cos(half(deg))]; };
export const quat = ([yaw, pitch, roll]) => mul(mul(axis(0, 1, 0, yaw), axis(1, 0, 0, pitch)), axis(0, 0, 1, roll));
const wrung = (turn, yaw, deg) => { const r = yaw * Math.PI / 180; return mul(axis(-Math.sin(r), 0, -Math.cos(r), deg), turn.length === 4 ? turn : quat(turn)); };

// Places
// The magazine: its place under the weapon, mm = how far it is out, where it goes from one hand to the other, and in the right hand while it is filled. A round goes to its lips from above and in front: press and tuck 0 to 1, up = metres above that
const TILT = -22, under = mm => { const r = TILT * Math.PI / 180; return [0, -0.0094 - mm / 1000 * Math.cos(r), 0.0178 - mm / 1000 * Math.sin(r)]; }, OUT = { to: under(110), turn: [0, TILT, 0] };
const FILL = [[0.02, 1.12, -0.86], [111.5, -19.4, -33.7]], MEET = [[-0.03, 1.1, -0.81], [16, -4, -10]], TAKE = [82, -3, 0], LEAN = 20.5, AHEAD = 0.019;
const inMagazine = (press, tuck, up = 0) => { const r = LEAN * Math.PI / 180, z = -AHEAD * (1 - tuck); return { to: [0, -0.00558 - z * Math.sin(r) + 0.0055 * (1 - press) + up, 0.013815 + z * Math.cos(r)], turn: [0, LEAN, 0] }; };
const from = (a, b) => { const [x, y, z, w] = quat(a); return mul([-x, -y, -z, w], quat(b)); };   // how b is turned as seen from a
const FLIP = -40;                                                                         // where the left forearm points while it turns the slide over
const LIES = [[0.13, TOP + 0.0158, -0.93], [14, 0, 90]];                                  // the weapon on its left side
const LOOK = [[0.04, 1.125, -0.845], [20, 13, 6]], TUG = [[0.04, 1.115, -0.815], [21, 17, 2]], PORT = [[0.03, 1.15, -0.8], [38, 24, 62]];
const LOCK = [[0.03, 1.1, -0.82], [4, 10, -34]], PULL = [[0.05, 1.1, -0.83], [22, 4, -8]];
const PALM = [[-0.055, 1.11, -0.82], [-56, 2, 200]];                                       // the slide upside down in the left palm
const KNOLL = { frame: [[0.2, TOP + 0.0158, -0.93], [4, 0, 90]], slide: [[-0.075, TOP + 0.0212, -0.94], [6, 0, 0]], recoil: [[0.035, TOP - 0.008, -0.95], [-86, 0, 180]], barrel: [[0.035, TOP + 0.0106, -1.02], [-86, 0, 180]], magazine: [[-0.2, TOP + 0.0115, -0.87], [34, 0, -90]] };
const HANDS = { left: [[-0.13, TOP, -0.745], [-22, 0, 0]], right: [[0.14, TOP, -0.745], [22, 0, 0]] };
export const ROW = i => [[-0.15 + 0.002 * Math.sin(i * 7), TOP + 0.005, -0.985 - 0.0165 * i + 0.001 * Math.sin(i * 5)], [76 + 4 * Math.sin(i * 11), 0, 0]];

export function routine({ chance = () => 0.5 } = {}) {
  const s = createScore(), { go, hand, cue, line, wait } = s, some = much => (chance() * 2 - 1) * much;
  const lies = Object.fromEntries(Object.entries(KNOLL).map(([name, [[x, y, z], [yaw, ...rest]]]) => [name, [[x + some(0.006), y, z + some(0.006)], [yaw + some(5), ...rest]]]));
  const to = (thing, [at, turn], time, more) => go(thing, { to: at, turn, on: '', in: time, ...more });
  const see = (eye, look, fov, time, late = 0) => { go('eyes', { to: eye, in: time, late }); go('look', { to: look, in: time, late }); line('fov', fov, time, late); };
  const WIDE = [[0, 1.62, -0.28], [0, 1.04, -0.86], 31], CLOSE = [[0.0, 1.6, -0.34], [0.01, 1.08, -0.84], 25], ROWS = [[-0.01, 1.6, -0.37], [-0.02, 1.07, -0.89], 24];
  const grip = (force, late = 0) => cue('sound', ['glove-grip', { force }], late), land = (part, force, late) => cue('sound', ['part-land', { part, force }], late);

  // ---- everything lies there
  see(...WIDE, 0);
  to('frame', LIES, 0); to('left', HANDS.left, 0); to('right', HANDS.right, 0);
  for (const unit of ['slide', 'recoil', 'barrel']) go(unit, { on: unit === 'slide' ? 'frame' : 'slide', in: 0 });
  for (let i = 0; i < ROUNDS; i++) { to('round-' + i, ROW(i), 0); cue('seen', ['round-' + i, true]); }
  hand('left', 'rest-left', 0); hand('right', 'rest-right', 0);
  line('slide', 0, 0); line('lock', 0, 0); line('squeeze', 0, 0); line('catch', 0, 0); for (const n of ['tap', 'tap2', 'tap3', 'tap4']) line(n, 0, 0);
  wait(0.7);

  // ---- unloading
  s.chapter('Clear the weapon');
  hand('right', 'pistol', 0.5); wait(0.44); grip(0.45); wait(0.08);
  to('frame', LOOK, 0.75, { arc: [0, 0.02, 0.02] }); see(...CLOSE, 1.1, 0.1);
  hand('left', 'magazine-push', 0.55, { late: 0.12 });
  cue('ease', ['latch', 1, 0.2], 0.5); wait(0.76);
  cue('catch', true); cue('grasp', true, 0.005); line('depth', 0, 0); line('depth', 40, 0.13, 0.01); go('frame', { to: [0.04, 1.128, -0.847], turn: [19, 11, 10], in: 0.3 }); wait(0.12);
  hand('left', 'magazine', 0.18); wait(0.15); grip(0.4);
  line('depth', 111, 0.24); cue('catch', false, 0.1); cue('ease', ['latch', 0, 0.35], 0.05); go('magazine', { ...OUT, on: 'frame', in: 0 }); wait(0.25);
  to('magazine', lies.magazine, 0.62, { arc: [-0.02, 0.02, 0.02], lead: 0.8 }); go('frame', { to: TUG[0], turn: [24, 16, -4], in: 0.7, late: 0.1 }); wait(0.6);
  cue('sound', ['magazine-land', { force: 0.16, load: 0.5, surface: 'mat', distance: 0.6 }]); wait(0.05);

  // The round in the barrel flies out, the second pull shows that there is no other one
  const tug = (first, { stay = false, quick = 1 } = {}) => {
    hand('left', 'slide-pinch', first ? 0.46 : 0.17, { free: first }); wait(first ? 0.42 : 0.17); grip(0.3); line('slide', 0, 0); cue('grab'); wait(0.04);
    line('slide', BACK, 0.17 / quick); go('frame', { to: TUG[0], turn: TUG[1], in: 0.2 }); go('frame', { to: LOOK[0], turn: LOOK[1], in: 0.32, late: 0.2 }); wait(0.18 / quick);
    if (!stay) { cue('let', 0, 0.012); hand('left', 'slide-ready', 0.16, { free: true, late: 0.012 }); wait(0.22); }
  };
  tug(true); wait(0.1); tug(false, { stay: true });
  wait(0.06); line('slide', 39.6, 0.12); wait(0.13); cue('thumb', 1); cue('let', 0, 0.02); cue('thumb', 0, 0.05); wait(0.04);
  hand('left', 'rest-left', 0.6, { free: true }); to('left', HANDS.left, 0);
  to('frame', PORT, 0.55); wait(0.95);                                                      // the eyes look into the empty chamber
  go('frame', { to: [0.035, 1.15, -0.81], turn: [31, 22, 40], in: 0.4 }); wait(0.35);
  hand('left', 'slide-pinch', 0.45); to('frame', LOOK, 0.5); wait(0.44); grip(0.3); line('slide', OPEN, 0); cue('grab'); wait(0.03);
  line('slide', BACK, 0.09); go('frame', { to: TUG[0], turn: TUG[1], in: 0.12 }); wait(0.1); cue('let'); to('frame', LOOK, 0.3); hand('left', 'slide-ready', 0.15, { free: true }); wait(0.3);
  cue('pull', true); wait(0.2); cue('pull', false); wait(0.12);

  // ---- taking apart
  s.chapter('Slide off');
  to('frame', LOCK, 0.6); hand('left', 'strip-catch', 0.6, { free: true }); hand('right', 'over-slide', 0.55, { late: 0.12 }); see([0.0, 1.6, -0.36], [0.02, 1.08, -0.84], 23, 0.8); wait(0.7); grip(0.4);
  line('slide', 0, 0); cue('grab'); line('slide', 3.1, 0.2); wait(0.2); line('catch', 1, 0.14); wait(0.12); line('lock', 1, 0.15); wait(0.16); cue('unlock', true); wait(0.06);
  line('slide', -4, 0.3); wait(0.14); cue('unlock', false); line('lock', 0, 0.12); line('catch', 0, 0.2, 0.1); wait(0.18);
  hand('right', 'pistol', 0.42, { free: true }); wait(0.12); to('frame', PULL, 0.6); hand('left', 'slide-off', 0.46, { free: true, late: 0.14 }); wait(0.6); grip(0.35);
  see(...CLOSE, 1); go('frame', { to: [0.075, 1.09, -0.81], turn: [24, 0, -6], in: 0.5 }); line('slide', -RAIL - 1, 0.42); go('slide', { to: [0, 0, -RAIL / 1000], turn: NONE, on: 'frame', in: 0 }); wait(0.41);
  go('slide', { to: [0, 0.004, -0.13], turn: NONE, on: 'frame', in: 0.22 }); wait(0.1);
  const side = wrung(PALM[1], FLIP, 90);
  go('slide', { to: [-0.05, 1.13, -0.83], turn: side, on: '', in: 0.42 }); to('frame', lies.frame, 0.75, { late: 0.02, arc: [0.03, 0.02, 0] }); wait(0.3);
  to('slide', PALM, 0.5); wait(0.42); land('frame', 0.35); see([0, 1.6, -0.38], [-0.01, 1.09, -0.84], 21, 0.8);

  s.chapter('Spring and barrel out');
  hand('right', 'spring-pinch', 0.52, { free: true }); wait(0.5); grip(0.25);
  go('slide', { to: [-0.057, 1.107, -0.82], in: 0.2 }); line('squeeze', 6.5, 0.22); wait(0.22); cue('take', 'recoil');
  go('recoil', { to: [0, -0.015, 0.001], turn: [0, -5, 0], on: 'slide', in: 0.2 }); go('slide', { to: PALM[0], in: 0.3 }); wait(0.15); line('squeeze', 0, 0.16);
  to('recoil', lies.recoil, 0.62, { arc: [0, 0.03, 0] }); go('look', { to: [0.0, 1.07, -0.86], in: 0.5 }); wait(0.58); land('recoil', 0.4);
  hand('right', 'barrel-pinch', 0.46, { free: true, late: 0.03 }); go('look', { to: [-0.01, 1.09, -0.84], in: 0.5 }); wait(0.5); grip(0.25); cue('take', 'barrel');
  go('barrel', { to: [0, -0.008, 0.004], turn: [0, 7, 0], on: 'slide', in: 0.2 }); wait(0.13);
  go('barrel', { to: [0, -0.026, 0.045], turn: [0, 9, 0], on: 'slide', in: 0.26 }); wait(0.18);
  go('barrel', { to: [0.03, 1.19, -0.78], turn: wrung([-56, 10, 180], 48, 62), on: '', in: 0.5 }); wait(0.62);
  to('barrel', lies.barrel, 0.62, { arc: [0, 0.02, 0] }); wait(0.12);
  go('slide', { to: [-0.09, 1.1, -0.87], turn: side, in: 0.36 }); wait(0.26); to('slide', lies.slide, 0.46); see(...WIDE, 1.2); wait(0.2); land('barrel', 0.45); wait(0.24); land('slide', 0.45);

  // ---- a moment of rest
  s.chapter('');
  hand('right', 'rest-right', 0.6, { free: true }); hand('left', 'rest-left', 0.62, { free: true, late: 0.06 }); wait(1.5);
  const taps = [[0], [0, 0.62], [0, 0.55, 1.1], [0.3, 0.86]][Math.floor(chance() * 3.99)];
  for (const [n, t] of [['tap4', 0], ['tap3', 0.07], ['tap2', 0.14], ['tap', 0.21]]) for (const more of taps) { line(n, 1, 0.13, t + more); line(n, 0, 0.09, t + more + 0.13); }
  wait(1.8 + some(0.3));

  // ---- and back
  s.chapter('Barrel and spring in');
  hand('left', 'slide-off', 0.52); hand('right', 'barrel-pinch', 0.56, { late: 0.1 }); see([0, 1.6, -0.38], [-0.01, 1.09, -0.84], 21, 1.1, 0.2); wait(0.5); grip(0.35);
  go('slide', { to: [-0.08, 1.1, -0.86], turn: side, in: 0.42 }); wait(0.12); go('barrel', { to: [0.03, 1.17, -0.8], turn: [-68, 12, 184], on: '', in: 0.5 }); wait(0.2); to('slide', PALM, 0.46); wait(0.36);
  go('barrel', { to: [0, -0.026, 0.045], turn: [0, 9, 0], on: 'slide', in: 0.34 }); wait(0.32);
  go('barrel', { to: [0, -0.008, 0.004], turn: [0, 7, 0], on: 'slide', in: 0.24 }); wait(0.2); go('barrel', { to: IN, turn: NONE, on: 'slide', in: 0.16 }); wait(0.16); cue('put', 'barrel'); go('slide', { to: [-0.055, 1.106, -0.82], in: 0.08 }); go('slide', { to: PALM[0], in: 0.2, late: 0.08 }); wait(0.1);
  hand('right', 'spring-pinch', 0.5, { free: true }); wait(0.48); grip(0.25);
  go('recoil', { to: [0, -0.022, 0.003], turn: [0, -7, 0], on: 'slide', in: 0.6, arc: [0, 0.03, 0] }); wait(0.52); line('squeeze', 6.5, 0.2); go('recoil', { to: [0, -0.006, 0], turn: [0, -2, 0], on: 'slide', in: 0.24 }); wait(0.2);
  go('recoil', { to: IN, turn: NONE, on: 'slide', in: 0.12 }); wait(0.12); cue('put', 'recoil'); line('squeeze', 0, 0.09); wait(0.14);

  s.chapter('Slide on');
  hand('right', 'pistol', 0.52, { free: true }); see(...CLOSE, 0.9); wait(0.3); go('slide', { to: [-0.05, 1.13, -0.85], turn: side, on: '', in: 0.42 }); wait(0.2); grip(0.45);
  to('frame', PULL, 0.6, { arc: [0.02, 0.02, 0] }); wait(0.2); go('slide', { to: [0, 0.003, -0.115], turn: NONE, on: 'frame', in: 0.52 }); wait(0.5);
  go('slide', { to: [0, 0, -RAIL / 1000], turn: NONE, on: 'frame', in: 0.2 }); wait(0.2); line('slide', -RAIL, 0); cue('put', 'slide'); line('slide', 12, 0.46, 0.01); wait(0.44);
  cue('let', 0, 0.02); wait(0.06); to('frame', LOOK, 0.4);

  s.chapter('Check');
  tug(true); wait(0.04); tug(false, { quick: 1.15 }); cue('pull', true); wait(0.2); cue('pull', false); wait(0.2);
  to('frame', [[0.16, TOP + 0.0158, -0.9], [12, 0, 90]], 0.62); hand('left', 'magazine', 0.62, { free: true }); see(...ROWS, 1.1); wait(0.6); land('frame', 0.4); grip(0.3);

  // ---- rounds into the magazine
  s.chapter('Fill the magazine');
  to('magazine', MEET, 0.5, { arc: [0, 0.02, 0] }); hand('right', 'magazine-fill', 0.52, { free: true, late: 0.06 }); wait(0.56); grip(0.35);
  line('press', 0, 0); line('tuck', 0, 0); line('thumb', 0, 0); line('squeeze2', 0, 0); for (const n of ['pinch', 'pinch2', 'rest', 'rest2']) line(n, n.startsWith('rest') ? 1 : 0, 0);
  for (let i = 0; i < ROUNDS; i++) {
    const n = 'round-' + i, k = 1 + 0.5 * Math.min(1, i / 4), T = x => x / k, [at, turn] = ROW(i);   // quicker with every round, the last one with a push
    to('fingers', [[at[0] - 0.004, at[1] + 0.045, at[2] + 0.012], TAKE], i ? T(0.34) : 0); if (!i) { hand('left', 'round', 0.5, { free: true }); to('magazine', FILL, 0.5, { late: 0.06 }); wait(0.46); } else wait(T(0.27));
    go('fingers', { to: at, turn: TAKE, on: '', in: T(0.17) }); wait(T(0.15)); line('pinch', 1, T(0.1)); line('pinch2', 1, T(0.1), 0.02); wait(T(0.09));
    go(n, { on: 'fingers', to: IN, turn: from(TAKE, turn), in: 0 }); go(n, { on: 'fingers', to: IN, turn: NONE, in: T(0.3), late: 0.02 });
    go('fingers', { ...inMagazine(0, 0, 0.012), on: 'magazine', in: T(0.42), arc: [0, 0.03, 0.01] }); wait(T(0.37));
    go('fingers', { ...inMagazine(0, 0), on: 'magazine', in: T(0.13) }); wait(T(0.12));
    line('press', 0, 0); line('tuck', 0, 0); cue('offer', i); line('thumb', 1, T(0.17)); line('press', 1, T(0.17)); go('fingers', { ...inMagazine(1, 0), on: 'magazine', in: T(0.17) });
    go('magazine', { to: [FILL[0][0], FILL[0][1] - 0.004, FILL[0][2]], in: T(0.17) }); wait(T(0.17));
    line('tuck', 1, T(0.17)); line('pinch', 2, T(0.17)); line('pinch2', 2, T(0.17)); go('fingers', { ...inMagazine(1, 1), on: 'magazine', in: T(0.17) }); wait(T(0.172)); cue('seen', [n, false], 0.01);
    line('thumb', 0, T(0.2), 0.02); go('magazine', { to: FILL[0], in: T(0.25) }); line('pinch', 0, T(0.16), 0.03); line('pinch2', 0, T(0.16), 0.03); wait(T(0.05));
  }

  // ---- loading
  s.chapter('Load');
  to('magazine', MEET, 0.46); hand('left', 'magazine-point', 0.48, { free: true }); wait(0.48); grip(0.45);
  hand('right', 'pistol', 0.5, { free: true }); to('magazine', [[-0.055, 1.09, -0.82], [22, -8, -14]], 0.5, { late: 0.05 }); see(...CLOSE, 0.8); wait(0.5); grip(0.45);
  to('frame', LOOK, 0.62); wait(0.3); go('magazine', { to: under(140), turn: OUT.turn, on: 'frame', in: 0.42 }); wait(0.38);
  go('magazine', { ...OUT, on: 'frame', in: 0.12 }); wait(0.12); line('depth', 110, 0); cue('insert'); line('depth', 24, 0.2); wait(0.17); hand('left', 'magazine-push', 0.16); wait(0.15);
  line('depth', 0, 0.075); go('frame', { to: [0.04, 1.137, -0.845], in: 0.1 }); go('frame', { to: LOOK[0], in: 0.25, late: 0.1 }); wait(0.2);
  tug(true);
  hand('left', 'support', 0.36, { free: true }); wait(0.12); s.chapter('Test fire'); cue('ready'); wait(0.1);
  return s.done();
}
