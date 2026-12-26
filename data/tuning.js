// The numbers of the game that can be changed in the Database view: weapons, people, bots, zombies, strikes, crates. Runs in Node.
// Nothing is defined here, only where each number is in the code (tuned() of the engine, lib/tuning.js). What is changed in the view goes right there, so a new weapon is in the table by itself
import { tuned } from '../engine/lib/tuning.js';
import { GROWS, KINDS, PLACES, PLAYER, WEAPONS } from '../arena/waves.js';
import { SUPPLY } from '../arena/supply.js';
import { COMBO, trickOf } from '../arena/combo.js';
import { STRIKES } from '../arena/strikes.js';
import { STYLES } from '../arena/style.js';
import { LISTS } from '../collection/items.js';
import { PAYS, PRIZES } from '../collection/rewards.js';
import { AGAIN, CRATE, SURE, TIERS, WEIGHT } from '../collection/tiers.js';
import { LEVELS } from '../duel/brain.js';
import { MAPS } from '../duel/maps/list.js';
import { FIGHTERS } from '../range/fighters.js';
import { carried } from '../range/weapons.js';
import { stateOf } from './shown.js';

const title = label => ({ type: 'title', label }), range = (k, label, at, min, max, step, more = {}) => ({ k, label, at, type: 'range', min, max, step, ...more });
const { ceil, round } = Math;
const offered = { k: 'shown', label: 'Offered to the player', at: 'state.shown', type: 'check', hint: 'A hidden one stays in the editors and with those who already have it, but the game does not offer it' };

// Seconds between two shots of automatic fire: what the springs do, which `slide.pace` makes quicker, and what always takes the same. Measured, `npm test` checks it
const CYCLE = { 'ak-47': { springs: 0.0884, rest: 0.0076 }, 'mac-10': { springs: 0.0537, rest: 0.0008 }, 'm249': { springs: 0.079, rest: 0.0009 }, 'mp5': { springs: 0.0674, rest: 0.0076 }, 'm4': { springs: 0.0758, rest: 0.0063 } };
const rate = { show: (pace, { id }) => { const { springs, rest } = CYCLE[id]; return round(60 / (rest + springs / pace)); }, take: (rpm, { id }) => { const { springs, rest } = CYCLE[id]; return springs / (60 / rpm - rest); } };
const box = ({ data: { mechanics } }) => !mechanics.cylinder && !mechanics.magazine.tube;   // shells of a tube and rounds of a cylinder are loaded by moves that know how many there are

