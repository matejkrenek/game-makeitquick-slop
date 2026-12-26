// Pictures of songs. Own songs bring theirs in the file, those of the game itself have its logo, the others and those without one get one drawn from their name, always the same
const SIZE = 192, TAU = Math.PI * 2;
const COLOURS = [['#ff4f8b', '#ffd23d', '#2a1140'], ['#4dd8ff', '#ff5ad1', '#10163f'], ['#c9ff5e', '#12805c', '#0b1f1a'], ['#ff7a3d', '#ffe3b0', '#4a0f1e'], ['#b58cff', '#ff9ec7', '#1c1147'], ['#f4efe4', '#e0322b', '#151312'], ['#ffb400', '#7a2bff', '#1a0b33'], ['#5effc3', '#2f6bff', '#081c33']];
// Numbers from 0 to 1 that belong to a text
function chance(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 2 ** 32; };
}
const SHAPES = [
  // a sun over lines
  (g, r, a, b) => { g.fillStyle = a; g.beginPath(); g.arc(96, 88, 46 + 16 * r(), 0, TAU); g.fill(); g.fillStyle = b; for (let y = 104, h = 3; y < SIZE; y += 15, h += 1.6) g.fillRect(0, y, SIZE, h); },
  // rings from a corner
  (g, r, a, b) => { const x = r() < 0.5 ? 20 : 172, y = r() < 0.5 ? 30 : 162; for (let i = 9; i > 0; i--) { g.fillStyle = [a, b, g.canvas.dataset.dark][i % 3]; g.beginPath(); g.arc(x, y, i * 24, 0, TAU); g.fill(); } },
  // leaning stripes and a dot
  (g, r, a, b) => { g.save(); g.translate(96, 96); g.rotate(-0.3 - r()); g.fillStyle = a; for (let x = -160; x < 160; x += 34) g.fillRect(x, -160, 17, 320); g.restore(); g.fillStyle = b; g.beginPath(); g.arc(60 + 72 * r(), 60 + 72 * r(), 40, 0, TAU); g.fill(); },
  // quarters of circles in a grid
  (g, r, a, b) => { for (let i = 0; i < 9; i++) { const x = i % 3 * 64, y = Math.floor(i / 3) * 64, k = Math.floor(r() * 4); g.fillStyle = r() < 0.5 ? a : b; g.beginPath(); const cx = x + (k % 2) * 64, cy = y + (k > 1 ? 64 : 0); g.moveTo(cx, cy); g.arc(cx, cy, 64, [0, TAU / 4, TAU * 3 / 4, TAU / 2][k], [0, TAU / 4, TAU * 3 / 4, TAU / 2][k] + TAU / 4); g.fill(); } },
  // bars of sound
  (g, r, a, b) => { for (let i = 0; i < 9; i++) { const h = 30 + 130 * r(); g.fillStyle = i % 3 ? a : b; g.beginPath(); g.roundRect(14 + i * 19, 96 - h / 2, 11, h, 5.5); g.fill(); } }
];
function draw({ title, by }) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), r = chance(`${title}/${by}`), [a, b, dark] = COLOURS[Math.floor(r() * COLOURS.length)];
  c.width = c.height = SIZE; c.dataset.dark = dark;
  g.fillStyle = dark; g.fillRect(0, 0, SIZE, SIZE);
  SHAPES[Math.floor(r() * SHAPES.length)](g, r, a, b);
  return c;
}
const pictures = new Map();
// Something to give to drawImage, at once: until a picture from a file is read, the drawn one is there
export function coverOf(song) {
  let one = pictures.get(song.id);
  if (!one) {
    pictures.set(song.id, one = { now: draw(song) });
    if (song.cover) { const p = new Image(); p.src = song.cover; p.decode().then(() => { one.now = p; }, () => {}); }
  }
  return one.now;
}
