// What is written over a film in the look of the HUD: a replay of a round, the end of a match, the last moments with zombies. It lies on the black stripes of the film, so nothing here has a plate. Measures are game pixels, y = a middle
//   fighter(g, { name, mask, hp, whole, lost }, x, y, w, { right })   somebody's life, right = the picture is at its right end. Without its number when there is little room
//   credit(g, { name, mask, what, more }, x, y)   whose moment it is, what they did and what it brought
//   result(g, [{ name, masks, points, first: whether they won }, ...], x, y)   how a match ended, x = the middle
//   skip(g, w, y, text, key)   key = '' when it was pressed already
//   passed(g, w, y, share)   how much of the film is gone
import { avatar } from './avatars.js';
import { LIME, capWidth, fitText, keycap, measure, write } from './draw.js';
import { pieces } from './play.js';
import { BONE, HOT, SOFT } from './plates.js';

const { ceil, max, min } = Math, WHITE = '#fbfaf5', RIM = 14;
const put = (g, text, x, y, more) => write(g, text, x, y, { font: 'hud-name', color: BONE, shadow: false, raw: true, ...more });

export function fighter(g, { name, mask, hp, whole, lost = hp }, x, y, w, { right = false } = {}) {
  const size = w < 60 ? 13 : 18, from = right ? x : x + size + 4, inside = w - size - 4, now = max(0, hp / whole), low = now <= 0.3, number = hp > 0 && w >= 60 ? String(ceil(hp)) : '', wide = number ? measure(number, 'hud-name') + 4 : 0;
  avatar(g, mask, right ? x + w - size : x, y - size / 2, size, { down: hp <= 0 });
  g.save(); if (hp <= 0) g.globalAlpha *= 0.5;
  put(g, fitText(name, 'hud-name', inside - wide), right ? from + inside : from, y - 3.5, { align: right ? 1 : 0 });
  if (number) put(g, number, right ? from : from + inside, y - 3.5, { align: right ? 0 : 1, color: low ? HOT : WHITE });
  pieces(g, from, y + 4, inside, 2.6, now, max(now, lost / whole), low ? HOT : WHITE);
  g.restore();
}
export function credit(g, { name, mask, what = '', more = '' }, x, y) {
  avatar(g, mask, x, y - 11, 22);
  put(g, name, x + 27, what ? y - 5 : y);
  if (what) put(g, what, x + 27, y + 6, { font: 'text', color: SOFT });
  if (more) put(g, more, x + 27 + max(measure(name, 'hud-name'), what ? measure(what, 'text') : 0) + 9, y, { font: 'hud-num', color: LIME });
}
export function result(g, sides, x, y) {
  const two = sides.length === 2, size = 14, names = sides.map(s => fitText(s.name, 'hud-name', two ? 90 : 46)), wides = sides.map((s, i) => s.masks.length * (size + 2) + 3 + measure(names[i], 'hud-name') + 6 + measure(String(s.points), 'hud-num'));
  const one = ({ masks, points, first }, name, from, wide, back) => {   // back = the points are at its left end
    const at = (a, b) => back ? from + wide - a - b : from + a, long = measure(name, 'hud-name'), pics = masks.length * (size + 2), number = measure(String(points), 'hud-num');
    masks.forEach((mask, i) => avatar(g, mask, at(i * (size + 2), size), y - size / 2, size));
    put(g, name, at(pics + 3, long), y, { color: first ? WHITE : SOFT });
    put(g, points, at(pics + 9 + long, number), y, { font: 'hud-num', color: first ? LIME : SOFT });
  };
  if (two) { one(sides[0], names[0], x - 9 - wides[0], wides[0], false); put(g, ':', x, y - 0.5, { font: 'hud-num', align: 0.5, color: SOFT }); one(sides[1], names[1], x + 9, wides[1], true); return; }
  let from = x - (wides.reduce((a, b) => a + b, 0) + 13 * (sides.length - 1)) / 2;
  sides.forEach((s, i) => { one(s, names[i], from, wides[i], false); from += wides[i] + 13; });
}
export function skip(g, w, y, text, key) {
  g.save(); g.globalAlpha *= 0.8;
  write(g, text, w - RIM, y, { font: 'text', align: 1, shadow: false });
  if (key) keycap(g, key, w - RIM - 5 - measure(text, 'text') - capWidth(key), y);
  g.restore();
}
export function passed(g, w, y, share) {
  g.fillStyle = 'rgba(251,250,245,.14)'; g.fillRect(0, y - 0.6, w, 1.2);
  g.fillStyle = WHITE; g.fillRect(0, y - 0.6, w * max(0, min(1, share)), 1.2);
}
