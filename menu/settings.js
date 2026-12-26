// The page Settings of the menu: Game, Keys and Graphics, in the browser also Saved game (save.js). What there is to set is the same as in ui/menu.js, how it is kept is in ui/settings.js, ui/graphics.js and ui/keys.js
import { desktop } from 'engine';
import { esc, t } from './kit.js';
import { save } from './save.js';
import { telemetry } from '../game/telemetry.js';
import { keys } from '../ui/keys.js';
import { BINDS, GRAPHICS, SETTINGS } from '../ui/menu.js';
import { LISTS, RANGES, settings as chosen } from '../ui/settings.js';

const TABS = [['game', 'Game'], ['keys', 'Keys'], ['graphics', 'Graphics']], SAVE = ['save', 'Saved game'], SWITCHES = { film: 1, fullscreen: 1 };   // of the graphics, only on and off
let tab = 'game', clock = 0;

const label = row => esc(t(row[0]));
function slider([, of], name) {
  const { from, to, step } = RANGES[of], v = chosen.now[of];
  return `<span class="slide"><input type="range" data-f="set-${of}" data-set="${of}" min="${from}" max="${to}" step="${step}" value="${v}" aria-label="${name}" style="--v:${(v - from) / (to - from) * 100}%"><output>${esc(t(chosen.say(of)))}</output></span>`;
}
// Both sides are seen when there are only two
function pair(of, name, sides, on) {
  return `<span class="two" role="radiogroup" aria-label="${name}">${sides.map((side, i) => `<button role="radio" aria-checked="${i === on}" data-f="set-${of}-${i}" data-do="${i === on ? 'stay' : 'turn'}" data-of="${of}" data-by="1">${esc(t(side))}</button>`).join('')}</span>`;
}
function choice(row, name, says) {
  const [, of] = row, ids = LISTS[of] && Object.keys(LISTS[of]);
  if (RANGES[of]) return slider(row, name);
  if (ids?.length === 2) return pair(of, name, Object.values(LISTS[of]), ids.indexOf(chosen.now[of]));
  if (SWITCHES[of] && ['On', 'Off'].includes(says[of])) return pair(of, name, ['On', 'Off'], says[of] === 'On' ? 0 : 1);
  if (says[of] === 'Not available') return `<span class="only">${t(says[of])}</span>`;
  const before = t('previous'), after = t('next'), arrow = (by, sign, what) => `<button data-f="set-${of}-${by}" data-do="turn" data-of="${of}" data-by="${by}" aria-label="${name}: ${what}">${sign}</button>`;
  return `<span class="step">${arrow(-1, '‹', before)}<span>${esc(t(says[of]))}</span>${arrow(1, '›', after)}</span>`;
}
const rows = (list, page) => list.map(row => { const name = label(row); return `<div class="set"><span>${name}</span>${choice(row, name, page.data.shooter.choices)}</div>`; }).join('');
const binds = () => BINDS.flat().map(([text, of]) => { const asked = keys.asking === of, name = esc(t(text)), cap = asked ? '…' : keys.names(of).map(k => esc(t(k))).join(', '); return `<div class="bind"><span>${name}</span><button data-f="bind-${of}" data-do="bind" data-of="${of}" class="${asked ? 'ask' : ''}" aria-label="${name}: ${cap}" title="${cap}">${asked ? cap : esc(t(keys.name(of)))}</button></div>`; }).join('');

export const settings = {
  title: 'Settings', place: 'film',
  watch: data => { const { choices } = data.shooter; return [keys.asking, tab, telemetry.able, ...tab === 'save' ? [save.watch()] : tab === 'keys' ? BINDS.flat().map(([, of]) => keys.name(of)) : (tab === 'game' ? SETTINGS : GRAPHICS.filter(r => r && !r[2])).map(([, of]) => choices[of] ?? chosen.now[of])].join('\n'); },
  draw(page) {
    const { box, data } = page;
    page.tabs((save.offered(page) ? [...TABS, SAVE] : TABS).map(([id, name]) => [id, t(name)]), tab, id => { tab = id; save.leave(); if (keys.asking) keys.asking = ''; page.redraw(); });
    clearInterval(clock);
    const how = t(keys.asking ? 'Press a key or a mouse button. Esc leaves it as it was' : 'Click a key and press another one'), reset = t('Default keys');
    if (tab === 'save') save.draw(page);
    else if (tab === 'keys') box.innerHTML = `<div class="slab binds">${binds()}<div class="tip"><span>${how}</span><button class="push" data-f="keys-reset" data-do="keys-reset">${reset}</button></div></div>`;
    else if (tab === 'game') box.innerHTML = `<div class="slab sets">${rows(SETTINGS.filter(([, , more]) => more?.show !== 'measured' || telemetry.able), page)}</div>`;
    else {
      box.innerHTML = `<div class="slab sets">${rows(GRAPHICS.filter(r => r && !r[2]), page)}<div class="tip"><span>${t(desktop?.free ? 'Unlimited draws more pictures than your monitor shows' : 'Never faster than your monitor refreshes, a limit only slows it down')}</span><span class="drawn"></span></div></div>`;
      const drawn = box.querySelector('.drawn'), tell = () => { drawn.textContent = `${t('Now')}: ${data.shooter.choices.drawn}`; };
      tell(); clock = setInterval(tell, 500);
    }
    // While the mouse holds a slider nothing is drawn anew, it would lose it
    for (const input of box.querySelectorAll('input[type=range]')) {
      const of = input.dataset.set, { from, to } = RANGES[of];
      input.oninput = () => { chosen.set(of, +input.value); input.style.setProperty('--v', (input.value - from) / (to - from) * 100 + '%'); input.nextElementSibling.textContent = t(chosen.say(of)); };
      input.onpointerdown = () => { page.hold = true; };
      input.onchange = input.onpointerup = input.onpointercancel = () => { if (!page.hold) return; page.hold = false; if (of === 'volume') page.sound('press'); };   // how loud it is now
    }
  },
  does: {
    ...save.does,
    stay() {},
    turn: ({ dataset: { of, by } }, page) => page.act(`${of}-${by > 0 ? 'next' : 'back'}`),
    bind: ({ dataset: { of } }, page) => page.act('bind-' + of),
    'keys-reset': (button, page) => page.act('keys-reset')
  },
  key(e) {
    const at = document.activeElement, by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by || at?.type !== 'range') return false;
    chosen.turn(at.dataset.set, by);
    return true;
  },
  leave(page) { clearInterval(clock); page.hold = false; keys.asking = ''; tab = 'game'; save.leave(); }
};
