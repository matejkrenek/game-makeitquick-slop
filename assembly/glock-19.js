// How a Glock 19 comes apart and goes together, the CZ P-10 C and the Walther PDP are the same inside. Everything else is in desk.js
import { CLOSE, DOWN, IN, LOOK, NONE, PARTS, TOP, UP, WIDE, createDesk, wrung } from './desk.js';

const RAIL = 60, HIGH = 0.0158, FLIP = -40;                                               // mm of the rails; half of its width; where the left forearm points while it turns the slide over
const LOCK = [[0.03, 1.1, -0.82], [4, 10, -34]], PULL = [[0.05, 1.1, -0.83], [22, 4, -8]];
const PALM = [[-0.055, 1.11, -0.82], [-56, 2, 200]];                                       // the slide upside down in the left palm
const how = {
  travel: 42, stop: 39, flat: HIGH,
  well: { at: [-0.0094, 0.0178], tilt: -22, length: 110 }, lips: { at: [-0.00558, 0.013815], lean: 20.5, ahead: 0.019, high: 0.0055 },
  onto: { slide: 'frame', recoil: 'slide', barrel: 'slide' },
  knoll: { frame: [[0.2, TOP + HIGH, -0.93], [4, 0, 90]], slide: [[-0.075, TOP + 0.0212, -0.94], [6, 0, 0]], recoil: [[0.035, TOP - 0.008, -0.95], [-86, 0, 180]], barrel: [[0.035, TOP + 0.0106, -1.02], [-86, 0, 180]], magazine: [[-0.2, TOP + 0.0115, -0.87], [34, 0, -90]] }
};

