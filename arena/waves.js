// What comes and when, as numbers. Only data and arithmetic, runs in Node
import { FIGHTERS } from '../range/fighters.js';
import { STRIKES } from './strikes.js';

const { min, max, round } = Math;

// speed m/s, health, harm of one strike, scale of the size, color = multiplies the colours of the figure, points for the score, stagger = how much a hit slows it down
export const KINDS = {
  walker: { name: 'Walker', health: 100, speed: 1.7, harm: 12, scale: 1, color: '#ffffff', points: 10, stagger: 1 },
  runner: { name: 'Runner', health: 85, speed: 3.3, harm: 10, scale: 0.98, color: '#ff8a5c', points: 15, stagger: 0.8 },
  sprinter: { name: 'Sprinter', health: 60, speed: 4.7, harm: 8, scale: 0.93, color: '#74ff8e', points: 20, stagger: 0.6 },
  brute: { name: 'Brute', health: 420, speed: 2.3, harm: 28, scale: 1.2, color: '#7d5550', points: 50, stagger: 0.25 }
};
// Share of the harm of a bullet by the part it hits
export const PLACES = { head: 4, chest: 1, pelvis: 0.9, arm: 0.5, fore: 0.4, hand: 0.3, thigh: 0.7, shin: 0.55, foot: 0.4 };
// Bullets of weapons from range/weapons.js: harm into the chest at the speed from the muzzle, push = how hard they throw, through = share of the speed left behind a part, off = how often a deadly shot tears the head off
export const WEAPONS = {
  'glock-19': { harm: 32, push: 1, through: 0, off: 0.35 },
  'cz-p10c': { harm: 28, push: 0.85, through: 0, off: 0.3 },
  'walther-pdp': { harm: 37, push: 1.3, through: 0, off: 0.45 },
  'pump-shotgun': { harm: 17, pellets: 9, push: 0.4, through: 0, off: 0.7 },   // every one of its pellets
  'ak-47': { harm: 52, push: 1.7, through: 0.55, off: 1 },
  'desert-eagle': { harm: 115, push: 2.3, through: 0.4, off: 1 },
  'colt-1911': { harm: 48, push: 1.5, through: 0, off: 0.6 },
  'r8-revolver': { harm: 92, push: 2, through: 0.3, off: 0.9 },
  'ssg10': { harm: 150, push: 2.8, through: 0.65, off: 1 },
  'svd': { harm: 86, push: 2.2, through: 0.6, off: 1 },
  'mac-10': { harm: 30, push: 1.1, through: 0, off: 0.45 }   // eighteen of them a second
};
export const REST = 6;                                 // s between waves
export const PLAYER = { get health() { return FIGHTERS.player.health; }, heal: 14, wait: 4 };   // heals this much a second after so many seconds without a hit

// weapon = also the id of a strike from near, which takes the same wherever it hits
export const harmOf = (weapon, part, slowed = 1) => STRIKES[weapon] ? STRIKES[weapon].harm * slowed : WEAPONS[weapon].harm * PLACES[part.split('_')[0]] * slowed;

export const pushOf = (weapon, deadly = false) => { const it = STRIKES[weapon] ?? WEAPONS[weapon]; return deadly && it?.fells || it?.push; };

// Wave n from 1: { list: kinds in the order they come, alive: the most at once, gap: s between two of them }
export function waveOf(n, random = Math.random) {
  const count = min(44, 4 + 2 * n), share = { runner: n < 2 ? 0 : min(0.55, 0.2 + 0.05 * n), sprinter: n < 4 ? 0 : min(0.3, 0.05 * (n - 2)) }, brutes = n < 5 ? 0 : max(n % 5 ? 0 : 1, Math.floor((n - 3) / 3));
  const list = Array.from({ length: count - brutes }, () => { const r = random(); return r < share.sprinter ? 'sprinter' : r < share.sprinter + share.runner ? 'runner' : 'walker'; });
  if (n === 2) list[1] = 'runner';   // the first one that runs is not left to chance
  for (let i = 0; i < brutes; i++) list.splice(round(list.length * (i + 1) / (brutes + 1)), 0, 'brute');
  return { list, alive: min(14, 4 + n), gap: max(0.35, 1.5 - 0.1 * n) };
}
