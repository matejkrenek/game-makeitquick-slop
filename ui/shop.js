// What is chosen at the merchant between two floors, for its page menu/merchant.js, and the cash over the running game. Prices, what is sold and what a purchase does are in arena/shop.js
//   counter.shop = createShop(...);   counter.onDeal = done => {}, done = 'bought', 'on' or 'off';   counter.onLook = (what, id) => {}   // something was chosen
import { measure, write } from './draw.js';

const CASH = '#9be886', POOR = '#ff8a6b', { max, min } = Math;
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

export const elements = {
  // Money of this game and what was added a moment ago: data.cash
  'hud-cash': {
    name: 'Cash of this game', size: [90, 14], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const { cash } = data, was = m.last ?? cash;
      if (cash !== was) { m.more = (m.time > 0 && m.more > 0 === cash > was ? m.more : 0) + cash - was; m.time = 2.4; }
      m.last = cash; m.time = max(0, (m.time ?? 0) - dt);
      const y = b.y + b.h / 2, text = dollars(cash), k = min(1, m.time / 0.4);
      write(g, text, b.x, y, { font: 'text', color: CASH, raw: true });
      if (k) { g.globalAlpha *= k; write(g, m.more > 0 ? `+${m.more}` : `−${-m.more}`, b.x + 6 + measure(text, 'text'), y, { font: 'text', color: m.more > 0 ? '#ffd46e' : POOR, raw: true }); }
    }
  }
};
