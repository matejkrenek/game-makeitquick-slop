// Levels of the zombie mode over the running game: how full this one is, the news that it is done, cards of upgrades after a wave, and in a pause what the player has. All read data.levels, see arena/levels.js
import { tr } from '../lang/index.js';
import { LIME, PALE, WARM, capWidth, fitText, keycap, measure, wrap, write } from './draw.js';
import { keys } from './keys.js';
import { pictureOf, upgradeIcon } from './upgrade-icons.js';

const { max, min } = Math, DARK = 'rgba(0,0,0,.45)', PLATE = 'rgba(12,15,13,.86)', SOFT = 'rgba(233,239,230,.75)';
const RARITY = { common: [PALE, 'Common'], rare: ['#6fc3ff', 'Rare'], epic: ['#d48bff', 'Epic'] }, rarityOf = one => RARITY[one.rarity] ?? RARITY.common;
const WIDE = 148, HIGH = 118, GAP = 10, NEWS = 2.6;   // size of a card, s the news is seen
export const PICKS = ['1', '2', '3'], SWAP = '4';    // keys, the actions are in arena/view.js
export const READY = 0.45;                           // s before a card can be taken, so that nobody takes one by a key meant for a weapon

function card(g, one, key, x, y, lit) {
  const [color, rarity] = rarityOf(one), most = one.most ?? 1;
  g.fillStyle = PLATE; g.fillRect(x, y, WIDE, HIGH);
  g.fillStyle = color; g.fillRect(x, y, WIDE, 2);
  g.save(); g.globalAlpha *= lit; keycap(g, key, x + 8, y + 15); g.restore();
  write(g, rarity, x + WIDE - 8, y + 15, { align: 1, color, shadow: false });
  const gun = one.id.startsWith('weapon:');
  upgradeIcon(g, one, x + 8, gun ? y + 23 : y + 14, WIDE - 16, gun ? 40 : 38);
  write(g, fitText(tr(one.name), 'big', WIDE - 16), x + 8, y + 68, { font: 'big', shadow: false, raw: true });
  wrap(one.text, 'text', WIDE - 16).slice(0, 3).forEach((line, i) => write(g, line, x + 8, y + 82 + i * 10.5, { font: 'text', color: SOFT, shadow: false, raw: true }));
  // One mark for every time it can be taken, those of this one shine
  marks(g, one, x + 8, y + HIGH - 6);
}
function marks(g, one, x, y) { const [color] = rarityOf(one), { most = 1, level } = one; if (most > 1 && most <= 10) for (let i = 0; i < most; i++) { g.fillStyle = i < level ? color : DARK; g.fillRect(x + i * 9, y, 7, 2); } }

