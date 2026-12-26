// The note about a new achievement, over every screen of the game: the same card as on the page Achievements (achievements.js), so what the player sees in a fight is found again in the menu. Its sound is played where it was achieved (achievements/own.js).
//   const won = createWon(root); won.warm();   once, in game/view.js. warm = its pictures are here before the first one comes
//   wonLow(true) = the end of a game is open, the note stands under its table
// It is HTML with animations of transform and opacity only, a fight pays nothing for it, and between two notes it is not on the page at all
import { onAchieved } from '../achievements/own.js';
import { SHEET, what } from './achievements.js';
import { BRASS, esc, t } from './kit.js';

const SHOWN = 4400, HURRY = 2500, LEAVE = 220;   // ms a note stays, when others wait after it, and of its end
let low = false, place = () => {};
export function wonLow(yes) { low = yes; place(); }

export function createWon(root) {
  const el = root.appendChild(document.createElement('div')), queue = [];
  let since = 0, timer = 0, busy = false;
  el.className = 'ds-menu ds-won'; el.hidden = true; el.role = 'status';
  place = () => el.classList.toggle('low', low);
  function next() {
    const item = queue.shift();
    busy = !!item; el.hidden = !item;
    if (!item) { el.replaceChildren(); return; }
    el.innerHTML = `<div class="feat slab" data-rank="${item.rank}">${what(item)}<div class="end"><span>${esc(t('Achievement'))}</span><span class="much"><i></i></span><span class="pay">+${item.pays}${BRASS}</span></div></div>`;
    since = performance.now();
    wait();
  }
  function wait() {
    clearTimeout(timer);
    timer = setTimeout(leave, Math.max(0, (queue.length ? HURRY : SHOWN) - (performance.now() - since)));
  }
  function leave() { el.firstElementChild.classList.add('gone'); since = -Infinity; timer = setTimeout(next, LEAVE); }
  onAchieved(items => { queue.push(...items); if (!busy) next(); else if (since > 0) wait(); });
  return { warm() { new Image().src = SHEET; } };
}
