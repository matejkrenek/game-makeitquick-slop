// The row of buttons over the modes: finding players nobody knows (game/finding.js), what to look for (wants.js) and coming to friends by their code
import { PAGE, CODE, SAID } from '../duel/friend.js';
import { find } from '../game/finding.js';
import { gamesOf } from '../game/find.js';
import { esc, t } from './kit.js';
import { menuSounds } from './sounds.js';
import { wants } from './wants.js';

const LENS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15.500 15.500 21 21"/></svg>';
const DIALS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7H11M17 7H21M3 17H6M12 17H21M14 4V10M9 14V20"/></svg>';
const KEY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9H21M3 16H20M10 3 8 21M17 3 15 21"/></svg>';
let writes = false, typed = '', timer = 0;   // the code is being written, what of it is there

export const clockOf = since => { const s = Math.max(0, Math.floor((Date.now() - since) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// Elements data-since of a page go on without writing it again, which would take a button from under the mouse. The search is heard while such a page is seen, a game has its own sounds. Returns what ends it
const pages = new Map();
let clock = 0, heard = false;
function tick() {
  const seen = [...pages.keys()].filter(box => box.checkVisibility({ visibilityProperty: true }));
  for (const box of seen) { for (const el of box.querySelectorAll('[data-since]')) el.textContent = clockOf(+el.dataset.since); pages.get(box)(); }
  const on = find.on && seen.length > 0;
  if (on !== heard) menuSounds().search(heard = on);
}
export function ticks(box, more = () => {}) {
  pages.set(box, more);
  clock ||= setInterval(tick, 250);
  return () => { pages.delete(box); tick(); if (!pages.size) { clearInterval(clock); clock = 0; } };
}
// Why nobody was found. Where the page may not connect players there is a link to the one that may
export const failedText = () => !find.failed ? '' : find.failed === 'page' ? `${esc(t(SAID.page))} <a href="${PAGE}" target="_blank" rel="noopener">${esc(PAGE.replace(/^https:\/\/|\/$/g, ''))}</a>` : esc(t(SAID[find.failed] ?? SAID.server));

export const ask = {
  state: data => `${writes} ${data.joining} ${find.on} ${find.failed}`,
  draw(box, { joining }) {
    const seeks = find.on
      ? `<button id="find" class="busy" data-f="find" data-do="find" title="${esc(t('Stop searching'))}">${LENS}<span>${esc(t('Finding players'))}</span><time data-since="${find.since}">${clockOf(find.since)}</time></button>`
      : `<button id="find" data-f="find" data-do="find">${LENS}<span>${esc(t('Find a game'))}</span></button>`;
    box.innerHTML = `${find.failed ? `<p id="unfound" role="status">${failedText()}</p>` : ''}${seeks}<button id="choose" data-f="edit" data-do="edit" aria-haspopup="dialog">${DIALS}<span>${esc(t('Edit'))}</span></button>` + (writes || joining
      ? `<form id="join" class="open"><label>${KEY}<input id="code" data-f="code" autocomplete="off" spellcheck="false" placeholder="ABC234" value="${esc(typed)}" aria-label="${esc(t('Code of your friend'))}"></label><button id="come" type="button" data-f="come" data-do="come">${esc(joining ? t('Joining…') : t('Join'))}</button></form>`
      : `<button id="join" data-f="join" data-do="join">${KEY}<span>${esc(t('Join by code'))}</span></button>`);
    timer ||= ticks(box);
    const code = box.querySelector('input'), form = box.querySelector('form');
    if (!code) return;
    code.oninput = () => { typed = code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE); if (typed.length === CODE) box.querySelector('#come').click(); };
    form.onsubmit = e => e.preventDefault();
  },
  does: {
    find(button, page) { if (find.on) find.stop(); else if (gamesOf(find.wants).length) find.start(); else wants.open(page); },
    edit(button, page) { wants.open(page); },
    join(button, page) { writes = true; page.redraw(); page.focus('code'); },
    come(button, page) {
      if (page.data.joining) return;
      if (typed.length === CODE) { find.stop(); page.join(typed); return; }
      const form = button.closest('form');
      form.classList.remove('no'); void form.offsetWidth; form.classList.add('no');
      page.focus('code');
    },
    ...wants.does
  },
  key(e, page) {
    if (wants.key(e, page)) return true;
    if (!writes || page.data.joining) return false;
    if (e.key === 'Escape') { writes = false; typed = ''; page.sound('back'); page.redraw(); page.focus('join'); return true; }
    if (e.key === 'Enter' && e.target.id === 'code') { ask.does.come(e.target, page); return true; }
    return false;
  },
  leave(page) { writes = false; typed = ''; timer?.(); timer = 0; if (page) wants.close(page, false); }
};
