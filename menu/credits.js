// The page Credits of the menu: names of data/credits.js go up over the film. The wheel, a finger and arrows move them, then they go on by themselves
import { CREDITS } from '../data/credits.js';
import { esc, t } from './kit.js';

const SPEED = 0.085, REST = 1500, { min } = Math;   // heights of the screen per second, ms after the player let them go
let frame = 0, still = 0;

const row = ({ what, who, note, page, raw }) => { const say = text => esc(raw ? text : t(text)); return `<dt>${say(what)}</dt><dd>${page ? `<a href="${esc(page)}" target="_blank" rel="noopener" tabindex="-1">${say(who)}</a>` : say(who)}${note ? `<small>${esc(note)}</small>` : ''}</dd>`; };

export const page = {
  title: 'Credits', place: 'film',
  draw({ box }) {
    cancelAnimationFrame(frame);
    box.innerHTML = `<div class="cast" data-roll tabindex="0" data-f="cast"><img src="${new URL('logo.webp', import.meta.url)}" alt="Deadstunt">${CREDITS.map(({ name, rows }, i) => `<section class="${i ? '' : 'top'}">${i ? `<h3>${esc(t(name))}</h3>` : ''}<dl>${rows.map(row).join('')}</dl></section>`).join('')}<div class="end"></div></div>`;
    const cast = box.firstChild; let at = null, last = 0;
    for (const e of ['wheel', 'pointerdown', 'touchmove']) cast.addEventListener(e, () => { still = performance.now() + REST; }, { passive: true });
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const go = now => {
      if (!cast.isConnected) return;
      if (at === null || now < still) at = cast.scrollTop;
      else { at += min(0.1, (now - last) / 1000) * cast.clientHeight * SPEED; if (at >= cast.scrollHeight - cast.clientHeight - 1) at = 0; cast.scrollTop = at; }
      last = now; frame = requestAnimationFrame(go);
    };
    frame = requestAnimationFrame(go);
  },
  key(e, { box }) {
    const by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!by) return false;
    still = performance.now() + REST;
    box.firstChild.scrollBy({ top: by * box.clientHeight * 0.3, behavior: 'smooth' });
    return true;
  },
  leave() { cancelAnimationFrame(frame); still = 0; }
};
