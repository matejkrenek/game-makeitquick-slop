// What is on the right after a duel: how it went, and its replays as pictures.
// data.films = [{ title, note, picture: canvas or null, save: 'Download', '' = this page cannot, busy, done: 0 to 1 }], the first one is the whole match. A click plays it (do:film-<i>), the arrow in its corner saves it (do:keep-<i>)
import { measure } from 'engine';
import { LIME, fitText, write } from './draw.js';

const INK = '#f1efe9', DIM = 'rgba(241,239,233,.62)', LINE = 'rgba(241,239,233,.22)', PLATE = 'rgba(9,9,8,.62)', GAP = 8, SAVE = 15, { ceil, max, min } = Math;   // game pixels: between two pictures, the arrow

// All of them fit without scrolling: the more there are, the smaller they get
export function gridOf(b, n) {
  let best = null;
  for (let columns = 3; columns <= 8; columns++) {
    const w = min((b.w - GAP * (columns - 1)) / columns, (b.h - GAP * (ceil(n / columns) - 1)) / ceil(n / columns) * 16 / 9);
    if (!best || w > best.w + 0.01) best = { columns, w };
  }
  const { columns, w } = best, h = w * 9 / 16;
  return { columns, box: i => ({ x: b.x + (i % columns) * (w + GAP), y: b.y + Math.floor(i / columns) * (h + GAP), w, h }) };
}
const within = (b, p) => p[0] >= b.x && p[0] < b.x + b.w && p[1] >= b.y && p[1] < b.y + b.h, corner = b => ({ x: b.x + b.w - SAVE, y: b.y, w: SAVE, h: SAVE });
function under(b, films, p) {
  const { box } = gridOf(b, films.length), i = films.findIndex((_, i) => within(box(i), p));
  return i < 0 ? null : { i, save: !!films[i].save && within(corner(box(i)), p) };
}