export function routine({ chance } = {}) {
  const d = createDesk(how, chance), { s, to, see, hold, land, lies } = d, { go, hand, cue, line, wait, act } = s, side = wrung(PALM[1], FLIP, 90);
  d.begin();
  d.clear();

  s.chapter('Slide off');
  to('frame', LOCK, 0.6); hand('left', 'strip-catch', 0.6, { free: true }); hand('right', 'over-slide', 0.55, { late: 0.12 }); see([0.0, 1.6, -0.36], [0.02, 1.08, -0.84], 23, 0.8); wait(0.7); hold(0.4);
  act('Slide back, press the lock', DOWN, 'right', () => {
    line('slide', 0, 0); cue('grab'); line('slide', 3.1, 0.2); wait(0.2); line('catch', 1, 0.14); wait(0.12); line('lock', 1, 0.15); wait(0.16); cue('unlock', true); wait(0.06);
  });
  line('slide', -4, 0.3); wait(0.14); cue('unlock', false); line('lock', 0, 0.12); line('catch', 0, 0.2, 0.1); wait(0.18);
  hand('right', 'pistol', 0.42, { free: true }); wait(0.12); to('frame', PULL, 0.6); hand('left', 'slide-off', 0.46, { free: true, late: 0.14 }); wait(0.62); hold(0.35);
  see(...CLOSE, 1);
  act('Push the slide off', UP, 'left', () => { go('frame', { to: [0.075, 1.09, -0.81], turn: [24, 0, -6], in: 0.5 }); line('slide', -RAIL - 1, 0.42); go('slide', { to: [0, 0, -RAIL / 1000], turn: NONE, on: 'frame', in: 0 }); wait(0.42); });
  go('slide', { to: [0, 0.004, -0.13], turn: NONE, on: 'frame', in: 0.22 }); wait(0.1);
  go('slide', { to: [-0.05, 1.13, -0.83], turn: side, on: '', in: 0.42 }); to('frame', lies.frame, 0.75, { late: 0.02, arc: [0.03, 0.02, 0] }); wait(0.3);
  to('slide', PALM, 0.5); wait(0.42); land('frame', 0.35); see(...PARTS, 0.8);

  s.chapter('Spring and barrel out');
  hand('right', 'spring-pinch', 0.52, { free: true }); wait(0.52); hold(0.25);
  act('Press the spring and lift it out', UP, 'right', () => {
    go('slide', { to: [-0.057, 1.107, -0.82], in: 0.2 }); line('squeeze', 6.5, 0.22); wait(0.22); cue('take', 'recoil');
    go('recoil', { to: [0, -0.015, 0.001], turn: [0, -5, 0], on: 'slide', in: 0.2 }); go('slide', { to: PALM[0], in: 0.3 }); wait(0.17);
  });
  line('squeeze', 0, 0.16);
  to('recoil', lies.recoil, 0.62, { arc: [0, 0.03, 0] }); go('look', { to: [0.0, 1.07, -0.86], in: 0.5 }); wait(0.58); land('recoil', 0.4);
  hand('right', 'barrel-pinch', 0.46, { free: true, late: 0.03 }); go('look', { to: [-0.01, 1.09, -0.84], in: 0.5 }); wait(0.52); hold(0.25);
  act('Lift the barrel out', UP, 'right', () => {
    cue('take', 'barrel', 0.001); go('barrel', { to: [0, -0.008, 0.004], turn: [0, 7, 0], on: 'slide', in: 0.2 }); wait(0.13);
    go('barrel', { to: [0, -0.026, 0.045], turn: [0, 9, 0], on: 'slide', in: 0.26 }); wait(0.18);
  });
  go('barrel', { to: [0.03, 1.19, -0.78], turn: wrung([-56, 10, 180], 48, 62), on: '', in: 0.5 }); wait(0.62);
  to('barrel', lies.barrel, 0.62, { arc: [0, 0.02, 0] }); wait(0.12);
  go('slide', { to: [-0.09, 1.1, -0.87], turn: side, in: 0.36 }); wait(0.26); to('slide', lies.slide, 0.46); see(...WIDE, 1.2); wait(0.2); land('barrel', 0.45); wait(0.24); land('slide', 0.45);
  d.rest();

  s.chapter('Barrel and spring in');
  hand('left', 'slide-off', 0.52); hand('right', 'barrel-pinch', 0.56, { late: 0.1 }); see(...PARTS, 1.1, 0.2); wait(0.5); hold(0.35);
  go('slide', { to: [-0.08, 1.1, -0.86], turn: side, in: 0.42 }); wait(0.12); go('barrel', { to: [0.03, 1.17, -0.8], turn: [-68, 12, 184], on: '', in: 0.5 }); wait(0.2); to('slide', PALM, 0.46); wait(0.36);
  go('barrel', { to: [0, -0.026, 0.045], turn: [0, 9, 0], on: 'slide', in: 0.34 }); wait(0.34);
  act('Put the barrel in', DOWN, 'right', () => { go('barrel', { to: [0, -0.008, 0.004], turn: [0, 7, 0], on: 'slide', in: 0.24 }); wait(0.2); go('barrel', { to: IN, turn: NONE, on: 'slide', in: 0.16 }); wait(0.16); cue('put', 'barrel'); wait(0.01); });
  go('slide', { to: [-0.055, 1.106, -0.82], in: 0.08 }); go('slide', { to: PALM[0], in: 0.2, late: 0.08 }); wait(0.1);
  hand('right', 'spring-pinch', 0.5, { free: true }); wait(0.48); hold(0.25);
  go('recoil', { to: [0, -0.022, 0.003], turn: [0, -7, 0], on: 'slide', in: 0.6, arc: [0, 0.03, 0] }); wait(0.6);
  act('Press the spring in', DOWN, 'right', () => { line('squeeze', 6.5, 0.2); go('recoil', { to: [0, -0.006, 0], turn: [0, -2, 0], on: 'slide', in: 0.24 }); wait(0.22); go('recoil', { to: IN, turn: NONE, on: 'slide', in: 0.12 }); wait(0.12); cue('put', 'recoil'); wait(0.01); });
  line('squeeze', 0, 0.09); wait(0.14);

  s.chapter('Slide on');
  hand('right', 'pistol', 0.52, { free: true }); see(...CLOSE, 0.9); wait(0.3); go('slide', { to: [-0.05, 1.13, -0.85], turn: side, on: '', in: 0.42 }); wait(0.2); hold(0.45);
  to('frame', PULL, 0.6, { arc: [0.02, 0.02, 0] }); wait(0.2); go('slide', { to: [0, 0.003, -0.115], turn: NONE, on: 'frame', in: 0.52 }); wait(0.5);
  go('slide', { to: [0, 0, -RAIL / 1000], turn: NONE, on: 'frame', in: 0.2 }); wait(0.22);
  act('Pull the slide on', DOWN, 'left', () => { line('slide', -RAIL, 0); cue('put', 'slide', 0.001); line('slide', 12, 0.44, 0.01); wait(0.46); });
  cue('let', 0, 0.02); wait(0.06); to('frame', LOOK, 0.4);
  d.check(); d.fill(); d.load();
  return s.done();
}
