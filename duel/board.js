// The scoreboard of a duel over the picture while its key is held: who has how many points, kills and deaths, and how far they are.
//   paintBoard(g, w, h, { title, sides: [{ name, points, own, men: [{ name, me, down, points, kills, deaths, ping }] }], teams, code, full, note })   // ping = text, code = of the room or '', full = nobody else may come by it
import { measure } from 'engine';
import { LIME, PALE, fitText, write } from '../ui/draw.js';

const WIDE = 330, ROW = 17, SOFT = 'rgba(233,239,230,.7)', PLATE = 'rgba(12,15,13,.86)', COLUMNS = [['Points', 118], ['Kills', 82], ['Deaths', 48], ['Ping', 10]];   // names of columns and how far from the right edge they end

export function paintBoard(g, w, h, { title, sides, teams, code = '', full = false, note }) {
  const rows = sides.reduce((n, s) => n + s.men.length, 0), high = 42 + rows * ROW + (teams ? sides.length * 26 : 4) + (note ? 14 : 0), x = (w - WIDE) / 2, right = x + WIDE;
  let y = Math.max(56, (h - high) / 2);
  const put = (text, at, more) => write(g, text, at, y, { shadow: false, font: 'text', ...more });
  g.fillStyle = PLATE; g.fillRect(x, y, WIDE, high);
  y += 14; put(title, x + 10, { font: 'big' });
  if (code) { put(code, right - 10, { font: 'big', align: 1, color: full ? SOFT : LIME }); put(full ? 'Room is full' : 'Code for a friend', right - 16 - measure(code, 'big'), { font: 'small', align: 1, color: SOFT }); }
  y += 18; for (const [name, off] of COLUMNS) put(name, right - off, { align: 1, font: 'small', color: SOFT });
  y += 14;
  for (const { name, points, own, men } of sides) {
    if (teams) {
      g.fillStyle = 'rgba(233,239,230,.1)'; g.fillRect(x, y - 9, WIDE, 18);
      put(name, x + 10, { font: 'big', color: own ? LIME : PALE }); put(points, right - COLUMNS[0][1], { font: 'big', align: 1, color: own ? LIME : PALE });
      y += 20;
    }
    for (const one of men) {
      g.save(); if (one.down) g.globalAlpha *= 0.5;
      put(fitText(one.name, 'text', 170), x + 10, { color: one.me ? LIME : PALE });
      [one.points, one.kills, one.deaths, one.ping].forEach((v, i) => put(v, right - COLUMNS[i][1], { align: 1, color: i === 3 ? SOFT : PALE }));
      g.restore();
      y += ROW;
    }
    y += 6;
  }
  if (note) put(note, x + 10, { font: 'small', color: SOFT });
}
