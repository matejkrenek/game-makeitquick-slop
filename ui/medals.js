// Medals of achievements: a disc in the colour of the rank with a small drawing on it. Drawings are paths in a square of 24, filled or with lines, so they are sharp at any size
import { write } from './draw.js';

export const RANKS = { bronze: ['#f0b58a', '#8a4f2a'], silver: ['#f2f5f4', '#7d878a'], gold: ['#ffe9a0', '#b77a12'], platinum: ['#d3fbff', '#3f8fa8'] };   // light and dark end of the metal
const DARK = '#1b1a17';
// f = filled, l = lines
const ICONS = {
  boot: { f: 'M7 3h7v9l5 3c2 1 2 3 2 4H7z', l: 'M5 21.5h17' },
  boots: { f: 'M3 4h5v7l4 2.5V17H3zM12 8h5v7l4 2.5V21h-9z' },
  hand: { f: 'M7 11V5.5a1.2 1.2 0 0 1 2.4 0V10h.7V3.8a1.2 1.2 0 0 1 2.4 0V10h.7V4.6a1.2 1.2 0 0 1 2.4 0V11h.7V7a1.2 1.2 0 0 1 2.4 0v8c0 4-2.3 6.5-6 6.5-3 0-4.5-1.5-6-4L4 13.5c-.8-1.5 1.2-2.5 2.2-1.3z' },
  fist: { f: 'M5 9.5A1.5 1.5 0 0 1 8 9V7.5a1.5 1.5 0 0 1 3 0 1.5 1.5 0 0 1 3 0V8a1.5 1.5 0 0 1 3 .5 1.5 1.5 0 0 1 2.5 1V15c0 2-1 3-2 4v2H8v-2c-2-1.5-3-3-3-5z' },
  pistol: { f: 'M3 7h18v4.5h-8.5c0 2-1 3-3 3L8.5 20H4l2-8.5H3z' },
  rifle: { f: 'M2 10h4l1-1.5h8V10h7v1.7h-7l-.5 1.3h-2l1 4.5h-2.6L10 13H8l-1 3.5H4.5L5.5 13 2 14.5z' },
  head: { f: 'M12 3a6 6 0 0 1 6 6c0 3-1.5 4.5-2 7H8c-.5-2.5-2-4-2-7a6 6 0 0 1 6-6zM9 17.5h6V21H9z' },
  skull: { f: 'M12 3c5 0 8 3 8 7.5 0 2.5-1.2 4-3 5V20H7v-4.5c-1.8-1-3-2.5-3-5C4 6 7 3 12 3zM8.7 9a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM15.3 9a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8z' },
  spin: { l: 'M19 12a7 7 0 1 1-2.5-5.4M17 2.5v4.5h-4.5' },
  flip: { l: 'M4 17a8 8 0 0 1 16 0M16.5 14l3.5 3.5 2-4.5', f: 'M12 13a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z' },
  belt: { f: 'M2 9h20v4H2z', l: 'M12 13l-4 7M12 13l4 7' },
  drop: { f: 'M12 2.5c3.5 5 6 8 6 11.5a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11.5z' },
  noscope: { l: 'M12 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM12 2v5M12 17v5M2 12h5M17 12h5M4 20L20 4' },
  far: { l: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v5M12 17v5M2 12h5M17 12h5', f: 'M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z' },
  round: { f: 'M12 2c2.5 2 3.5 4.5 3.5 7.5h-7C8.5 6.5 9.5 4 12 2zM8.5 10.7h7V19h-7zM7.7 20h8.6v2H7.7z' },
  jump: { l: 'M12 15V4M7 8.5L12 3.5l5 5M5 20h14' },
  slide: { l: 'M3 19h18M6 15l12-4M13 6.5L18.5 11l-3.5 6' },
  prone: { f: 'M5 11a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8.5 13h13v3h-13z', l: 'M3 19.5h18' },
  star: { f: 'M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.7L12 17.5l-5.9 3.3 1.3-6.7L2.5 9.5l6.6-.8z' },
  clock: { l: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 7.5V12l3.5 2.5' },
  heart: { f: 'M12 20.5C6 16 3 13 3 9a4.5 4.5 0 0 1 9-1.5A4.5 4.5 0 0 1 21 9c0 4-3 7-9 11.5z' },
  cup: { f: 'M7 3h10v6c0 3.5-2 5.5-5 5.5S7 12.5 7 9zM11 14h2v4h-2zM8 18h8v2.5H8z', l: 'M7 5H4c0 3.5 1 5 3.5 5.5M17 5h3c0 3.5-1 5-3.5 5.5' },
  shield: { f: 'M12 2.5l8 3v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10v-6z' },
  up: { l: 'M3 18l6-7 4 3.5L21 5M15.5 4.5H21V10' },
  wave: { l: 'M2 9c3-4 5-4 7 0s4 4 6 0 4-3 7 0M2 16c3-4 5-4 7 0s4 4 6 0 4-3 7 0' },
  crate: { l: 'M4 7h16v13H4zM4 11.5h16M4 7l2-3.5h12L20 7', f: 'M10.5 10h3v4h-3z' },
  wrench: { l: 'M5 19.5l8-8', f: 'M20.5 7.5a5 5 0 0 1-7 5.5l-2.5-2.5a5 5 0 0 1 5.5-7L14 6l.8 3.2L18 10z' },
  grave: { f: 'M6 20V10a6 6 0 0 1 12 0v10zM11 8v2H9v2h2v4h2v-4h2v-2h-2V8z', l: 'M3 21h18' },
  bone: { f: 'M7.5 14.8L14.8 7.5a2.6 2.6 0 1 1 4.2-1.5 2.6 2.6 0 1 1-1.5 4.2L10.2 17.5a2.6 2.6 0 1 1-4.2 1.5 2.6 2.6 0 1 1 1.5-4.2z' },
  skewer: { l: 'M2 12h19M17.5 8.5L21 12l-3.5 3.5', f: 'M7 7.5a2.5 4.5 0 1 0 0 9 2.5 4.5 0 0 0 0-9zM13 7.5a2.5 4.5 0 1 0 0 9 2.5 4.5 0 0 0 0-9z' },
  window: { l: 'M5 3.5h14v17H5zM12 3.5v17M5 12h14' },
  burst: { f: 'M12 1.5l2.3 5.7 5.4-2.9-2.9 5.4L22.5 12l-5.7 2.3 2.9 5.4-5.4-2.9L12 22.5l-2.3-5.7-5.4 2.9 2.9-5.4L1.5 12l5.7-2.3-2.9-5.4 5.4 2.9z' },
  crash: { l: 'M12 3v11M7 9.5l5 5 5-5M4 20l3-2 3 2 2-2 2 2 3-2 3 2' }
};
const SAID = { two: '2', three: '3', x2: '×2', x3: '×3', x5: '×5', x10: '×10' };   // those that are only a text
export const hasIcon = icon => Object.hasOwn(ICONS, icon) || Object.hasOwn(SAID, icon);

const made = new Map();
const path = d => made.get(d) ?? made.set(d, new Path2D(d)).get(d);
// x, y = its middle, r = how large. won = false: only its outline, the player does not have it yet
export function medal(g, { icon, rank }, x, y, r, won = true) {
  const [light, dark] = RANKS[rank];
  g.save(); g.translate(x, y);
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2);
  if (won) {
    const f = g.createLinearGradient(-r, -r, r, r);
    f.addColorStop(0, light); f.addColorStop(1, dark);
    g.fillStyle = f; g.fill();
    g.lineWidth = r * 0.07; g.strokeStyle = 'rgba(27,26,23,.45)'; g.beginPath(); g.arc(0, 0, r * 0.86, 0, Math.PI * 2); g.stroke();
  } else { g.fillStyle = 'rgba(8,8,7,.35)'; g.fill(); g.lineWidth = r * 0.07; g.strokeStyle = light; g.globalAlpha *= 0.55; g.stroke(); }
  const ink = won ? DARK : light, said = SAID[icon];
  if (said) { const k = r / 15 * (said.length > 2 ? 0.82 : 1); g.scale(k, k); write(g, said, 0, 0.6, { font: 'menu-on', color: ink, align: 0.5, shadow: false }); }
  else {
    const { f, l } = ICONS[icon], k = r / 19;
    g.scale(k, k); g.translate(-12, -12);
    if (f) { g.fillStyle = ink; g.fill(path(f), 'evenodd'); }
    if (l) { g.strokeStyle = ink; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.stroke(path(l)); }
  }
  g.restore();
}
