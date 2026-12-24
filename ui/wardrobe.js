// The character screen of the loadout: every piece of the fighter with its colours on the left. The fighter himself stands behind it on the right, see game/portrait.js.
// Choices are LOOK of duel/wardrobe.js, kept in settings.js, and the gloves, which belong to the hands
import { openSkin } from 'engine';
import { closet } from '../duel/closet.js';
import { coloursOf, shows } from '../duel/wardrobe.js';
import { skins } from '../weapons/glock-19/grips.js';
import { collection } from '../collection/own.js';
import { picture, small, under } from './cards.js';
import { lock, tierColour, tierName } from './crates.js';
import { LISTS, settings } from './settings.js';

const INK = '#f1efe9', LINE = 'rgba(241,239,233,.3)', LABEL = 58, WIDE = 18, SHOWN = 3, { max, min } = Math;   // game pixels, s a piece is looked at after it was chosen
const gloves = openSkin(skins);
// Rows of the screen: key of the setting and its name
export const ROWS = [['mask', 'Mask'], ['hood', 'Mask colour'], ['hat', 'Hat'], ['cap', 'Hat colour'], ['top', 'Top'], ['shirt', 'Top colour'], ['legs', 'Trousers'], ['trousers', 'Trouser colour'], ['shoes', 'Boots'], ['boots', 'Boots colour'], ['gloves', 'Gloves'], ['skin', 'Skin']];
const listOf = of => of === 'gloves' ? skins.map(({ id, name }) => [id, name]) : Object.entries(LISTS[of]), now = of => of === 'gloves' ? gloves.now.id : settings.now[of];

const PART = { hood: 'mask', cap: 'hat', shirt: 'top', legs: 'trousers', shoes: 'boots' };   // colours are looked at with their piece
// The mirror: which piece is looked at and until when, how the player turned him, radians
export const mirror = { piece: '', until: 0, turn: 0, look(piece) { mirror.piece = piece; mirror.until = performance.now() + SHOWN * 1000; } };
function choose(of, id) { if (!collection.owns(of, id)) return; if (of === 'gloves') gloves.pick(id); else settings.set(of, id); mirror.look(PART[of] ?? of); }
const NAME = 66;   // room for the name behind the choices, long rows are narrower
const layout = (b, of) => { const w = min(WIDE, (b.w - LABEL - NAME) / listOf(of).length); return i => ({ x: b.x + LABEL + i * w, y: b.y + 1, w: w - 2, h: b.h - 3 }); };

// One choice in its box: a colour, a camouflage, or a picture of the gloves, the mask, the hat, the top, the trousers or the boots
export function swatch(g, of, id, name, { x, y, w, h }) {
  if (of === 'gloves') { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#3b3b38'; g.fillRect(x, y, w, h); picture(g, 'glove-' + id, x - w * 0.7, y - h * 0.95, w * 2.6, h * 2.6); g.restore(); return; }   // the back of the hand
  if (of === 'mask' || of === 'hat') { g.fillStyle = '#3b3b38'; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); if (of === 'mask') picture(g, 'mask-' + id, x - w * 0.15, y - h * 0.2, w * 1.3, h * 1.5); else if (id === 'none') { g.strokeStyle = LINE; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + w * 0.3, y + h * 0.75); g.lineTo(x + w * 0.7, y + h * 0.25); g.stroke(); } else picture(g, 'hat-' + id, x + (w - h * 1.15) / 2, y - h * 0.07, h * 1.15, h * 1.15); g.restore(); return; }
  if (of === 'top') { g.fillStyle = '#3b3b38'; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); picture(g, 'top-' + id, x + w / 2 - h * 1.05, y - h * 0.52, h * 2.1, h * 2.1); g.restore(); return; }   // the chest
  if (of === 'legs') { g.fillStyle = '#3b3b38'; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); picture(g, 'legs-' + id, x + w / 2 - h * 0.95, y - h * 0.1, h * 1.9, h * 1.9); g.restore(); return; }   // from the belt to the knees
  if (of === 'shoes') { g.fillStyle = '#6b6b66'; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); picture(g, 'boots-' + id, x - w * 0.02, y - h * 0.12, w * 1.04, h * 1.2); g.restore(); return; }
  const colours = [coloursOf(id)].flat();
  g.fillStyle = colours[0]; g.fillRect(x, y, w, h);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  [[0.15, 0.3, 0.3], [0.85, 0.75, 0.34], [0.6, 0.15, 0.2]].forEach(([u, v, r], i) => { if (!colours[i + 1]) return; g.fillStyle = colours[i + 1]; g.beginPath(); g.ellipse(x + u * w, y + v * h, r * w, r * h * 0.8, 0.5, 0, 7); g.fill(); });
  g.restore();
  g.strokeStyle = 'rgba(241,239,233,.18)'; g.lineWidth = 0.4; g.strokeRect(x, y, w, h);   // black ones on the dark shade
}