const weapons = tuned({
  id: 'weapons', name: 'Weapons', one: 'Weapon',
  things: carried.map((kind, i) => ({
    id: kind.id, name: kind.name,
    of: { ...i && { state: stateOf('weapons', kind.id) }, hit: WEAPONS[kind.id], shooting: kind.data.shooting, mechanics: kind.data.mechanics, hands: kind.paces, ...box(kind) && { kind }, ...CYCLE[kind.id] && { auto: kind.data.mechanics.slide }, ...kind.pump && { pump: kind.paces } }
  })),
  about(row) {
    const { health } = FIGHTERS.bot, all = row.harm * (row.pellets ?? 1), shots = place => { const n = ceil(health / (all * PLACES[place])); return `${n} ${n === 1 ? 'shot' : 'shots'}`; };
    return `From near it kills an opponent with ${health} health by ${shots('head')} into the head, ${shots('chest')} into the chest, ${shots('thigh')} into the thigh.`;
  },
  fields: [
    offered,
    title('Damage'),
    range('harm', 'Damage', 'hit.harm', 0, 300, 1, { hint: 'Of one bullet into the chest, for a shotgun of one pellet. Other places are in the table Body parts. A bullet that slowed down harms less' }),
    range('pellets', 'Pellets', 'shooting.pellets.count', 1, 20, 1),
    range('push', 'Hits push by', 'hit.push', 0, 6, 0.05, { hint: 'How hard the body gives way, and how much blood there is' }),
    range('through', 'Speed left behind a body (%)', 'hit.through', 0, 100, 1, { times: 100, hint: '0 = the bullet stays in it' }),
    range('off', 'Tears off limbs of zombies (%)', 'hit.off', 0, 100, 1, { times: 100, hint: 'How often a deadly shot into a limb or the head does it' }),
    title('Recoil'),
    range('rise', 'Muzzle climbs', 'shooting.recoil.kicks.fire.wrist.0', 0, 30, 0.1, { hint: 'The shot itself. The slide that hits its end adds a little more' }),
    range('aside', 'Pulls to the right', 'shooting.recoil.kicks.fire.wrist.1', -6, 6, 0.1, { times: -1, hint: 'The same way after every shot, below 0 to the left' }),
    range('chance', 'By chance to both sides', 'shooting.recoil.kicks.fire.loose.wrist.1', 0, 6, 0.1),
    range('climb', 'By chance up and down', 'shooting.recoil.kicks.fire.loose.wrist.0', 0, 6, 0.1),
    range('back', 'Kicks back', 'shooting.recoil.kicks.fire.arms.2', 0, 8, 0.05),
    range('view', 'View jumps up', 'shooting.recoil.kicks.fire.head.0', 0, 3, 0.01),
    range('vary', 'Shots differ by (%)', 'shooting.recoil.vary', 0, 60, 1, { times: 100 }),
    range('stiff', 'Strength of the wrist', 'shooting.recoil.wrist.hard', 80, 2000, 10, { hint: 'More = the muzzle climbs less and is back sooner' }),
    range('damp', 'Calm of the wrist', 'shooting.recoil.wrist.damp', 10, 150, 1, { hint: 'More = it comes back slowly, little = it swings' }),
    range('punch', 'Picture jolts', 'shooting.felt.fire.punch', 0, 4, 0.05),
    title('Aim after a shot'),
    range('aimUp', 'Aim climbs by a shot (°)', 'shooting.climb.up', 0, 5, 0.05, { times: 180 / Math.PI, hint: 'The mouse has to pull it back. Muzzle climbs, above, is only the weapon, that comes back by itself' }),
    range('aimAside', 'Aim goes to the right (°)', 'shooting.climb.side', -2, 2, 0.05, { times: -180 / Math.PI, hint: 'Below 0 to the left' }),
    range('aimSway', 'A burst goes from side to side (°)', 'shooting.climb.sway', 0, 2, 0.05, { times: 180 / Math.PI, hint: 'Always in the same order, so it can be learned' }),
    range('aimChance', 'By chance aside (°)', 'shooting.climb.chance', 0, 2, 0.02, { times: 180 / Math.PI }),
    range('aimKeeps', 'Climb left late in a burst (%)', 'shooting.climb.keeps', 0, 100, 1, { times: 100 }),
    range('aimBack', 'Comes back by itself (%)', 'shooting.climb.back', 0, 100, 1, { times: 100 }),
    range('aimTime', 'Comes back in (s)', 'shooting.climb.time', 0.03, 1.5, 0.01),
    title('Accuracy and bullet'),
    range('spread', 'Spread at 10 m (cm)', 'shooting.spread', 0, 50, 0.1, { times: 1000, hint: 'How far from the middle a bullet may go by chance' }),
    range('loose', 'More of it from the hip (cm)', 'shooting.loose', 0, 80, 0.5, { times: 1000, or: 0, hint: 'At 10 m, none of it while aiming. More on the run, less in a crouch or lying' }),
    range('bloom', 'More of it after quick shots (cm)', 'shooting.bloom', 0, 80, 0.5, { times: 1000, or: 0, hint: 'At 10 m after many shots, over the sights only a seventh of it' }),
    range('pattern', 'Pellets spread at 10 m (cm)', 'shooting.pellets.spread', 0, 150, 1, { times: 1000 }),
    range('speed', 'Speed of the bullet (m/s)', 'mechanics.bullet.speed', 20, 1500, 5, { times: 0.001 }),
    range('drag', 'Slowed by the air in 10 m (%)', 'shooting.drag', 0, 30, 0.1, { times: 1000, hint: 'A slower bullet falls more and harms less' }),
    title('Fire and loading'),
    range('rate', 'Rate of automatic fire (a minute)', 'auto.pace', 200, 1500, 10, { or: 1, times: rate }),
    range('full', 'Rounds in a magazine', 'kind.full', 1, row => row.full, 1, { hint: 'At most those that fit into its model' }),
    range('reload', 'Speed of loading', 'hands.reload', 0.5, 2, 0.05, { hint: '1 = as it is, 2 = twice as quick' }),
    range('work', 'Speed of the pump or the bolt', 'pump.work', 0.5, 2, 0.05),
    range('draw', 'Speed of changing weapons', 'hands.draw', 0.5, 3, 0.05),
    range('heavy', 'Weight in the hand', 'shooting.pose.heavy', 0.4, 3, 0.05, { or: 1, hint: 'More = the sights come up later and the weapon stays behind the eyes' }),
    range('flash', 'Flash and smoke', 'shooting.fire', 0, 4, 0.05)
  ]
});

