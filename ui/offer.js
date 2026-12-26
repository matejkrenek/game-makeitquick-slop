// Upgrades in the zombie mode in the look of the new menu, drawn over the running game: a new level during the fight, and after the wave the cards to choose from. Reads data.levels, see arena/levels.js. The keys are in arena/view.js, when a card can be taken in ui/levels.js
import { TIERS } from '../collection/tiers.js';
import { tr } from '../lang/index.js';
import { PICKS, READY, SWAP } from './levels.js';
import { BONE, INK, PAINT, paintOf } from './plates.js';
import { loadIcons, upgradeIcon } from './upgrade-icons.js';

const { max, min } = Math, ONPAINT = '#fbeee8', PLATE = 'rgba(16,17,14,.86)';
const WIDE = 148, HIGH = 128, GAP = 8, PAD = 9, TOP = 30, DOWN = 12, NEWS = 2.6, TAKEN = 0.45;   // size of a card, where the cards begin, how much lower all of it is than its box, so that a message and a hint are free over it, s the news and the card that was taken are seen
// Jost as in the menu: names in thick leaning letters, texts in plain ones
const thick = size => `italic 800 ${size}px Jost, sans-serif`, plain = size => `500 ${size}px Jost, sans-serif`;

// The whole card has the colour of how rare it is, as things in the crates have
const NAMES = Object.fromEntries(TIERS.map(({ id, name }) => [id, name]));
function put(g, text, x, y, { font, color = BONE, align = 'left' }) { g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(text, x, y); }
const wideOf = (g, text, font) => { g.font = font; return g.measureText(text).width; };
// The largest of the sizes a line fits in
const fit = (g, text, size, wide) => size * min(1, wide / wideOf(g, text, thick(size)));
const broken = new Map();   // lines are broken once, not in every frame
function linesOf(g, text, font, wide) {
  const key = `${wide}|${font}|${text}`;
  if (!broken.has(key)) {
    if (broken.size > 200) broken.clear();
    const lines = [''];
    for (const word of text.split(' ')) { const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word; if (lines.at(-1) && wideOf(g, next, font) > wide) lines.push(word); else lines[lines.length - 1] = next; }
    if (!document.fonts.check(font)) return lines;   // still measured in another font
    broken.set(key, lines);
  }
  return broken.get(key);
}
function cap(g, key, x, y, size = 13) {
  g.fillStyle = INK; g.fillRect(x, y, size, size);
  put(g, key, x + size / 2 - 0.4, y + size * 0.76, { font: thick(size * 0.74), align: 'center' });
}

function card(g, one, key, x, y, lit) {
  const ground = paintOf(one.rarity), { most = 1, level } = one, mid = x + WIDE / 2;
  g.fillStyle = ground; g.fillRect(x, y, WIDE, HIGH);
  const light = g.createRadialGradient(mid, y + 40, 4, mid, y + 40, 76);
  light.addColorStop(0, 'rgba(255,255,255,.7)'); light.addColorStop(1, 'rgba(255,255,255,0)');
  g.globalAlpha *= 0.8; g.fillStyle = light; g.fillRect(x, y, WIDE, HIGH); g.globalAlpha /= 0.8;
  upgradeIcon(g, one, x + 30, y + 6, WIDE - 60, 70);
  if (key) { g.save(); g.globalAlpha *= lit; cap(g, key, x + 6, y + 6); g.restore(); }
  if (one.rarity !== 'common') put(g, tr(NAMES[one.rarity]), x + WIDE - 7, y + 15, { font: thick(7.5), color: INK, align: 'right' });
  const title = tr(one.name);
  put(g, title, x + PAD, y + 91, { font: thick(fit(g, title, 13, WIDE - 2 * PAD)), color: INK });
  linesOf(g, tr(one.text), plain(8.4), WIDE - 2 * PAD).slice(0, 3).forEach((line, i) => put(g, line, x + PAD, y + 102 + i * 9.6, { font: plain(8.4), color: INK }));
  // One mark for every time it can be taken, those the player has and this one are filled
  if (most > 1 && most <= 10) for (let i = 0; i < most; i++) { g.fillStyle = i === level - 1 ? PAINT : INK; g.globalAlpha *= i < level ? 1 : 0.2; g.fillRect(x + PAD + i * 9, y + HIGH - 6, 7, 2); if (i >= level) g.globalAlpha /= 0.2; }
}
const edge = (g, x, y) => { g.lineWidth = 2; g.strokeStyle = PAINT; g.strokeRect(x + 1, y + 1, WIDE - 2, HIGH - 2); g.lineWidth = 0.7; g.strokeStyle = ONPAINT; g.strokeRect(x + 2.3, y + 2.3, WIDE - 4.6, HIGH - 4.6); };

