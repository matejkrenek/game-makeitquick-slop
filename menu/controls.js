// The page Controls of the menu during a game: keys of this mode and what they do, two columns. data.keys = the rows, [[key, ...], text] or the name of a group, @action is its key by ui/keys.js. Other keys are set in Settings
import { fill } from '../ui/keys.js';
import { esc, t } from './kit.js';

const row = one => typeof one === 'string' ? `<h3>${esc(t(one))}</h3>` : `<div class="key"><span>${one[0].map(key => `<kbd>${esc(t(fill(key)))}</kbd>`).join('')}</span>${esc(t(one[1]))}</div>`;
export const controls = {
  title: 'Controls', place: 'game',
  watch: d => d.keys.flat().flatMap(one => typeof one === 'string' ? one : one[0].map(fill)).join(),
  draw({ box, data }) { box.innerHTML = `<div class="slab roll" tabindex="0">${data.keys.map(list => `<section>${list.map(row).join('')}</section>`).join('')}</div>`; }
};
