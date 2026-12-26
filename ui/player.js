// The player of music in the main menu and in every pause: picture, title and author of the song, back, play, next, whether songs change by themselves, loudness and own songs from the disk. What it does is in game/music.js
import { tr } from '../lang/index.js';
import { fitText, write } from './draw.js';
import { coverOf } from './cover.js';
import { music } from '../game/music.js';
import { settings } from './settings.js';

const INK = '#f1efe9', { max, min } = Math;
export const WIDE = 336, HIGH = 46;
// Places from the left top corner: [x, y, width, height]
const SPOTS = { page: [50, 32, 102, 13], back: [156, 10, 22, 26], play: [179, 8, 28, 30], next: [208, 10, 22, 26], shuffle: [230, 10, 20, 26], loud: [250, 10, 44, 26], add: [298, 10, 38, 26] };
const TRACK = [262, 292];   // of the loudness
const spotAt = (b, p) => { const x = p[0] - b.x, y = p[1] - b.y; return Object.keys(SPOTS).find(k => { const [l, t, w, h] = SPOTS[k]; return x >= l && x < l + w && y >= t && y < t + h; }); };
const loudAt = (b, p) => settings.set('music', max(0, min(1, (p[0] - b.x - TRACK[0]) / (TRACK[1] - TRACK[0]))));

// What the buttons do, the player of the menu (menu/song.js) has the same ones. One field for good, a new one could be thrown away while its window is open
let field = null;
function pick() {
  if (!field) {
    field = document.body.appendChild(document.createElement('input'));
    field.type = 'file'; field.multiple = true; field.accept = 'audio/*,.mp3,.m4a,.ogg,.wav,.flac'; field.hidden = true;
    field.onchange = () => { if (field.files.length) music.add([...field.files]); field.value = ''; };
  }
  field.click();
}
export const DOES = { page: () => { const { song } = music; if (song.own) music.remove(); else if (song.page) open(song.page, '_blank', 'noopener'); }, back: () => music.back(), play: () => music.toggle(), next: () => music.next(), shuffle: () => { music.shuffle = !music.shuffle; }, add: pick };
// Files dropped anywhere on the page
const files = e => [...e.dataTransfer?.types ?? []].includes('Files');
globalThis.document?.addEventListener('dragover', e => { if (files(e)) e.preventDefault(); });
globalThis.document?.addEventListener('drop', e => { if (files(e)) { e.preventDefault(); music.add(e.dataTransfer.files); } });

