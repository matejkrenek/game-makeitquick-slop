// How a game goes or went in the menu: numbers with signs and the picture of the place. The pause has them and any other page may, styles are in signs.css
import { esc, number, t } from './kit.js';

// Each number has its sign and colour, and a bar where it goes to some end
const SIGNS = {
  round: ['#5fa8d3', 'M5 2h2v20H5zM8 3h12l-3 4.500 3 4.500H8z'],
  heads: ['#e5523f', 'M12 2a9 8.500 0 0 0-5 15.500V21h2.500v-2h1.500v2h2v-2h1.500v2H17v-3.500A9 8.500 0 0 0 12 2ZM8.500 9a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z'],
  aim: ['#8fd36f', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14Zm0 3.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Z'],
  kills: ['#e5523f', 'M4 2.500 12 10.500l8-8 1.500 1.500-8 8 8 8-1.500 1.500-8-8-8 8L2.500 20l8-8-8-8z'],
  level: ['#8fd36f', 'm12 2 9 9h-5v5H8v-5H3zM8 18h8v3H8z'],
  steps: ['#8fd36f', 'M3 11.500 5.500 9l4.500 4.500L18.500 5 21 7.500l-11 11z']
};
const sign = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${SIGNS[id][1]}"/></svg>`;
// list = [[sign, name, value, how full the bar is from 0 to 1]]
export const signs = list => `<dl class="signs" style="--n:${list.length}">${list.map(([id, name, value, share]) => `<div style="--tint:${SIGNS[id][0]}"><dd>${sign(id)}${esc(typeof value === 'number' ? number(value) : value)}</dd><dt>${esc(t(name))}</dt>${share === undefined ? '' : `<i class="done"><i style="width:${Math.max(0, Math.min(1, share)) * 100}%"></i></i>`}</div>`).join('')}</dl>`;
// The map or the mode as a picture with its name
export const view = (url, name, note = '') => `<figure class="place" style="background-image:url('${url}')"><figcaption><b>${esc(t(name))}</b><span>${esc(note)}</span></figcaption></figure>`;
