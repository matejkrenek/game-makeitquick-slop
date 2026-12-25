// The screen Crates: how much brass there is, the button that opens a crate, how rare things are, and what came out. The crate itself is behind it on the right, game/crate.js.
// Also brass in the other screens and the small lock on what the player does not have yet
import { collection } from '../collection/own.js';
import { TIERS, shareOf } from '../collection/tiers.js';
import { tr } from '../lang/index.js';
import { small } from './cards.js';
import { measure, write } from './draw.js';

const INK = '#f1efe9', DIM = 'rgba(241,239,233,.65)', LINE = 'rgba(241,239,233,.3)', { max, min, round, sin } = Math;
const ease = (m, on, dt) => m.lit = max(0, min(1, (m.lit ?? 0) + (on ? dt * 9 : -dt * 6)));

// An empty case, the money of the game. x, y = its left end and its middle, h = how high it stands. Returns how wide it is
export function brassIcon(g, x, y, h = 9) {
  const w = h * 0.42, f = g.createLinearGradient(x, 0, x + w, 0);
  for (const [at, c] of [[0, '#8a6420'], [0.3, '#ffe39a'], [0.55, '#d9a53c'], [1, '#76531a']]) f.addColorStop(at, c);
  g.fillStyle = f;
  g.fillRect(x + w * 0.06, y - h / 2, w * 0.88, h * 0.8); g.fillRect(x, y + h * 0.38, w, h * 0.12);
  g.fillStyle = '#3a270c'; g.fillRect(x + w * 0.06, y - h / 2, w * 0.88, h * 0.09); g.fillRect(x + w * 0.1, y + h * 0.3, w * 0.8, h * 0.08);
  return w;
}
// On a picture of what the player does not have. x, y = its middle
export function lock(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.lineWidth = 1.1; g.strokeStyle = INK; g.beginPath(); g.arc(0, -1.2, 1.9, Math.PI, 0); g.lineTo(1.9, 0.5); g.moveTo(-1.9, -1.2); g.lineTo(-1.9, 0.5); g.stroke();
  g.fillStyle = INK; g.fillRect(-3.1, 0, 6.2, 4.4);
  g.fillStyle = '#1a1a18'; g.fillRect(-0.5, 1.2, 1, 1.9);
  g.restore();
}
export const tierColour = (kind, value) => { const item = collection.item(kind, value); return item ? TIERS[item.tier].colour : INK; };
export const tierName = (kind, value) => TIERS[collection.item(kind, value).tier].name;

