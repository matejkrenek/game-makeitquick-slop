// What a match is fought with, `arms` in the settings: 'own' = everybody with their own loadout, 'pistol' and 'long' = another one of them by chance in every round, or the id of one weapon. Except for 'own' all have the same weapon and nothing else, also those who do not own it.
//   const drawn = draw('pistol')   // { rule: 'pistol', weapon: 'desert-eagle' } for one round, weapon null = the own loadout; draw('pistol', drawn) for the next one
// No weapons.js here, it needs a browser. A new weapon needs its line in KINDS, tools/tests/arms.test.js says so
import { isShown, shownOf } from '../data/shown.js';

export const KINDS = {
  pistol: { 'glock-19': 'Glock 19', 'cz-p10c': 'CZ P-10 C', 'walther-pdp': 'Walther PDP', 'desert-eagle': 'Desert Eagle', 'colt-1911': 'Colt 1911', 'r8-revolver': 'R8 Revolver' },
  long: { 'ak-47': 'AK-47', 'pump-shotgun': 'Remington 870', 'ssg10': 'SSG 10', 'svd': 'Dragunov SVD', 'mac-10': 'MAC-10', 'm249': 'M249', 'saiga-12': 'Saiga-12', 'mp5': 'MP5', 'm4': 'M4', 'm79': 'M79' }
};
const ALL = { ...KINDS.pistol, ...KINDS.long };
export const ARMS = { own: 'Own loadout', pistol: 'Random pistol', long: 'Random rifle', ...ALL };
// Those the menu offers now, without what is hidden, see data/shown.js
export const offeredArms = () => Object.fromEntries(Object.entries(ARMS).filter(([id]) => KINDS[id] ? Object.keys(KINDS[id]).some(w => isShown('weapons', w)) : id === 'own' || isShown('weapons', id)));
export const OWN = { rule: 'own', weapon: null };

// Never the same one twice in a row, unless there is no other
export function draw(rule, last = null, random = Math.random) {
  if (rule === 'own') return OWN;
  if (!KINDS[rule]) return { rule, weapon: rule };
  const some = shownOf('weapons', Object.keys(KINDS[rule])), others = some.filter(id => id !== last?.weapon), all = others.length ? others : some;
  return { rule, weapon: all[Math.floor(random() * all.length)] };
}
// What another browser says, anything wrong is the own loadout
export function armsOf(d) {
  const { rule, weapon } = d ?? {};
  if (typeof rule !== 'string' || typeof weapon !== 'string' || !Object.hasOwn(ARMS, rule)) return OWN;
  return (Object.hasOwn(KINDS, rule) ? Object.hasOwn(KINDS[rule], weapon) : rule === weapon) ? { rule, weapon } : OWN;
}
// A kit, see kitOf() in friend.js, with only this weapon, painted as the one before. null = with the first pistol, as bots have it
export const handed = (kit, weapon) => { const id = weapon ?? 'glock-19'; return { ...kit, held: id, weapons: [{ id, sight: null, muzzle: null, grip: null, rail: null, finish: kit.weapons[0]?.finish ?? null }] }; };