export const elements = {
  // A row of choices, of = one of ROWS. Clicks and arrows choose at once
  'look-row': {
    name: 'Row of the character', size: [360, 15], make: { of: 'hood', text: '' }, props: [],
    at(el, b, host, p) { const list = listOf(el.of), i = under(layout(b, el.of), p, list.length); return i < 0 ? null : { key: el.of + i, id: list[i][0] }; },
    press(el, b, host, { id }) { choose(el.of, id); },
    step(el, host, dx) {
      if (!dx) return false;
      const list = listOf(el.of).filter(([id]) => collection.owns(el.of, id)), i = list.findIndex(([id]) => id === now(el.of)) + dx;
      if (list[i]) choose(el.of, list[i][0]);
      return true;
    },
    draw(g, b, el, { state, memory, dt, pointer }) {
      const list = listOf(el.of), box = layout(b, el.of), chosen = now(el.of), off = !shows(settings.now, el.of), inside = pointer && pointer[1] >= b.y && pointer[1] < b.y + b.h, over = inside ? under(box, pointer, list.length) : -1, y = b.y + b.h / 2;
      if (inside && mirror.until && mirror.piece === (PART[el.of] ?? el.of) && performance.now() < mirror.until) mirror.look(mirror.piece);   // he stays near while more is tried
      if (over !== (memory.over ?? -1)) { memory.over = over; closet.want(over < 0 ? '' : el.of, list[over]?.[0]); }   // it is ready before the click
      g.save();
      if (off) g.globalAlpha *= 0.3;
      small(g, el.text, b.x, y, { color: state || inside ? INK : 'rgba(241,239,233,.7)' });
      list.forEach(([id, name], i) => {
        const at = box(i), k = (memory[i] ??= { lit: 0 }).lit = max(0, min(1, memory[i].lit + (over === i ? dt * 9 : -dt * 6)));
        const mine = collection.owns(el.of, id);
        g.save(); g.globalAlpha *= id === chosen ? 1 : mine ? 0.86 + 0.14 * k : 0.45 + 0.4 * k;
        swatch(g, el.of, id, name, at);
        g.restore();
        if (!mine) lock(g, at.x + at.w - 2.6, at.y + at.h - 3, 0.55);
        if (id === chosen) { g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(at.x - 0.5, at.y - 0.5, at.w + 1, at.h + 1); }
      });
      const [id, name] = list[over] ?? list.find(([id]) => id === chosen) ?? ['', ''], mine = collection.owns(el.of, id);
      small(g, mine ? name : `${name}, ${tierName(el.of, id).toLowerCase()}, from crates`, box(list.length).x + 5, y, { color: mine ? 'rgba(241,239,233,.75)' : tierColour(el.of, id) });
      g.fillStyle = LINE; g.fillRect(b.x, b.y + b.h - 0.3, LABEL - 8, 0.3);
      g.restore();
    }
  },
  // Over the fighter: the mouse turns him
  'look-turn': {
    name: 'Fighter of the loadout', size: [200, 330], make: {}, props: [],
    at: (el, b, host, p) => ({ p }),
    press(el, b, host, { p }) { el.from = [p[0], mirror.turn]; },
    drag(el, b, host, [x]) { mirror.turn = el.from[1] + (x - el.from[0]) * 0.014; },
    draw(g, b) { small(g, 'Drag to turn', b.x + b.w, b.y + b.h - 6, { align: 1, color: 'rgba(241,239,233,.55)' }); }
  }
};
