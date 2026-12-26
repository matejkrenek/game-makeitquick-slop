// The row of buttons over the modes: coming to friends by their code
import { CODE } from '../duel/friend.js';
import { esc, t } from './kit.js';

const KEY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9H21M3 16H20M10 3 8 21M17 3 15 21"/></svg>';
let writes = false, typed = '';   // the code is being written, what of it is there

export const ask = {
  state: data => `${writes} ${data.joining}`,
  draw(box, { joining }) {
    box.innerHTML = writes || joining
      ? `<form id="join" class="open"><label>${KEY}<input id="code" data-f="code" autocomplete="off" spellcheck="false" placeholder="ABC234" value="${esc(typed)}" aria-label="${esc(t('Code of your friend'))}"></label><button id="come" type="button" data-f="come" data-do="come">${esc(joining ? t('Joining…') : t('Join'))}</button></form>`
      : `<button id="join" data-f="join" data-do="join">${KEY}<span>${esc(t('Join by code'))}</span></button>`;
    const code = box.querySelector('input'), form = box.querySelector('form');
    if (!code) return;
    code.oninput = () => { typed = code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE); if (typed.length === CODE) box.querySelector('#come').click(); };
    form.onsubmit = e => e.preventDefault();
  },
  does: {
    join(button, page) { writes = true; page.redraw(); page.focus('code'); },
    come(button, page) {
      if (page.data.joining) return;
      if (typed.length === CODE) { page.join(typed); return; }
      const form = button.closest('form');
      form.classList.remove('no'); void form.offsetWidth; form.classList.add('no');
      page.focus('code');
    }
  },
  key(e, page) {
    if (!writes || page.data.joining) return false;
    if (e.key === 'Escape') { writes = false; typed = ''; page.sound('back'); page.redraw(); page.focus('join'); return true; }
    if (e.key === 'Enter' && e.target.id === 'code') { ask.does.come(e.target, page); return true; }
    return false;
  },
  leave() { writes = false; typed = ''; }
};
