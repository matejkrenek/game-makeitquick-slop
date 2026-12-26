// Where the elements of the new HUD (ui/play.js) are. Screens of the modes list them with places of the old one (ui/hud.js), hudOf() moves them while the new one is on: the player and friends at the left bottom, rounds at the right bottom, the match at the top, the combo stays beside the sights
import { NEW_HUD } from '../menu/switch.js';

const PLACES = {
  'hud-health': { a: 'lb', x: 13, y: -13, w: 105, h: 24 }, 'hud-watched': { a: 'cb', x: 0, y: -13, w: 130, h: 34 },
  'hud-level': { a: 'lb', x: 13, y: -42, w: 105, h: 9 }, 'hud-cash': { a: 'lb', x: 13, y: -54, w: 90, h: 11 }, 'hud-mates': { a: 'lb', x: 13, y: -69, w: 105, h: 150 }, 'hud-brass': { a: 'lb', x: 128, y: -18, w: 60, h: 14 },
  'hud-rounds': { a: 'rb', x: -14, y: -13, w: 90, h: 90 },
  'hud-plate': { a: 'ct', x: 0, y: 8, w: 66, h: 14 }, 'hud-standings': { a: 'ct', x: 0, y: 8, w: 204, h: 17, show: undefined }, 'hud-boss': { a: 'ct', x: 0, y: 25, w: 180, h: 14 },
  'hud-taken': { a: 'lt', x: 12, y: 10, w: 124, h: 100 },
  Message: { y: 44, h: 14 }, Detail: { y: 61 }, 'Next wave': { y: 61 }, Search: { a: 'rt', x: -12, y: 8, w: 160, align: 1 }
};
// The score is on the plate at the top, focus on the card of the player, ping on the scoreboard, the name of a weapon beside the rounds. Pictures per second are only there for whoever asks for them in the settings
const GONE = ['hud-score', 'hud-focus', 'hud-weapons'], SPEED = /\{(fps|ping)\}/;   // the last one = the line with pictures per second

const idOf = ([type, { name }]) => type === 'text' || type === 'hud-message' ? name : type;
export const hudOf = els => !NEW_HUD ? els : els
  .filter(one => !GONE.includes(idOf(one)) && one[1].show !== 'rounds')   // two in a match have the same standings as more
  .map(one => SPEED.test(one[1].text) ? ['hud-fps', { a: 'rt', x: -12, y: 21, w: 112, h: 62 }] : [one[0], { ...one[1], ...PLACES[idOf(one)], ...idOf(one) === 'hud-hints' && one[1].y === -52 && { y: -20 } }]);
