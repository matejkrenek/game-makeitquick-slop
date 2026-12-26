// The scoreboard over the picture while its key is held: who has how many points, kills and deaths, and how far they are. The zombie mode has other columns, see arena/view.js.
//   paintBoard(g, w, h, { title, columns, sides: [{ name, points, own, men: [{ name, me, down, points, kills, deaths, ping }] }], teams, code, full, note, wide, at })   // columns = [name, how far from the right edge it ends, what of a man it shows], ping = text, wide = of the plate, code = of the room or '', full = nobody else may come by it, at = [x, y] of its corner when it is not in the middle
import { NEW_HUD } from '../menu/switch.js';
import { LIME, PALE, fitText, measure, write } from '../ui/draw.js';
import { BONE, GOLD, HOT, badge, badgeWide, head, slab } from '../ui/plates.js';

const ROW = 17, SOFT = 'rgba(233,239,230,.7)', PLATE = 'rgba(12,15,13,.86)', COLUMNS = [['Points', 118, 'points'], ['Kills', 82, 'kills'], ['Deaths', 48, 'deaths'], ['Ping', 10, 'ping']];

export const paintBoard = NEW_HUD ? paintNew : paintDark;

function paintDark(g, w, h, { title, columns = COLUMNS, sides, teams, code = '', full = false, note, wide = 330, at = null }) {
  const rows = sides.reduce((n, s) => n + s.men.length, 0), high = 42 + rows * ROW + (teams ? sides.length * 26 : 4) + (note ? 14 : 0), x = at?.[0] ?? (w - wide) / 2, right = x + wide, names = wide - 20 - Math.max(...columns.map(c => c[1])) - 32;
  let y = at?.[1] ?? Math.max(56, (h - high) / 2);
  const put = (text, from, more) => write(g, text, from, y, { shadow: false, font: 'text', ...more });
  g.fillStyle = PLATE; g.fillRect(x, y, wide, high);
  y += 14; put(title, x + 10, { font: 'big' });
  if (code) { put(code, right - 10, { font: 'big', align: 1, color: full ? SOFT : LIME }); put(full ? 'Room is full' : 'Code for a friend', right - 16 - measure(code, 'big'), { font: 'small', align: 1, color: SOFT }); }
  y += 18; for (const [name, off] of columns) put(name, right - off, { align: 1, font: 'small', color: SOFT });
  y += 14;
  for (const { name, points, own, men } of sides) {
    if (teams) {
      g.fillStyle = 'rgba(233,239,230,.1)'; g.fillRect(x, y - 9, wide, 18);
      put(name, x + 10, { font: 'big', color: own ? LIME : PALE, raw: true }); put(points, right - columns[0][1], { font: 'big', align: 1, color: own ? LIME : PALE });
      y += 20;
    }
    for (const one of men) {
      g.save(); if (one.down) g.globalAlpha *= 0.5;
      put(fitText(one.name, 'text', names), x + 10, { color: one.me ? LIME : PALE, raw: true });
      for (const [, off, what] of columns) put(one[what], right - off, { align: 1, color: what === 'ping' ? SOFT : PALE });
      g.restore();
      y += ROW;
    }
    y += 6;
  }
  if (note) put(note, x + 10, { font: 'small', color: SOFT });
}

// In the new look: a dark slab, the player on a lighter row with a red edge. Columns are as wide as they need, their places are not used
function paintNew(g, w, h, { title, columns = COLUMNS, sides, teams, code = '', full = false, note, wide = 330, at = null }) {
  const all = sides.flatMap(s => s.men), rows = all.length, high = 45 + rows * ROW + (teams ? sides.length * 22 + (sides.length - 1) * 5 : 0) + (note ? 15 : 4), x = at?.[0] ?? (w - wide) / 2, right = x + wide, dim = 'rgba(230,228,216,.68)';
  let y = at?.[1] ?? Math.max(56, (h - high) / 2), edge = right - 11;
  const put = (text, from, more) => write(g, text, from, y, { shadow: false, font: 'text', color: BONE, ...more });
  const places = [...columns].reverse().map(([name, , what]) => { const end = edge; edge -= Math.max(measure(name, 'small'), ...all.map(m => measure(String(m[what]), 'name')), 26) + 14; return [name, end, what]; });
  slab(g, x, y, wide, high, { color: 'rgba(16,20,14,.9)' });
  y += 15; head(g, title, x + 11, y, { size: 0.62, raw: true });
  if (code) { const long = badgeWide(code); badge(g, code, right - 11, y, { align: 1, ink: full ? dim : GOLD, raw: true }); put(full ? 'Room is full' : 'Code for a friend', right - 17 - long, { font: 'small', align: 1, color: dim }); }
  y += 17; for (const [name, end] of places) put(name, end, { align: 1, font: 'small', color: dim });
  y += 15;
  for (const [i, { name, points, own, men }] of sides.entries()) {
    if (teams) {
      if (i) y += 5;
      g.fillStyle = own ? '#a93626' : 'rgba(230,228,216,.2)'; g.fillRect(x, y - 9, wide, 18);
      put(fitText(name, 'name', edge - x - 10), x + 11, { font: 'name', color: BONE, raw: true }); put(points, places.at(-1)[1], { font: 'name', align: 1, color: BONE, raw: true });
      y += 22 - (22 - ROW) / 2;
    }
    for (const one of men) {
      const color = BONE;
      if (one.me) { g.fillStyle = 'rgba(230,228,216,.14)'; g.fillRect(x + 4, y - 7.5, wide - 8, 15); g.fillStyle = HOT; g.fillRect(x + 4, y - 7.5, 2, 15); }
      g.save(); if (one.down) g.globalAlpha *= 0.5;
      put(fitText(one.name, 'name', edge - x - 10), x + 11, { font: 'name', color, raw: true });
      if (one.down) { g.fillStyle = BONE; g.fillRect(x + 9, y - 0.4, Math.min(measure(one.name, 'name'), edge - x - 10) + 4, 1); }
      for (const [, end, what] of places) put(one[what], end, { font: what === 'ping' ? 'small' : 'name', align: 1, color: what === 'ping' && !one.me ? dim : color });
      g.restore();
      y += ROW;
    }
    if (teams) y += (22 - ROW) / 2;
  }
  if (note) { y += 2; put(note, x + 11, { font: 'small', color: dim }); }
}
