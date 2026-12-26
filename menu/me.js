// The player in the corner of the menu, right of the brass: a picture and the name. A click on it writes another name, and this is the only place where it can be changed.
// It is seen in the main menu, before a match, in the pause and after a game, which pages have it is in menu.css. Whoever has to know of a new name listens to names.on() of ui/names.js
import { language } from '../lang/index.js';
import { LONG, names } from '../ui/names.js';
import { PARTS, wornNow } from '../ui/wardrobe.js';
import { esc, pic, t } from './kit.js';

const MASK = PARTS.find(({ id }) => id === 'mask').picture, PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 5 15.500 16 4.500 19.500 8 8.500 19Z"/></svg>';
// What the player looks like: the mask that is worn. A picture of an account, such as from Steam, belongs here once there is one
const face = () => `<span class="face">${pic(MASK + wornNow('mask'), 2.3, 2.3)}</span>`;

export function createMe(box) {
  let seen = '', writes = false;
  const field = () => box.querySelector('input');
  function draw() {
    const { me } = names.now;
    box.innerHTML = writes ? `<label class="slab">${face()}<input data-f="me" value="${esc(me)}" placeholder="${esc(t('Your name'))}" maxlength="${LONG}" autocomplete="off" spellcheck="false" aria-label="${esc(t('Your name'))}"></label>`
      : `<button class="slab" data-f="me" data-me title="${esc(t('Change your name'))}">${face()}<b class="${me ? '' : 'none'}">${esc(me || t('Your name'))}</b>${PEN}</button>`;
  }
  // keeps = what was written counts
  function close(keeps = true) {
    if (!writes) return;
    const { value } = field();
    writes = false;   // first, because taking the field away is a blur too
    if (keeps) names.set('me', value);
    draw();
  }
  box.addEventListener('focusout', e => { if (e.target.matches('input')) close(); });
  return {
    close,
    write() { writes = true; draw(); field().focus({ preventScroll: true }); field().select(); },
    key(e) {
      if (!writes || e.target !== field() || !/^(Enter|Escape)$/.test(e.key) || e.isComposing) return false;
      close(e.key === 'Enter');
      box.firstElementChild.focus({ preventScroll: true, focusVisible: false });   // the keys go on from here
      return true;
    },
    frame() {
      const now = [language.id, names.now.me, wornNow('mask')].join('|');
      if (now !== seen && !writes) { const had = box.contains(document.activeElement); seen = now; draw(); if (had) box.firstElementChild.focus({ preventScroll: true, focusVisible: false }); }
    }
  };
}
