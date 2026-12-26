// What the player can achieve. Only data and arithmetic, runs in Node. How `on`, `when`, `each`, `best` and `goal` work is in lib/achievements.js of the engine.
// A new one = a line here: its id is saved and must never change, rank = the colour of its medal and what it pays (PRIZES in collection/rewards.js), icon = a picture in ui/pictures/achievements.js, with = what goes into {0} of the note.
// What has happened: 'kill' is made by witness.js, 'own', 'round', 'match', 'wave', 'burst', 'crash', 'crate' and 'build' where they happen, see README
import { FINISH, kindOf } from '../arena/combo.js';
import { STRIKES } from '../arena/strikes.js';
import { KINDS, WEAPONS } from '../arena/waves.js';
import { PRIZES } from '../collection/rewards.js';
import { isShown } from '../data/shown.js';

export const GROUPS = { near: 'Up close', guns: 'Weapons', style: 'Style', wins: 'Victories', dead: 'Zombies', rest: 'Odd jobs' };
export const PISTOLS = ['glock-19', 'cz-p10c', 'walther-pdp', 'desert-eagle', 'colt-1911', 'r8-revolver'];
export const BUILT = ['glock-19', 'cz-p10c', 'walther-pdp', 'desert-eagle', 'colt-1911'];   // in Assembly, see ROUTINES in assembly/view.js
export const FAR = 30, FULL_TURN = 340, LOW = 0.1;   // m, degrees before the shot, share of the health
const KICKED = Object.keys(STRIKES).filter(id => id.startsWith('kick-')), COMBO = { 'combo-2': 1.5, 'combo-3': 2, 'combo-5': 3 };   // ids are older than the numbers
const kicks = k => k.strike?.startsWith('kick-'), has = (k, kind) => k.moves.some(id => kindOf(id) === kind), kinds = k => new Set(k.moves.map(kindOf)).size;
const dead = k => !!k.foe;
const blind = k => k.scope && !k.scoped;   // a rifle with a scope and nobody looked through it

