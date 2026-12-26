// Deadstunt: plugs the game's content into the engine. What can be passed is described in engine/extend.js
import { start, extend, studioSounds } from 'engine';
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
import { NEW_HUD, NEW_MENU } from './menu/switch.js';
import { elements as menu } from './ui/menu.js';
import { elements as offer } from './ui/offer.js';
import { conditions as skins } from './ui/loadout.js';
import { conditions as looks } from './ui/wardrobe.js';
import { conditions as measured } from './game/telemetry.js';
import { movesOf } from './range/performance.js';
import { createTarget } from './range/target.js';
import { firedCase, glock19, magazine, round } from './weapons/glock-19/parts.js';
import { mechanics as akMechanics } from './weapons/ak-47/mechanics.js';
import { shooting as akShooting } from './weapons/ak-47/shooting.js';
import { hands as akHands } from './weapons/ak-47/grips.js';
import { czMagazine, czP10c } from './weapons/cz-p10c/pistol.js';
import { waltherMagazine, waltherPdp } from './weapons/walther-pdp/pistol.js';
import { hands as macHands } from './weapons/mac-10/grips.js';
import { mechanics as macMechanics } from './weapons/mac-10/mechanics.js';
import { mac10, mac10Magazine } from './weapons/mac-10/parts.js';
import { shooting as macShooting } from './weapons/mac-10/shooting.js';
import { ak47, ak47Magazine, firedCase762, round762 } from './weapons/ak-47/parts.js';
import { hands } from './weapons/glock-19/grips.js';
import { mechanics } from './weapons/glock-19/mechanics.js';
import { shooting } from './weapons/glock-19/shooting.js';
import { coltMuzzles, macMuzzles, muzzleObjects, pistolMuzzles } from './weapons/muzzle/muzzles.js';
import { RAILS, railObjects } from './weapons/rail/rails.js';
import { COATS, finishes } from './weapons/finishes.js';
import { akSights, coltSights, deagleSights, glockSights, pistolSightObjects, sightObjects } from './weapons/sights/sights.js';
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
import { firedCase762r, round762r, svd, svdMagazine } from './weapons/svd/parts.js';
import { mechanics as svdMechanics } from './weapons/svd/mechanics.js';
import { shooting as svdShooting } from './weapons/svd/shooting.js';
import { hands as svdHands } from './weapons/svd/grips.js';
import { deagle, deagleMagazine, firedCase50, round50 } from './weapons/desert-eagle/parts.js';
import { adaptive, rooms, soundFolders } from './sound/cues.js';
import { spare, spareTakes } from './sound/spare.js';
import { takes } from './sound/takes.js';
import { akGrips, foregripObjects, ssgGrips, svdGrips } from './weapons/foregrips/foregrips.js';
import { tables } from './data/tuning.js';
import { maps } from './duel/maps/shown.js';
import { hospitalObjects } from './arena/maps/hospital-exhibit.js';

const inFolder = (folder, ...things) => things.map(t => ({ ...t, folder }));
const rails = id => [{ id: 'rail', name: 'Laser & light', options: RAILS[id] }];
const sight = options => [{ id: 'sight', name: 'Sight', options }], grip = options => [{ id: 'grip', name: 'Grip', options }], pistol = [...sight(glockSights), { id: 'muzzle', name: 'Muzzle', options: pistolMuzzles }];