const maps = tuned({
  id: 'maps', name: 'Maps', one: 'Map', note: 'When every map is hidden, all of them are offered.',
  things: Object.entries(MAPS).map(([id, { name }]) => ({ id, name, of: { state: stateOf('maps', id) } })), fields: [offered]
});

// Everything that can be put on a weapon, the skins are not hidden. What it does is in weapons/stats.js, sights are only looks
const left = (k, label, hint) => range(k, label, 'stats.' + k, 0, 200, 1, { times: 100, or: 1, hint });
const things = new Map(Object.entries(LISTS).filter(([kind]) => kind !== 'finish').flatMap(([kind, list]) => carried.flatMap(w => (w[list] ?? []).map(o => [`${kind}-${o.id}`, o]))));
const attachments = tuned({
  id: 'attachments', name: 'Attachments', one: 'Attachment', note: 'Sights, things on the muzzle and whatever else goes on a weapon. 100 = as without it, less is better, several on one weapon are multiplied. Things on the muzzle also have their weight and gas, that comes on top. Sights are only looks.',
  things: [...things].map(([id, { name, stats }]) => ({ id, name, of: { state: stateOf('attachments', id), ...stats && { stats } } })),
  fields: [offered, left('rise', 'Climb left (%)', 'How far a shot throws the weapon and the aim up'), left('side', 'Aside left (%)'), left('shove', 'Push back left (%)'), left('spread', 'Spread left (%)', 'Of all bullets'), left('hip', 'Spread from the hip left (%)', 'Only what comes on top when not aiming')]
});

