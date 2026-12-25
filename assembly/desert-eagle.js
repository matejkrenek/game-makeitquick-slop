// How a Desert Eagle comes apart: the lock turned, the barrel up and off, the slide forward with the springs in it. Everything else is in desk.js
import { CLOSE, DOWN, IN, LOOK, NONE, PARTS, TOP, UP, WIDE, createDesk, wrung } from './desk.js';
import { SIZE } from '../weapons/desert-eagle/mechanics.js';
import { deagle } from './grips.js';

export const holds = deagle, spring = { rods: ['recoil_rods'], coils: 'recoil_springs', length: 70.5 };
const RAIL = 60, FRONT = -RAIL * SIZE / 1000, HIGH = 0.0176, FLIP = -40;
const LOCK = [[0.03, 1.1, -0.82], [4, 10, -34]], LIFT = [[0.065, 1.075, -0.775], [18, 6, -6]], PULL = [[0.05, 1.1, -0.83], [22, 4, -8]];
const PALM = [[-0.055, 1.11, -0.82], [-56, 2, 200]];                                       // the slide upside down in the left palm
const how = {
  size: SIZE, travel: 67, stop: 65, flat: HIGH, bed: { thick: 0.0059, wide: 0.0175 },
  well: { at: [-0.0128, 0.031], tilt: -13, length: 118 }, lips: { at: [-0.00392, 0.01698], lean: 16, ahead: 0.0225, high: 0.0065 },
  grips: { carry: 'magazine' },
  onto: { slide: 'frame', recoil: 'slide', barrel: 'frame' },
  knoll: {
    frame: [[0.21, TOP + HIGH, -0.93], [4, 0, 90]], slide: [[-0.085, TOP + 0.0234, -0.95], [6, 0, 0]], magazine: [[-0.2, TOP + 0.0127, -0.87], [34, 0, -90]],
    recoil: [[0.035, TOP - 0.0174, -0.965], [-86, 0, 180]], barrel: [[-0.005, TOP + 0.0259, -0.93], [5, 0, 0]]
  }
};

