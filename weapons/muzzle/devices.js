// What the things on the muzzle do to a shot. Only numbers, runs in Node. The meaning of each is described at the top of 3d/muzzle-device.js of the engine, `long` = m from the end of the barrel to their own.
// felt = made stronger than it really is, so that everyone is known at the first shot. reach = m from the wrist to its middle. So much the engine works out from them on the Glock: how much of the climb of the muzzle, of the push back and of the scatter is left
export const DEVICES = {
  // Quiet, the climb 58 %. Slow to turn, hits lie 6 mm lower at 10 m
  suppressor: { long: 0.138, mass: 0.23, reach: 0.275, quiet: 30, keeps: 0.7, gain: 0.01, sag: 0.0006, back: 2.2, warm: 40 },
  // Fire and gas go up and hold the muzzle down: it hardly climbs and is back at once, but the fire is right in front of the sights
  compensator: { long: 0.037, mass: 0.075, reach: 0.225, up: 0.55, quiet: -2, flash: 0.6, smoke: 0.8, jet: 1.7, felt: { rise: 0.45, shove: 1.1, pace: 1.25 } },
  // Gas hits its walls and goes to the sides, so the weapon is pushed forward: hardly any push back, and it climbs a little less. The loudest of all
  brake: { long: 0.046, mass: 0.09, reach: 0.23, keeps: 1.35, up: 0.06, side: 0.7, quiet: -9, flash: 0.45, smoke: 0.6, jet: 2, felt: { rise: 0.9, shove: 0.4 } },
  // Heavy metal and nothing else: the hands are calm and bullets go closer together. It swings up and back slowly and comes up to the eyes late
  weight: { long: 0.058, mass: 0.32, reach: 0.235, spread: 0.25, steady: 0.15, felt: { shove: 0.8, pace: 0.6 } }
};
// The same for long weapons, where it sits much further from the shoulder they turn around
export const LONG = {
  // Pellets stay closer together, by STATS in weapons/stats.js. A little of the gas goes out through its holes
  choke: { long: 0.064, mass: 0.12, reach: 0.87, side: 0.25, flash: 0.75, smoke: 0.9 },
  // The mouth is a wide slot: pellets go far to the sides and hardly up and down, and so does the fire
  duckbill: { long: 0.092, mass: 0.2, reach: 0.88, wide: 2.4, flat: 0.3, side: 0.55, flash: 0.9, jet: 1.4 },
  // As on a pistol, but a rifle has far more gas, so less of it is enough. Loud
  brake: { long: 0.066, mass: 0.12, reach: 0.8, keeps: 1, up: 0.02, side: 0.7, quiet: -9, flash: 0.45, smoke: 0.6, jet: 2, felt: { shove: 0.6 } }
};
// Those of pistols on the MP5: the stock is at the shoulder, so everything is further from what it turns around and a little gas has a long arm
const further = (device, more) => ({ ...device, reach: 0.69, ...more });
export const STOCKED = {
  suppressor: further(DEVICES.suppressor, { reach: 0.73 }),
  compensator: further(DEVICES.compensator, { up: 0.15, felt: { rise: 0.7, shove: 1.1, pace: 1.15 } }),
  brake: further(DEVICES.brake, { up: 0.02, felt: { rise: 0.95, shove: 0.5 } }),
  weight: further(DEVICES.weight)
};
