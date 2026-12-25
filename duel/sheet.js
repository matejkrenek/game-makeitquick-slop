// What the picture of the menu cannot do, over the screen of a duel with a friend and over the modes after Play: a field for the code of the friend, and a real link to the page that can connect players. Measures are those of ui/menu.js: the screen is 360 high, its middle is 320
//   const sheet = createSheet(host, code => ...); sheet.show(true); sheet.show(false, { href, text })   // the code comes once it is whole. place = where the field is, WAITS or PLAY
//   sheet.write({ y, label, value, long }, text => ...) = a field over one line of the menu, for names
import { tr } from '../lang/index.js';
import { CODE } from './friend.js';

// --u = one pixel of the game, as the stage of the engine counts it
const at = (x, y) => `--u:min(100cqh / 360,100cqw / 558);position:absolute;left:calc(50% + ${x - 320} * var(--u));top:calc(50% + ${y - 180} * var(--u));font:500 calc(11.5 * var(--u)) "Barlow Condensed",sans-serif;color:#f1efe9;`;

export const WAITS = [50, 192], PLAY = [479, 46];   // the right edge of the grid of modes

export function createSheet(host, onCode, place = WAITS) {
  const root = host.appendChild(document.createElement('div')), code = document.createElement('input'), page = document.createElement('a');
  root.style.cssText = 'position:absolute;inset:0;container-type:size;pointer-events:none;z-index:1';
  code.placeholder = 'ABC 234'; code.autocomplete = 'off'; code.spellcheck = false;
  code.style.cssText = at(...place) + 'font-size:calc(17 * var(--u));letter-spacing:.12em;width:calc(110 * var(--u));box-sizing:border-box;padding:calc(3 * var(--u)) calc(7 * var(--u));border:1px solid rgba(241,239,233,.3);border-radius:0;background:rgba(8,8,7,.6);pointer-events:auto;user-select:text';
  code.oninput = () => {
    const typed = code.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE);
    code.value = typed;
    if (typed.length === CODE) { code.blur(); onCode(typed); }
  };
  code.onkeydown = e => { if (e.key === 'Escape') code.blur(); };
  page.target = '_blank'; page.rel = 'noopener';
  page.style.cssText = at(50, 100) + 'font-size:calc(15 * var(--u));color:#c9ff5e;pointer-events:auto;text-underline-offset:.2em';
  root.append(code, page);
  // One line of the menu that the player writes. Enter and a click elsewhere keep it, Esc does not
  const line = root.appendChild(document.createElement('input'));
  let done = null;
  line.autocomplete = 'off'; line.spellcheck = false; line.hidden = true;
  const close = keep => { if (!done) return; const f = done; done = null; line.hidden = true; if (keep) f(line.value); };
  line.onblur = () => close(true);
  line.onkeydown = e => { if (e.key === 'Enter' || e.key === 'Escape') { e.stopPropagation(); close(e.key === 'Enter'); } };
  const sheet = {
    // y = the line of the menu, label = what it is, then(text) once it is written
    write({ y, label, value, long }, then) {
      close(true);
      line.style.cssText = at(172, y - 1) + 'width:calc(124 * var(--u));height:calc(22 * var(--u));box-sizing:border-box;padding:0 calc(6 * var(--u));text-align:right;border:1px solid rgba(241,239,233,.5);border-radius:0;background:#12120f;pointer-events:auto;user-select:text;outline:none';
      line.ariaLabel = tr(label); line.maxLength = long; line.value = value; line.hidden = false; done = then;
      line.focus(); line.select();
    },
    close: () => close(true),
    // field = a code can be written, other = { href, text } of another page, null hides it
    show(field = false, other = null) {
      code.ariaLabel = tr('Code of your friend');
      if (code.hidden === field) { code.hidden = !field; code.value = ''; }
      page.hidden = !other; if (other) { page.href = other.href; page.textContent = other.text; }
    }
  };
  code.hidden = true;
  sheet.show();
  return sheet;
}