export const elements = {
  'menu-films': {
    name: 'Replays', size: [390, 280], make: {}, props: [],
    at(el, b, host, p) { const to = under(b, host.data.films ?? [], p); if (!to) return null; el.now = to.i; return { key: `${to.i}${to.save}`, ...to }; },
    press(el, b, host, { i, save }) { host.onUse({ ...el, action: `do:${save ? 'keep' : 'film'}-${i}` }); },
    // Arrows go over the pictures, from the first column back to the list
    step(el, host, dx, dy) {
      const n = host.data.films?.length ?? 0, { columns } = gridOf({ x: 0, y: 0, w: el.w, h: el.h }, n), now = min(el.now ?? 0, n - 1), to = now + dx + dy * columns;
      if (dx < 0 && now % columns === 0) return false;
      if (to >= 0 && to < n && (!dx || Math.floor(to / columns) === Math.floor(now / columns))) el.now = to;
      el.action = `do:film-${el.now ?? 0}`;   // Enter
      return true;
    },
    draw(g, b, el, { state, memory, dt, data, pointer }) {
      const films = data.films ?? [], { box } = gridOf(b, films.length), over = pointer && under(b, films, pointer);
      el.action = `do:film-${min(el.now ?? 0, max(0, films.length - 1))}`;
      films.forEach((film, i) => {
        const at = box(i), { x, y, w, h } = at, lit = over ? over.i === i : !!state && (el.now ?? 0) === i, m = memory[i] ??= { k: 0, seen: 0 };
        m.k = max(0, min(1, m.k + (lit ? dt * 9 : -dt * 6)));
        g.save();
        g.fillStyle = '#161613'; g.fillRect(x, y, w, h);
        if (film.picture) { m.seen = min(1, m.seen + dt * 5); g.globalAlpha = m.seen * (0.86 + 0.14 * m.k); g.imageSmoothingQuality = 'high'; g.drawImage(film.picture, x, y, w, h); g.globalAlpha = 1; }
        const shade = g.createLinearGradient(0, y + h * 0.35, 0, y + h);
        shade.addColorStop(0, 'rgba(8,8,7,0)'); shade.addColorStop(1, 'rgba(8,8,7,.88)');
        g.fillStyle = shade; g.fillRect(x, y + h * 0.35, w, h * 0.65);
        write(g, film.title, x + 5, y + h - (h > 50 ? 16 : 8), { font: 'menu', color: INK });
        if (h > 50) write(g, fitText(film.note, 'menu-small', w - 10), x + 5, y + h - 6.5, { font: 'menu-small', color: DIM });
        if (m.k && !(over?.i === i && over.save)) {   // what a click does
          const u = x + w / 2, v = y + h * 0.4, wide = h > 50 ? 27 : 0;
          g.globalAlpha = m.k; g.fillStyle = PLATE; g.fillRect(u - 11 - wide / 2, v - 9, 22 + wide, 18);
          g.fillStyle = INK; g.beginPath(); g.moveTo(u - 3.5 - wide / 2, v - 5); g.lineTo(u + 4.5 - wide / 2, v); g.lineTo(u - 3.5 - wide / 2, v + 5); g.fill();
          if (wide) write(g, 'Watch', u - 5, v, { font: 'menu', color: INK, shadow: false });
          g.globalAlpha = 1;
        }
        if (film.busy) {
          g.fillStyle = PLATE; g.fillRect(x, y + h - 2.5, w, 2.5);
          g.fillStyle = LIME; g.fillRect(x, y + h - 2.5, w * film.done, 2.5);
        }
        if (film.save) {
          const c = corner(at), hot = film.busy || over?.i === i && over.save, u = c.x + SAVE / 2, v = c.y + SAVE / 2;
          if (hot) { g.fillStyle = PLATE; const text = !film.busy ? film.save : film.done ? `${Math.floor(film.done * 100)} %` : 'Waiting', wide = min(w - SAVE, 7 + measure(text, 'menu-small')); g.fillRect(c.x - wide, c.y, wide, SAVE); write(g, text, c.x - 3, v, { font: 'menu-small', color: INK, align: 1, shadow: false }); }
          g.fillStyle = PLATE; g.fillRect(c.x, c.y, SAVE, SAVE);
          g.strokeStyle = hot ? LIME : INK; g.lineWidth = 1; g.beginPath(); g.moveTo(u, v - 4); g.lineTo(u, v + 1.5); g.moveTo(u - 2.5, v - 1); g.lineTo(u, v + 1.5); g.lineTo(u + 2.5, v - 1); g.moveTo(u - 3.5, v + 4); g.lineTo(u + 3.5, v + 4); g.stroke();
        }
        if (m.k) { g.globalAlpha = m.k; g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1); }
        g.restore();
      });
    }
  },
  // The score large, the rest in two rows of three, where it was under them
  'menu-stats': {
    name: 'How the match went', size: [236, 214], make: {}, props: [],
    draw(g, b, el, { data }) {
      const { score, rival = '' } = data, mid = b.x + b.w / 2, third = b.w / 3;
      if (!score) return;
      const [me, foe] = score, won = me > foe;
      g.fillStyle = PLATE; g.fillRect(b.x, b.y, b.w, b.h);
      for (const [name, points, wins, x, align] of [['You', me, won, mid - 14, 1], [rival, foe, !won, mid + 14, 0]]) {
        write(g, name, x, b.y + 18, { font: 'menu', color: DIM, align, shadow: false });
        write(g, String(points), x, b.y + 40, { font: 'menu-name', color: wins ? LIME : INK, align, shadow: false });
      }
      write(g, ':', mid, b.y + 39, { font: 'menu-title', color: DIM, align: 0.5, shadow: false });
      const rule = y => { g.fillStyle = LINE; g.fillRect(b.x + 14, y, b.w - 28, 0.6); };
      rule(b.y + 66);
      [['Kills', data.kills], ['Best combo', data.combo], ['Headshots', data.heads], ['Shots', data.shots], ['Hits', data.accuracy], ['Brass', `+${data.earned}`]].forEach(([name, value], i) => {
        const x = b.x + (i % 3 + 0.5) * third, y = b.y + (i < 3 ? 88 : 138);
        write(g, String(value), x, y, { font: 'menu-play', color: INK, align: 0.5, shadow: false });
        write(g, name, x, y + 18, { font: 'menu', color: DIM, align: 0.5, shadow: false });
      });
      rule(b.y + 178);
      write(g, [data.place, data.against].filter(Boolean).join('   ·   '), mid, b.y + 196, { font: 'menu', color: DIM, align: 0.5, shadow: false });
    }
  }
};
