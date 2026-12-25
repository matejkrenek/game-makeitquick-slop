// What the routines of all pistols have in common: places over the table and the parts where nothing is taken apart, that is clearing, checking, filling the magazine and loading.
// Metres in the world, x to the right, y up, z to the player; degrees [yaw, pitch, roll], see score.js. The weapon points downrange all the time, as anybody at a range wants it.
//   const d = createDesk(how, chance); d.begin(); d.clear(); ...what only this weapon does...; d.check(); d.fill(); d.load(); return d.s.done();
// how = {
//   travel, stop       mm of the slide: all the way, where the stop holds it
//   size               how much smaller than its numbers the weapon is, see `size` in its mechanics
//   well: { at, tilt, length }    the magazine: its place in the weapon, degrees, mm it is pushed in
//   lips: { at: [y, z], lean, ahead, high }    the first round in the magazine: its place, degrees, metres it starts in front of it, metres it lies above before it is pressed
//   flat               metres from the middle of the weapon to its side
//   knoll              places on the mat: frame, magazine and the units that come off
//   grips              names of holds that are not those of the Glock, { magazine: 'magazine-point' }
//   fill, take, over   places of the magazine while it is filled, how the fingers hold a round, metres a round goes over the magazine
//   from               which units lie on which at the start, { barrel: 'slide' }
// }
// chance() = 0 to 1, no two times are the same: things lie a little elsewhere, hands wait and the fingers tap otherwise.
import { createScore } from './score.js';

export const TOP = 0.9825, IN = [0, 0, 0], NONE = [0, 0, 0], ROUNDS = 7;   // the mat, nothing, rounds on the table
export const START = { rounds: 0, chamber: true };                         // an empty magazine and the one round everybody forgets
export const UP = [0, -1], DOWN = [0, 1], CLICK = null;                    // where the mouse goes in an act, see score.js

// Quaternions as [x, y, z, w]
const mul = ([a, b, c, d], [e, f, g, h]) => [d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g];
const half = deg => deg * Math.PI / 360, axis = (x, y, z, deg) => { const s = Math.sin(half(deg)); return [x * s, y * s, z * s, Math.cos(half(deg))]; };
export const quat = ([yaw, pitch, roll]) => mul(mul(axis(0, 1, 0, yaw), axis(1, 0, 0, pitch)), axis(0, 0, 1, roll));
// A turn around a level axis that points `yaw` degrees to the left from downrange, such as a forearm
export const wrung = (turn, yaw, deg) => { const r = yaw * Math.PI / 180; return mul(axis(-Math.sin(r), 0, -Math.cos(r), deg), turn.length === 4 ? turn : quat(turn)); };
export const from = (a, b) => { const [x, y, z, w] = quat(a); return mul([-x, -y, -z, w], quat(b)); };   // how b is turned as seen from a

export const LOOK = [[0.04, 1.125, -0.845], [20, 13, 6]], TUG = [[0.04, 1.115, -0.815], [21, 17, 2]], PORT = [[0.03, 1.15, -0.8], [38, 24, 62]];
export const HANDS = { left: [[-0.13, TOP, -0.745], [-22, 0, 0]], right: [[0.14, TOP, -0.745], [22, 0, 0]] };
export const WIDE = [[0, 1.62, -0.28], [0, 1.04, -0.86], 31], CLOSE = [[0.0, 1.6, -0.34], [0.01, 1.08, -0.84], 25], ROWS = [[-0.01, 1.6, -0.37], [-0.02, 1.07, -0.89], 24], PARTS = [[0, 1.6, -0.38], [-0.01, 1.09, -0.84], 21];
export const row = (i, thick = 0.005, wide = 0.0165) => [[-0.15 + 0.002 * Math.sin(i * 7), TOP + thick, -0.985 - wide * i + 0.001 * Math.sin(i * 5)], [76 + 4 * Math.sin(i * 11), 0, 0]];
const MEET = [[-0.03, 1.1, -0.81], [16, -4, -10]];   // where the magazine goes from one hand to the other