const triangle = (g, x, y, way, s) => { g.beginPath(); g.moveTo(x - way * s * 0.5, y - s * 0.62); g.lineTo(x + way * s * 0.6, y); g.lineTo(x - way * s * 0.5, y + s * 0.62); g.closePath(); g.fill(); };
const ICONS = {
  back(g, x, y) { triangle(g, x + 0.5, y, -1, 8); g.fillRect(x - 6.2, y - 4.8, 1.6, 9.6); },
  next(g, x, y) { triangle(g, x - 0.5, y, 1, 8); g.fillRect(x + 4.6, y - 4.8, 1.6, 9.6); },
  play(g, x, y) { if (music.playing) { g.fillRect(x - 4.4, y - 6, 3.2, 12); g.fillRect(x + 1.2, y - 6, 3.2, 12); } else triangle(g, x + 0.6, y, 1, 11); },
  // Two arrows that cross, a dot under them = it is on
  shuffle(g, x, y) {
    if (!music.shuffle) g.globalAlpha *= 0.5;
    g.lineWidth = 1;
    for (const k of [-1, 1]) {
      g.beginPath(); g.moveTo(x - 6, y - 3 * k); g.lineTo(x - 3.6, y - 3 * k); g.lineTo(x + 1.2, y + 3 * k); g.lineTo(x + 3.4, y + 3 * k); g.stroke();
      triangle(g, x + 4.6, y + 3 * k, 1, 3.4);
    }
    if (music.shuffle) g.fillRect(x - 1, y + 8, 2, 2);
  }
};
function speaker(g, x, y, k) {
  g.beginPath(); g.moveTo(x - 4, y - 1.6); g.lineTo(x - 2, y - 1.6); g.lineTo(x + 0.6, y - 4); g.lineTo(x + 0.6, y + 4); g.lineTo(x - 2, y + 1.6); g.lineTo(x - 4, y + 1.6); g.closePath(); g.fill();
  g.lineWidth = 0.8;
  g.beginPath();
  if (k) g.arc(x + 0.8, y, 2.8, -0.8, 0.8); else { g.moveTo(x + 2.2, y - 1.6); g.lineTo(x + 5, y + 1.6); g.moveTo(x + 5, y - 1.6); g.lineTo(x + 2.2, y + 1.6); }
  g.stroke();
}
export const elements = {
  // Left and right change the song, Enter stops and starts it
  'menu-music': {
    name: 'Music', size: [WIDE, HIGH], make: { action: 'do:music' }, props: [],
    at: (el, b, host, p) => { const key = spotAt(b, p); return key ? { key, p } : null; },
    press(el, b, host, { key, p }) { if (key === 'loud') loudAt(b, p); el.held = key; },
    drag(el, b, host, p) { if (el.held === 'loud') loudAt(b, p); },
    // Only here a finger counts as a click for the browser, which windows for files need
    release(el, b, host, p) { const { held } = el; el.held = ''; if (p && held !== 'loud' && spotAt(b, p) === held) DOES[held](); },
    step(el, host, dx) { if (!dx) return false; if (dx > 0) music.next(); else music.back(); return true; },
    draw(g, b, el, { state, memory: m, dt, pointer }) {
      const { song, note, done } = music, over = pointer && spotAt(b, pointer), k = m.lit = max(0, min(1, (m.lit ?? 0) + (state || over ? dt * 9 : -dt * 6)));
      g.fillStyle = `rgba(12,12,11,${0.5 + 0.12 * k})`; g.fillRect(b.x, b.y, b.w, b.h);
      if (m.song !== song.id) { m.song = song.id; m.fresh = 0; }
      m.fresh = min(1, m.fresh + dt * 4);
      const p = coverOf(song), w = p.naturalWidth || p.width, h = p.naturalHeight || p.height, cut = min(w, h);
      g.imageSmoothingQuality = 'high';
      g.drawImage(p, (w - cut) / 2, (h - cut) / 2, cut, cut, b.x, b.y, 45, 45);
      g.fillStyle = 'rgba(241,239,233,.18)'; g.fillRect(b.x, b.y + b.h - 1, b.w, 1);
      g.fillStyle = INK; g.fillRect(b.x, b.y + b.h - 1, b.w * done, 1);
      const line = (text, y, font, alpha) => { g.globalAlpha = alpha * m.fresh; write(g, fitText(text, font, 100), b.x + 52, b.y + y, { font, color: INK, raw: true }); };
      line(song.title, 11, 'menu-on', 1);
      line(song.by || tr('Unknown author'), 24.5, 'menu', 0.75);
      line(tr(note) || (song.own ? tr('Remove') : tr(song.about) ?? tr('{0}, song page', song.licence)), 37.5, 'menu-small', note ? 0.9 : over === 'page' && !song.about ? 1 : 0.5);
      g.fillStyle = g.strokeStyle = INK;
      const lit = key => { g.globalAlpha = over === key ? 1 : 0.7; }, middle = key => { const [x, y, w, h] = SPOTS[key]; return [b.x + x + w / 2, b.y + y + h / 2]; };
      for (const key of Object.keys(ICONS)) { lit(key); ICONS[key](g, ...middle(key)); }
      const loud = settings.now.music, y = b.y + 23, from = b.x + TRACK[0], long = TRACK[1] - TRACK[0];
      lit('loud'); speaker(g, b.x + 254, y, loud);
      g.globalAlpha *= 0.4; g.fillRect(from, y - 0.6, long, 1.2);
      lit('loud'); g.fillRect(from, y - 0.6, long * loud, 1.2); g.fillRect(from + long * loud - 1, y - 3.5, 2, 7);
      lit('add'); write(g, '+ Song', middle('add')[0], y, { font: 'menu', color: INK, align: 0.5 });
      g.globalAlpha = 1;
    }
  }
};
