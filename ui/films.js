// What is on the right after a duel: how it went, and its replays as pictures.
// data.films = [{ title, note, picture: canvas or null, save: 'Download', '' = this page cannot, busy, done: 0 to 1 }], the first one is the whole match. A click plays it (do:film-<i>), the arrow in its corner saves it (do:keep-<i>)
import { tr } from '../lang/index.js';
import { LIME, fitText, measure, write } from './draw.js';
import { gridOf } from './grid.js';

const INK = '#f1efe9', DIM = 'rgba(241,239,233,.62)', LINE = 'rgba(241,239,233,.22)', PLATE = 'rgba(9,9,8,.62)', SAVE = 15, { max, min } = Math;   // game pixels, the arrow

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
        if (h > 50) write(g, fitText(tr(film.note), 'menu-small', w - 10), x + 5, y + h - 6.5, { font: 'menu-small', color: DIM });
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
      const { score, names = [] } = data, mid = b.x + b.w / 2, third = b.w / 3;
      if (!score) return;
      const most = Math.max(...score), two = score.length < 3;
      g.fillStyle = PLATE; g.fillRect(b.x, b.y, b.w, b.h);
      const list = score.length > 3, low = list ? 14 : 0;   // more than three are under each other, who has the most first
      if (list) score.map((points, i) => ({ points, name: names[i] ?? '', me: !i })).sort((a, b) => b.points - a.points).forEach(({ points, name, me }, i) => {
        const y = b.y + 14 + i * 14.5;
        write(g, fitText(name, 'menu', b.w - 80), b.x + 14, y, { font: 'menu', color: me ? INK : DIM, shadow: false, raw: true });
        write(g, String(points), b.x + b.w - 14, y, { font: 'menu', color: points === most ? LIME : INK, align: 1, shadow: false });
      }); else for (const [i, points] of score.entries()) {
        const name = fitText(names[i] ?? '', 'menu', third * (two ? 1.3 : 1) - 8), wins = points === most, x = two ? mid + (i ? 14 : -14) : b.x + (i + 0.5) * third, align = two ? 1 - i : 0.5;
        write(g, name, x, b.y + 18, { font: 'menu', color: DIM, align, shadow: false, raw: true });
        write(g, String(points), x, b.y + 40, { font: two ? 'menu-name' : 'menu-title', color: wins ? LIME : INK, align, shadow: false });
      }
      if (two) write(g, ':', mid, b.y + 39, { font: 'menu-title', color: DIM, align: 0.5, shadow: false });
      const rule = y => { g.fillStyle = LINE; g.fillRect(b.x + 14, y, b.w - 28, 0.6); };
      rule(b.y + 66 + low);
      [['Kills', data.kills], ['Best combo', data.combo], ['Headshots', data.heads], ['Shots', data.shots], ['Hits', data.accuracy], ['Brass', `+${data.earned}`]].forEach(([name, value], i) => {
        const x = b.x + (i % 3 + 0.5) * third, y = b.y + (i < 3 ? 88 + low : 138 + low * 0.5);
        write(g, String(value), x, y, { font: !two && !list && !i ? 'menu-on' : 'menu-play', color: INK, align: 0.5, shadow: false });
        write(g, name, x, y + 18, { font: 'menu', color: DIM, align: 0.5, shadow: false });
      });
      rule(b.y + 178);
      write(g, [data.place, data.against].filter(Boolean).map(t => tr(t)).join('   ·   '), mid, b.y + 196, { font: 'menu', color: DIM, align: 0.5, shadow: false });
    }
  }
};
