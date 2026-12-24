// What the picture of the menu cannot do, over the screen of a duel with a friend: the link as text that can be selected, and a real link to the page that can connect players. Measures are those of ui/menu.js: the screen is 360 high, its middle is 320
// --u = one pixel of the game, as the stage of the engine counts it
const at = (x, y) => `--u:min(100cqh / 360,100cqw / 558);position:absolute;left:calc(50% + ${x - 320} * var(--u));top:calc(50% + ${y - 180} * var(--u));font:500 calc(11.5 * var(--u)) "Barlow Condensed",sans-serif;color:#f1efe9;`;

export function createSheet(host) {
  const root = host.appendChild(document.createElement('div')), link = document.createElement('input'), page = document.createElement('a');
  root.style.cssText = 'position:absolute;inset:0;container-type:size;pointer-events:none;z-index:1';
  link.readOnly = true; link.ariaLabel = 'Link for your friend';
  link.style.cssText = at(50, 306) + 'width:calc(270 * var(--u));box-sizing:border-box;padding:calc(3 * var(--u)) calc(5 * var(--u));border:1px solid rgba(241,239,233,.3);border-radius:0;background:rgba(8,8,7,.6);pointer-events:auto;user-select:text';
  link.onfocus = link.onclick = () => link.select();
  page.target = '_blank'; page.rel = 'noopener';
  page.style.cssText = at(50, 100) + 'font-size:calc(15 * var(--u));color:#c9ff5e;pointer-events:auto;text-underline-offset:.2em';
  root.append(link, page);
  const sheet = {
    // invite = link for the friend, other = { href, text } of another page, '' and null hide them
    show(invite = '', other = null) {
      link.hidden = !invite; if (link.value !== invite) link.value = invite;
      page.hidden = !other; if (other) { page.href = other.href; page.textContent = other.text; }
    },
    // To the clipboard, or at least selected so that Ctrl + C is enough
    async copy() { try { await navigator.clipboard.writeText(link.value); return true; } catch { link.focus(); link.select(); return false; } }
  };
  sheet.show();
  return sheet;
}