export const elements = {
  // How much brass there is, a change is counted up. What a duplicate pays back is a secret until the crate is open
  'brass': {
    name: 'Brass', size: [90, 16], make: { right: false }, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const now = collection.brass - (data.crate === 'opening' ? data.won.back : 0);
      m.seen ??= now; m.seen = Math.abs(now - m.seen) < 1 ? now : m.seen + (now - m.seen) * min(1, dt * 8);
      const text = String(round(m.seen)), wide = 9 + text.length * 7.6, x = el.right ? b.x + b.w - wide : b.x;
      brassIcon(g, x, b.y + b.h / 2, 11);
      write(g, text, x + 9, b.y + b.h / 2 + 0.5, { font: 'menu-on', color: '#ffdf94' });
    }
  },
  // Brass over the running game: how much this game brought and what was added a moment ago. data.earned
  'hud-brass': {
    name: 'Brass of this game', size: [90, 14], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      if (data.earned > (m.last ?? data.earned)) { m.more = (m.time > 0 ? m.more : 0) + data.earned - m.last; m.time = 2.4; }
      m.last = data.earned; m.time = max(0, (m.time ?? 0) - dt);
      if (!data.earned) return;
      const k = min(1, m.time / 0.4), y = b.y + b.h / 2, text = String(data.earned);
      brassIcon(g, b.x + 0.5, y, 8.5 + k * 1.5);
      write(g, text, b.x + 9, y, { font: 'text' });
      if (k) { g.globalAlpha *= k; write(g, `+${m.more}`, b.x + 14 + text.length * 5, y, { font: 'text', color: '#ffd46e' }); }
    }
  },
  // Opens a crate, dark when there is not enough brass
  'crate-open': {
    name: 'Open a crate', size: [170, 34], make: { text: 'Open', action: '', font: 'menu-play' }, props: [], step: () => false,
    draw(g, b, el, { state, memory: m, dt }) {
      const can = collection.crates > 0 && !collection.done, k = ease(m, !!state && can, dt), y = b.y + b.h / 2, wide = el.font === 'menu-play' ? 118 : 76;
      g.globalAlpha *= can ? 0.75 + 0.25 * k : 0.35;
      write(g, el.text, b.x + 5 * k, y, { font: el.font, color: INK });
      brassIcon(g, b.x + wide, y, 11); write(g, collection.price, b.x + wide + 9, y + 0.5, { font: 'menu-on', color: can ? '#ffdf94' : INK });
    }
  },
  // One line under it: what is missing, or when something good comes at the latest
  'crate-note': {
    name: 'Note about crates', size: [250, 12], make: {}, props: [],
    draw(g, b) {
      const { brass, price, sure, done } = collection, y = b.y + b.h / 2;
      small(g, done ? 'You have everything there is.' : brass < price ? tr('{0} more to the next one. Zombies and 1 v 1 pay, the range does not.', price - brass) : sure === 1 ? 'Epic or better is in the next one.' : tr('Epic or better comes within {0} crates.', sure), b.x, y, { color: DIM });
    }
  },
  // Every tier: its chance and how much of it the player has
  'crate-odds': {
    name: 'How rare things are', size: [210, 96], make: {}, props: [],
    draw(g, b) {
      TIERS.forEach((t, i) => {
        const y = b.y + 8 + i * 15.5, [has, all] = collection.count(i);
        g.fillStyle = t.colour; g.fillRect(b.x, y - 4, 2, 8);
        write(g, t.name, b.x + 8, y, { font: 'menu', color: t.colour });
        write(g, `${+(shareOf(t) * 100).toFixed(1)} %`, b.x + 98, y, { font: 'menu', color: DIM, align: 1 });
        g.fillStyle = LINE; g.fillRect(b.x + 110, y - 0.6, 56, 1.2);
        g.fillStyle = t.colour; g.fillRect(b.x + 110, y - 0.6, all ? 56 * has / all : 0, 1.2);
        write(g, `${has} / ${all}`, b.x + b.w, y, { font: 'menu', color: DIM, align: 1 });
      });
    }
  },
  // What came out: data.won = what collection.open() gave. It comes in with a blow, the better the larger
  'crate-won': {
    name: 'What was in the crate', size: [250, 98], make: {}, props: [],
    draw(g, b, el, { data, memory: m, dt }) {
      const { won } = data;
      if (!won) return;
      if (m.of !== won) { m.of = won; m.age = 0; }
      m.age += dt;
      const { tier } = won, t = TIERS[tier], k = min(1, m.age / 0.22), late = max(0, min(1, (m.age - 0.12) / 0.25)), size = 1 + (1 - k) ** 2 * (0.5 + tier * 0.22);
      g.save(); g.globalAlpha *= k; g.translate(b.x, b.y + 13); g.scale(size, size);
      write(g, t.name, 0, 0, { font: 'menu-title', color: t.colour });
      g.restore();
      g.fillStyle = t.colour; g.fillRect(b.x, b.y + 28, (90 + tier * 32) * late, 1.2);
      g.save(); g.globalAlpha *= late; g.translate(b.x + (1 - late) * -10, 0);
      const long = tr(won.name).length > 15;
      write(g, won.name, 0, b.y + 47, { font: long ? 'menu-play' : 'menu-name', color: INK });
      write(g, won.of, 0, b.y + 70, { font: 'menu', color: DIM });
      if (won.again) { write(g, 'Duplicate', 0, b.y + 89, { font: 'menu-on', color: INK }); const x = measure('Duplicate', 'menu-on') + 7; brassIcon(g, x, b.y + 88.5, 11); write(g, `+${won.back}`, x + 9, b.y + 89, { font: 'menu-on', color: '#ffdf94' }); }
      g.restore();
      if (tier > 3 && m.age < 1.2) { g.globalAlpha *= 0.12 * (1 - m.age / 1.2) * (0.6 + 0.4 * sin(m.age * 9)); g.fillStyle = t.colour; g.fillRect(b.x - 400, b.y - 400, 1600, 1200); }
    }
  },
  // The whole picture while it opens: a click or Space is a blow on the crate
  'crate-knock': { name: 'Blow on the crate', size: [640, 360], full: true, make: { action: 'do:knock', snd: { press: '', hover: '' } }, props: [], at: () => ({}), press(el, b, host) { host.onUse(el); }, draw() {} }
};
