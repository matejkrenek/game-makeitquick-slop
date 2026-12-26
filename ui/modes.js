// The grid of modes after Play in the main menu. A new mode = an entry here, its picture by tools/ui/modes.mjs and what its action does in range/view.js and game/view.js
import { fill, measure, wrap, write } from './draw.js';

const INK = '#f1efe9', { max, min } = Math;

// note = what one does there, at most two lines, length = how long one game takes, more = a line from the data beside it, loads = key of the data that says it is on its way
export const MODES = [
  { id: 'arena', name: 'Zombies', note: 'A bare Glock against waves without end, each one worse than the last.', length: 'Until you fall', more: '{arena_best}', loads: 'loading' },
  { id: 'free', name: 'Free for all', note: '2 to 5 players, bots or friends. A round goes on until one is left.', length: '3 to 5 min', loads: 'free_loading' },
  { id: 'teams', name: '2 v 2', note: 'You and a teammate against two, until one side is down.', length: '3 to 5 min', loads: 'teams_loading' },
  { id: 'range', name: 'Range', note: 'Paper at 10 metres and nobody who shoots back.', length: 'As long as you like', loads: 'range_loading' },
  { id: 'assembly', name: 'Assembly', note: 'Take a pistol apart with your own hands, put it together and test it.', length: 'About a minute', loads: 'assembly_loading' },
  { id: 'tutorial', name: 'Tutorial', note: 'Every move on its own: vaults, slides, flips, walls, kicks and strikes.', length: 'About 5 min', loads: 'tutorial_loading' }
];
const COLUMNS = 3, WIDE = 173, HIGH = 97, GAP = 10;   // game pixels
export const cellOf = i => ({ x: 50 + i % COLUMNS * (WIDE + GAP), y: 92 + Math.floor(i / COLUMNS) * (HIGH + GAP), w: WIDE, h: HIGH });

// The menu does not wait for pictures: they are asked for once it is there, see game/view.js, and fade in
const pictures = new Map();
export function loadModes() {
  for (const { id } of MODES) {
    if (pictures.has(id)) continue;
    const p = new Image();
    pictures.set(id, null);
    p.src = new URL(`./modes/${id}.webp`, import.meta.url).href;
    p.decode().then(() => pictures.set(id, p), () => pictures.delete(id));
  }
}

function clock(g, x, y) {
  g.strokeStyle = INK; g.lineWidth = 0.7;
  g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.moveTo(x, y - 2); g.lineTo(x, y); g.lineTo(x + 1.5, y + 0.8); g.stroke();
}
export const elements = {
  // One mode, of = its id
  'menu-mode': {
    name: 'Mode', size: [WIDE, HIGH], make: { of: 'arena', action: '' }, props: [], step: () => false,
    draw(g, b, el, { state, memory: m, dt, data }) {
      const mode = MODES.find(o => o.id === el.of), picture = pictures.get(el.of);
      if (!mode) return;
      const k = m.lit = max(0, min(1, (m.lit ?? 0) + (state ? dt * 9 : -dt * 6))), low = b.y + b.h;
      g.fillStyle = `rgba(241,239,233,${0.06 + 0.07 * k})`; g.fillRect(b.x, b.y, b.w, b.h);
      if (picture) {
        m.seen = min(1, (m.seen ?? 0) + dt * 5);
        const s = max(b.w / picture.naturalWidth, b.h / picture.naturalHeight) * (1 + 0.04 * k), w = picture.naturalWidth * s, h = picture.naturalHeight * s;
        g.save();
        g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip();
        g.globalAlpha *= m.seen * (0.78 + 0.22 * k); g.imageSmoothingQuality = 'high';
        g.drawImage(picture, b.x + (b.w - w) / 2, b.y + (b.h - h) / 2, w, h);
        g.restore();
      }
      const shade = g.createLinearGradient(0, b.y + b.h * 0.2, 0, low);
      shade.addColorStop(0, 'rgba(8,8,7,0)'); shade.addColorStop(0.55, 'rgba(8,8,7,.72)'); shade.addColorStop(1, 'rgba(8,8,7,.9)');
      g.fillStyle = shade; g.fillRect(b.x, b.y, b.w, b.h);
      g.fillStyle = INK; g.globalAlpha = 0.25 + 0.75 * k; g.fillRect(b.x, low - 0.6 - 0.9 * k, b.w, 0.6 + 0.9 * k); g.globalAlpha = 1;
      write(g, mode.name, b.x + 7, low - 40, { font: 'menu-on', color: INK });
      g.globalAlpha = 0.8;
      wrap(mode.note, 'menu', b.w - 14).slice(0, 2).forEach((line, i) => write(g, line, b.x + 7, low - 24 + i * 12, { font: 'menu', color: INK }));
      g.globalAlpha = 1;
      const right = b.x + b.w - 7, said = data[mode.loads] ? 'Loading…' : mode.length;
      write(g, said, right, low - 39, { font: 'menu', color: INK, align: 1 });
      if (!data[mode.loads]) clock(g, right - measure(said, 'menu') - 7, low - 39);
      if (mode.more) write(g, fill(mode.more, data), right, b.y + 10, { font: 'menu', color: INK, align: 1 });
    }
  }
};
