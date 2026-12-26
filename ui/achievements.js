// Achievements on the screen: a note about a new one, over every screen of the game, and the page in the main menu where the player takes what they pay
import { GROUPS } from '../achievements/list.js';
import { achievements, fresh } from '../achievements/own.js';
import { small, tabs } from './cards.js';
import { brassIcon } from './crates.js';
import { measure, write } from './draw.js';
import { featIcon } from './feat-icons.js';
import { medal } from './medals.js';
import { tr } from '../lang/index.js';

const INK = '#f1efe9', DIM = 'rgba(241,239,233,.65)', GOLD = '#ffdf94', LINE = 'rgba(241,239,233,.3)', { ceil, exp, floor, max, min } = Math;
const SHOWN = 4.2, HURRY = 2.4, MOVE = 0.28;   // s a note stays, s when others wait after it, s it comes and goes
const COLUMNS = 2, HIGH = 41, GAP = 6, BAR = 8, BUTTON = 58;   // game pixels
let page = Object.keys(GROUPS)[0], since = 0;
const waits = group => achievements.list.filter(i => i.group === group && i.done && !i.claimed).length;

// What can be taken is first, then what is still to be done. The order stays while the page is open, so nothing runs away from the mouse
function sorted(m) {
  const all = achievements.list.filter(i => i.group === page), place = i => i.claimed ? 2 : i.done ? 0 : 1;
  if (m.page !== page) { m.page = page; m.order = all.sort((a, b) => place(a) - place(b)).map(i => i.id); }
  return m.order.map(id => all.find(i => i.id === id));
}
function plan(el, b, n) {
  const rows = ceil(n / COLUMNS), most = max(0, rows * (HIGH + GAP) - GAP - b.h), w = (b.w - BAR - GAP * (COLUMNS - 1)) / COLUMNS;
  return { most, box: i => ({ x: b.x + i % COLUMNS * (w + GAP), y: b.y + floor(i / COLUMNS) * (HIGH + GAP) - min(most, el.scroll ?? 0), w, h: HIGH }) };
}
function under(el, b, p) {
  if (!p || !el.kept?.order || p[1] < b.y || p[1] >= b.y + b.h) return -1;
  const { box } = plan(el, b, el.kept.order.length);
  return el.kept.order.findIndex((id, i) => { const { x, y, w, h } = box(i); return p[0] >= x && p[0] < x + w && p[1] >= y && p[1] < y + h; });
}