// Icons of what the player has, and under the pointer what it is. at = [x, y] of the pointer or null, the edge of the box is where the text stops
const TILE = 19, STEP = 21, TIP = 156, wideOf = one => one.id.startsWith('weapon:') ? TILE + STEP : TILE;   // a picture of a weapon takes two of them
// Where each of them is: [x, y, width]
function placesOf(b, taken) {
  let x = 0, y = 0;
  return taken.map(one => { const w = wideOf(one); if (x && x + w > b.w) { x = 0; y += STEP; } const at = [b.x + x, b.y + y, w]; x += w + STEP - TILE; return at; });
}
function icons(g, b, taken, at) {
  let over = null;
  const places = placesOf(b, taken);
  taken.forEach((one, i) => {
    const [x, y, w] = places[i], [color] = rarityOf(one), pic = pictureOf(one.id), on = !!at && at[0] >= x && at[0] < x + w + STEP - TILE && at[1] >= y && at[1] < y + STEP;
    if (on) over = { one, x, y };
    g.fillStyle = pic ? `rgba(150,158,150,${on ? 0.95 : 0.7})` : on ? 'rgba(52,60,54,.95)' : 'rgba(12,15,13,.6)'; g.fillRect(x, y, w, TILE);   // pictures of dark things need a lighter ground
    g.fillStyle = color; g.fillRect(x, y + TILE - 1, w, 1);
    const edge = pic ? 1 : 2.5;
    upgradeIcon(g, one, x + edge, y + edge - 0.5, w - 2 * edge, TILE - 2 * edge);
    if (one.level > 1) write(g, String(one.level), x + TILE - 1, y + TILE - 5, { font: 'digits', align: 1, raw: true });
  });
  if (!over) return;
  const { one } = over, lines = wrap(one.text, 'text', TIP - 16).slice(0, 3), [color, rarity] = rarityOf(one), high = 28 + lines.length * 10.5 + (one.most > 1 && one.most <= 10 ? 7 : 0);
  const x = max(b.x, min(over.x, b.x + max(b.w, TIP) - TIP)), y = over.y + TILE + 3 + high > 354 ? over.y - 3 - high : over.y + TILE + 3;
  g.fillStyle = 'rgba(12,15,13,.96)'; g.fillRect(x, y, TIP, high);
  g.fillStyle = color; g.fillRect(x, y, TIP, 1.5);
  write(g, rarity, x + TIP - 8, y + 11, { align: 1, color, shadow: false });
  write(g, fitText(tr(one.name), 'text', TIP - 24 - measure(rarity, 'small')), x + 8, y + 11, { font: 'text', shadow: false, raw: true });
  lines.forEach((line, i) => write(g, line, x + 8, y + 24 + i * 10.5, { font: 'text', color: SOFT, shadow: false, raw: true }));
  marks(g, one, x + 8, y + high - 6);
}

// Upgrades of a friend, as small as they can be read, two rows at most and then how many more there are. Returns how high it is
export function smallIcons(g, taken, x, y, w) {
  const size = 11, step = 12.4, row = Math.floor((w + step - size) / step), most = row * 2, shown = taken.length > most ? taken.slice(0, most - 1) : taken;
  const at = i => [x + i % row * step, y + Math.floor(i / row) * (step + 0.6)];
  shown.forEach((one, i) => {
    const [a, b] = at(i), pic = pictureOf(one.id), edge = pic ? 0.5 : 1.2;
    g.fillStyle = pic ? 'rgba(150,158,150,.7)' : 'rgba(12,15,13,.6)'; g.fillRect(a, b, size, size);
    g.fillStyle = rarityOf(one)[0]; g.fillRect(a, b + size - 0.7, size, 0.7);
    upgradeIcon(g, one, a + edge, b + edge - 0.3, size - 2 * edge, size - 2 * edge);
  });
  if (shown.length < taken.length) { const [a, b] = at(most - 1); write(g, `+${taken.length - shown.length}`, a + size / 2, b + size / 2, { align: 0.5, raw: true }); }
  return Math.ceil(Math.min(taken.length, most) / row) * (step + 0.6);
}