export const elements = {
  'hud-upgrades': {
    name: 'Upgrades', size: [464, 180], make: {}, props: [],
    draw(g, b, el, { data: { levels }, memory: m, dt }) {
      if (!levels) return;
      loadIcons();
      const { offer, age, up, level, waiting, swaps, size, done } = levels, mid = b.x + b.w / 2, high = b.y + DOWN, top = high + TOP;
      const at = (i, n) => mid - (n * (WIDE + GAP) - GAP) / 2 + i * (WIDE + GAP);
      if (m.done !== done) { m.done = done; m.time = 0; }
      m.time += dt;
      // The card that was taken stays a moment longer than the others
      if (!offer && done && m.time < TAKEN) {
        const k = m.time / TAKEN, x = at(done.i, done.of), y = top - 10 * k * k;
        g.save(); g.globalAlpha *= 1 - k ** 3; card(g, done.one, '', x, y, 1); edge(g, x, y); g.restore();
        return;
      }
      if (!offer) {
        if (up > NEWS || !waiting) return;
        g.save(); g.globalAlpha *= min(1, up / 0.12, (NEWS - up) / 0.5);
        const jump = 1 + 0.2 * max(0, 1 - up / 0.16), text = tr('An upgrade is yours after the wave'), wide = max(wideOf(g, text, plain(9)), 90) + 20;
        g.fillStyle = PLATE; g.fillRect(mid - wide / 2, high - 3, wide, 38);
        put(g, tr('Level {0}', level).toUpperCase(), mid, high + 16, { font: thick(20 * jump), align: 'center' });
        put(g, text, mid, high + 28.5, { font: plain(9), align: 'center' });
        g.restore();
        return;
      }
      const boss = size === 'big', lit = age > READY ? 1 : 0.35, title = tr(boss ? 'Boss down, choose a big upgrade' : 'Choose an upgrade').toUpperCase(), more = waiting > 1 ? tr('{0} more after this one', waiting - 1) : '';
      g.save(); g.globalAlpha *= min(1, age / 0.15);
      const left = at(0, offer.length), right = at(offer.length - 1, offer.length) + WIDE;
      g.fillStyle = boss ? PAINT : PLATE; g.fillRect(left, high + 4, wideOf(g, title, thick(15)) + 16, 20);
      put(g, title, left + 7, high + 19.4, { font: thick(15), color: boss ? ONPAINT : BONE });
      if (more) { const wide = wideOf(g, more, plain(8.4)) + 12; g.fillStyle = PLATE; g.fillRect(right - wide, high + 11, wide, 13); put(g, more, right - 6, high + 20.4, { font: plain(8.4), align: 'right' }); }
      offer.forEach((one, i) => {
        const late = max(0, 1 - max(0, age - i * 0.06) / 0.18);   // they come one after another
        g.save(); g.globalAlpha *= 1 - late; card(g, one, PICKS[i], at(i, offer.length), top + 14 * late * late, lit); g.restore();
      });
      if (swaps > 0) {
        const text = tr('Other upgrades, {0} left', swaps), long = wideOf(g, text, plain(8.4)), x = left, y = top + HIGH + 5;
        g.fillStyle = PLATE; g.fillRect(x, y, long + 26, 13);
        g.fillStyle = BONE; g.fillRect(x, y, 13, 13); put(g, SWAP, x + 6.2, y + 9.9, { font: thick(9.6), color: INK, align: 'center' });
        put(g, text, x + 19, y + 9.4, { font: plain(8.4) });
      }
      g.restore();
    }
  }
};