const people = tuned({
  id: 'characters', name: 'Characters', one: 'Character', note: 'Movement counts in the duel and against zombies. In a game with friends every player has the numbers of the player.',
  things: [{ id: 'player', name: 'Player', of: { me: FIGHTERS.player, arena: PLAYER } }, { id: 'bot', name: 'Opponent (bot)', of: { me: FIGHTERS.bot } }],
  fields: [
    title('Health'),
    range('health', 'Health', 'me.health', 10, 1000, 5), range('heals', 'Second wind heals all in (s)', 'arena.heals', 0.5, 8, 0.5),
    title('Speed (m/s)'),
    range('speed', 'Walking', 'me.speed', 0.5, 6, 0.1), range('run', 'Running', 'me.runSpeed', 2, 12, 0.1), range('aim', 'While aiming', 'me.aimSpeed', 0.2, 6, 0.1), range('low', 'In a crouch', 'me.lowSpeed', 0.2, 5, 0.1), range('leap', 'Jump off the ground', 'me.leap', 1.5, 6, 0.1, { hint: '2.9 is 43 cm high' }),
    title('Slide'),
    range('slide', 'Quicker than the run', 'me.slip.push', 1, 2.5, 0.05), range('hold', 'Keeps its speed for (s)', 'me.slip.hold', 0, 3, 0.05), range('brake', 'Brakes then', 'me.slip.brake', 1, 30, 0.5),
    title('Dodge'),
    range('dodge', 'Speed (m/s)', 'me.dodge.speed', 3, 15, 0.1), range('dodges', 'Takes (s)', 'me.dodge.time', 0.15, 1, 0.01), range('rests', 'Rest before the next one (s)', 'me.dodge.rest', 0, 5, 0.05),
    title('Crashes'),
    range('flip', 'Flips go wrong (%)', 'me.clumsy.flip', 0, 100, 1, { times: 100, hint: 'Never two in a row, so at 100 it is every other one' }), range('vault', 'Vaults go wrong (%)', 'me.clumsy.vault', 0, 100, 1, { times: 100, hint: 'Never two in a row, so at 100 it is every other one' })
  ]
});

const NAMES = { head: 'Head', chest: 'Chest', pelvis: 'Hips', arm: 'Upper arm', fore: 'Forearm', hand: 'Hand', thigh: 'Thigh', shin: 'Shin', foot: 'Foot' };
const body = tuned({
  id: 'body', name: 'Body parts', one: 'Body part', things: Object.keys(PLACES).map(id => ({ id, name: NAMES[id] ?? id, of: PLACES })),
  fields: [range('times', 'Damage of a bullet is multiplied by', ({ id }) => id, 0, 10, 0.05)]
});

const bots = tuned({
  id: 'bots', name: 'Bots', one: 'Bot', note: 'How the opponent of the duel plays. Health and speed are in Characters.', things: ['easy', 'normal', 'hard'].map(id => ({ id, name: { easy: 'Easy', normal: 'Normal', hard: 'Hard' }[id], of: LEVELS[id] })),
  fields: [
    title('Shooting'),
    range('react', 'Reacts after (s)', 'react', 0.05, 2, 0.01), range('first', 'First aim is off by (°)', 'first', 0, 20, 0.1, { times: 180 / Math.PI }), range('settle', 'Aim gets better in (s)', 'settle', 0.05, 3, 0.05),
    range('wander', 'Hands sway by (°)', 'wander', 0, 8, 0.05, { times: 180 / Math.PI }), range('late', 'Behind who moves by (s)', 'late', 0, 1, 0.01), range('turn', 'Turns at most (°/s)', 'turn', 30, 900, 5, { times: 180 / Math.PI }),
    range('gapFrom', 'Between shots, least (s)', 'gap.0', 0.05, 3, 0.01), range('gapTo', 'Between shots, most (s)', 'gap.1', 0.05, 3, 0.01),
    title('Movement'),
    range('stillFrom', 'Stays at a place, least (s)', 'still.0', 0.1, 6, 0.05), range('stillTo', 'Stays at a place, most (s)', 'still.1', 0.1, 6, 0.05),
    ...[['slide', 'Slides'], ['chain', 'Chains slides and jumps'], ['dodge', 'Dodges a shot'], ['lie', 'Lies down'], ['line', 'Runs lines of tricks'], ['commit', 'Stays with a line'], ['wall', 'Pushes off walls']].map(([k, label]) => range(k, label + ' (%)', k, 0, 100, 1, { times: 100 })),
    title('From near'),
    range('kickFrom', 'Between kicks, least (s)', 'kick.0', 0.2, 10, 0.1), range('kickTo', 'Between kicks, most (s)', 'kick.1', 0.2, 10, 0.1)
  ]
});

