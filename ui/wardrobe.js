// The character of the loadout: a grid of the parts of his clothes, then for the chosen one a grid of its styles and one of its colours. The fighter himself stands behind it on the right and the camera goes near to that part, see game/portrait.js.
// Choices are LOOK of duel/wardrobe.js, kept in settings.js, and the gloves, which belong to the hands
import { openSkin } from 'engine';
import { closet } from '../duel/closet.js';
import { coloursOf, shows } from '../duel/wardrobe.js';
import { skins } from '../weapons/glock-19/grips.js';
import { collection } from '../collection/own.js';
import { cardGrid, headOf, picture, small, tabs } from './cards.js';
import { lock, tierColour, tierName } from './crates.js';
import { LISTS, settings } from './settings.js';

const INK = '#f1efe9', LINE = 'rgba(241,239,233,.3)';
const gloves = openSkin(skins);
// Parts of the character: style and colour = keys of the settings, one of them may be missing. picture = how its pictures begin in pictures/gear.js
export const PARTS = [
  { id: 'mask', name: 'Mask', style: 'mask', colour: 'hood', picture: 'mask-' }, { id: 'hat', name: 'Hat', style: 'hat', colour: 'cap', picture: 'hat-' }, { id: 'top', name: 'Top', style: 'top', colour: 'shirt', picture: 'top-' },
  { id: 'trousers', name: 'Trousers', style: 'legs', colour: 'trousers', picture: 'legs-' }, { id: 'boots', name: 'Boots', style: 'shoes', colour: 'boots', picture: 'boots-' }, { id: 'gloves', name: 'Gloves', style: 'gloves', picture: 'glove-' }, { id: 'skin', name: 'Skin|body', colour: 'skin' }
];
export const listOf = of => of === 'gloves' ? skins.map(({ id, name }) => [id, name]) : Object.entries(LISTS[of]);
export const wornNow = of => of === 'gloves' ? gloves.now.id : settings.now[of];
export function choose(of, id) { if (!collection.owns(of, id)) return; if (of === 'gloves') gloves.pick(id); else settings.set(of, id); }

// The mirror: which part is looked at, '' = all of him, how the player turned him, radians. back() = false: all of him is seen already
export const mirror = { piece: '', turn: 0, open(piece) { mirror.piece = piece; mirror.turn = 0; }, back() { if (!mirror.piece) return false; mirror.open(''); return true; } };
const part = () => PARTS.find(p => p.id === mirror.piece);
export const conditions = { look_all: ['Character: no part of him is chosen', () => !mirror.piece], look_part: ['Character: a part of him is chosen', () => !!mirror.piece] };

// A colour or a camouflage
export function swatch(g, id, { x, y, w, h }) {
  const colours = [coloursOf(id)].flat();
  g.fillStyle = colours[0]; g.fillRect(x, y, w, h);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  [[0.15, 0.3, 0.3], [0.85, 0.75, 0.34], [0.6, 0.15, 0.2]].forEach(([u, v, r], i) => { if (!colours[i + 1]) return; g.fillStyle = colours[i + 1]; g.beginPath(); g.ellipse(x + u * w, y + v * h, r * w, r * h * 0.8, 0.5, 0, 7); g.fill(); });
  g.restore();
  g.strokeStyle = 'rgba(241,239,233,.18)'; g.lineWidth = 0.4; g.strokeRect(x, y, w, h);   // black ones on the dark shade
}
// One style as a picture, no hat is a line
const NEAR = { top: 1.35, gloves: 1.2 };   // there is a lot of nothing around these in their pictures
function style(g, { id: of, picture: begins }, id, x, y, w, h) {
  const k = NEAR[of] ?? 1;
  if (id !== 'none') { picture(g, begins + id, x + w * (1 - k) / 2, y + h * (1 - k) / 2, w * k, h * k); return; }
  g.strokeStyle = LINE; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x + w / 2 - 6, y + h / 2); g.lineTo(x + w / 2 + 6, y + h / 2); g.stroke();
}
const cardsOf = (of, paint, named = true) => listOf(of).map(([id, name]) => { const mine = collection.owns(of, id); return { id, name: named ? name : '', say: name, mine, ...!mine && { tier: tierName(of, id), colour: tierColour(of, id) }, paint: (g, ...box) => paint(g, id, ...box) }; });
const coloured = (g, id, x, y, w, h) => swatch(g, id, { x, y, w, h });
const styles = () => { const p = part(); return !p ? [] : p.style ? cardsOf(p.style, (g, ...how) => style(g, p, ...how)).sort((a, b) => (b.id === 'none') - (a.id === 'none')) : cardsOf(p.colour, coloured); };
const colours = () => { const p = part(); return p?.style && p.colour && shows(settings.now, p.colour) ? cardsOf(p.colour, coloured, false) : []; };

