// What every page of the menu needs to write itself as HTML. Sizes are in cqw, a hundredth of the width of the picture of the game (16 : 9)
import { tierOf as tierIndex } from '../collection/items.js';
import { TIERS } from '../collection/tiers.js';
import { language, tr } from '../lang/index.js';
import { CELLS } from '../ui/pictures/gear.js';

const file = path => new URL(path, import.meta.url).href;
const GEAR = file('../ui/pictures/gear.webp'), WIDE = 1440;   // width of gear.webp
export const t = tr;
export const esc = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const number = n => n.toLocaleString(language.id);
export const picture = name => file(`./pictures/${name}.webp`);
export const BRASS = `<img src="${picture('brass')}" alt="" draggable="false">`;
export const LOCK = '<svg class="bolt" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M4 10H6V7a6 6 0 0 1 12 0v3h2v12H4ZM9 10h6V7a3 3 0 0 0-6 0Z"/></svg>';

// One picture of gear.webp that fits into w x h cqw, id = a key of ui/pictures/gear.js
export function pic(id, w, h) {
  const cell = CELLS[id];
  if (!cell) return '<i class="dash"></i>';
  const [x, y, a, b] = cell, k = Math.min(w / a, h / b), u = n => (n * k).toFixed(3) + 'cqw';
  return `<i class="pic" style="background-image:url('${GEAR}');width:${u(a)};height:${u(b)};background-size:${u(WIDE)} auto;background-position:${u(-x)} ${u(-y)}"></i>`;
}
// How rare a thing is, one of TIERS
export const tierOf = (kind, value) => TIERS[tierIndex(kind, value)];

// A word of the menu whose last but one letter turns over when it is chosen, as in the logo
export function word(text) {
  const letters = [...text], over = Math.max(0, letters.length - 2);
  return `<span aria-label="${esc(text)}">${letters.map((c, i) => c === ' ' ? ' ' : `<i${i === over ? ' class="u"' : ''}>${esc(c)}</i>`).join('')}</span>`;
}
// One of a few: the list { value: name }, a click sends `set` of the page with data-of and data-id. frozen = it is only read
export const chips = (text, of, list, now, frozen) => `<div class="rule"><b>${esc(t(text))}</b>${frozen ? `<span>${esc(t(list[now] ?? now))}</span>` : `<div class="chips" role="radiogroup" aria-label="${esc(t(text))}">${Object.entries(list).map(([id, name]) => `<button role="radio" data-f="${of}-${id}" data-do="set" data-of="${of}" data-id="${id}" aria-checked="${id === now}">${esc(t(name))}</button>`).join('')}</div>`}</div>`;