const zombies = tuned({
  id: 'zombies', name: 'Zombies', one: 'Zombie', things: Object.entries(KINDS).map(([id, of]) => ({ id, name: of.name, of })),
  fields: [
    range('health', 'Health', 'health', 5, 2000, 5), range('speed', 'Speed (m/s)', 'speed', 0.3, 10, 0.1), range('harm', 'Damage of a strike', 'harm', 0, 200, 1), range('scale', 'Size', 'scale', 0.5, 1.8, 0.01),
    range('stagger', 'Hits slow it down', 'stagger', 0, 2, 0.05), range('points', 'Points', 'points', 0, 500, 5)
  ]
});

const waves = tuned({
  id: 'waves', name: 'Zombies by wave', one: 'Rule', note: 'How zombies grow. Each wave adds this much of what they have in wave 1.', things: [{ id: 'all', name: 'Every wave', of: GROWS }],
  about: ({ health, harm, mostHarm }) => `In wave 10 a walker has ${round(KINDS.walker.health * (1 + health * 0.09))} health and takes ${round(KINDS.walker.harm * Math.min(mostHarm, 1 + harm * 0.09))}.`,
  fields: [
    range('health', 'Health (%)', 'health', 0, 50, 0.5, { times: 100, hint: 'Without an end' }),
    range('harm', 'Damage (%)', 'harm', 0, 50, 0.5, { times: 100 }), range('mostHarm', 'Damage at most, times wave 1', 'mostHarm', 1, 5, 0.05),
    range('haste', 'Speed (%)', 'haste', 0, 50, 0.5, { times: 100, hint: 'Slow kinds take all of it, runners a quarter' }), range('mostHaste', 'Speed at most, times wave 1', 'mostHaste', 1, 5, 0.05),
    range('eager', 'Strikes again sooner (%)', 'eager', 0, 50, 0.5, { times: 100 }), range('mostEager', 'Strikes sooner at most, times wave 1', 'mostEager', 1, 5, 0.05)
  ]
});

const supplies = tuned({
  id: 'supplies', name: 'Rounds and first aid', one: 'Rule', note: 'What the player has against zombies and what lies on the map. Rounds are counted in magazines of each weapon.', things: [{ id: 'all', name: 'Boxes', of: SUPPLY }],
  fields: [
    range('start', 'Spare magazines at the start', 'start', 0, 20, 1), range('box', 'Magazines in a box', 'box', 0.5, 10, 0.5), range('most', 'Spare magazines at most', 'most', 1, 40, 1),
    range('share', 'For the weapon not in the hand (%)', 'share', 0, 100, 5, { times: 100 }), range('every', 'A box after so much health of dead zombies', 'every', 50, 5000, 50), range('out', 'Boxes of rounds on the map at most', 'out', 1, 4, 1),
    range('heals', 'First aid heals (%)', 'heals', 5, 100, 5, { times: 100 }), range('rest', 'Between first aid kits, at least (s)', 'rest', 0, 120, 1)
  ]
});

const strikes = tuned({
  id: 'strikes', name: 'Kicks and pushes', one: 'Strike', things: Object.entries(STRIKES).map(([id, of]) => ({ id, name: of.name, of })),
  fields: [range('harm', 'Damage', 'harm', 0, 200, 1), range('far', 'Reach (m)', 'reach.far', 0.5, 4, 0.05), range('throws', 'Throws away (m/s)', 'throws', 0, 25, 0.1), range('stun', 'Stuns for (s)', 'stun', 0, 4, 0.05)]
});

