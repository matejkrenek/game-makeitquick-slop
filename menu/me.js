// The player in the corner of the menu, right of the brass: a picture, the name and how long the player has played. A click on it writes another name, and this is the only place where it can be changed.
// It is seen with the brass on every page but the merchant and questions, menu.css says so. Whoever has to know of a new name listens to names.on() of ui/names.js
import { playedFor, playtime } from '../game/playtime.js';
import { language } from '../lang/index.js';
import { avatar, faceOf } from '../ui/avatars.js';
import { LONG, names } from '../ui/names.js';
import { settings } from '../ui/settings.js';
import { esc, number, t } from './kit.js';

// What the player looks like: the mask that is worn. A picture of an account, such as from Steam, belongs here once there is one
const face = () => '<canvas class="face" width="96" height="96"></canvas>';

const played = () => { const [text, n] = playedFor(playtime.seconds); return t(text, number(n)); };

export function createMe(box) {
  let seen = '', writes = false, painted = false;
  const field = () => box.querySelector('input');
  function draw() {
    const { me } = names.now;
    box.innerHTML = writes ? `<label class="slab">${face()}<input data-f="me" value="${esc(me)}" placeholder="${esc(t('Your name'))}" maxlength="${LONG}" autocomplete="off" spellcheck="false" aria-label="${esc(t('Your name'))}"></label>`
      : `<button class="slab" data-f="me" data-me title="${esc(t('Change your name'))}">${face()}<span><b class="${me ? '' : 'none'}">${esc(me || t('Your name'))}</b><small>${esc(played())}</small></span></button>`;
    paint();
  }
  const paint = () => { painted = avatar(box.querySelector('.face').getContext('2d'), faceOf(settings.now), 0, 0, 96); };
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
      const now = [language.id, names.now.me, faceOf(settings.now), played()].join('|');
      if (now !== seen && !writes) { const had = box.contains(document.activeElement); seen = now; draw(); if (had) box.firstElementChild.focus({ preventScroll: true, focusVisible: false }); }
      if (!painted) paint();   // the pictures were still loading
    }
  };
}
