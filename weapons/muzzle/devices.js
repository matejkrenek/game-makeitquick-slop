// What the things on the muzzle do to a shot. Only numbers, runs in Node. The meaning of each is described at the top of 3d/muzzle-device.js of the engine, `long` = m from the end of the barrel to their own.
// reach = m from the wrist to its middle. So much the engine works out from them on the Glock: how much of the climb of the muzzle, of the push back and of the scatter is left
export const DEVICES = {
  // Quiet, the climb 58 %. Slow to turn, hits lie 6 mm lower at 10 m
  suppressor: { long: 0.138, mass: 0.23, reach: 0.275, quiet: 30, keeps: 0.7, gain: 0.01, sag: 0.0006, back: 2.2, warm: 40 },
  // Fire and gas go up and hold the muzzle down, the climb about a half. The fire is right in front of the sights
  compensator: { long: 0.037, mass: 0.075, reach: 0.225, up: 0.55, quiet: -2, smoke: 0.8 },
  // Gas hits its walls and goes to the sides, so the weapon is pushed forward: the push 80 %. The loudest of all
  brake: { long: 0.046, mass: 0.09, reach: 0.23, keeps: 1.35, up: 0.06, side: 0.7, quiet: -6, flash: 0.75, smoke: 0.6 },
  // Heavy metal and nothing else: the hands are calm and bullets go closer together, but it comes up to the eyes late
  weight: { long: 0.058, mass: 0.2, reach: 0.235, spread: 0.45, steady: 0.5 }
};
