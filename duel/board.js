// The scoreboard over the picture while its key is held: who has how many points, kills and deaths, and how far they are. The zombie mode has other columns, see arena/view.js.
//   paintBoard(g, w, h, { title, columns, sides: [{ name, points, own, men: [{ name, me, down, points, kills, deaths, ping }] }], teams, code, full, note, wide, at })   // columns = [name, how far from the right edge it ends, what of a man it shows], ping = text, wide = of the plate, code = of the room or '', full = nobody else may come by it, at = [x, y] of its corner when it is not in the middle
import { LIME, PALE, fitText, measure, write } from '../ui/draw.js';

const ROW = 17, SOFT = 'rgba(233,239,230,.7)', PLATE = 'rgba(12,15,13,.86)', COLUMNS = [['Points', 118, 'points'], ['Kills', 82, 'kills'], ['Deaths', 48, 'deaths'], ['Ping', 10, 'ping']];

export function paintBoard(g, w, h, { title, columns = COLUMNS, sides, teams, code = '', full = false, note, wide = 330, at = null }) {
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
