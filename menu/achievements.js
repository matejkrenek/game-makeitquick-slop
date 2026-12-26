// The page Achievements of the menu: all of them five in a row, what waits to be claimed is first. The colour behind a picture says how rare it is
import { GROUPS } from '../achievements/list.js';
import { achievements as own } from '../achievements/own.js';
import { CELLS, SIZE } from '../ui/pictures/achievements.js';
import { BRASS, esc, t } from './kit.js';

export const SHEET = new URL('../ui/pictures/achievements.webp', import.meta.url).href;
const cells = Object.values(CELLS), WIDE = Math.max(...cells.map(c => c[0])) / SIZE, HIGH = Math.max(...cells.map(c => c[1])) / SIZE;   // columns and rows after the first one
let group = 'all', order = null;   // the order stays while a kind is open, so nothing runs away from the mouse

const place = i => i.claimed ? 1 : i.done ? 0 : 2;
const pays = n => `<span class="pay">${n}${BRASS}</span>`;
const line = (now, goal) => `<span class="much"><i style="width:${now / goal * 100}%"></i></span>`;
const picture = icon => { const [x, y] = CELLS[icon]; return `<i style="background-image:url('${SHEET}');background-size:${(WIDE + 1) * 100}% ${(HIGH + 1) * 100}%;background-position:${x / SIZE / WIDE * 100}% ${y / SIZE / HIGH * 100}%"></i>`; };
function state(item) {
  const { id, done, claimed, now, goal } = item;
  if (claimed) return `<span>${t('Done')}</span>`;
  if (done) return `<button class="push" data-f="claim-${id}" data-do="claim" data-press="unlock" data-id="${id}">${t('Claim')} ${pays(item.pays)}</button>`;
  return goal > 1 ? `${line(now, goal)}<span>${now} / ${goal}</span>${pays(item.pays)}` : pays(item.pays);
}
// The picture, the name and what it was for, also in the note about a new one (won.js)
export const what = item => `<div class="what"><div class="art">${picture(item.icon)}</div><div><b class="t">${esc(t(item.name))}</b><p>${esc(t(item.note, ...item.with ?? []))}</p></div></div>`;
// One without a button can be reached by the arrows too, that is how the list rolls without a mouse
const card = item => `<div class="feat slab ${item.done ? '' : 'not'}" data-rank="${item.rank}" ${item.done && !item.claimed ? '' : `data-f="feat-${item.id}" tabindex="0"`}>${what(item)}<div class="end">${state(item)}</div></div>`;

export const achievements = {
  title: 'Achievements', place: 'film',
  watch: () => own.list.map(i => `${i.now}${i.done}${i.claimed}`).join(),
  draw(page) {
    const all = own.list, wait = all.filter(i => i.done && !i.claimed), has = all.filter(i => i.done).length, sum = wait.reduce((n, i) => n + i.pays, 0);
    const many = id => wait.filter(i => id === 'all' || i.group === id).length;
    page.tabs([['all', t('All'), many('all')], ...Object.entries(GROUPS).map(([id, name]) => [id, t(name), many(id)])], group, id => { group = id; order = null; });
    order ??= all.filter(i => group === 'all' || i.group === group).sort((a, b) => place(a) - place(b)).map(i => i.id);
    const by = new Map(all.map(i => [i.id, i]));
    page.box.innerHTML = `<div class="sum slab"><b>${has} / ${all.length}</b>${line(has, all.length)}<button class="push" data-f="claim-all" data-do="claim-all" data-press="unlock" ${sum ? '' : 'disabled'}>${t('Claim all')} ${pays(sum)}</button></div>
      <div class="feats roll" data-roll>${order.map(id => card(by.get(id))).join('')}</div>`;
  },
  does: {
    // The next one that waits is ready under the keyboard
    claim({ dataset: { id } }, page) { page.act('claim-' + id); page.redraw(); page.box.querySelector('.feat .push')?.focus(); }
  },
  leave() { group = 'all'; order = null; }
};
