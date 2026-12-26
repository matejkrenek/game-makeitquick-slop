// Deadstunt: plugs the game's content into the engine. What can be passed is described in engine/extend.js
import { start, extend } from 'engine';
import { screens as rangeScreens } from './range/view.js';
import { screens as arenaScreens } from './arena/view.js';
import { BOSSES, KINDS } from './arena/waves.js';
import { screens as duelScreens } from './duel/view.js';
import { screens as assemblyScreens } from './assembly/view.js';
import { screens as tutorialScreens } from './tutorial/view.js';
import { elements as lessons } from './tutorial/hud.js';
import { pieces } from './duel/pieces.js';
import { fonts } from './ui/draw.js';
import { elements as hud } from './ui/hud.js';
import { elements as levels } from './ui/levels.js';
import { elements as play } from './ui/play.js';
import { NEW_HUD } from './menu/switch.js';
import { elements as menu } from './ui/menu.js';
import { elements as offer } from './ui/offer.js';
import { movesOf } from './range/performance.js';
import { createTarget } from './range/target.js';
import { firedCase, glock19, magazine, round } from './weapons/glock-19/parts.js';
import { mechanics as m4Mechanics } from './weapons/m4/mechanics.js';
import { shooting as m4Shooting } from './weapons/m4/shooting.js';
import { hands as m4Hands } from './weapons/m4/grips.js';
import { firedCase556, m4, m4Magazine, round556 } from './weapons/m4/parts.js';
import { mechanics as akMechanics } from './weapons/ak-47/mechanics.js';
import { shooting as akShooting } from './weapons/ak-47/shooting.js';
import { hands as akHands } from './weapons/ak-47/grips.js';
import { czMagazine, czP10c } from './weapons/cz-p10c/pistol.js';
import { waltherMagazine, waltherPdp } from './weapons/walther-pdp/pistol.js';
import { hands as macHands } from './weapons/mac-10/grips.js';
import { mechanics as macMechanics } from './weapons/mac-10/mechanics.js';
import { hands as m79Hands } from './weapons/m79/grips.js';
import { mechanics as m79Mechanics } from './weapons/m79/mechanics.js';
import { firedCase40, m79, round40 } from './weapons/m79/parts.js';
import { shooting as m79Shooting } from './weapons/m79/shooting.js';
import { mac10, mac10Magazine } from './weapons/mac-10/parts.js';
import { shooting as macShooting } from './weapons/mac-10/shooting.js';
import { hands as mp5Hands } from './weapons/mp5/grips.js';
import { mechanics as mp5Mechanics } from './weapons/mp5/mechanics.js';
import { mp5, mp5Magazine } from './weapons/mp5/parts.js';
import { shooting as mp5Shooting } from './weapons/mp5/shooting.js';
import { ak47, ak47Magazine, firedCase762, round762 } from './weapons/ak-47/parts.js';
import { hands } from './weapons/glock-19/grips.js';
import { mechanics } from './weapons/glock-19/mechanics.js';
import { shooting } from './weapons/glock-19/shooting.js';
import { akMuzzles, m4Muzzles, coltMuzzles, macMuzzles, mp5Muzzles, muzzleObjects, pistolMuzzles, pumpMuzzles, saigaMuzzles } from './weapons/muzzle/muzzles.js';
import { RAILS, railObjects } from './weapons/rail/rails.js';
import { COATS, finishes } from './weapons/finishes.js';
import { akSights, m4Sights, coltSights, deagleSights, glockSights, macSights, mp5Sights, pistolSightObjects, pumpSights, r8Sights, sightObjects } from './weapons/sights/sights.js';
import { mechanics as deagleMechanics } from './weapons/desert-eagle/mechanics.js';
import { shooting as deagleShooting } from './weapons/desert-eagle/shooting.js';
import { hands as deagleHands } from './weapons/desert-eagle/grips.js';
import { hands as coltHands } from './weapons/colt-1911/grips.js';
import { mechanics as coltMechanics } from './weapons/colt-1911/mechanics.js';
import { colt1911, coltMagazine, firedCase45, round45 } from './weapons/colt-1911/parts.js';
import { shooting as coltShooting } from './weapons/colt-1911/shooting.js';
import { firedShell12, pumpShotgun, shell12 } from './weapons/pump-shotgun/parts.js';
import { mechanics as pumpMechanics } from './weapons/pump-shotgun/mechanics.js';
import { shooting as pumpShooting } from './weapons/pump-shotgun/shooting.js';
import { hands as pumpHands } from './weapons/pump-shotgun/grips.js';
import { firedCase357, r8Loader, r8Revolver, round357 } from './weapons/r8-revolver/parts.js';
import { mechanics as r8Mechanics } from './weapons/r8-revolver/mechanics.js';
import { shooting as r8Shooting } from './weapons/r8-revolver/shooting.js';
import { hands as r8Hands } from './weapons/r8-revolver/grips.js';
import { firedCase300, round300, ssg10, ssg10Magazine } from './weapons/ssg10/parts.js';
import { mechanics as ssgMechanics } from './weapons/ssg10/mechanics.js';
import { shooting as ssgShooting } from './weapons/ssg10/shooting.js';
import { hands as ssgHands } from './weapons/ssg10/grips.js';
import { saiga12, saigaMagazine } from './weapons/saiga-12/parts.js';
import { mechanics as saigaMechanics } from './weapons/saiga-12/mechanics.js';
import { shooting as saigaShooting } from './weapons/saiga-12/shooting.js';
import { hands as saigaHands } from './weapons/saiga-12/grips.js';
import { firedCase762r, round762r, svd, svdMagazine } from './weapons/svd/parts.js';
import { mechanics as svdMechanics } from './weapons/svd/mechanics.js';
import { shooting as svdShooting } from './weapons/svd/shooting.js';
import { hands as svdHands } from './weapons/svd/grips.js';
import { m249, m249Magazine, round556Link } from './weapons/m249/parts.js';
import { mechanics as sawMechanics } from './weapons/m249/mechanics.js';
import { shooting as sawShooting } from './weapons/m249/shooting.js';
import { hands as sawHands } from './weapons/m249/grips.js';
import { deagle, deagleMagazine, firedCase50, round50 } from './weapons/desert-eagle/parts.js';
import { adaptive, rooms, soundFolders } from './sound/cues.js';
import { spare, spareTakes } from './sound/spare.js';
import { takes } from './sound/takes.js';
import { akGrips, m4Grips, foregripObjects, saigaGrips, ssgGrips, svdGrips } from './weapons/foregrips/foregrips.js';
import { tables } from './data/tuning.js';
import { mapObjects, maps } from './duel/maps/shown.js';
import { hospitalObjects } from './arena/maps/hospital-exhibit.js';

