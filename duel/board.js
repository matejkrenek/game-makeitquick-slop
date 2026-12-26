// The scoreboard over the picture while its key is held: who has how many points, kills and deaths, and how far they are. The zombie mode has other columns, see arena/view.js.
//   paintBoard(g, w, h, { title, columns, sides: [{ name, points, own, men: [{ name, me, down, points, kills, deaths, ping }] }], teams, code, full, note, wide, at })   // columns = [name, how far from the right edge it ends, what of a man it shows], ping = text, wide = of the plate, code = of the room or '', full = nobody else may come by it, at = [x, y] of its corner when it is not in the middle
import { NEW_HUD } from '../menu/switch.js';
import { avatar } from '../ui/avatars.js';
import { LIME, PALE, fitText, measure, write } from '../ui/draw.js';
import { BONE, GOLD } from '../ui/plates.js';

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

// In the new look: small and black, a picture before every name, ping by its colour. Columns are as wide as they need, their places are not used
const TEAM = { own: '#ffc83d', other: '#5fa8d3' };   // the same as .crew in menu/lobby.css
const LINE = 14, FACE = 11, DIM = 'rgba(230,228,216,.62)', pingOf = text => { const [, n] = /^(\d+) ms$/.exec(text) ?? []; return n === undefined ? null : +n < 60 ? [3, '#8fd36f'] : +n < 120 ? [2, GOLD] : [1, '#ff6a55']; };
function paintNew(g, w, h, { title, columns = COLUMNS, sides, teams, code = '', full = false, note, at = null, wide: asked }) {
  const all = sides.flatMap(s => s.men), high = 37 + all.length * LINE + (teams ? sides.length * 18 - 2 : 0) + (note ? 13 : 3);
  const widths = columns.map(([name, , what]) => Math.max(measure(name, 'small'), ...all.map(m => measure(String(m[what]), 'hud-name') + (what === 'ping' && pingOf(m[what]) ? 9 : 0)), 16) + 11);
  const wide = at ? asked : Math.max(236, 110 + widths.reduce((a, n) => a + n, 0)), x = at?.[0] ?? (w - wide) / 2, right = x + wide;
  let y = at?.[1] ?? Math.max(50, (h - high) / 2), edge = right - 9;
  const put = (text, from, more) => write(g, text, from, y, { shadow: false, font: 'hud-name', color: BONE, ...more });
  const places = columns.map(([name, , what], i) => [name, widths[i], what]).reverse().map(([name, long, what]) => { const end = edge; edge -= long; return [name, end, what]; }), names = edge - x - FACE - 14;
  g.fillStyle = 'rgba(8,8,8,.88)'; g.fillRect(x, y, wide, high);
  y += 11; put(title, x + 9, { font: 'hud-num', raw: true });
  if (code) { put(code, right - 9, { font: 'hud-num', align: 1, color: full ? DIM : LIME, raw: true }); put(full ? 'Room is full' : 'Code for a friend', right - 14 - measure(code, 'hud-num'), { font: 'small', align: 1, color: DIM }); }
  y += 14; for (const [name, end] of places) put(name, end, { align: 1, font: 'small', color: DIM });
  y += 12;
  for (const [i, { name, points, own, men }] of sides.entries()) {
    if (teams) {
      if (i) y += 2;
      // Both teams are equally dark, a dot and a stripe along the whole team say which one it is
      g.fillStyle = 'rgba(230,228,216,.05)'; g.fillRect(x, y - 7, wide, LINE);
      g.fillStyle = own ? TEAM.own : TEAM.other; g.beginPath(); g.arc(x + 11.5, y, 2.5, 0, 7); g.fill();
      put(fitText(name, 'hud-name', edge - x - 23), x + 18, { raw: true }); put(points, places.at(-1)[1], { align: 1, raw: true });
      y += LINE + 1;
    }
    for (const one of men) {
      if (one.me) { g.fillStyle = 'rgba(230,228,216,.12)'; g.fillRect(x, y - LINE / 2, wide, LINE); }
      avatar(g, one.mask, x + 9, y - FACE / 2, FACE, one);
      g.save(); if (one.down) g.globalAlpha *= 0.45;
      put(fitText(one.name, 'hud-name', names), x + 14 + FACE, { raw: true });
      for (const [, end, what] of places) {
        const line = what === 'ping' ? pingOf(one.ping) : null;
        if (!line) { put(one[what], end, { align: 1, color: what === 'ping' ? DIM : BONE }); continue; }
        put(String(parseInt(one.ping)), end - 9, { align: 1, color: line[1], raw: true });
        for (let k = 0; k < 3; k++) { g.fillStyle = k < line[0] ? line[1] : 'rgba(230,228,216,.2)'; g.fillRect(end - 6.4 + k * 2.3, y + 3 - (k + 1) * 2, 1.6, (k + 1) * 2); }
      }
      g.restore();
      y += LINE;
    }
    if (teams) { const long = LINE * (men.length + 1) + 1; g.fillStyle = own ? TEAM.own : TEAM.other; g.fillRect(x, y - 7 - long, 2, long); y += 1; }
  }
  if (note) { y += 0.5; put(note, x + 9, { font: 'small', color: DIM }); }
}
