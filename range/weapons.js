// Weapons the player can choose from, in the order of the menu. Only those in IN_GAME are played, and of them data/shown.js may hide some from the player
//   data = what createFirearm of the engine takes, full = rounds in a magazine, reload and unload = moves from moves.js, inspect = from inspects.js, sights = what the loadout offers for it, muzzles = what K screws on its barrel, grips = what is under its handguard for the left hand, rails = the laser and the light it can carry, L switches them, idle = small moves of the hands from idle.js while the player only stands
//   slot = 'long' for a long weapon, otherwise it is a pistol: the player takes one of each, see loadout.js
//   small = it takes the place of a long weapon but hands hold it as a pistol: it has no stock and nobody is pushed away with it across the body
//   slim = m a long weapon stays further from somebody it is pushed against than an AK does, others see it, see shove.js
//   from, under = where a new magazine comes from and what it goes through, metres from the place where it goes in. fills = its magazines can be filled at the table, modes = it has a selector for automatic fire, auto = it knows nothing else than automatic fire,
//   pump = what hands do after every shot (pump.js, bolt.js), finish = how loading ends, also when the trigger breaks it off between two shells, see pump.js
//   pull = s that a click of the trigger lasts at least, for a long pull that has to end with a shot, cocks = how a thumb cocks the hammer and lets it down, mend = what puts it together when looking at it was broken off, see revolver.js
//   like = its hands are those of another weapon, so changes of grips saved for that one hold for it too. How they move is in ways.js
//   paces = how many times quicker hands load it, work its pump or bolt and change it for another one, for tuning, see tempo.js
//   pack = rounds a box counts for one of its magazines, where one alone would be too little, see arena/supply.js, blast = what it shoots goes off where it hits, see arena/blast.js
//   supply = magazines it has against zombies when they are not those of SUPPLY in arena/supply.js, for one that holds a hundred rounds
//   coat = how it takes the paint of finishes.js, every weapon can have all of them
//   stripping = where its units are taken and how they lie on the mat, for taking it apart at the table, see workbench.js
import { glock19 } from '../weapons/glock-19/parts.js';
import { hands as glockHands } from '../weapons/glock-19/grips.js';
import { mechanics as glockMechanics } from '../weapons/glock-19/mechanics.js';
import { shooting as glockShooting } from '../weapons/glock-19/shooting.js';
import { czP10c } from '../weapons/cz-p10c/pistol.js';
import { waltherPdp } from '../weapons/walther-pdp/pistol.js';
import { m4 } from '../weapons/m4/parts.js';
import { hands as m4Hands } from '../weapons/m4/grips.js';
import { mechanics as m4Mechanics } from '../weapons/m4/mechanics.js';
import { shooting as m4Shooting } from '../weapons/m4/shooting.js';
import { ak47 } from '../weapons/ak-47/parts.js';
import { hands as akHands } from '../weapons/ak-47/grips.js';
import { mechanics as akMechanics } from '../weapons/ak-47/mechanics.js';
import { shooting as akShooting } from '../weapons/ak-47/shooting.js';
import { deagle } from '../weapons/desert-eagle/parts.js';
import { hands as deagleHands } from '../weapons/desert-eagle/grips.js';
import { mechanics as deagleMechanics } from '../weapons/desert-eagle/mechanics.js';
import { shooting as deagleShooting } from '../weapons/desert-eagle/shooting.js';
import { hands as coltHands } from '../weapons/colt-1911/grips.js';
import { mechanics as coltMechanics } from '../weapons/colt-1911/mechanics.js';
import { colt1911 } from '../weapons/colt-1911/parts.js';
import { shooting as coltShooting } from '../weapons/colt-1911/shooting.js';
import { pumpShotgun } from '../weapons/pump-shotgun/parts.js';
import { hands as pumpHands } from '../weapons/pump-shotgun/grips.js';
import { mechanics as pumpMechanics } from '../weapons/pump-shotgun/mechanics.js';
import { shooting as pumpShooting } from '../weapons/pump-shotgun/shooting.js';
import { hands as macHands } from '../weapons/mac-10/grips.js';
import { mechanics as macMechanics } from '../weapons/mac-10/mechanics.js';
import { mac10 } from '../weapons/mac-10/parts.js';
import { shooting as macShooting } from '../weapons/mac-10/shooting.js';
import { hands as sawHands } from '../weapons/m249/grips.js';
import { mechanics as sawMechanics } from '../weapons/m249/mechanics.js';
import { m249 } from '../weapons/m249/parts.js';
import { shooting as sawShooting } from '../weapons/m249/shooting.js';
import { hands as mp5Hands } from '../weapons/mp5/grips.js';
import { mechanics as mp5Mechanics } from '../weapons/mp5/mechanics.js';
import { mp5 } from '../weapons/mp5/parts.js';
import { shooting as mp5Shooting } from '../weapons/mp5/shooting.js';
import { hands as r8Hands } from '../weapons/r8-revolver/grips.js';
import { mechanics as r8Mechanics } from '../weapons/r8-revolver/mechanics.js';
import { r8Revolver } from '../weapons/r8-revolver/parts.js';
import { shooting as r8Shooting } from '../weapons/r8-revolver/shooting.js';
import { m79 } from '../weapons/m79/parts.js';
import { hands as m79Hands } from '../weapons/m79/grips.js';
import { mechanics as m79Mechanics } from '../weapons/m79/mechanics.js';
import { shooting as m79Shooting } from '../weapons/m79/shooting.js';
import { ssg10 } from '../weapons/ssg10/parts.js';
import { hands as ssgHands } from '../weapons/ssg10/grips.js';
import { mechanics as ssgMechanics } from '../weapons/ssg10/mechanics.js';
import { shooting as ssgShooting } from '../weapons/ssg10/shooting.js';
import { hands as saigaHands } from '../weapons/saiga-12/grips.js';
import { ROUNDS as SHELLS, mechanics as saigaMechanics } from '../weapons/saiga-12/mechanics.js';
import { saiga12 } from '../weapons/saiga-12/parts.js';
import { shooting as saigaShooting } from '../weapons/saiga-12/shooting.js';
import { hands as svdHands } from '../weapons/svd/grips.js';
import { mechanics as svdMechanics } from '../weapons/svd/mechanics.js';
import { svd } from '../weapons/svd/parts.js';
import { shooting as svdShooting } from '../weapons/svd/shooting.js';
import { COATS, finishes } from '../weapons/finishes.js';
import { inside } from '../weapons/inside.js';
import { akSights, m4Sights, coltSights, deagleSights, glockSights, macSights, mp5Sights, pumpSights, r8Sights } from '../weapons/sights/sights.js';
import { RAILS } from '../weapons/rail/rails.js';
import { akMuzzles, m4Muzzles, coltMuzzles, macMuzzles, mp5Muzzles, pistolMuzzles, pumpMuzzles, saigaMuzzles } from '../weapons/muzzle/muzzles.js';
import { akGrips, m4Grips, saigaGrips, ssgGrips, svdGrips } from '../weapons/foregrips/foregrips.js';
import { beltFed } from './belt.js';
import { bolting, inspectingBolt, reloadingBolt, unloadingBolt } from './bolt.js';
import { breaking } from './breakopen.js';
import { idlePistol, idleRifle } from './idle.js';
import { inspecting, inspectingRifle } from './inspects.js';
import { classic, massive, quick, steady } from './ways.js';
import { finishing, inspectingPump, pumping, reloadingShells, unloadingShells } from './pump.js';
import { openBolt } from './openbolt.js';
import { reloading, reloadingCarbine, reloadingMarksman, reloadingRifle, reloadingShotgun, unloading, unloadingCarbine, unloadingRifle } from './moves.js';
import { wheelgun } from './revolver.js';
import { slapped } from './slap.js';

