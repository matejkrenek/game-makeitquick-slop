// What each thing put on a weapon does to recoil and spread: the one place for all of them, muzzles, grips under the barrel, lasers. Sights are only looks, so they are not here. Only numbers, runs in Node.
// Shares that are left with it, what is missing is 1 = as without it. Several things on one weapon are multiplied (`stats` of an option, helpOf() in engine/3d/afterkick.js):
//   rise: how far a shot throws the weapon and the aim up, side: how far aside, shove: how hard it pushes back and shakes the view, spread: of all bullets, hip: only of what comes on top when shooting from the hip
// A new thing = a line here by its id and `stats: STATS[id]` in its option. The Database view (Attachments) and the loadout then have it by themselves.
// A thing on the muzzle also has a line in muzzle/devices.js, weight and gas, from which the engine works out more of `rise`, `shove` and `spread`. This comes on top
import { tr } from '../lang/index.js';
import { helpOf } from '../engine/3d/afterkick.js';
import { createMuzzleDevice } from '../engine/3d/muzzle-device.js';

export const STATS = {
  // Bullets closer together and a little less climb, which it has from its weight
  suppressor: { spread: 0.75 },
  // Against recoil
  compensator: { side: 0.6 },
  brake: { side: 0.8 },
  weight: {},
  // On a shotgun: the pellets of one shot stay together, or go to the sides, that one is `wide` and `flat` of its device
  choke: { spread: 0.5 },
  duckbill: {},
  // Grips under the handguard, only against recoil: a little of everything, mostly aside, mostly up
  'grip-stubby': { rise: 0.9, side: 0.9, shove: 0.95 },
  'grip-angled': { rise: 0.88, side: 0.6 },
  'grip-vertical': { rise: 0.75, side: 0.9, shove: 0.92 },
  // The dot shows where the weapon points without its sights. A light is not here, it only helps to see and dazzles, see rail/beams.js
  laser: { hip: 0.45 }
};

// All of it for one thing on one weapon, with what the engine works out: { rise, side, shove, spread, hip }
export function effectOf(option, { shooting, mechanics }) {
  const can = option.device && createMuzzleDevice(option.device, { body: shooting.body, speed: mechanics.bullet.speed / 1000 });
  return helpOf([can && { rise: can.rise, side: can.rise, shove: can.shove, spread: can.spread }, option.stats]);
}
// The same as words for the loadout, '' = only looks: 'recoil -57 %, spread -25 %'. What keeps a weapon mostly from jumping aside says that too
export function sayEffect(option, data) {
  const e = effectOf(option, data), part = (name, share) => Math.abs(share - 1) < 0.005 ? null : `${name} ${share < 1 ? '-' : '+'}${Math.round(Math.abs(share - 1) * 100)} %`;
  return [part(tr('recoil'), e.rise) ?? part(tr('push'), e.shove), !option.device && e.side < e.rise - 0.05 && part(tr('aside'), e.side), part(tr('spread'), e.spread), part(tr('from the hip'), e.hip), option.device?.wide > 1 && tr('pellets to the sides')].filter(Boolean).join(', ');
}
