// The page Names in the pause of a duel: how the player and the teams are called. Before a match the same is in the lobby
import { LONG } from '../ui/names.js';
import { esc, t } from './kit.js';

const line = (text, which, value, own = true) => `<label class="rule"><b>${esc(t(text))}</b>${own ? `<input data-f="name-${which}" data-name="${which}" value="${esc(value)}" placeholder="${which === 'me' ? esc(t('You')) : ''}" maxlength="${LONG}" autocomplete="off" spellcheck="false">` : `<span>${esc(value)}<small>${esc(t('Its players name it'))}</small></span>`}</label>`;
export const names = {
  title: 'Names', place: 'game', back: 'back',
  watch: d => JSON.stringify([d.name_me, d.name_mine, d.name_theirs, d.titles, d.teams]),
  draw(page) {
    const { box, data: d } = page;
    box.innerHTML = `<div class="slab names">${line('Your name', 'me', d.name_me)}${d.teams ? line('Your team', 'mine', d.name_mine) + line('Other team', 'theirs', d.name_theirs, d.titles) : ''}</div>`;
    for (const el of box.querySelectorAll('input')) {
      el.onfocus = () => { page.hold = true; el.select(); };
      el.onblur = () => { page.hold = false; if (el.value !== el.defaultValue) page.stage.named(el.dataset.name, el.value); page.redraw(); };
    }
  },
  key(e) {
    const el = e.target;
    if (!(el.dataset?.name && /^(Enter|Escape)$/.test(e.key))) return false;
    if (e.key === 'Escape') el.value = el.defaultValue;
    el.blur();
    return true;
  }
};
