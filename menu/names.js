// The page Team names in the pause of 2 v 2. Before a match they are written in the lobby, the name of the player in the corner (me.js)
import { LONG } from '../ui/names.js';
import { esc, t } from './kit.js';

const line = (text, which, value, own = true) => `<label class="rule"><b>${esc(t(text))}</b>${own ? `<input data-f="name-${which}" data-name="${which}" value="${esc(value)}" maxlength="${LONG}" autocomplete="off" spellcheck="false">` : `<span>${esc(value)}<small>${esc(t('Its players name it'))}</small></span>`}</label>`;
export const names = {
  title: 'Team names', place: 'game', back: 'back',
  watch: d => JSON.stringify([d.name_mine, d.name_theirs, d.titles]),
  draw(page) {
    const { box, data: d } = page;
    box.innerHTML = `<div class="slab names">${line('Your team', 'mine', d.name_mine)}${line('Other team', 'theirs', d.name_theirs, d.titles)}</div>`;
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