extend({
  project: { repo: 'matejkrenek/game-makeitquick-slop', hide: ['model', 'story', 'ui', 'world', 'cutscenes'], empty: true, ui: 'smooth' },   // the hidden views of the engine are for pixel art or not needed yet
  tables,   // numbers of weapons, characters and crates for the Database view
  takes: { ...takes, ...spareTakes }, adaptive: { ...adaptive, ...spare }, rooms, soundFolders: { ...soundFolders, 'Studio': studioSounds },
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
      { ...pumpShotgun, mechanics: pumpMechanics, shooting: pumpShooting, hands: pumpHands, moves: movesOf('pump-shotgun'), finishes, coat: COATS.long, attachments: rails('pump-shotgun') },
      { ...ssg10, mechanics: ssgMechanics, shooting: ssgShooting, hands: ssgHands, moves: movesOf('ssg10'), finishes, coat: COATS.bolted, attachments: [...grip(ssgGrips), ...rails('ssg10')] },
      { ...svd, mechanics: svdMechanics, shooting: svdShooting, hands: svdHands, moves: movesOf('svd'), finishes, coat: COATS.scoped, attachments: [...grip(svdGrips), ...rails('svd')] },
      { ...ak47, mechanics: akMechanics, shooting: akShooting, hands: akHands, moves: movesOf('ak-47'), finishes, coat: COATS.long, attachments: [...sight(akSights), ...grip(akGrips), ...rails('ak-47')] },
      { ...deagle, mechanics: deagleMechanics, shooting: deagleShooting, hands: deagleHands, moves: movesOf('desert-eagle'), finishes, coat: COATS.open, attachments: [...sight(deagleSights), ...rails('desert-eagle')] },
      { ...colt1911, mechanics: coltMechanics, shooting: coltShooting, hands: coltHands, moves: movesOf('colt-1911'), finishes, coat: COATS.pistol, attachments: [...sight(coltSights), { id: 'muzzle', name: 'Muzzle', options: coltMuzzles }, ...rails('colt-1911')] },
      { ...r8Revolver, mechanics: r8Mechanics, shooting: r8Shooting, hands: r8Hands, moves: movesOf('r8-revolver'), finishes, coat: COATS.revolver, attachments: rails('r8-revolver') },
      { ...mac10, mechanics: macMechanics, shooting: macShooting, hands: macHands, moves: movesOf('mac-10'), finishes, coat: COATS.machine, attachments: [{ id: 'muzzle', name: 'Muzzle', options: macMuzzles }, ...rails('mac-10')] }),
    ...inFolder('Magazines', magazine, czMagazine, waltherMagazine, ak47Magazine, deagleMagazine, coltMagazine, mac10Magazine, ssg10Magazine, svdMagazine, r8Loader),
    ...inFolder('Ammunition', round, firedCase, round762, firedCase762, round50, firedCase50, round45, firedCase45, shell12, firedShell12, round300, firedCase300, round762r, firedCase762r, round357, firedCase357),
    ...inFolder('Sights', ...sightObjects, ...pistolSightObjects),
    ...inFolder('Muzzle', ...muzzleObjects),
    ...inFolder('Grips', ...foregripObjects),
    ...inFolder('Lasers and lights', ...railObjects),
    ...inFolder('Character', { id: 'fighter', name: 'Fighter of the duel', live: () => import('./duel/exhibit.js').then(m => m.createExhibit()) },
      ...pieces.map(({ id, name }) => ({ id: 'fighter-' + id, name, live: () => import('./duel/clothes.js').then(m => m.createPiece(id)) }))),
    ...inFolder('Zombies', ...Object.entries({ ...KINDS, ...BOSSES }).map(([id, { name }]) => ({ id: 'zombie-' + id, name, live: () => import('./arena/exhibit.js').then(m => m.createExhibit(id)) }))),
    ...hospitalObjects(),
    ...inFolder('Other', { id: 'target', name: 'Paper target', side: 'Back', build: createTarget })
  ],
  fonts, elements: { ...hud, ...levels, ...lessons, ...menu, ...NEW_HUD && play, ...NEW_MENU && offer }, conditions: {
    ...looks, ...skins, ...measured,
    alone: ['The game has begun, without a friend', d => d.begun && !d.net], net_full: ['The friend is here and nobody else may come', d => d.net === 'here' && !d.code], net_open: ['The game may begin, there are places for more friends', d => d.many && !!d.code], net_teams: ['The players may change the teams', d => d.trades], net_trades: ['The match goes on and the players may change the teams', d => d.begun && d.trades], teams: ['Two teams play', d => d.teams], names_free: ['The player may name the other team', d => d.teams && d.titles], names_set: ['Somebody in the other team names it', d => d.teams && !d.titles], free: ['Everybody against everybody', d => !d.teams], net_sizes: ['The player may choose how many play against each other', d => !d.teams && !d.guest && !d.unknown], net_sized: ['Somebody else chose how many play against each other', d => !d.teams && (d.guest || d.unknown)], net_code: ['There is a code for a friend', d => !!d.code], net_coded: ['There is a code for a friend and the game may begin', d => !!d.code && ['waiting', 'here'].includes(d.net)], net_failed: ['It did not connect', d => d.net === 'failed'], net_left: ['Nobody unknown is there any more', d => d.net === 'left'], net_alone: ['Nobody is connected and it may be', d => ['making', 'waiting', 'failed'].includes(d.net)], net_host: ['This player is the host', d => !d.guest], net_guest: ['The friend is the host', d => d.guest],
    pair: ['The duel has two fighters', d => !d.many], many: ['The duel has more than two fighters', d => d.many],
    film: ['The duel has replays', d => d.films?.length > 0],
    rounds: ['Rounds of two are counted, it is no training with a dummy', d => !d.dummy && !d.many], stands: ['The player does not only watch the others', d => !d.watching], watches: ['The player fell and watches somebody', d => d.watching], testing: ['Assembly: the player fires the test shots', d => d.testing], begun: ['The game has begun', d => d.begun], prizes: ['Some achievement was not paid yet', d => d.shooter.prizes > 0], fighting: ['A wave has come and the player is not at the merchant', d => d.wave > 0 && !d.shopping], ended_alone: ['The scoreboard at the end has one player', d => !(d.table?.men > 1)], ended_many: ['The scoreboard at the end has more players', d => d.table?.men > 1],
    ...Object.fromEntries([0, 1, 2, 3, 4].map(i => ['pick_' + i, [`Assembly: there are more than ${i} weapons`, d => d.picks?.length > i]])),
    crate_shut: ['Crates: it waits', d => d.crate === ''], crate_opening: ['Crates: it opens', d => d.crate === 'opening'], crate_won: ['Crates: something came out', d => d.crate === 'won'],
    crate_new: ['Crates: what came out can be used', d => d.crate === 'won' && !d.used], crate_used: ['Crates: what came out is used', d => d.crate === 'won' && d.used]
  }, sounds: { hover: ['menu-item', 'menu-films', 'menu-play', 'menu-mode', 'assembly-weapon', 'feats', 'menu-weapon', 'menu-row', 'menu-slider', 'menu-music', 'crate-open'] },
  screens: () => [...rangeScreens(), ...arenaScreens(), ...duelScreens(), ...assemblyScreens(), ...tutorialScreens()]
});
start({ first: 'game', play: 'game' });
