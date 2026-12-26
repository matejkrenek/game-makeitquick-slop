// The page Crates of the menu: the red button that opens one, under it everything that can come out, by how rare it is, and what has just come. The crate itself is behind it on the right, game/crate.js. How often things come is not shown
import { collection } from '../collection/own.js';
import { TIERS } from '../collection/tiers.js';
import { CELLS as COLOURS } from '../ui/pictures/colours.js';
import { CELLS as GEAR } from '../ui/pictures/gear.js';
import { BRASS, esc, t } from './kit.js';

const SHEETS = [[COLOURS, new URL('../ui/pictures/colours.webp', import.meta.url).href, 1440], [GEAR, new URL('../ui/pictures/gear.webp', import.meta.url).href, 1440]];   // cells, picture, its width
const ORDER = ['weapon', 'finish', 'sight', 'muzzle', 'grip', 'rail', 'gloves', 'mask', 'hat', 'top', 'legs', 'shoes', 'hood', 'cap', 'shirt', 'trousers', 'boots'];   // kinds inside one rarity
const TICK = '<svg class="mine" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.500 6.200 5 8.600 9.500 3.600"/></svg>';
const cellOf = ({ kind, value }) => kind === 'weapon' ? value : `${{ gloves: 'glove', shoes: 'boots' }[kind] ?? kind}-${value}`;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let at = 0, seen = null;   // how far the list is scrolled, the last thing it went to

// A picture that fits into w x h, in cqw. A colour without one (somebody forgot tools/ui/gear.mjs) is at least a patch of it
function picture(item, w, h) {
  const id = cellOf(item), [cells, url, wide] = SHEETS.find(([cells]) => cells[id]) ?? [];
  if (!cells) return `<i class="pic" style="width:${h * 0.7}cqw;height:${h * 0.7}cqw;background:${item.value.startsWith('#') ? esc(item.value) : 'none'}"></i>`;
  const [x, y, a, b] = cells[id], k = Math.min(w / a, h / b), u = n => (n * k).toFixed(3) + 'cqw';
  return `<i class="pic" style="width:${u(a)};height:${u(b)};background-image:url('${esc(url)}');background-size:${u(wide)} auto;background-position:${u(-x)} ${u(-y)}"></i>`;
}
function drop(item, won) {
  const mine = collection.owns(item.kind, item.value), name = `${t(item.of)}: ${t(item.name)}`;
  return `<span class="crate-thing ${won?.id === item.id ? 'now' : ''}" role="img" data-name="${esc(name)}" aria-label="${esc(mine ? `${name}, ${t('you have it')}` : name)}">${picture(item, 4, 3.1)}${mine ? TICK : ''}</span>`;
}
// The rarest first
function drops(won) {
  const all = collection.inside.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
  return TIERS.map((tier, n) => {
    const of = all.filter(i => i.tier === n);
    return of.length ? `<section style="--tier:${tier.tint};--glow:${tier.colour}"><h3><b>${esc(t(tier.name))}</b><em></em><span>${of.filter(i => collection.owns(i.kind, i.value)).length} / ${of.length}</span></h3><div>${of.map(i => drop(i, won)).join('')}</div></section>` : '';
  }).reverse().join('');
}
function note() {
  const { brass, done, price, sure } = collection;
  return done ? t('You have everything there is.') : brass < price ? t('{0} more to the next one. Zombies and 1 v 1 pay, the range does not.', price - brass) : sure === 1 ? t('Epic or better is in the next one.') : t('Epic or better comes within {0} crates.', sure);
}
function cameOut({ won, used }) {
  const tier = TIERS[won.tier];
  const under = won.again ? `<p>${esc(t('Duplicate'))} <span class="pay">+${won.back}${BRASS}</span></p>` : used ? `<p>${esc(t('In use'))}</p>` : `<button class="push" data-f="use" data-do="crate-use" data-press="equip">${esc(t('Use it now'))}</button>`;
  return `<div class="won" style="--tier:${tier.tint}"><span class="kind_">${esc(t(tier.name))} · ${esc(t(won.of))}</span><h3>${esc(t(won.name))}</h3>${under}</div>`;
}

export const crates = {
  title: 'Crates', place: 'range',
  watch: data => `${data.crate} ${data.used}`,
  draw({ box, data }) {
    // While it opens only the crate is seen: a click anywhere is a blow on it
    if (data.crate === 'opening') {
      box.innerHTML = `<button class="knock" data-f="knock" data-do="knock" aria-label="${esc(t('Blow on the crate'))}"></button><button class="push skip" data-f="skip" data-do="crate-skip">${esc(t('Skip'))}</button>`;
      return;
    }
    const won = data.crate === 'won' ? data.won : null, can = collection.crates > 0 && !collection.done;
    box.innerHTML = `<div class="crate-buy"><button class="push open" data-f="open" data-do="crate-open" data-press="buy" ${can ? '' : 'disabled'}>${esc(t(won ? 'Open another' : 'Open'))} <span class="pay">${collection.price}${BRASS}</span></button><p>${esc(note())}</p></div>
      <div class="drops roll" tabindex="0" role="group" aria-label="${esc(t('What can come out'))}">${drops(won)}</div>${won ? cameOut(data) : ''}`;
    const list = box.querySelector('.drops');
    list.scrollTop = at;
    list.onscroll = () => { at = list.scrollTop; };
    // The name of what is under the mouse is in the line over its rarity
    list.onpointerover = list.onpointerleave = e => { const one = e.type === 'pointerover' && e.target.closest('.crate-thing'); for (const h of list.querySelectorAll('h3 em')) h.textContent = one && h.closest('section').contains(one) ? one.dataset.name : ''; };
    if (won && seen !== won) {
      const place = list.querySelector('.now')?.getBoundingClientRect(), all = list.getBoundingClientRect();
      if (place) list.scrollTo({ top: at + place.top - all.top - all.height / 2, behavior: calm() ? 'auto' : 'smooth' });
    }
    seen = won;
  },
  // Space opens a crate and hits it, unless another button has the focus. Esc goes straight to what is in it
  key(e, page) {
    const opening = page.data.crate === 'opening';
    if (opening && e.key === 'Escape') { page.act('crate-skip'); return true; }
    // Arrows roll the list that has the focus, at its end they leave it
    const list = document.activeElement, way = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[e.code];
    if (way && list?.matches('.drops') && (way > 0 ? list.scrollTop < list.scrollHeight - list.clientHeight - 2 : list.scrollTop > 1)) { list.scrollBy({ top: way * list.clientHeight * 0.3, behavior: calm() ? 'auto' : 'smooth' }); return true; }
    if (e.key !== ' ') return false;
    if (opening) { if (!e.repeat) page.act('knock'); return true; }
    if (document.activeElement?.closest('button')) return false;
    if (!e.repeat) page.act('crate-open');
    return true;
  },
  leave() { at = 0; seen = null; }
};