const one = (group, rank, id, icon, name, note, more) => Object.defineProperties({ id, group, rank, icon, name, note, on: 'kill', get pays() { return PRIZES[rank]; } }, Object.getOwnPropertyDescriptors(more));
// With every one of these weapons. Hidden ones (data/shown.js) are neither needed nor counted
const still = id => isShown('weapons', id), every = (ids, on = 'kill') => ({ on, get goal() { return ids.filter(still).length; }, each: ({ weapon }) => ids.includes(weapon) && weapon, still });
export const LIST = [
  one('near', 'bronze', 'boot', 'boot', 'Get the boot', 'Kill somebody with a kick', { when: kicks }),
  one('near', 'bronze', 'slap', 'hand', 'Slapped', 'Kill with a push, an elbow or the weapon itself', { when: k => k.strike?.startsWith('shove-') }),
  one('near', 'gold', 'palm', 'hand', 'Talk to the hand', 'Kill somebody with an open palm', { when: k => k.strike === 'shove-palm' }),
  one('near', 'silver', 'whip', 'pistol', 'Pistol whipped', 'Kill somebody with the pistol, but do not shoot it', { when: k => ['shove-whip', 'shove-jab'].includes(k.strike) }),
  one('near', 'silver', 'headkick', 'head', 'Boot to the head', 'Kill somebody with a kick into the head', { when: k => kicks(k) && k.part === 'head' }),
  one('near', 'silver', 'spinkick', 'spin', 'What goes around', 'Kill somebody with a spinning back kick', { when: k => k.strike === 'kick-spin' }),
  one('near', 'gold', 'dropkick', 'boots', 'Both feet', 'Kill somebody with a dropkick', { when: k => k.strike === 'kick-drop' }),
  one('near', 'gold', 'circus', 'flip', 'Flying circus', 'A flip and a deadly kick in one combo', { when: k => kicks(k) && has(k, 'flip') }),
  one('near', 'gold', 'melee', 'fist', 'Who needs guns', 'Kill 50 times from near, without a shot', { goal: 50, when: k => k.strike }),
  one('near', 'platinum', 'blackbelt', 'belt', 'Black belt', 'Kill with every kind of kick there is', { goal: KICKED.length, each: k => kicks(k) && k.strike }),

  one('guns', 'bronze', 'first', 'drop', 'First blood', 'Kill somebody', {}),
  one('guns', 'silver', 'heads', 'head', 'Headhunter', 'Kill 10 times by a shot into the head', { goal: 10, when: k => !k.strike && k.part === 'head' }),
  one('guns', 'platinum', 'surgeon', 'head', 'Brain surgeon', 'Kill 100 times by a shot into the head', { goal: 100, when: k => !k.strike && k.part === 'head' }),
  one('guns', 'gold', 'noscope', 'noscope', 'No scope', 'Kill with a sniper rifle and do not look through its scope', { when: blind }),
  one('guns', 'platinum', 'noscope-spin', 'spin', '360 no scope', 'No scope, right after a full turn', { when: k => blind(k) && k.spin >= FULL_TURN }),
  one('guns', 'platinum', 'noscope-air', 'noscope', 'Show-off', 'No scope, while you are in the air', { when: k => blind(k) && k.air }),
  one('guns', 'silver', 'far', 'far', 'Long distance', 'Kill somebody {0} metres away', { with: [FAR], when: k => !k.strike && k.far >= FAR }),
  one('guns', 'silver', 'last-round', 'round', 'Last round', 'Kill with the last round in the weapon', { when: k => k.last }),
  one('guns', 'silver', 'double', 'two', 'Two for one', 'Two kills within two seconds', { when: k => k.row >= 2 }),
  one('guns', 'gold', 'triple', 'three', 'Hat trick', 'Three kills within four seconds', { when: k => k.row3 }),
  one('guns', 'gold', 'pistols', 'pistol', 'Sidearms', 'Kill with every pistol', every(PISTOLS)),
  one('guns', 'platinum', 'arsenal', 'rifle', 'Full arsenal', 'Kill with every weapon in the game', every(Object.keys(WEAPONS))),

  one('style', 'bronze', 'air', 'jump', 'Airborne', 'Kill with a shot in the air', { when: k => !k.strike && k.air }),
  one('style', 'bronze', 'slide', 'slide', 'Smooth', 'Kill with a shot in a slide', { when: k => !k.strike && k.sliding }),
  one('style', 'silver', 'flip', 'flip', 'Upside down', 'Kill with a shot in the middle of a flip', { when: k => !k.strike && k.flipping }),
  one('style', 'bronze', 'roll', 'spin', 'Roll with it', 'Kill in a combo with a roll', { when: k => has(k, 'roll') }),
  one('style', 'silver', 'prone', 'prone', 'Lying in wait', 'Kill with a shot while you lie on the ground', { when: k => !k.strike && k.lying }),
  one('style', 'gold', 'textbook', 'jump', 'Slide, jump, headshot', 'All three, in this order', { when: k => k.part === 'head' && !k.strike && k.moves.includes('slide') && k.moves.lastIndexOf('jump') > k.moves.indexOf('slide') }),
  ...Object.entries(COMBO).map(([id, times], i) => one('style', ['bronze', 'silver', 'gold'][i], id, ['up', 'x2', 'x3'][i], ['Warming up', 'On fire', 'Three times the fun'][i], 'Kill with a combo of ×{0}', { with: [times], when: k => k.times >= times })),
  one('style', 'platinum', 'ten', 'fist', 'Hit for six', 'A combo of ×3 and the kill from near, which is ×{0}', { with: [3 * FINISH.melee.times], when: k => k.times >= 3 && k.strike }),
  one('style', 'platinum', 'sink', 'star', 'Everything but the kitchen sink', 'Kill with six different tricks in one combo', { when: k => kinds(k) >= 6 }),
  one('style', 'bronze', 'focus', 'clock', 'Bullet time', 'Kill in your Focus', { when: k => k.focus }),
  one('style', 'gold', 'focus-two', 'clock', 'Time to kill', 'Two kills in one Focus', { when: k => k.focus >= 2 }),
  one('style', 'silver', 'barely', 'heart', 'Barely alive', 'Kill with {0} % of health or less', { with: [LOW * 100], when: k => k.hp > 0 && k.hp <= LOW }),

  one('wins', 'bronze', 'win', 'cup', 'Winner', 'Win a match', { on: 'match', when: m => m.won }),
  one('wins', 'gold', 'win-ten', 'cup', 'Making a habit of it', 'Win 10 matches', { goal: 10, on: 'match', when: m => m.won }),
  one('wins', 'platinum', 'win-fifty', 'cup', 'Unstoppable', 'Win 50 matches', { goal: 50, on: 'match', when: m => m.won }),
  one('wins', 'gold', 'hard', 'star', 'The hard way', 'Win a match against bots on Hard', { on: 'match', when: m => m.won && m.level === 'hard' && !m.online }),
  one('wins', 'platinum', 'shutout', 'shield', 'Shutout', 'Win a match in which nobody else has a point', { on: 'match', when: m => m.won && !m.others }),
  one('wins', 'gold', 'comeback', 'up', 'Comeback', 'Win after somebody was ahead by half of the match', { on: 'match', when: m => m.won && m.behind >= m.to / 2 }),
  one('wins', 'platinum', 'pacifist', 'fist', 'Put the gun down', 'Win a match without a single shot', { on: 'match', when: m => m.won && !m.shots }),
  one('wins', 'gold', 'ace', 'three', 'Ace', 'Kill everybody else in a round of Free for all with three or more', { on: 'round', when: r => r.foes >= 2 && r.kills >= r.foes }),
  one('wins', 'platinum', 'ace-four', 'star', 'One against four', 'Kill all four in a round of five players', { on: 'round', when: r => r.foes >= 4 && r.kills >= r.foes }),
  one('wins', 'silver', 'human', 'two', 'Nothing personal', 'Kill another player in an online match', { when: k => k.human }),

  one('dead', 'bronze', 'wave-one', 'grave', 'Rest in pieces', 'Clear the first wave of zombies', { on: 'wave' }),
  one('dead', 'silver', 'wave-five', 'wave', 'Wave five', 'Clear five waves of zombies', { on: 'wave', goal: 5, best: w => w.n }),
  one('dead', 'gold', 'wave-ten', 'wave', 'Wave ten', 'Clear ten waves of zombies', { on: 'wave', goal: 10, best: w => w.n }),
  one('dead', 'platinum', 'wave-fifteen', 'wave', 'Night shift', 'Clear fifteen waves of zombies', { on: 'wave', goal: 15, best: w => w.n }),
  ...[[50, 'bronze', 'Gravedigger'], [500, 'gold', 'Exterminator'], [2000, 'platinum', 'Dead again']].map(([goal, rank, name]) => one('dead', rank, 'dead-' + goal, 'skull', name, 'Kill {0} zombies', { with: [goal], goal, when: dead })),
  one('dead', 'silver', 'dead-kinds', 'grave', 'Know your dead', 'Kill every kind of zombie', { goal: Object.keys(KINDS).length, each: k => k.foe }),
  one('dead', 'silver', 'dead-heads', 'head', 'Heads will roll', 'Take the heads off {0} zombies', { with: [25], goal: 25, when: k => dead(k) && k.headless }),
  one('dead', 'silver', 'dead-legs', 'bone', 'Not a leg to stand on', 'Shoot a leg off a zombie and kill it while it crawls', { when: k => k.legless }),
  one('dead', 'gold', 'dead-skewer', 'skewer', 'Skewer', 'Kill two zombies with one shot', { when: k => dead(k) && k.same >= 2 }),
  one('dead', 'silver', 'dead-window', 'window', 'Visiting hours are over', 'Kill a zombie while it climbs in through a window', { when: k => k.window }),
  one('dead', 'silver', 'dead-spit', 'drop', 'Swallow it', 'Kill a spitter while it spits', { when: k => k.spits }),
  one('dead', 'gold', 'dead-burst', 'burst', 'Chain reaction', 'Kill a bloater and three more zombies by its burst', { on: 'burst', when: b => b.mine && b.kills >= 3 }),
  one('dead', 'silver', 'dead-runner', 'boot', 'No running in the halls', 'Kick a runner to death', { when: k => kicks(k) && k.foe === 'runner' }),
  one('dead', 'silver', 'brute', 'boot', 'The bigger they are', 'Kick a brute to death', { when: k => kicks(k) && k.foe === 'brute' }),
  one('dead', 'gold', 'knuckles', 'fist', 'Bare knuckles', 'Clear a whole wave without a shot', { on: 'wave', when: w => !w.shots }),
  one('dead', 'gold', 'dead-clean', 'shield', 'Not a scratch', 'Clear a whole wave and do not get hurt', { on: 'wave', when: w => !w.harm }),
  one('dead', 'gold', 'dead-pistol', 'pistol', 'Old school', 'Clear the fifth wave or a later one and shoot only a pistol', { on: 'wave', when: w => w.n >= 5 && w.used.length && w.used.every(id => PISTOLS.includes(id)) }),

  one('rest', 'bronze', 'crate', 'crate', 'Unboxing', 'Open a crate', { on: 'crate' }),
  one('rest', 'gold', 'crates', 'crate', 'Addicted', 'Open 25 crates', { on: 'crate', goal: 25 }),
  one('rest', 'silver', 'lucky', 'star', 'Lucky', 'Get something legendary or mythic out of a crate', { on: 'crate', when: c => c.tier >= 4 }),
  one('rest', 'silver', 'steady', 'wrench', 'Steady hands', 'Put a pistol together', { on: 'build' }),
  one('rest', 'gold', 'gunsmith', 'wrench', 'Gunsmith', 'Put every pistol of Assembly together', every(BUILT, 'build')),
  one('rest', 'bronze', 'crash', 'crash', 'Gravity wins', 'Do a flip and do not land it', { on: 'crash' }),
  one('rest', 'bronze', 'own', 'skull', 'Own goal', 'Kill yourself with your own bullet', { on: 'own' })
];