export const elements = {
  // The note. It has its own clock, because the menu of one place and the fight of another both draw it
  'achieved': {
    name: 'A new achievement', size: [190, 38], make: {}, props: [],
    draw(g, b) {
      const [item] = fresh;
      if (!item) { since = 0; return; }
      const now = performance.now() / 1000;
      since ||= now;
      const t = now - since, long = fresh.length > 1 ? HURRY : SHOWN;
      if (t > long) { fresh.shift(); since = 0; return; }
      const k = min(1, t / MOVE, (long - t) / MOVE), x = b.x + (1 - k) ** 2 * 40, mid = b.y + b.h / 2;
      g.save(); g.globalAlpha *= k;
      g.fillStyle = 'rgba(12,15,13,.86)'; g.fillRect(x, b.y, b.w, b.h);
      const side = 28 * (1 + 0.35 * max(0, 1 - t / 0.35) ** 2); featIcon(g, item, x + 20 - side / 2, mid - side / 2, side);
      const pays = `+${item.pays}`, right = x + b.w - 7, room = b.w - 40 - 7;
      small(g, 'Achievement', x + 40, b.y + 7.5, { color: DIM });
      small(g, pays, right, b.y + 7.5, { color: GOLD, align: 1 }); brassIcon(g, right - measure(pays, 'menu') * 0.74 - 6, b.y + 7, 7);
      g.save(); g.translate(x + 40, b.y + 18.5); const s = min(0.86, room / measure(item.name, 'menu-on')); g.scale(s, s); write(g, item.name, 0, 0, { font: 'menu-on', color: INK }); g.restore();
      small(g, tr(item.note, ...item.with ?? []), x + 40, b.y + 30, { color: DIM, wide: room });
      g.restore();
    }
  },
  // How many of all the player has
  'feats-count': {
    name: 'How many achievements', size: [200, 14], make: {}, props: [],
    draw(g, b) {
      const { list } = achievements, has = list.filter(i => i.done).length, y = b.y + b.h / 2;
      write(g, `${has} / ${list.length}`, b.x, y, { font: 'menu', color: INK });
      g.fillStyle = LINE; g.fillRect(b.x + 46, y - 1, b.w - 46, 2);
      g.fillStyle = GOLD; g.fillRect(b.x + 46, y - 1, (b.w - 46) * has / list.length, 2);
    }
  },
  'feats-tabs': tabs({
    name: 'Kinds of achievements', size: [540, 16], now: () => page, open(id) { page = id; },
    list: () => Object.entries(GROUPS).map(([id, name]) => { const n = waits(id); return { id, name: n ? `${tr(name)} (${n})` : name }; })
  }),
  // One kind of them. A click on one that is finished takes what it pays, by arrows and Enter it goes too: do:claim is the one that el.now says
  'feats': {
    name: 'Achievements', size: [540, 230], make: { action: 'do:claim' }, props: [],
    at(el, b, host, p) { const i = under(el, b, p), id = el.kept?.order[i], item = id && achievements.list.find(o => o.id === id); return item?.done && !item.claimed ? { key: id, id } : null; },
    press(el, b, host, { id }) { host.onUse({ ...el, action: 'do:claim-' + id }); },
    step(el, host, dx, dy) {
      const order = el.kept?.order ?? [], i = order.indexOf(el.now), next = i < 0 ? 0 : i + dx + dy * COLUMNS;
      if (!order[next]) return !dy;
      el.now = order[next]; el.follow = true;
      return true;
    },
    wheel(el, b, host, by) { el.goal = max(0, min(plan(el, b, el.kept?.order?.length ?? 0).most, (el.goal ?? 0) + by * 0.5)); },
    draw(g, b, el, { state, memory: m, dt, pointer }) {
      el.kept = m;
      if (m.page !== page) { el.goal = el.scroll = 0; el.now = null; }
      const list = sorted(m), { most, box } = plan(el, b, list.length), over = under(el, b, pointer);
      if (el.follow) { el.follow = false; const y = floor(m.order.indexOf(el.now) / COLUMNS) * (HIGH + GAP); el.goal = max(y + HIGH - b.h, min(y, el.goal)); }
      el.goal = max(0, min(most, el.goal)); el.scroll += (el.goal - el.scroll) * (1 - exp(-dt * 16));
      g.save(); g.beginPath(); g.rect(b.x - 1, b.y, b.w + 2, b.h); g.clip();
      list.forEach((item, i) => {
        const { x, y, w, h } = box(i), { done, claimed, goal, now } = item, take = done && !claimed;
        if (y >= b.y + b.h || y + h <= b.y) return;
        const lit = take && over === i;
        g.fillStyle = 'rgba(12,15,13,.5)'; g.fillRect(x, y, w, h);   // the map behind is sometimes bright
        g.fillStyle = take ? `rgba(255,212,110,${lit ? 0.3 : 0.17})` : `rgba(241,239,233,${done ? 0.1 : 0.06})`; g.fillRect(x, y, w, h);
        medal(g, item, x + 21, y + h / 2, 14, done);
        const left = x + 42, counts = goal > 1 && !done, right = x + w - 8, room = w - 42 - (take ? BUTTON + 10 : 40);
        g.save(); g.translate(left, y + (counts ? 10 : 14)); const s = min(0.86, room / measure(item.name, 'menu-on')); g.scale(s, s); write(g, item.name, 0, 0, { font: 'menu-on', color: done ? INK : 'rgba(241,239,233,.8)' }); g.restore();
        small(g, tr(item.note, ...item.with ?? []), left, y + (counts ? 22 : 28), { color: DIM, wide: counts ? w - 50 : room });
        if (counts) {
          const text = `${now} / ${goal}`, wide = w - 42 - 44;
          g.fillStyle = LINE; g.fillRect(left, y + 33, wide, 1.6);
          g.fillStyle = INK; g.fillRect(left, y + 33, wide * now / goal, 1.6);
          small(g, text, right, y + 33.5, { align: 1, color: DIM });
        }
        const pays = String(item.pays), top = counts ? 10 : h / 2;
        if (take) {
          g.fillStyle = lit ? '#ffe9b0' : '#ffd46e'; g.fillRect(right - BUTTON, y + h / 2 - 9, BUTTON, 18);
          small(g, 'Claim', right - BUTTON + 7, y + h / 2 + 0.5, { color: '#1b1a17' }); small(g, pays, right - 6, y + h / 2 + 0.5, { color: '#1b1a17', align: 1 });
        } else if (claimed) { g.strokeStyle = 'rgba(241,239,233,.6)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(right - 9, y + h / 2); g.lineTo(right - 6, y + h / 2 + 3); g.lineTo(right, y + h / 2 - 4); g.stroke(); }
        else { small(g, pays, right, y + top + 0.5, { color: GOLD, align: 1 }); brassIcon(g, right - measure(pays, 'menu') * 0.74 - 6, y + top, 7); }
        if (state && el.now === item.id) { g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
      });
      g.restore();
      if (most) { const long = b.h * b.h / (b.h + most); g.fillStyle = 'rgba(241,239,233,.12)'; g.fillRect(b.x + b.w - 2, b.y, 2, b.h); g.fillStyle = 'rgba(241,239,233,.55)'; g.fillRect(b.x + b.w - 2, b.y + (b.h - long) * el.scroll / most, 2, long); }
    }
  }
};