const coatOf = { 'ak-47': COATS.long, 'pump-shotgun': COATS.long, 'saiga-12': COATS.long, 'desert-eagle': COATS.open, 'ssg10': COATS.bolted, 'svd': COATS.scoped, 'r8-revolver': COATS.revolver, 'mac-10': COATS.machine, 'm249': COATS.belted, 'mp5': COATS.roller, 'm4': COATS.long, 'm79': COATS.breaking };
const IN_GAME = ['glock-19', 'cz-p10c', 'walther-pdp', 'pump-shotgun', 'desert-eagle', 'ak-47', 'colt-1911', 'r8-revolver', 'ssg10', 'svd', 'mac-10', 'm249', 'saiga-12', 'mp5', 'm4', 'm79'];
export const arsenal = [
  {
    id: 'glock-19', name: 'Glock 19', data: { ...glock19, mechanics: glockMechanics, shooting: glockShooting, hands: glockHands },
    full: 15, reload: reloading, unload: unloading, inspect: inspecting, sights: glockSights, muzzles: pistolMuzzles, idle: idlePistol, from: [-0.16, -0.34, 0.14], under: [0, -0.14, 0.05], fills: true,
    stripping: {   // the slide lies upside down, so that the spring and the barrel come up out of it
      lock: [-0.013, -0.0185, -0.0185],
      slide: { grip: [0, 0, 0.02], lies: [-0.1, -0.94], turn: [0, Math.PI / 2 + 0.12, Math.PI], high: 0.0154, over: 'strip-slide-over' },
      recoil: { grip: [0, -0.0135, -0.05], lies: [-0.17, -1.03], turn: [0, Math.PI / 2 - 0.3, Math.PI], high: -0.008, way: [0, -0.05, 0.006], first: 0.15 },
      barrel: { grip: [0, -0.005, -0.045], lies: [0.05, -1.03], turn: [0, Math.PI / 2 - 0.1, Math.PI], high: 0.0105, way: [0, -0.05, 0.008], first: 0.15 }
    }
  },
  {
    id: 'cz-p10c', name: 'CZ P-10 C', data: czP10c, like: 'glock-19', ...quick,
    full: 15, sights: glockSights, muzzles: pistolMuzzles, from: [-0.16, -0.34, 0.14], under: [0, -0.14, 0.05]
  },
  {
    id: 'walther-pdp', name: 'Walther PDP', data: waltherPdp, like: 'glock-19', ...steady,
    full: 15, sights: glockSights, muzzles: pistolMuzzles, from: [-0.16, -0.34, 0.14], under: [0, -0.14, 0.05]
  },
  {
    id: 'pump-shotgun', slot: 'long', name: 'Remington 870', data: { ...pumpShotgun, mechanics: pumpMechanics, shooting: pumpShooting, hands: pumpHands },
    full: 6, reload: reloadingShells, unload: unloadingShells, inspect: inspectingPump, pump: pumping, finish: finishing, sights: pumpSights, muzzles: pumpMuzzles, idle: idleRifle, slim: -0.03
  },
  {
    id: 'ak-47', slot: 'long', name: 'AK-47', data: { ...ak47, mechanics: akMechanics, shooting: akShooting, hands: akHands },
    full: 30, reload: reloadingRifle, unload: unloadingRifle, inspect: inspectingRifle, sights: akSights, muzzles: akMuzzles, grips: akGrips, idle: idleRifle, from: [-0.18, -0.3, 0.2], under: [-0.02, -0.12, -0.04], modes: true
  },
  {
    id: 'desert-eagle', name: 'Desert Eagle', data: { ...deagle, mechanics: deagleMechanics, shooting: deagleShooting, hands: deagleHands },
    ...massive,
    full: 7, sights: deagleSights, from: [-0.16, -0.36, 0.14], under: [0, -0.16, 0.04],
    stripping: {
      lock: [-0.012, -0.0145, -0.009],
      barrel: { grip: [0, 0.005, -0.07], lies: [0.02, -1.06], turn: [0, Math.PI / 2 - 0.1, 0], high: 0.0257, way: [0, 0.06, -0.012], first: 0.2 },
      slide: { grip: [0, 0.005, 0.03], lies: [-0.1, -0.95], turn: [0, Math.PI / 2 + 0.12, 0], high: 0.0233 },
      recoil: { grip: [0, -0.018, -0.05], lies: [-0.17, -1.07], turn: [0, Math.PI / 2 - 0.3, 0], high: 0.0236, way: [0, 0.055, 0] }
    }
  },
  {
    id: 'colt-1911', name: 'Colt 1911', data: { ...colt1911, mechanics: coltMechanics, shooting: coltShooting, hands: coltHands }, ...classic,
    full: 7, sights: coltSights, muzzles: coltMuzzles, from: [-0.16, -0.34, 0.14], under: [0, -0.14, 0.05]
  },
  {
    id: 'r8-revolver', name: 'R8 Revolver', data: { ...r8Revolver, mechanics: r8Mechanics, shooting: r8Shooting, hands: r8Hands }, ...wheelgun,
    full: 8, pull: 0.16, sights: r8Sights, from: [-0.16, -0.34, 0.14], under: [0, -0.14, 0.05]
  },
  {
    id: 'ssg10', slot: 'long', name: 'SSG 10', data: { ...ssg10, mechanics: ssgMechanics, shooting: ssgShooting, hands: ssgHands },
    full: 5, reload: reloadingBolt, unload: unloadingBolt, inspect: inspectingBolt, pump: bolting, sights: [], grips: ssgGrips, idle: idleRifle, from: [-0.18, -0.3, 0.2], under: [-0.01, -0.12, 0], slim: 0.18
  },
  {
    id: 'svd', slot: 'long', name: 'Dragunov SVD', data: { ...svd, mechanics: svdMechanics, shooting: svdShooting, hands: svdHands },
    full: 10, reload: reloadingMarksman, unload: unloadingRifle, inspect: inspectingRifle, sights: [], grips: svdGrips, idle: idleRifle, from: [-0.18, -0.3, 0.2], under: [-0.02, -0.12, -0.02]
  },
  {
    id: 'mac-10', slot: 'long', name: 'MAC-10', small: true, data: { ...mac10, mechanics: macMechanics, shooting: macShooting, hands: macHands }, ...openBolt,
    full: 30, sights: macSights, muzzles: macMuzzles, from: [-0.16, -0.38, 0.14], under: [0, -0.2, 0.04], modes: true
  },
  {
    id: 'm249', slot: 'long', name: 'M249', data: { ...m249, mechanics: sawMechanics, shooting: sawShooting, hands: sawHands }, ...beltFed,
    full: 100, auto: true, sights: [], from: [-0.18, -0.32, 0.2], under: [-0.02, -0.14, 0], slim: -0.04, supply: { start: 1, box: 0.75, most: 2 }
  },
  {
    id: 'saiga-12', slot: 'long', name: 'Saiga-12', data: { ...saiga12, mechanics: saigaMechanics, shooting: saigaShooting, hands: saigaHands },
    full: SHELLS, reload: reloadingShotgun, unload: unloadingRifle, inspect: inspectingRifle, sights: akSights, muzzles: saigaMuzzles, grips: saigaGrips, idle: idleRifle, from: [-0.18, -0.32, 0.2], under: [-0.02, -0.14, -0.04]
  }, {
    id: 'mp5', slot: 'long', name: 'MP5', data: { ...mp5, mechanics: mp5Mechanics, shooting: mp5Shooting, hands: mp5Hands }, ...slapped,
    full: 30, sights: mp5Sights, muzzles: mp5Muzzles, from: [-0.18, -0.32, 0.18], under: [-0.01, -0.14, -0.02], modes: true
  },
  {
    id: 'm4', slot: 'long', name: 'M4', data: { ...m4, mechanics: m4Mechanics, shooting: m4Shooting, hands: m4Hands },
    full: 30, reload: reloadingCarbine, unload: unloadingCarbine, inspect: inspectingRifle, sights: m4Sights, muzzles: m4Muzzles, grips: m4Grips, idle: idleRifle, from: [-0.18, -0.3, 0.2], under: [-0.01, -0.1, 0], modes: true
  }, {
    id: 'm79', slot: 'long', name: 'M79', data: { ...m79, mechanics: m79Mechanics, shooting: m79Shooting, hands: m79Hands }, ...breaking,
    full: 1, pack: 2, blast: true, sights: [], from: [-0.18, -0.3, 0.2], under: [0, 0.1, 0.05]
  }
].map(kind => ({ ...kind, paces: { reload: 1, work: 1, draw: 1 }, rails: RAILS[kind.id] ?? [], finishes, data: { ...kind.data, coat: coatOf[kind.id] ?? COATS.pistol } }));
for (const { id, data } of arsenal) data.inside = inside[id];   // what is inside of it and nobody sees is not drawn
export const carried = IN_GAME.map(id => arsenal.find(w => w.id === id));
