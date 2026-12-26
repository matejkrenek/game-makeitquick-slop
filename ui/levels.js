// Levels of the zombie mode over the running game: how full this one is, the news that it is done, cards of upgrades after a wave, and in a pause what the player has. All read data.levels, see arena/levels.js
import { tr } from '../lang/index.js';
import { LIME, PALE, WARM, capWidth, fitText, keycap, measure, wrap, write } from './draw.js';

const { max, min, round } = Math, DARK = 'rgba(0,0,0,.45)', PLATE = 'rgba(12,15,13,.86)', SOFT = 'rgba(233,239,230,.75)';
const RARITY = { common: [PALE, 'Common'], rare: ['#6fc3ff', 'Rare'], epic: ['#d48bff', 'Epic'] }, rarityOf = one => RARITY[one.rarity] ?? RARITY.common;
const WIDE = 148, HIGH = 88, GAP = 10, NEWS = 2.6;   // size of a card, s the news is seen
export const PICKS = ['1', '2', '3'], SWAP = '4';    // keys, the actions are in arena/view.js
export const READY = 0.45;                           // s before a card can be taken, so that nobody takes one by a key meant for a weapon

function card(g, one, key, x, y, lit) {
  const [color, rarity] = rarityOf(one), most = one.most ?? 1;
  g.fillStyle = PLATE; g.fillRect(x, y, WIDE, HIGH);
  g.fillStyle = color; g.fillRect(x, y, WIDE, 2);
  g.save(); g.globalAlpha *= lit; keycap(g, key, x + 8, y + 15); g.restore();
  write(g, rarity, x + WIDE - 8, y + 15, { align: 1, color, shadow: false });
  write(g, fitText(tr(one.name), 'big', WIDE - 16), x + 8, y + 34, { font: 'big', shadow: false, raw: true });
  wrap(one.text, 'text', WIDE - 16).slice(0, 3).forEach((line, i) => write(g, line, x + 8, y + 50 + i * 11, { font: 'text', color: SOFT, shadow: false, raw: true }));
  // One mark for every time it can be taken, those of this one shine
  if (most > 1 && most <= 10) for (let i = 0; i < most; i++) { g.fillStyle = i < one.level ? color : DARK; g.fillRect(x + 8 + i * 9, y + HIGH - 6, 7, 2); }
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
    name: 'Upgrades', size: [WIDE * 3 + GAP * 2, 130], make: {}, props: [],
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
  // Everything taken in this run, in a pause and at the end
  'upgrades-taken': {
    name: 'Upgrades taken', size: [190, 80], make: {}, props: [],
    draw(g, b, el, { data: { levels } }) {
      const taken = levels?.taken ?? [];
      if (!taken.length) return;
      write(g, tr('Upgrades, level {0}', levels.level), b.x, b.y + 6, { font: 'menu' });
      const text = taken.map(({ name, level }) => tr(name) + (level > 1 ? ` ×${level}` : '')).join(', '), lines = wrap(text, 'menu-small', b.w), most = max(1, round((b.h - 14) / 10.5));
      lines.slice(0, most).forEach((line, i) => write(g, i === most - 1 && lines.length > most ? fitText(line + ' …', 'menu-small', b.w) : line, b.x, b.y + 20 + i * 10.5, { font: 'menu-small', color: SOFT, raw: true }));
    }
  }
};