export const elements = {
  'look-tabs': tabs({ name: 'Parts of the character', size: [270, 16], list: () => [{ id: '', name: 'All' }, ...PARTS], now: () => mirror.piece, open: mirror.open }),
  // Every part with what is on it now
  'look-parts': cardGrid({
    name: 'Grid of the parts', size: [270, 200], lock, shape: () => ({ columns: 2, high: 43 }), chosen: () => null, choose: (el, id) => mirror.open(id), head: () => ['Choose a part'],
    cards: () => PARTS.map(p => ({
      id: p.id, name: '', mine: true, paint(g, x, y, w, h) {
        const of = p.style ?? p.colour, id = wornNow(of);
        if (p.style) style(g, p, id, x, y, 46, h); else swatch(g, id, { x: x + 9, y: y + 6, w: 28, h: h - 12 });
        small(g, p.name, x + 52, y + 10, { color: 'rgba(241,239,233,.65)' });
        small(g, listOf(of).find(([one]) => one === id)?.[1] ?? '', x + 52, y + 21, { color: INK, wide: w - 54 });
        if (p.style && p.colour && shows(settings.now, p.colour)) swatch(g, wornNow(p.colour), { x: x + 52, y: y + 28, w: 14, h: 6 });
      }
    }))
  }),
  'look-styles': cardGrid({
    name: 'Grid of styles', size: [270, 155], lock, page: () => mirror.piece, cards: styles, shape: () => part()?.style ? { columns: 5, high: 44 } : { columns: 3, high: 44 },
    chosen: () => wornNow(part().style ?? part().colour), choose: (el, id) => choose(part().style ?? part().colour, id),
    head: (el, card) => headOf(part().style ? 'Style' : 'Colour', styles(), card), near(el, id) { if (part()?.style) closet.want(id ? part().style : '', id); }   // it is ready before the click
  }),
  'look-colours': cardGrid({
    name: 'Grid of colours', size: [270, 48], lock, page: () => mirror.piece, cards: colours, shape: () => ({ columns: 10, high: 15, bare: true }),
    chosen: () => wornNow(part().colour), choose: (el, id) => choose(part().colour, id),
    head: (el, card) => { const p = part(); return !p.style || !p.colour ? [''] : colours().length ? headOf('Colour', colours(), card) : wornNow(p.style) === 'none' ? [''] : ['This one has colours of its own']; }
  }),
  // Over the fighter: the mouse turns him
  'look-turn': {
    name: 'Fighter of the loadout', size: [200, 330], make: {}, props: [],
    at: (el, b, host, p) => ({ p }),
    press(el, b, host, { p }) { el.from = [p[0], mirror.turn]; },
    drag(el, b, host, [x]) { mirror.turn = el.from[1] + (x - el.from[0]) * 0.014; },
    draw(g, b) { small(g, 'Drag to turn', b.x + b.w, b.y + b.h - 6, { align: 1, color: 'rgba(241,239,233,.55)' }); }
  }
};
