// MakeItQuick Slop: plugs the game's content into the engine. What can be passed is described in engine/extend.js
import { start, extend } from 'engine';
import { screens as rangeScreens } from './range/view.js';
import { screens as arenaScreens } from './arena/view.js';
import { screens as duelScreens } from './duel/view.js';
import { fonts } from './ui/draw.js';
import { elements as hud } from './ui/hud.js';
import { elements as menu } from './ui/menu.js';
import { createTarget } from './range/target.js';
import { firedCase, glock19, magazine, round } from './weapons/glock-19/parts.js';
import { mechanics as akMechanics } from './weapons/ak-47/mechanics.js';
import { shooting as akShooting } from './weapons/ak-47/shooting.js';
import { hands as akHands } from './weapons/ak-47/grips.js';
import { czMagazine, czP10c } from './weapons/cz-p10c/pistol.js';
import { waltherMagazine, waltherPdp } from './weapons/walther-pdp/pistol.js';
import { ak47, ak47Magazine, firedCase762, round762 } from './weapons/ak-47/parts.js';
import { hands } from './weapons/glock-19/grips.js';
import { mechanics } from './weapons/glock-19/mechanics.js';
import { shooting } from './weapons/glock-19/shooting.js';
import { akSights, deagleSights, glockSights, sightObjects } from './weapons/sights/sights.js';
import { mechanics as deagleMechanics } from './weapons/desert-eagle/mechanics.js';
import { shooting as deagleShooting } from './weapons/desert-eagle/shooting.js';
import { hands as deagleHands } from './weapons/desert-eagle/grips.js';
import { hands as coltHands } from './weapons/colt-1911/grips.js';
import { mechanics as coltMechanics } from './weapons/colt-1911/mechanics.js';
import { colt1911, coltMagazine, firedCase45, round45 } from './weapons/colt-1911/parts.js';
import { shooting as coltShooting } from './weapons/colt-1911/shooting.js';
import { deagle, deagleMagazine, firedCase50, round50 } from './weapons/desert-eagle/parts.js';
import { adaptive, rooms, soundFolders } from './sound/cues.js';
import { takes } from './sound/takes.js';
import { situations, songs } from './sound/music.js';

extend({
  project: { hide: ['model', 'story', 'ui', 'world', 'cutscenes'], empty: true, ui: 'smooth' },   // the hidden views of the engine are for pixel art or not needed yet
  takes, adaptive, rooms, soundFolders, songs, situations,
  views: [
    { id: 'game', name: 'Game', icon: 'play', root: 'game', load: () => import('./game/view.js').then(m => m.createGameView) },
    { id: 'handling', name: 'Handling', icon: 'sound', root: 'handling', load: () => import('./handling/view.js').then(m => m.createHandlingView) },
    { id: 'trial', name: 'Trial', icon: 'cube', root: 'trial', load: () => import('./trial/view.js').then(m => m.createTrialView) }
  ],
  weapons: [{ ...glock19, mechanics, shooting, hands, attachments: [{ id: 'sight', name: 'Sight', options: glockSights }] }, magazine, round, firedCase, { ...czP10c, attachments: [{ id: 'sight', name: 'Sight', options: glockSights }] }, czMagazine, { ...waltherPdp, attachments: [{ id: 'sight', name: 'Sight', options: glockSights }] }, waltherMagazine, { ...ak47, mechanics: akMechanics, shooting: akShooting, hands: akHands, attachments: [{ id: 'sight', name: 'Sight', options: akSights }] }, ak47Magazine, round762, firedCase762, { ...deagle, mechanics: deagleMechanics, shooting: deagleShooting, hands: deagleHands, attachments: [{ id: 'sight', name: 'Sight', options: deagleSights }] }, deagleMagazine, round50, firedCase50, { ...colt1911, mechanics: coltMechanics, shooting: coltShooting, hands: coltHands }, coltMagazine, round45, firedCase45, ...sightObjects, { id: 'target', name: 'Paper target', side: 'Back', build: createTarget }],   // the Objects view
  fonts, elements: { ...hud, ...menu }, conditions: { begun: ['The game has begun', d => d.begun], fighting: ['A wave has come', d => d.wave > 0] }, sounds: { hover: ['menu-item', 'menu-mode', 'menu-weapon', 'menu-row', 'menu-slider'] },
  screens: () => [...rangeScreens(), ...arenaScreens(), ...duelScreens()]
});
start({ first: 'game' });