const combos = tuned({
  id: 'combos', name: 'Combo moves', one: 'Move', note: 'The third of one kind in a row, or two or three moves right after themselves, end a combo, unless all of them may repeat. All flips are one kind and all rolls too: they may repeat only when every one of them may.',
  things: Object.keys(STYLES).filter(id => STYLES[id].combo).map(id => ({ id, name: trickOf(id), of: STYLES })),
  fields: [
    range('adds', 'Adds to the combo', ({ id }) => id + '.combo', 0, 2, 0.05, { hint: 'The second one of its kind in a combo adds less, see Combo rules' }),
    { k: 'chains', label: 'May repeat', at: ({ id }) => id + '.chains', or: false, type: 'check', hint: 'Repeating it, alone or in turns with others that may, does not end the combo' }
  ]
});
const comboRules = tuned({
  id: 'combo-rules', name: 'Combo rules', one: 'Rule', things: [{ id: 'all', name: 'Every combo', of: COMBO }],
  fields: [
    range('most', 'Highest combo', 'most', 1, 10, 0.5), range('lasts', 'Time for the next move (s)', 'lasts', 0.5, 10, 0.1),
    range('again', 'The same kind again adds (%)', 'again', 0, 100, 5, { times: 100, hint: 'Of what it added the last time' }), range('fewer', 'The same kind again leaves of the time (%)', 'fewer', 0, 100, 5, { times: 100 }),
    range('holds', 'Moves that may repeat leave at least (%)', 'holds', 0, 100, 5, { times: 100 })
  ]
});

const crates = tuned({
  id: 'crates', name: 'Crates', one: 'Rarity', note: 'How often each rarity comes. The numbers are shares: when they do not make 100 together, they are counted over.', things: TIERS.map(of => ({ id: of.id, name: of.name, of })),
  about: row => { const all = TIERS.reduce((sum, t) => sum + (t.id === row.id ? row.odds : t.odds), 0); return `${all ? +(row.odds / all * 100).toFixed(1) : 0} % of crates.`; },
  fields: [range('odds', 'Chance', 'odds', 0, 100, 0.5)]
});

const KIND = { weapon: 'Weapons', sight: 'Sights', muzzle: 'Things on the muzzle', grip: 'Grips', rail: 'Lasers and lights', finish: 'Skins of weapons', gloves: 'Gloves', mask: 'Masks', hat: 'Hats', top: 'Tops', legs: 'Trousers', shoes: 'Boots' };
const brass = tuned({
  id: 'brass', name: 'Brass and rewards', one: 'Rule', things: [{ id: 'all', name: 'Brass', of: { crate: CRATE, again: AGAIN, sure: SURE, weight: WEIGHT, pays: PAYS, prizes: PRIZES } }],
  fields: [
    title('Crates'), range('price', 'Price of a crate', 'crate.price', 5, 1000, 5), range('within', 'Epic or better at the latest in crate', 'sure.within', 1, 100, 1), range('again', 'Brass back for a duplicate', 'again.pays', 0, 1000, 5), range('twice', 'How often a duplicate comes, 1 = as often as a new thing', 'again.odds', 0.05, 5, 0.05),
    title('How often a thing comes within its rarity'), ...Object.entries(KIND).map(([k, label]) => range(k, label, 'weight.' + k, 0.5, 20, 0.5, { or: 1 })),
    title('Pay for a duel to 1000 points on Normal'), range('won', 'Victory', 'pays.won', 0, 1000, 5), range('trio', 'Victory over two opponents', 'pays.trio', 0, 1000, 5), range('four', 'Victory over three opponents', 'pays.four', 0, 1000, 5), range('five', 'Victory over four opponents', 'pays.five', 0, 1000, 5), range('lost', 'Defeat', 'pays.lost', 0, 1000, 5),
    title('Pay for zombies'), range('wave', 'Every wave', 'pays.wave', 0, 200, 1), range('later', 'More for each wave before it', 'pays.later', 0, 100, 1), range('end', 'At the end', 'pays.end', 0, 500, 5), range('record', 'New best score', 'pays.record', 0, 1000, 5),
    title('Pay for an achievement'), ...Object.keys(PRIZES).map(k => range(k, k[0].toUpperCase() + k.slice(1), 'prizes.' + k, 0, 2000, 5))
  ]
});

export const tables = [weapons, attachments, maps, people, body, bots, zombies, waves, supplies, strikes, combos, comboRules, crates, brass];
