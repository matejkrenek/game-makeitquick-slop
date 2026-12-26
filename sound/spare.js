// Sounds that were tried in the game and put aside, only to be heard in the Sounds view. Nothing in the game plays them and players do not download them, spare.players.js stands in for this file there
import { by, cue, take } from './cues.js';
import { menu } from './menu.js';
import { NOTES, street as rewards } from './street.js';

export const spareTakes = {};
// Rewards, all in one file made by tools/sound/street.py
for (const [id, spans] of Object.entries(rewards)) spareTakes['street-' + id] = { name: 'Reward, ' + id.replace('-', ' '), source: 'Computed, with recordings by Ben Jaszczak, rubberduck, Kenney and others, all CC0', files: spans.map(span => new URL('./street.mp4', import.meta.url).href + '#t=' + span) };
// The menu, all in one file made by tools/sound/menu.py: menu-<version>-<sound>
for (const [kit, list] of Object.entries(menu)) for (const [id, spans] of Object.entries(list)) spareTakes[`menu-${kit}-${id}`] = { name: `Menu, ${id}, ${kit}`, source: 'Computed', files: spans.map(span => new URL('./menu.mp4', import.meta.url).href + '#t=' + span) };

// Already with its own short echo and tuned, so nothing about it is random but its loudness
const street = (id, vol, more) => take('street-' + id, vol, { vary: 0, loud: 0.3, room: 0.12, ...more });
// In three versions, `kit` says which one is heard
const KITS = { tap: 'Tap', rim: 'Rim of a drum', bell: 'Cowbell' };
const ofMenu = (id, name) => cue('menu-' + id, name, { kit: Object.keys(KITS), ...id === 'step' && { value: 0.5 } }, ...Object.entries(KITS).map(([kit, name]) => take(`menu-${kit}-${id}`, 1, { name, vary: menu[kit][id].length > 1 ? 0.25 : 0, loud: 0.4, room: 0, when: { kit }, ...id === 'step' && { by: [by('value', 'pitch', [0, -3.5], [1, 3.5])] } })));

export const spare = {
  // Of a combo and of the zombie mode, `note` = half tones, one of NOTES
  'Rewards, put aside': [
    { ...cue('street-combo-step', 'A move of a combo', { note: 7, much: 0.5, big: false }, ...NOTES.map((note, n) => street('step-' + n, 0.44, { name: 'Step ' + (n + 1), when: { note }, by: [by('much', 'vol', [0, 0.8], [1, 1.2])] })), street('flip', 0.4, { name: 'Of a flip', at: 0.088, when: { big: true }, by: [by('note', 'pitch', [0, -10], [22, 12])] })), bus: 'dummies' },
    { ...cue('street-combo-lost', 'A combo ended', {}, street('lost', 0.25, { name: 'The tape stops' })), bus: 'dummies' },
    { ...cue('street-combo-warn', 'One more of the same ends it', {}, street('warn', 0.26, { name: 'Two knocks', at: 0.12 })), bus: 'dummies' },
    { ...cue('street-combo-void', 'A combo ended by repeating', {}, street('void', 0.4, { name: 'Scratch and stop' })), bus: 'dummies' },
    { ...cue('street-combo-pays', 'Points for a kill', { much: 0.5, by: '' },
      street('kill', 0.5, { name: 'Hit', at: 0.05, when: { by: '' }, by: [by('much', 'vol', [0, 1], [0.6, 1.1], [0.61, 0])] }),
      street('kill-head', 0.6, { name: 'Of a hit in the head', at: 0.05, when: { by: 'head' }, by: [by('much', 'vol', [0, 1], [0.6, 1.1], [0.61, 0.7])] }),
      street('kill-melee', 0.6, { name: 'Of a kick or a blow', at: 0.03, when: { by: 'melee' }, by: [by('much', 'vol', [0, 1], [0.6, 1.1], [0.61, 0.7])] }),
      street('kill-big', 0.7, { name: 'Of a big combo', at: 0.05, by: [by('much', 'vol', [0, 0], [0.6, 0], [0.61, 0.9], [1, 1.1])] })), bus: 'shot', gap: 0.05 },   // more of them by one shot are one hit
    { ...cue('street-level-up', 'A new level', {}, street('level', 0.62, { name: 'Scratch and drop' })), bus: 'shot' },
    { ...cue('street-upgrade-offer', 'Upgrades to choose from', {}, street('offer', 0.5, { name: 'Three cards' })), bus: 'dummies' },
    { ...cue('street-upgrade-swap', 'Others instead of them', {}, street('swap', 0.5, { name: 'Scratch' })), bus: 'dummies' },
    { ...cue('street-upgrade-taken', 'One of them is taken', { rarity: 1 }, ...['common', 'rare', 'epic'].map((id, rarity) => street(id, 0.55 + 0.08 * rarity, { name: 'A ' + id + ' one', when: { rarity } }))), bus: 'dummies' }
  ],
  'Menu, put aside': [
    ofMenu('hover', 'A word is chosen'), ofMenu('card', 'A picture is chosen'), ofMenu('touch', 'A button is touched'),
    ofMenu('press', 'Press'), ofMenu('play', 'Play'), ofMenu('back', 'Back'), ofMenu('open', 'A window opens'), ofMenu('close', 'A window closes'),
    ofMenu('tab', 'Another tab'), ofMenu('on', 'Switched on'), ofMenu('off', 'Switched off'), ofMenu('step', 'A slider moves'), ofMenu('key', 'A letter is written'), ofMenu('deny', 'It cannot be done'),
    ofMenu('search', 'Players are searched for'), ofMenu('found', 'A game is found'), ofMenu('equip', 'Something is put on'), ofMenu('paint', 'A skin is put on'), ofMenu('buy', 'Something is bought'), ofMenu('unlock', 'Something new is earned')
  ]
};