export function createDesk({ size = 1, travel, stop, well, lips, flat, knoll, grips = {}, fill = [[0.02, 1.12, -0.86], [111.5, -19.4, -33.7]], take = [82, -3, 0], over = 0.012, bed = {}, onto }, chance = () => 0.5) {
  const s = createScore(), { go, hand, cue, line, wait, act } = s, some = much => (chance() * 2 - 1) * much, RAD = Math.PI / 180;
  const lies = Object.fromEntries(Object.entries(knoll).map(([name, [[x, y, z], [yaw, ...rest]]]) => [name, [[x + some(0.006), y, z + some(0.006)], [yaw + some(5), ...rest]]]));
  const under = (mm, out = mm / 1000 * size) => [0, well.at[0] - out * Math.cos(well.tilt * RAD), well.at[1] - out * Math.sin(well.tilt * RAD)], OUT = { to: under(well.length), turn: [0, well.tilt, 0] };
  // A round over the lips: press and tuck 0 to 1, up = metres above that
  const inMagazine = (press, tuck, up = 0) => { const r = lips.lean * RAD, z = -lips.ahead * (1 - tuck); return { to: [0, lips.at[0] - z * Math.sin(r) + lips.high * (1 - press) + up, lips.at[1] + z * Math.cos(r)], turn: [0, lips.lean, 0] }; };
  const grip = { magazine: 'magazine', carry: 'magazine-point', fill: 'magazine-fill', round: 'round', support: 'support', ...grips };
  const ROW = i => row(i, bed.thick, bed.wide);
  const d = {
    s, lies, some, grip,
    to: (thing, [at, turn], time, more) => go(thing, { to: at, turn, on: '', in: time, ...more }),
    see: (eye, look, fov, time, late = 0) => { go('eyes', { to: eye, in: time, late }); go('look', { to: look, in: time, late }); line('fov', fov, time, late); },
    hold: (force, late = 0) => cue('sound', ['glove-grip', { force }], late),
    land: (part, force, late) => cue('sound', ['part-land', { part, force }], late),
    begin() {
      see(...WIDE, 0);
      to('frame', [[0.13, TOP + flat, -0.93], [14, 0, 90]], 0); to('left', HANDS.left, 0); to('right', HANDS.right, 0);
      for (const unit in onto) go(unit, { on: onto[unit], in: 0 });
      for (let i = 0; i < ROUNDS; i++) { to('round-' + i, ROW(i), 0); cue('seen', ['round-' + i, true]); }
      hand('left', 'rest-left', 0); hand('right', 'rest-right', 0);
      for (const n of ['slide', 'lock', 'squeeze', 'catch', 'tap', 'tap2', 'tap3', 'tap4']) line(n, 0, 0);
      wait(0.7);
    },
    // The slide back and let go. first = the hand comes from elsewhere, stay = it is not let go
    tug(text, first, { stay = false, quick = 1 } = {}) {
      hand('left', 'slide-pinch', first ? 0.46 : 0.17, { free: first }); wait(first ? 0.46 : 0.18); hold(0.3);
      act(text, DOWN, 'left', () => {
        line('slide', 0, 0); cue('grab'); wait(0.02);
        line('slide', travel, 0.2 / quick); go('frame', { to: TUG[0], turn: TUG[1], in: 0.22 }); wait(0.21 / quick);
      });
      go('frame', { to: LOOK[0], turn: LOOK[1], in: 0.32, late: 0.03 });
      if (!stay) { cue('let', 0, 0.012); hand('left', 'slide-ready', 0.16, { free: true, late: 0.012 }); wait(0.22); }
    },
    trigger() { act('Pull the trigger', CLICK, 'right', () => { cue('pull', true); wait(0.32); cue('pull', false); wait(0.14); }); },
    clear() {
      s.chapter('Clear the weapon');
      hand('right', 'pistol', 0.5); wait(0.44); hold(0.45); wait(0.08);
      to('frame', LOOK, 0.75, { arc: [0, 0.02, 0.02] }); see(...CLOSE, 1.1, 0.1);
      wait(0.42); hand('left', 'magazine-push', 0.5, { free: true }); cue('ease', ['latch', 1, 0.2], 0.25); wait(0.52);
      act('Pull the magazine out', DOWN, 'left', () => {
        cue('catch', true, 0.002); cue('grasp', true, 0.006); line('depth', 0, 0); line('depth', 0.36 * well.length, 0.15, 0.01); go('frame', { to: [0.04, 1.128, -0.847], turn: [19, 11, 10], in: 0.3 }); wait(0.13);
        hand('left', grip.magazine, 0.18); wait(0.15); hold(0.4);
        line('depth', well.length + 1, 0.24); cue('catch', false, 0.1); cue('ease', ['latch', 0, 0.35], 0.05); go('magazine', { ...OUT, on: 'frame', in: 0 }); wait(0.25);
      });
      to('magazine', lies.magazine, 0.62, { arc: [-0.02, 0.02, 0.02], lead: 0.8 }); go('frame', { to: TUG[0], turn: [24, 16, -4], in: 0.7, late: 0.1 }); wait(0.6);
      cue('sound', ['magazine-land', { force: 0.16, load: 0, surface: 'mat', distance: 0.6 }]); wait(0.05);
      // The round in the barrel flies out, the second pull shows that there is no other one
      d.tug('Rack the slide', true); wait(0.1); d.tug('Again, and hold it open', false, { stay: true });
      wait(0.06); line('slide', stop + 0.6, 0.12); wait(0.13); cue('thumb', 1); cue('let', 0, 0.02); cue('thumb', 0, 0.05); wait(0.04);
      hand('left', 'rest-left', 0.6, { free: true }); to('left', HANDS.left, 0);
      to('frame', PORT, 0.55); wait(0.95);                                                      // the eyes look into the empty chamber
      go('frame', { to: [0.035, 1.15, -0.81], turn: [31, 22, 40], in: 0.4 }); wait(0.35);
      hand('left', 'slide-pinch', 0.45); to('frame', LOOK, 0.5); wait(0.46); hold(0.3);
      act('Let the slide go', DOWN, 'left', () => { line('slide', stop, 0); cue('grab'); wait(0.02); line('slide', travel, 0.1); go('frame', { to: TUG[0], turn: TUG[1], in: 0.12 }); wait(0.12); });
      cue('let'); to('frame', LOOK, 0.3); hand('left', 'slide-ready', 0.15, { free: true }); wait(0.3);
      d.trigger();
    },
    // Hands on the table and the fingers wait. It goes on when the player wants
    rest() {
      s.chapter('');
      hand('right', 'rest-right', 0.6, { free: true }); hand('left', 'rest-left', 0.62, { free: true, late: 0.06 }); wait(1.3);
      const taps = [[0], [0, 0.62], [0, 0.55, 1.1], [0.3, 0.86]][Math.floor(chance() * 3.99)];
      for (const [n, t] of [['tap4', 0], ['tap3', 0.07], ['tap2', 0.14], ['tap', 0.21]]) for (const more of taps) { line(n, 1, 0.13, t + more); line(n, 0, 0.09, t + more + 0.13); }
      wait(1.5 + some(0.2));
      act('Put it back together', CLICK, 'right', () => wait(0.05));
    },
    check() {
      s.chapter('Check');
      d.tug('Rack the slide', true); wait(0.04); d.tug('Once more', false, { quick: 1.15 }); d.trigger(); wait(0.05);
      to('frame', [[0.16, TOP + flat, -0.9], [12, 0, 90]], 0.62); hand('left', grip.magazine, 0.62, { free: true }); see(...ROWS, 1.1); wait(0.6); land('frame', 0.4); hold(0.3);
    },
    fill() {
      s.chapter('Fill the magazine');
      to('magazine', MEET, 0.5, { arc: [0, 0.02, 0] }); hand('right', grip.fill, 0.52, { free: true, late: 0.06 }); wait(0.56); hold(0.35);
      for (const n of ['press', 'tuck', 'thumb', 'pinch', 'pinch2']) line(n, 0, 0);
      for (const n of ['rest', 'rest2']) line(n, 1, 0);
      for (let i = 0; i < ROUNDS; i++) {
        const n = 'round-' + i, k = 1.1 + 0.6 * Math.min(1, i / 3), T = x => x / k, [at, turn] = ROW(i);   // quicker with every round
        to('fingers', [[at[0] - 0.004, at[1] + 0.045, at[2] + 0.012], take], i ? T(0.34) : 0); if (!i) { hand('left', grip.round, 0.5, { free: true }); to('magazine', fill, 0.5, { late: 0.06 }); wait(0.46); } else wait(T(0.27));
        go('fingers', { to: at, turn: take, on: '', in: T(0.17) }); wait(T(0.15)); line('pinch', 1, T(0.1)); line('pinch2', 1, T(0.1), 0.02); wait(T(0.09));
        go(n, { on: 'fingers', to: IN, turn: from(take, turn), in: 0 }); go(n, { on: 'fingers', to: IN, turn: NONE, in: T(0.3), late: 0.02 });
        go('fingers', { ...inMagazine(0, 0, over), on: 'magazine', in: T(0.42), arc: [0, 0.03, 0.01] }); wait(T(0.37));
        go('fingers', { ...inMagazine(0, 0), on: 'magazine', in: T(0.13) }); wait(T(0.12));
        act('Press it in, {0} of {1}', DOWN, 'right', () => {
          line('press', 0, 0); line('tuck', 0, 0); cue('offer', i, 0.001); line('thumb', 1, 0.16); line('press', 1, 0.16); go('fingers', { ...inMagazine(1, 0), on: 'magazine', in: 0.16 });
          go('magazine', { to: [fill[0][0], fill[0][1] - 0.004, fill[0][2]], in: 0.16 }); wait(0.16);
          line('tuck', 1, 0.15); line('pinch', 2, 0.15); line('pinch2', 2, 0.15); go('fingers', { ...inMagazine(1, 1), on: 'magazine', in: 0.15 }); wait(0.153);
        }, i + 1, ROUNDS);
        cue('seen', [n, false], 0.01);
        line('thumb', 0, T(0.2), 0.02); go('magazine', { to: fill[0], in: T(0.25) }); line('pinch', 0, T(0.16), 0.03); line('pinch2', 0, T(0.16), 0.03); wait(T(0.05));
      }
    },
    load() {
      s.chapter('Load');
      to('magazine', MEET, 0.46); hand('left', grip.carry, 0.48, { free: true }); wait(0.48); hold(0.45);
      hand('right', 'pistol', 0.5, { free: true }); to('magazine', [[-0.055, 1.09, -0.82], [22, -8, -14]], 0.5, { late: 0.05 }); see(...CLOSE, 0.8); wait(0.5); hold(0.45);
      to('frame', LOOK, 0.62); wait(0.3); go('magazine', { to: under(well.length + 30), turn: OUT.turn, on: 'frame', in: 0.42 }); wait(0.38);
      go('magazine', { ...OUT, on: 'frame', in: 0.12 }); wait(0.12);
      act('Push the magazine in', UP, 'left', () => {
        line('depth', well.length, 0); cue('insert', 0, 0.001); line('depth', 24, 0.2); wait(0.17); hand('left', 'magazine-push', 0.16); wait(0.15);
        line('depth', 0, 0.075); go('frame', { to: [0.04, 1.137, -0.845], in: 0.1 }); wait(0.09);
      });
      go('frame', { to: LOOK[0], in: 0.25 }); wait(0.12);
      d.tug('Rack the slide', true);
      hand('left', grip.support, 0.36, { free: true }); wait(0.12); s.chapter('Test fire'); cue('ready'); wait(0.1);
    }
  };
  const { to, see, hold, land } = d;
  return d;
}