export function routine({ chance } = {}) {
  const d = createDesk(how, chance), { s, to, see, hold, land, lies } = d, { go, hand, cue, line, wait, act } = s, side = wrung(PALM[1], FLIP, 90);
  d.begin();
  d.clear();

  s.chapter('Barrel off');
  to('frame', LOCK, 0.6); hand('left', 'strip-catch', 0.6, { free: true }); see([0, 1.6, -0.36], [0.02, 1.08, -0.84], 23, 0.8); wait(0.62); hold(0.35);
  act('Press the button, turn the lock', DOWN, 'left', () => { line('catch', 1, 0.14); wait(0.14); line('lock', 1, 0.26); wait(0.26); cue('unlock', true); wait(0.02); });
  line('catch', 0, 0.2); wait(0.06);
  to('frame', LIFT, 0.55); hand('left', 'barrel-off', 0.5, { free: true }); wait(0.56); hold(0.45);
  act('Lift the barrel off', UP, 'left', () => {
    cue('take', 'barrel', 0.001); go('barrel', { to: [0, 0, -0.008], turn: NONE, on: 'frame', in: 0.18 }); wait(0.16); go('barrel', { to: [0, 0.045, -0.018], turn: [0, 4, 0], on: 'frame', in: 0.3 }); wait(0.26);
  });
  to('barrel', lies.barrel, 0.75, { arc: [0, 0.03, 0] }); wait(0.7); land('barrel', 0.6);

  s.chapter('Slide off');
  hand('left', 'slide-off', 0.5, { free: true }); to('frame', PULL, 0.5); wait(0.52); hold(0.35); see(...CLOSE, 1);
  act('Push the slide off', UP, 'left', () => { cue('grab'); line('slide', 0, 0); go('frame', { to: [0.075, 1.09, -0.81], turn: [24, 0, -6], in: 0.5 }); line('slide', -RAIL - 1, 0.42); go('slide', { to: [0, 0, FRONT], turn: NONE, on: 'frame', in: 0 }); wait(0.42); });
  go('slide', { to: [0, 0.002, -0.14], turn: NONE, on: 'frame', in: 0.24 }); wait(0.13);
  go('slide', { to: [-0.05, 1.13, -0.83], turn: side, on: '', in: 0.42 }); to('frame', lies.frame, 0.75, { late: 0.02, arc: [0.03, 0.02, 0] }); wait(0.3);
  to('slide', PALM, 0.5); wait(0.42); land('frame', 0.45); see(...PARTS, 0.8);

  s.chapter('Springs out');
  hand('right', 'spring-pinch', 0.52, { free: true }); wait(0.52); hold(0.25);
  act('Press the springs and lift them out', UP, 'right', () => {
    go('slide', { to: [-0.057, 1.107, -0.82], in: 0.2 }); line('squeeze', 6.5, 0.22); wait(0.22); cue('take', 'recoil');
    go('recoil', { to: [0, -0.018, 0.004], turn: [0, -6, 0], on: 'slide', in: 0.24 }); go('slide', { to: PALM[0], in: 0.3 }); wait(0.21);
  });
  line('squeeze', 0, 0.16); to('recoil', lies.recoil, 0.62, { arc: [0, 0.03, 0] }); wait(0.2);
  go('slide', { to: [-0.09, 1.1, -0.87], turn: side, in: 0.4 }); wait(0.3); to('slide', lies.slide, 0.46); see(...WIDE, 1.2); wait(0.1); land('recoil', 0.4); wait(0.34); land('slide', 0.5);
  d.rest();

  s.chapter('Springs in');
  hand('left', 'slide-off', 0.52); hand('right', 'spring-pinch', 0.56, { late: 0.1 }); see(...PARTS, 1.1, 0.2); wait(0.5); hold(0.35);
  go('slide', { to: [-0.08, 1.1, -0.86], turn: side, in: 0.42 }); wait(0.12); go('recoil', { to: [0.03, 1.15, -0.8], turn: [-62, 4, 190], on: '', in: 0.45 }); wait(0.2); to('slide', PALM, 0.46); wait(0.34);
  go('recoil', { to: [0, -0.024, 0.004], turn: [0, -7, 0], on: 'slide', in: 0.36 }); wait(0.36);
  act('Press the springs in', DOWN, 'right', () => { line('squeeze', 6.5, 0.2); go('recoil', { to: [0, -0.006, 0], turn: [0, -2, 0], on: 'slide', in: 0.26 }); wait(0.24); go('recoil', { to: IN, turn: NONE, on: 'slide', in: 0.12 }); wait(0.12); cue('put', 'recoil'); wait(0.01); });
  line('squeeze', 0, 0.09); wait(0.14);

  s.chapter('Slide on');
  hand('right', 'pistol', 0.52, { free: true }); see(...CLOSE, 0.9); wait(0.3); go('slide', { to: [-0.05, 1.13, -0.85], turn: side, on: '', in: 0.42 }); wait(0.2); hold(0.45);
  to('frame', PULL, 0.6, { arc: [0.02, 0.02, 0] }); wait(0.2); go('slide', { to: [0, 0.002, -0.13], turn: NONE, on: 'frame', in: 0.52 }); wait(0.5);
  go('slide', { to: [0, 0, FRONT], turn: NONE, on: 'frame', in: 0.24 }); wait(0.26);
  act('Pull the slide on', DOWN, 'left', () => { line('slide', -RAIL, 0); cue('put', 'slide', 0.001); line('slide', 0.5, 0.42, 0.01); wait(0.46); });
  cue('let', 0, 0.02); wait(0.06);

  s.chapter('Barrel on');
  hand('left', 'barrel-off', 0.5, { free: true }); to('frame', LIFT, 0.5); wait(0.5); hold(0.45);
  go('barrel', { to: [0, 0.045, -0.018], turn: [0, 4, 0], on: 'frame', in: 0.65, arc: [0, 0.03, 0] }); wait(0.65);
  act('Set the barrel on', DOWN, 'left', () => {
    go('barrel', { to: [0, 0, -0.008], turn: NONE, on: 'frame', in: 0.3 }); wait(0.28); go('barrel', { to: IN, turn: NONE, on: 'frame', in: 0.16 }); wait(0.16); cue('put', 'barrel'); wait(0.01);
  });
  to('frame', LOCK, 0.5); hand('left', 'strip-catch', 0.5, { free: true }); wait(0.52); hold(0.3);
  act('Turn the lock back', UP, 'left', () => { line('catch', 1, 0.12); line('lock', 0, 0.28); wait(0.27); cue('unlock', false); wait(0.02); });
  line('catch', 0, 0.2); to('frame', LOOK, 0.4); wait(0.1);
  d.check(); d.fill(); d.load();
  return s.done();
}
