// The merchant between two floors, in the new menu: on the left what of the weapon is being bought, beside it what he has, on the right he stands himself with the chosen thing and its price under him.
// What is open and chosen is `counter` of ui/shop.js, prices and what a purchase does are in arena/shop.js
import { collection } from '../collection/own.js';
import { TIERS } from '../collection/tiers.js';
import { counter, dollars } from '../ui/shop.js';
import { esc, pic, t, word } from './kit.js';

const NOTHING = '<i class="dash"></i>', TICK = '<svg class="tick" viewBox="0 0 12 12"><path d="M2.5 6.2 5 8.6 9.5 3.6"/></svg>';
const colour = one => TIERS[one?.id ? collection.item(one.what, one.id)?.tier ?? 0 : 0].tint;
const drawn = (one, w, h) => one?.picture ? pic(one.picture, w, h) : NOTHING;
const short = name => t(name).replace(/ (sights?|grip)$/, '');
const free = one => one.mine || !one.price, poor = one => !free(one) && one.price > counter.shop.cash;

// What is on the weapon now, over the whole card. Nothing on it = an empty card
function shelf({ id, name }) {
  const { shop } = counter, on = id === 'weapon' ? { ...shop.goods(id).find(o => o.id === shop.kind.id), name: shop.kind.name } : shop.goods(id).find(o => o.on), big = id === 'weapon' || id === 'finish';
  const thing = on?.picture ? `<i class="worn" style="--tier:${colour(on)}">${drawn(on, big ? 12.8 : 9.6, big ? 7 : 6.2)}</i>` : '', open = counter.what === id;
  return `<button class="slot ${open ? 'on' : ''} ${thing ? '' : 'empty'}" data-f="shelf-${id}" data-do="shelf" data-press="tab" data-id="${id}" aria-pressed="${open}">${thing}<b>${esc(t(name))}</b><small>${esc(on ? short(on.name) : t('None'))}</small></button>`;
}
function tile(one, chosen, wide) {
  const price = free(one) ? '' : `<span class="price ${poor(one) ? 'much' : ''}">${dollars(one.price)}</span>`;
  return `<button class="tile ${chosen ? 'on' : ''} ${poor(one) ? 'poor' : ''}" data-f="good-${one.what}-${one.id}" data-do="look" data-press="${one.mine && !one.on ? '' : 'touch'}" data-id="${one.id ?? ''}" aria-pressed="${chosen}" title="${esc(t(one.name))}" style="--tier:${colour(one)}">${drawn(one, wide ? 14 : 6, wide ? 5 : 3.3)}${one.on ? TICK : ''}${price}<b>${esc(short(one.name))}</b></button>`;
}
// The chosen thing: its name, what it does and the only thing one can do with it
function deal(one) {
  const { shop } = counter, fixed = one.what === 'weapon' || one.what === 'finish', short_ = one.price - shop.cash;
  const what = one.on ? fixed ? '' : 'Take off' : free(one) ? one.what === 'weapon' ? 'Take' : 'Put on' : 'Buy';
  const button = !what ? `<p class="has">${esc(t('In use'))}</p>` : poor(one) ? `<button class="push" disabled>${esc(t('{0} more needed', dollars(short_)))}</button>`
    : `<button class="push ${what === 'Buy' ? 'buy' : ''}" data-f="deal" data-do="deal" data-press="">${esc(t(what))}${what === 'Buy' ? `<span>${dollars(one.price)}</span>` : ''}</button>`;
  return `<div class="deal"><h3>${esc(t(one.name))}</h3>${one.text ? `<p>${esc(t(one.text))}</p>` : ''}${button}</div>`;
}

export const merchant = {
  title: 'Merchant', place: 'game', back: 'continue',
  watch: ({ cash }) => { const { shop, what, one } = counter; return shop && JSON.stringify([cash, what, one?.id, shop.kind.id, shop.guns.map(g => g.id), shop.goods(what).map(o => [o.on, o.mine, o.price])]); },
  draw(page) {
    const { shop, what, one } = counter;
    if (!shop) return;
    const { shelves, guns, kind } = shop, goods = counter.goods, wide = what === 'weapon';
    page.tabs(guns.map(g => [g.id, g.name]), kind.id, id => { counter.gun(id); page.redraw(); });
    const note = wide ? 'What you buy stays until the end of the game' : what === 'finish' ? 'Your skins, for free' : 'For the weapon chosen above';
    page.box.innerHTML = `<div class="slots">${shelves.map(shelf).join('')}</div>
      <div class="choice"><header><b>${esc(t(shelves.find(s => s.id === what)?.name ?? ''))}</b><em>${esc(t(note))}</em></header><div class="tiles roll ${wide ? 'wide' : ''}" data-roll="${what + (wide ? '' : kind.id)}">${goods.map(o => tile(o, o.id === one?.id, wide)).join('')}</div></div>
      <div class="cash">${dollars(shop.cash)}</div>${one ? deal(one) : ''}`;
    page.menu.innerHTML = `<button class="item leave" data-f="leave" data-do="continue" data-press="back" data-now>${word(t('Leave'))}</button>`;
  },
  does: {
    shelf({ dataset: { id } }, page) { counter.open(id); page.redraw(); },
    look({ dataset: { id } }, page) { counter.choose(id || null); page.redraw(); },
    deal(button, page) { counter.deal(); page.redraw(); }
  },
  key(e, page) {
    // Enter on the chosen tile buys it, so nobody has to go to the button by arrows
    const { one } = counter;
    if (!e.code.endsWith('Enter') || e.repeat || !one || one.on || poor(one) || !page.box.querySelector('.tile.on:focus')) return false;
    counter.deal(); page.redraw();
    return true;
  }
};
