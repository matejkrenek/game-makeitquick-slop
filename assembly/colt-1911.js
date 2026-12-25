// How a Colt 1911 comes apart without a tool: the slide stop out, the slide off with everything in it, then the spring, the bushing and the barrel forward out of it. Everything else is in desk.js
import { CLOSE, DOWN, IN, LOOK, NONE, PARTS, TOP, UP, WIDE, createDesk, wrung } from './desk.js';
import { colt } from './grips.js';

export const holds = colt, spring = { rods: ['recoil_guide'], coils: 'recoil_spring', length: 102 };
const RAIL = 60, NOTCH = 9, HIGH = 0.0164, FLIP = -40, LEFT = [-1, 0], RIGHT = [1, 0];       // NOTCH = how far back the slide stop goes out
const PIN = [[0.03, 1.115, -0.82], [10, 8, -40]], PULL = [[0.05, 1.1, -0.83], [22, 4, -8]];
const PALM = [[-0.055, 1.11, -0.82], [-56, 2, 200]], DROOP = [[-0.055, 1.125, -0.82], [-56, -24, 200]], RISE = [[-0.055, 1.105, -0.82], [-56, 24, 200]];   // the slide upside down in the left palm, its muzzle down and up
const how = {
  travel: 50, stop: 48.4, flat: HIGH, bed: { thick: 0.0061, wide: 0.018 },
  well: { at: [-0.0102, 0.0239], tilt: -17, length: 118 }, lips: { at: [-0.00474, 0.01549], lean: 17, ahead: 0.022, high: 0.0065 },
  grips: { carry: 'magazine-point' },
  onto: { slide: 'frame', slide_stop: 'frame', recoil: 'slide', bushing: 'slide', barrel: 'slide' },
  knoll: {
    frame: [[0.21, TOP + HIGH, -0.93], [4, 0, 90]], slide: [[-0.085, TOP + 0.0241, -0.94], [6, 0, 0]], magazine: [[-0.2, TOP + 0.0077, -0.87], [34, 0, -90]],
    recoil: [[0.03, TOP - 0.0068, -0.955], [-86, 0, 180]], barrel: [[0.02, TOP + 0.0087, -1.02], [-86, 0, 180]], bushing: [[-0.07, TOP + 0.0096, -0.9], [-84, 0, 180]], slide_stop: [[-0.02, TOP + 0.0237, -0.9], [24, 0, 3]]
  }
};

