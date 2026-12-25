// What the picture of the menu cannot do, over the screen of a duel with a friend and over the modes after Play: a field for the code of the friend, and a real link to the page that can connect players. Measures are those of ui/menu.js: the screen is 360 high, its middle is 320
//   const sheet = createSheet(host, code => ...); sheet.show(true); sheet.show(false, { href, text })   // the code comes once it is whole. place = where the field is, WAITS or PLAY
import { CODE } from './friend.js';

// --u = one pixel of the game, as the stage of the engine counts it
const at = (x, y) => `--u:min(100cqh / 360,100cqw / 558);position:absolute;left:calc(50% + ${x - 320} * var(--u));top:calc(50% + ${y - 180} * var(--u));font:500 calc(11.5 * var(--u)) "Barlow Condensed",sans-serif;color:#f1efe9;`;

export const WAITS = [50, 192], PLAY = [479, 46];   // the right edge of the grid of modes

export function createSheet(host, onCode, place = WAITS) {
  const root = host.appendChild(document.createElement('div')), code = document.createElement('input'), page = document.createElement('a');
  root.style.cssText = 'position:absolute;inset:0;container-type:size;pointer-events:none;z-index:1';
  code.ariaLabel = 'Code of your friend'; code.placeholder = 'ABC 234'; code.autocomplete = 'off'; code.spellcheck = false;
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
  const sheet = {
    // field = a code can be written, other = { href, text } of another page, null hides it
    show(field = false, other = null) {
      if (code.hidden === field) { code.hidden = !field; code.value = ''; }
      page.hidden = !other; if (other) { page.href = other.href; page.textContent = other.text; }
    }
  };
  code.hidden = true;
  sheet.show();
  return sheet;
}