export const elements = {
  // The level and how much of it is done
  'hud-level': {
    name: 'Level', size: [92, 14], make: {}, props: [],
    draw(g, b, el, { data: { levels }, memory: m, dt }) {
      if (!levels) return;
      const { level, share, waiting, up } = levels, k = max(0, 1 - up / 0.8), color = waiting ? LIME : PALE;
      if (level !== m.level) { m.level = level; m.seen = 0; }
      m.seen = (m.seen ?? 0) + (share - (m.seen ?? 0)) * min(1, dt * 8);
      write(g, tr('Level {0}', level), b.x, b.y + 4, { color: k ? LIME : PALE });
      if (waiting) write(g, `+${waiting}`, b.x + b.w, b.y + 4, { align: 1, font: 'digits', color: LIME });
      g.fillStyle = DARK; g.fillRect(b.x, b.y + 11, b.w, 1.8);
      g.fillStyle = color; g.fillRect(b.x, b.y + 11 - k, b.w * m.seen, 1.8 + 2 * k);
    }
  },
  // In the middle: a new level during the fight, and after it the cards to choose from
  'hud-upgrades': {
    name: 'Upgrades', size: [WIDE * 3 + GAP * 2, 160], make: {}, props: [],
    draw(g, b, el, { data: { levels } }) {
      if (!levels) return;
      const { offer, age, up, level, waiting, swaps, size } = levels, mid = b.x + b.w / 2;
      if (!offer) {
        if (up > NEWS || !waiting) return;
        g.save(); g.globalAlpha *= min(1, up / 0.12, (NEWS - up) / 0.5);
        write(g, tr('Level {0}', level), mid, b.y + 8, { font: 'num', align: 0.5, color: LIME });
        write(g, 'An upgrade is yours after the wave', mid, b.y + 26, { font: 'text', align: 0.5 });
        g.restore();
        return;
      }
      const wide = offer.length * (WIDE + GAP) - GAP, lit = age > READY ? 1 : 0.35;
      g.save(); g.globalAlpha *= min(1, age / 0.15);
      write(g, size === 'big' ? 'Boss down, choose a big upgrade' : 'Choose an upgrade', mid, b.y + 8, { font: 'big', align: 0.5, color: size === 'big' ? WARM : PALE });
      if (waiting > 1) write(g, tr('{0} more after this one', waiting - 1), mid, b.y + 22, { align: 0.5, color: WARM });
      offer.forEach((one, i) => {
        const late = max(0, 1 - max(0, age - i * 0.06) / 0.18);   // they come one after another
        g.save(); g.globalAlpha *= 1 - late; card(g, one, PICKS[i], mid - wide / 2 + i * (WIDE + GAP), b.y + 32 + 14 * late * late, lit); g.restore();
      });
      if (swaps > 0) {
        const text = tr('Other upgrades, {0} left', swaps), cap = capWidth(SWAP) + 4, x = mid - (cap + measure(text, 'small')) / 2;
        keycap(g, SWAP, x, b.y + 32 + HIGH + 13); write(g, text, x + cap, b.y + 32 + HIGH + 13);
      }
      g.restore();
    }
  },
  // What the player has, all the time. While its key is held the mouse goes over it instead of looking around: data.peek = [x, y] from the corner of it, see arena/view.js
  'hud-taken': {
    name: 'Upgrades of the player', size: [STEP * 6 - 2, 100], make: {}, props: [],
    draw(g, b, el, { data: { levels, peek, left } }) {
      const taken = levels?.taken ?? [];
      if (!taken.length) return;
      const low = placesOf(b, taken).at(-1)[1] + TILE;   // the bottom of the last row
      if (peek) { peek[0] = max(0, min(b.w - 1, peek[0])); peek[1] = max(0, min(low - b.y - 1, peek[1])); }
      icons(g, b, taken, peek && [b.x + peek[0], b.y + peek[1]]);
      if (peek) { g.fillStyle = PALE; g.strokeStyle = '#000'; g.lineWidth = 0.5; g.beginPath(); g.translate(b.x + peek[0], b.y + peek[1]); g.moveTo(0, 0); g.lineTo(0, 9); g.lineTo(2.3, 7); g.lineTo(6.3, 6.5); g.closePath(); g.fill(); g.stroke(); g.translate(-b.x - peek[0], -b.y - peek[1]); }
      else if (!left) { write(g, 'What it does', b.x + keycap(g, keys.name('board'), b.x, low + 9) + 4, low + 9); }
    }
  },
  // Everything taken in this run, in a pause and at the end
  'upgrades-taken': {
    name: 'Upgrades taken', size: [190, 80], make: {}, props: [],
    draw(g, b, el, { data: { levels }, pointer }) {
      const taken = levels?.taken ?? [];
      if (!taken.length) return;
      write(g, tr('Upgrades, level {0}', levels.level), b.x, b.y + 6, { font: 'menu' });
      icons(g, { ...b, y: b.y + 14 }, taken, pointer);
    }
  }
};