export function routine({ chance } = {}) {
  const d = createDesk(how, chance), { s, to, see, hold, land, lies } = d, { go, hand, cue, line, wait, act } = s, side = wrung(PALM[1], FLIP, 90);
  d.begin();
  line('poke', 0, 0);
  d.clear();

  s.chapter('Slide stop out');
  to('frame', PIN, 0.55); hand('left', 'slide-pinch', 0.5); hand('right', 'pistol-poke', 0.3); see([0, 1.6, -0.36], [0.02, 1.09, -0.84], 23, 0.8); wait(0.52); hold(0.3);
  act('Slide back a little, push the pin', DOWN, 'left', () => {
    line('slide', 0, 0); cue('unlock', true, 0.001); cue('grab', 0, 0.002); line('slide', NOTCH, 0.24, 0.002); wait(0.24); line('poke', 1, 0.14); wait(0.1);
    cue('take', 'slide_stop'); go('slide_stop', { to: [-0.006, 0, 0], turn: NONE, on: 'frame', in: 0.08 }); wait(0.1);
  });
  line('slide', 0, 0.2); line('poke', 0, 0.2); wait(0.2); cue('let'); hand('right', 'pistol', 0.2);
  hand('left', 'stop-pinch', 0.42, { free: true }); wait(0.42); hold(0.2);
  act('Pull the slide stop out', LEFT, 'left', () => { go('slide_stop', { to: [-0.036, 0, 0], turn: [0, 0, 0], on: 'frame', in: 0.3 }); wait(0.3); });
  to('slide_stop', lies.slide_stop, 0.55, { arc: [-0.02, 0.02, 0] }); to('frame', PULL, 0.6, { late: 0.12 }); wait(0.52); land('slide_stop', 0.35);

  s.chapter('Slide off');
  hand('left', 'slide-off', 0.48, { free: true }); wait(0.48); hold(0.35); see(...CLOSE, 1);
  act('Push the slide off', UP, 'left', () => { cue('grab'); line('slide', 0, 0); go('frame', { to: [0.075, 1.09, -0.81], turn: [24, 0, -6], in: 0.5 }); line('slide', -RAIL - 1, 0.42); go('slide', { to: [0, 0, -RAIL / 1000], turn: NONE, on: 'frame', in: 0 }); wait(0.42); });
  go('slide', { to: [0, 0.002, -0.15], turn: NONE, on: 'frame', in: 0.24 }); wait(0.13);
  go('slide', { to: [-0.05, 1.13, -0.83], turn: side, on: '', in: 0.42 }); to('frame', lies.frame, 0.75, { late: 0.02, arc: [0.03, 0.02, 0] }); wait(0.3);
  to('slide', PALM, 0.5); wait(0.42); land('frame', 0.35); see(...PARTS, 0.8);

  s.chapter('Spring, bushing and barrel out');
  hand('right', 'spring-pinch', 0.52, { free: true }); wait(0.52); hold(0.25);
  act('Press the spring and lift it out', UP, 'right', () => {
    line('squeeze', 7, 0.22); wait(0.22); cue('take', 'recoil');
    go('recoil', { to: [0, -0.01, 0.008], turn: [0, -7, 0], on: 'slide', in: 0.16 }); wait(0.12); go('recoil', { to: [0, -0.026, 0.05], turn: [0, -14, 0], on: 'slide', in: 0.24 }); wait(0.2);
  });
  line('squeeze', 0, 0.16); to('recoil', lies.recoil, 0.62, { arc: [0, 0.03, 0] }); wait(0.58); land('recoil', 0.4);
  hand('right', 'bushing-pinch', 0.46, { free: true, late: 0.03 }); go('look', { to: [0.01, 1.09, -0.86], in: 0.5 }); wait(0.52); hold(0.25);
  act('Turn the bushing and pull it off', RIGHT, 'right', () => {
    cue('take', 'bushing', 0.001); go('bushing', { to: IN, turn: [0, 0, 32], on: 'slide', in: 0.2 }); wait(0.18); go('bushing', { to: [0, 0, -0.034], turn: [0, 0, 32], on: 'slide', in: 0.22 }); wait(0.2);
  });
  to('bushing', lies.bushing, 0.56, { arc: [0, 0.02, 0] }); wait(0.53); land('bushing', 0.3);
  // The muzzle goes down and the barrel slides into the fingers by itself
  cue('take', 'barrel'); to('slide', DROOP, 0.42); go('barrel', { to: [0, 0, -0.045], turn: NONE, on: 'slide', in: 0.4, late: 0.2 }); hand('right', 'barrel-pull', 0.5, { free: true }); wait(0.62); hold(0.3);
  act('Pull the barrel out', RIGHT, 'right', () => { go('barrel', { to: [0, 0, -0.15], turn: NONE, on: 'slide', in: 0.34 }); wait(0.34); });
  to('barrel', lies.barrel, 0.7, { arc: [0, 0.03, 0] }); wait(0.14);
  go('slide', { to: [-0.09, 1.1, -0.87], turn: side, in: 0.4 }); wait(0.3); to('slide', lies.slide, 0.46); see(...WIDE, 1.2); wait(0.24); land('barrel', 0.45); wait(0.2); land('slide', 0.45);
  d.rest();

  s.chapter('Barrel, bushing and spring in');
  hand('left', 'slide-off', 0.52); hand('right', 'barrel-pull', 0.56, { late: 0.1 }); see(...PARTS, 1.1, 0.2); wait(0.5); hold(0.35);
  go('slide', { to: [-0.08, 1.1, -0.86], turn: side, in: 0.42 }); wait(0.12); go('barrel', { to: [0.07, 1.14, -0.9], turn: [-60, 0, 190], on: '', in: 0.45 }); wait(0.2); to('slide', PALM, 0.46); wait(0.34);
  go('barrel', { to: [0, 0, -0.15], turn: NONE, on: 'slide', in: 0.36 }); wait(0.36);
  act('Slide the barrel in', LEFT, 'right', () => { go('barrel', { to: [0, 0, -0.045], turn: NONE, on: 'slide', in: 0.34 }); wait(0.34); });
  to('slide', RISE, 0.34); go('barrel', { to: IN, turn: NONE, on: 'slide', in: 0.26, late: 0.1 }); hand('right', 'bushing-pinch', 0.55, { free: true }); cue('put', 'barrel', 0.36); wait(0.4); to('slide', PALM, 0.4); wait(0.14); hold(0.2);
  go('bushing', { to: [0, 0, -0.034], turn: [0, 0, 32], on: 'slide', in: 0.5, arc: [0, 0.03, 0] }); wait(0.5);
  act('Push the bushing on and turn it', LEFT, 'right', () => { go('bushing', { to: IN, turn: [0, 0, 32], on: 'slide', in: 0.22 }); wait(0.2); go('bushing', { to: IN, turn: NONE, on: 'slide', in: 0.2 }); wait(0.2); cue('put', 'bushing'); wait(0.01); });
  hand('right', 'spring-pinch', 0.5, { free: true }); wait(0.48); hold(0.25);
  go('recoil', { to: [0, -0.026, 0.05], turn: [0, -14, 0], on: 'slide', in: 0.6, arc: [0, 0.03, 0] }); wait(0.6);
  act('Press the spring in', DOWN, 'right', () => { line('squeeze', 7, 0.3); go('recoil', { to: [0, -0.007, 0.004], turn: [0, -4, 0], on: 'slide', in: 0.28 }); wait(0.26); go('recoil', { to: IN, turn: NONE, on: 'slide', in: 0.12 }); wait(0.12); cue('put', 'recoil'); wait(0.01); });
  line('squeeze', 0, 0.09); wait(0.14);

  s.chapter('Slide on');
  hand('right', 'pistol', 0.52, { free: true }); see(...CLOSE, 0.9); wait(0.3); go('slide', { to: [-0.05, 1.13, -0.85], turn: side, on: '', in: 0.42 }); wait(0.2); hold(0.45);
  to('frame', PULL, 0.6, { arc: [0.02, 0.02, 0] }); wait(0.2); go('slide', { to: [0, 0.002, -0.14], turn: NONE, on: 'frame', in: 0.52 }); wait(0.5);
  go('slide', { to: [0, 0, -RAIL / 1000], turn: NONE, on: 'frame', in: 0.24 }); wait(0.26);
  act('Pull the slide on', DOWN, 'left', () => { line('slide', -RAIL, 0); cue('put', 'slide', 0.001); line('slide', 0.5, 0.42, 0.01); wait(0.46); });
  cue('let', 0, 0.02); wait(0.06); to('frame', PIN, 0.5, { late: 0.25 }); hand('left', 'stop-pinch', 0.5, { free: true }); wait(0.5); hold(0.2);
  go('slide_stop', { to: [-0.036, 0, 0], turn: NONE, on: 'frame', in: 0.55, arc: [-0.02, 0.03, 0] }); wait(0.56);
  act('Push the slide stop in', RIGHT, 'left', () => { go('slide_stop', { to: [-0.004, 0, 0], turn: NONE, on: 'frame', in: 0.24 }); wait(0.22); go('slide_stop', { to: IN, turn: NONE, on: 'frame', in: 0.08 }); wait(0.08); cue('put', 'slide_stop'); cue('unlock', false, 0.002); wait(0.01); });
  to('frame', LOOK, 0.4, { late: 0.1 }); wait(0.1);
  d.check(); d.fill(); d.load();
  return s.done();
}