const inFolder = (folder, ...things) => things.map(t => ({ ...t, folder }));
const rails = id => [{ id: 'rail', name: 'Laser & light', options: RAILS[id] }];
const sight = options => [{ id: 'sight', name: 'Sight', options }], grip = options => [{ id: 'grip', name: 'Grip', options }], pistol = [...sight(glockSights), { id: 'muzzle', name: 'Muzzle', options: pistolMuzzles }];

extend({
  project: { repo: 'matejkrenek/game-makeitquick-slop', hide: ['model', 'story', 'ui', 'world', 'cutscenes'], empty: true, ui: 'smooth' },   // the hidden views of the engine are for pixel art or not needed yet
  tables,   // numbers of weapons, characters and crates for the Database view
  takes: { ...takes, ...spareTakes }, adaptive: { ...adaptive, ...spare }, rooms, soundFolders,
  views: [
    { id: 'game', name: 'Game', icon: 'play', root: 'game', load: () => import('./game/view.js').then(m => m.createGameView) },
    { id: 'handling', name: 'Handling', icon: 'sound', root: 'handling', load: () => import('./handling/view.js').then(m => m.createHandlingView) },
    { id: 'trial', name: 'Trial', icon: 'cube', root: 'trial', load: () => import('./trial/view.js').then(m => m.createTrialView) }
  ],
  maps,   // for the Maps view, a new one is only a line in duel/maps/list.js
  // The Objects view. A new weapon goes to Weapons, its magazine, round and fired case to the folders below
  weapons: [
    ...inFolder('Weapons',
      { ...glock19, mechanics, shooting, hands, moves: movesOf('glock-19'), finishes, coat: COATS.pistol, attachments: [...pistol, ...rails('glock-19')] },
      { ...czP10c, moves: movesOf('cz-p10c'), finishes, coat: COATS.pistol, attachments: [...pistol, ...rails('cz-p10c')] },
      { ...waltherPdp, moves: movesOf('walther-pdp'), finishes, coat: COATS.pistol, attachments: [...pistol, ...rails('walther-pdp')] },
      { ...pumpShotgun, mechanics: pumpMechanics, shooting: pumpShooting, hands: pumpHands, moves: movesOf('pump-shotgun'), finishes, coat: COATS.long, attachments: [...sight(pumpSights), { id: 'muzzle', name: 'Muzzle', options: pumpMuzzles }, ...rails('pump-shotgun')] },
      { ...saiga12, mechanics: saigaMechanics, shooting: saigaShooting, hands: saigaHands, moves: movesOf('saiga-12'), finishes, coat: COATS.long, attachments: [...sight(akSights), { id: 'muzzle', name: 'Muzzle', options: saigaMuzzles }, ...grip(saigaGrips), ...rails('saiga-12')] },
      { ...ssg10, mechanics: ssgMechanics, shooting: ssgShooting, hands: ssgHands, moves: movesOf('ssg10'), finishes, coat: COATS.bolted, attachments: [...grip(ssgGrips), ...rails('ssg10')] },
      { ...svd, mechanics: svdMechanics, shooting: svdShooting, hands: svdHands, moves: movesOf('svd'), finishes, coat: COATS.scoped, attachments: [...grip(svdGrips), ...rails('svd')] },
      { ...ak47, mechanics: akMechanics, shooting: akShooting, hands: akHands, moves: movesOf('ak-47'), finishes, coat: COATS.long, attachments: [...sight(akSights), { id: 'muzzle', name: 'Muzzle', options: akMuzzles }, ...grip(akGrips), ...rails('ak-47')] },
      { ...m4, mechanics: m4Mechanics, shooting: m4Shooting, hands: m4Hands, moves: movesOf('m4'), finishes, coat: COATS.long, attachments: [...sight(m4Sights), { id: 'muzzle', name: 'Muzzle', options: m4Muzzles }, ...grip(m4Grips), ...rails('m4')] },
      { ...deagle, mechanics: deagleMechanics, shooting: deagleShooting, hands: deagleHands, moves: movesOf('desert-eagle'), finishes, coat: COATS.open, attachments: [...sight(deagleSights), ...rails('desert-eagle')] },
      { ...colt1911, mechanics: coltMechanics, shooting: coltShooting, hands: coltHands, moves: movesOf('colt-1911'), finishes, coat: COATS.pistol, attachments: [...sight(coltSights), { id: 'muzzle', name: 'Muzzle', options: coltMuzzles }, ...rails('colt-1911')] },
      { ...r8Revolver, mechanics: r8Mechanics, shooting: r8Shooting, hands: r8Hands, moves: movesOf('r8-revolver'), finishes, coat: COATS.revolver, attachments: [...sight(r8Sights), ...rails('r8-revolver')] },
      { ...m249, mechanics: sawMechanics, shooting: sawShooting, hands: sawHands, moves: movesOf('m249'), finishes, coat: COATS.belted },
      { ...mac10, mechanics: macMechanics, shooting: macShooting, hands: macHands, moves: movesOf('mac-10'), finishes, coat: COATS.machine, attachments: [...sight(macSights), { id: 'muzzle', name: 'Muzzle', options: macMuzzles }, ...rails('mac-10')] },
      { ...mp5, mechanics: mp5Mechanics, shooting: mp5Shooting, hands: mp5Hands, moves: movesOf('mp5'), finishes, coat: COATS.roller, attachments: [...sight(mp5Sights), { id: 'muzzle', name: 'Muzzle', options: mp5Muzzles }, ...rails('mp5')] },
      { ...m79, mechanics: m79Mechanics, shooting: m79Shooting, hands: m79Hands, moves: movesOf('m79'), finishes, coat: COATS.breaking, attachments: [] }),
    ...inFolder('Magazines', magazine, czMagazine, waltherMagazine, ak47Magazine, m4Magazine, deagleMagazine, coltMagazine, mac10Magazine, m249Magazine, mp5Magazine, ssg10Magazine, svdMagazine, saigaMagazine, r8Loader),
    ...inFolder('Ammunition', round, firedCase, round762, firedCase762, round556, firedCase556, round50, firedCase50, round45, firedCase45, shell12, firedShell12, round300, firedCase300, round762r, firedCase762r, round556Link, round357, firedCase357, round40, firedCase40),
    ...inFolder('Sights', ...sightObjects, ...pistolSightObjects),
    ...inFolder('Muzzle', ...muzzleObjects),
    ...inFolder('Grips', ...foregripObjects),
    ...inFolder('Lasers and lights', ...railObjects),
    ...inFolder('Character', { id: 'fighter', name: 'Fighter of the duel', live: () => import('./duel/exhibit.js').then(m => m.createExhibit()) },
      ...pieces.map(({ id, name }) => ({ id: 'fighter-' + id, name, live: () => import('./duel/clothes.js').then(m => m.createPiece(id)) }))),
    ...inFolder('Zombies', ...Object.entries({ ...KINDS, ...BOSSES }).map(([id, { name }]) => ({ id: 'zombie-' + id, name, live: () => import('./arena/exhibit.js').then(m => m.createExhibit(id)) }))),
    ...hospitalObjects(),
    ...inFolder('Other', { id: 'target', name: 'Paper target', side: 'Back', build: createTarget }),
    ...mapObjects   // what stands on maps finds itself, see duel/maps/found.js
  ],
  fonts, elements: { ...hud, ...levels, ...lessons, ...menu, ...NEW_HUD && play, ...offer }, conditions: {
    many: ['The duel has more than two fighters', d => d.many], rounds: ['Rounds of two are counted, it is no training with a dummy', d => !d.dummy && !d.many],
    stands: ['The player does not only watch the others', d => !d.watching], watches: ['The player fell and watches somebody', d => d.watching],
    fighting: ['A wave has come and the player is not at the merchant', d => d.wave > 0 && !d.shopping],
    testing: ['Assembly: the player fires the test shots', d => d.testing], working: ['Assembly: something is still to be done with the hands', d => d.working]
  },
  screens: () => [...rangeScreens(), ...arenaScreens(), ...duelScreens(), ...assemblyScreens(), ...tutorialScreens()]
});
start({ first: 'game', play: 'game' });
