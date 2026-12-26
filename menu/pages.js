// Pages of the menu by the name of their screen without `menu-`. A new page = its file, its styles in index.html and a line here. What a page is: README.md, Menu
import { achievements } from './achievements.js';
import { consent, welcome, whole } from './ask.js';
import { changes } from './changes.js';
import { controls } from './controls.js';
import { crates } from './crates.js';
import { credits } from './credits.js';
import { feedback } from './feedback.js';
import { home } from './home.js';
import { loadout } from './loadout.js';
import { lobby } from './lobby.js';
import { merchant } from './merchant.js';
import { modes } from './modes.js';
import { names } from './names.js';
import { films, over } from './over.js';
import { pause } from './pause.js';
import { pick } from './pick.js';
import { settings } from './settings.js';

export const PAGES = {
  '': home, achievements, fullscreen: whole, consent, welcome, modes, crates, loadout, lobby, names, pause, controls, pick, over, films, settings, changes, credits, feedback,
  shop: merchant,
  empty: { title: '', draw() {} }
};
// Screens that open the page of another one. The same names count behind the name of any mode: duel-away is the page `pause`, and a page of one screen alone has its whole name here, such as 'duel-over'
const SAME = { character: 'loadout', keys: 'settings', graphics: 'settings', away: 'pause', ready: 'lobby', friend: 'lobby' };
// The name of the page of a screen, null = that screen is still drawn on the canvas. A page of the main menu that is not written yet is at least empty
export function pageOf(id) {
  const name = id === 'menu' ? '' : id.slice(id.indexOf('-') + 1), all = SAME[name] ?? name;
  if (Object.hasOwn(PAGES, id)) return id;
  return id !== 'menu' && !id.includes('-') ? null : Object.hasOwn(PAGES, all) ? all : id.startsWith('menu') ? 'empty' : null;
}
