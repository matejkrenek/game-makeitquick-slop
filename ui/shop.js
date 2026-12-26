// The screen of the merchant between two floors: the two weapons of the player, shelves with weapons, things and skins, and what the chosen one does and costs. Also the cash over the running game. Prices, what is sold and what a purchase does are in arena/shop.js
//   counter.shop = createShop(...);   counter.onDeal = done => {}, done = 'bought', 'on' or 'off';   counter.onLook = (what, id) => {}   // something was chosen
import { cardGrid, picture, small, tabs } from './cards.js';
import { tr } from '../lang/index.js';
import { measure, write } from './draw.js';

const INK = '#f1efe9', DIM = 'rgba(241,239,233,.65)', CASH = '#9be886', POOR = '#ff8a6b', { max, min } = Math;
const ease = (m, on, dt) => m.lit = max(0, min(1, (m.lit ?? 0) + (on ? dt * 9 : -dt * 6)));
export const dollars = n => `$${n}`;

// what = the open shelf, id = what is chosen on it, undefined = what the player has on now
export const counter = {
  shop: null, what: 'weapon', id: undefined, onDeal: () => {}, onLook: () => {},
  open(what = 'weapon') { Object.assign(counter, { what, id: undefined }); },
  gun(id) { if (counter.shop.gun === id) return; counter.shop.gun = id; counter.open(counter.shop.shelves.some(s => s.id === counter.what) ? counter.what : 'weapon'); },
  get goods() { return counter.shop?.goods(counter.what) ?? []; },
  get one() { const all = counter.goods; return (counter.id === undefined ? null : all.find(o => o.id === counter.id)) ?? all.find(o => o.on && (counter.what !== 'weapon' || o.id === counter.shop.gun)) ?? all[0]; },
  // What the player has already is changed by one click, what costs something has to be bought by the button
  choose(id) {
    counter.id = id; counter.onLook(counter.what, id);
    const { one } = counter;
    if (one?.mine && !one.on) counter.deal();
  },
  deal() {
    const { one, shop } = counter, done = one && one.id !== undefined ? shop.deal(one.what, one.id) : '';
    if (done) { counter.id = one.id; counter.onDeal(done); }
    return done;
  }
};
// What the button says, null = there is nothing to do with it
const offerOf = one => !one ? null : one.on ? one.what === 'weapon' || one.what === 'finish' ? null : 'Take off' : one.mine ? one.what === 'weapon' ? 'Take' : 'Put on' : 'Buy';
const poor = one => !one.mine && one.price > counter.shop.cash;
const dash = (g, x, y, w, h) => { g.strokeStyle = 'rgba(241,239,233,.3)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x + w / 2 - 6, y + h / 2); g.lineTo(x + w / 2 + 6, y + h / 2); g.stroke(); };
const drawn = (g, one, ...box) => one.picture ? picture(g, one.picture, ...box) : dash(g, ...box);
const stateOf = one => one.on ? ['In use', INK] : one.mine ? one.what === 'finish' ? ['', INK] : ['Bought', DIM] : [dollars(one.price), poor(one) ? POOR : CASH];

export const elements = {
  // Money of this game and what was added a moment ago: data.cash
  'hud-cash': {
    name: 'Cash of this game', size: [90, 14], make: { right: false }, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const { cash } = data, was = m.last ?? cash;
      if (cash !== was) { m.more = (m.time > 0 && m.more > 0 === cash > was ? m.more : 0) + cash - was; m.time = 2.4; }
      m.last = cash; m.time = max(0, (m.time ?? 0) - dt);
      const y = b.y + b.h / 2, text = dollars(cash), k = min(1, m.time / 0.4);
      if (el.right) { const w = measure(text, 'menu-item') + 16; g.fillStyle = 'rgba(8,8,7,.72)'; g.fillRect(b.x + b.w - w, b.y, w, b.h); write(g, text, b.x + b.w - 8, y, { font: 'menu-item', color: CASH, align: 1, raw: true }); return; }
      write(g, text, b.x, y, { font: 'text', color: CASH, raw: true });
      if (k) { g.globalAlpha *= k; write(g, m.more > 0 ? `+${m.more}` : `−${-m.more}`, b.x + 6 + measure(text, 'text'), y, { font: 'text', color: m.more > 0 ? '#ffd46e' : POOR, raw: true }); }
    }
  },
  // One of the weapons in the hands, things and skins go on the chosen one
  'shop-gun': {
    name: 'Weapon at the merchant', size: [132, 34], make: { i: 0, action: '' }, props: [], step: () => false,
    at: (el, b, host, p) => { const gun = counter.shop?.guns[el.i]; return gun && p && p[0] >= b.x && p[0] < b.x + b.w && p[1] >= b.y && p[1] < b.y + b.h ? { key: 'gun' + el.i, id: gun.id } : null; },
    press(el, b, host, { id }) { counter.gun(id); },
    draw(g, b, el, { state, memory, dt }) {
      const { shop } = counter, gun = shop?.guns[el.i];
      if (!gun) return;
      const on = shop.kind.id === gun.id, k = ease(memory, on || !!state, dt);
      g.fillStyle = `rgba(241,239,233,${0.05 + 0.09 * k})`; g.fillRect(b.x, b.y, b.w, b.h);
      if (on) { g.fillStyle = INK; g.fillRect(b.x, b.y + b.h - 1.5, b.w, 1.5); }
      g.globalAlpha *= 0.7 + 0.3 * k;
      picture(g, gun.id, b.x + 4, b.y + 4, 46, b.h - 8);
      small(g, gun.name, b.x + 56, b.y + b.h / 2, { wide: b.w - 62 });
    }
  },
  'shop-tabs': tabs({ name: 'Shelves of the merchant', size: [270, 16], now: () => counter.what, open: what => counter.open(what), list: () => counter.shop?.shelves ?? [] }),
  'shop-grid': cardGrid({
    name: 'Goods of the merchant', size: [270, 200], lock() {}, page: () => counter.what + (counter.what === 'weapon' ? '' : counter.shop?.kind.id),
    cards: () => counter.goods.map(one => ({
      id: one.id, name: one.name, mine: true,
      paint(g, x, y, w, h) { g.save(); if (poor(one)) g.globalAlpha *= 0.5; drawn(g, one, x, y + 5, w, h - 5); g.restore(); const [text, color] = stateOf(one); small(g, text, x + w - 2, y + 5, { align: 1, color }); }
    })),
    shape: () => counter.what === 'weapon' ? { columns: 2, high: 59 } : { columns: 3, high: 56 },
    chosen: () => counter.one?.id, choose(el, id, click) { if (click) counter.choose(id); else { counter.id = id; counter.onLook(counter.what, id); } },
    head: () => [counter.what === 'weapon' ? 'What you buy stays until the end of the game' : counter.what === 'finish' ? 'Your skins, for free' : 'For the weapon chosen above', '']
  }),
  // The chosen thing, larger, and what it does
  'shop-one': {
    name: 'Chosen thing at the merchant', size: [250, 150], make: {}, props: [],
    draw(g, b) {
      const { one } = counter;
      if (!one) return;
      g.fillStyle = 'rgba(8,8,7,.72)'; g.fillRect(b.x, b.y, b.w, b.h);
      drawn(g, one, b.x + 16, b.y + 10, b.w - 32, b.h - 66);
      write(g, one.name, b.x + 12, b.y + b.h - 40, { font: 'menu-item', color: INK });
      if (one.text) small(g, one.text, b.x + 12, b.y + b.h - 22, { color: DIM, wide: b.w - 24 });
      const [text, color] = stateOf(one);
      write(g, text, b.x + b.w - 12, b.y + b.h - 40, { font: 'menu-item', color, align: 1 });
    }
  },
  'shop-deal': {
    name: 'Buy at the merchant', size: [250, 28], make: { action: 'do:deal' }, props: [], step: () => false,
    draw(g, b, el, { state, memory, dt }) {
      const { one, shop } = counter, what = offerOf(one);
      if (!what) return;
      const lacks = poor(one), k = ease(memory, !!state && !lacks, dt);
      g.fillStyle = lacks ? 'rgba(8,8,7,.72)' : `rgba(155,232,134,${0.72 + 0.28 * k})`; g.fillRect(b.x, b.y, b.w, b.h);
      write(g, lacks ? tr('{0} more needed', dollars(one.price - shop.cash)) : what === 'Buy' ? tr('Buy for {0}', dollars(one.price)) : tr(what), b.x + b.w / 2, b.y + b.h / 2, { font: 'menu-item', align: 0.5, color: lacks ? POOR : '#10130e', shadow: false, raw: true });
    }
  }
};
