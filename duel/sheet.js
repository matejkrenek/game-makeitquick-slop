// What the picture of the menu cannot do, over the screen of a duel with a friend: the link as text that can be selected, and a real link to the page that can connect players. Measures are those of ui/menu.js: the screen is 360 high, its middle is 320
const at = (x, y) => `position:absolute;left:calc(50% + ${(x - 320) / 3.6}cqh);top:${y / 3.6}cqh;font:500 3.2cqh "Barlow Condensed",sans-serif;color:#f1efe9;`;

export function createSheet(host) {
  const root = host.appendChild(document.createElement('div')), link = document.createElement('input'), page = document.createElement('a');
  root.style.cssText = 'position:absolute;inset:0;container-type:size;pointer-events:none;z-index:1';
  link.readOnly = true; link.ariaLabel = 'Link for your friend';
  link.style.cssText = at(50, 306) + 'width:75cqh;max-width:90cqw;padding:.8cqh 1.4cqh;border:1px solid rgba(241,239,233,.3);border-radius:0;background:rgba(8,8,7,.6);pointer-events:auto;user-select:text';
  link.onfocus = link.onclick = () => link.select();
  page.target = '_blank'; page.rel = 'noopener';
  page.style.cssText = at(50, 100) + 'font-size:4.2cqh;color:#c9ff5e;pointer-events:auto;text-underline-offset:.6cqh';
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
