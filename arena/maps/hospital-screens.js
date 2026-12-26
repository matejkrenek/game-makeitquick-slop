// What the computers and machines of the hospital show. All of it moves: a screen is drawn twice, how it is and what comes over it, and a third picture says when, so nothing is drawn again during the game
//   kit.put('screens', display('pulse', 0.4, 0.27), at, { uv: 'own' });   a plane that looks to +z, best 1.45 : 1.   display(id, w, h, 3) = the same one, further in its story (0 to 7), so two next to each other differ
// A new one = its seconds in SCREENS, its drawing in DRAWN and its name in hospital-exhibit.js
import * as THREE from 'three';
import { canvasTexture, dice } from '../../duel/maps/large/kit.js';

const { PI, sin, cos, floor, round, hypot, exp, min, max } = Math;
// How many seconds its story takes, then it begins again
export const SCREENS = { snake: 18, crash: 30, pulse: 4, flat: 6, brain: 16, culture: 26 };
const IDS = Object.keys(SCREENS), COLS = 3, ROWS = 2, W = 400, H = 276, IN = 0.004;
export function display(id, w, h, later = 0) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, i = IDS.indexOf(id), fit = v => IN + v * (1 - 2 * IN);
  for (let k = 0; k < uv.count; k++) uv.setXY(k, i % COLS + later * COLS + fit(uv.getX(k)), floor(i / COLS) + 1 - fit(uv.getY(k)));   // in screens, the shader does the rest
  return g;
}
export const COMPUTER = ['snake', 'crash', 'brain', 'culture'];

// What a drawing gets: g draws how the screen is, o what comes over it, and when(from, to, x, y, w, h) shows that part of o meanwhile (0 to 1 of the story).
// blink(...) the same, but it blinks. eaten(...) the same, and afterwards nothing is there. trace(x, y, w, h) runs from the left to the right as on a heart monitor
const MONO = 'monospace', SANS = '"Barlow Condensed", "Arial Narrow", sans-serif';
const pens = g => ({
  g, fill(c, x = 0, y = 0, w = W, h = H) { g.fillStyle = c; g.fillRect(x, y, w, h); },
  text(t, x, y, size, c, { font = SANS, align = 'left', most = align === 'left' ? W - x - 6 : align === 'right' ? x - 6 : 2 * min(x, W - x) - 12 } = {}) { g.fillStyle = c; g.font = `700 ${size}px ${font}`; g.textAlign = align; g.fillText(t, x, y, most); },
  line(points, width, c) { g.strokeStyle = c; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.beginPath(); points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); },
  blob(x, y, rx, c, ry = rx) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); },
  frame(c, x, y, w, h, width = 2) { g.strokeStyle = c; g.lineWidth = width; g.strokeRect(x, y, w, h); }
});
// A trace of a machine: y(q) for q 0 to 1 across, up is more
const wave = (p, x, y, w, high, c, f, width = 2.6) => { const all = Array.from({ length: 201 }, (_, i) => [x + i / 200 * w, y - high * f(i / 200)]); p.line(all, width * 3, c + '30'); p.line(all, width, c); };
const bump = (q, at, wide) => exp(-(((q - at) / wide) ** 2)), beat = q => 0.12 * bump(q, 0.18, 0.035) - 0.13 * bump(q, 0.29, 0.012) + bump(q, 0.32, 0.013) - 0.24 * bump(q, 0.352, 0.014) + 0.24 * bump(q, 0.56, 0.055);
const grid = ({ line }, c, x, y, w, h, step) => { for (let u = x; u <= x + w; u += step) line([[u, y], [u, y + h]], 1, c); for (let v = y; v <= y + h; v += step) line([[x, v], [x + w, v]], 1, c); };
function vitals(b, o, t, flat) {
  const rows = [['#4dffb0', 'HR', flat ? '0' : '31'], ['#ffd84d', 'BP', flat ? '--' : '64/31'], ['#58c8ff', 'SpO2', flat ? '--' : '58']];
  for (const p of [b, o]) { p.fill('#020808'); grid(p, '#0b2320', 0, 26, 280, 210, 20); p.fill('#0c2a2a', 0, 0, W, 26); p.text(flat ? 'BED 7   ALARM SILENCED' : 'BED 4   ADULT', 8, 19, 17, '#9fc9c2'); p.text('02:43', 392, 19, 17, '#9fc9c2', { align: 'right' }); }
  rows.forEach(([c, name, n], i) => { const y = 92 + i * 66; b.line([[288, y - 58], [288, y + 4]], 1, '#1c4a46'); b.text(name, 296, y - 38, 17, c); b.text(n, 392, y, n.length > 3 ? 36 : 50, c, { align: 'right', most: 98 }); });
  if (flat) { wave(o, 0, 80, 280, 42, '#4dffb0', q => 0.8 * beat((q - 0.55) * 2.2) * (q > 0.55 ? 1 : 0)); wave(o, 0, 146, 280, 1, '#ffd84d', q => sin(q * 40)); wave(o, 0, 212, 280, 1, '#58c8ff', q => sin(q * 31)); }
  else { wave(o, 0, 80, 280, 46, '#4dffb0', q => beat(q * 3 % 1)); wave(o, 0, 152, 280, 32, '#ffd84d', q => { const u = q * 3 % 1; return bump(u, 0.45, 0.09) + 0.45 * bump(u, 0.66, 0.1); }); wave(o, 0, 214, 280, 22, '#58c8ff', q => { const u = q * 3 % 1; return bump(u, 0.55, 0.15) + 0.3 * bump(u, 0.8, 0.09); }); }
  t.trace(0, 27, 280, 209);
  b.fill(flat ? '#2a0605' : '#07201c', 0, 240, W, 36); o.fill(flat ? '#d0281a' : '#07201c', 0, 240, W, 36);
  if (flat) { b.text('NO PULSE', 200, 267, 28, '#8a2a20', { align: 'center' }); o.text('NO PULSE', 200, 267, 28, '#fff', { align: 'center' }); t.blink(0, 1, 0, 240, W, 36); }
  else { b.text('RESP 6    TEMP 24.1', 10, 265, 22, '#7fb8ae', { most: 200 }); o.text('LOW TEMPERATURE', 392, 265, 22, '#ffb03a', { align: 'right', most: 164 }); t.blink(0, 1, 220, 240, 180, 36); }
}
// A cut through a brain, made of its numbers: skull, folds, the dark hollows in the middle
function slice(size, k, hot) {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size }), g = c.getContext('2d'), all = g.createImageData(size, size), big = 0.62 + 0.3 * sin((k + 0.7) / 6.4 * PI);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i / size * 2 - 1) / big, y = (j / size * 2 - 1) / big, a = Math.atan2(y, x), r = hypot(x * 1.2, y) * (1 + 0.012 * sin(a * 5 + k)), s = Math.abs(x), at = (j * size + i) * 4;
    let v = 0.02;
    if (r < 1) v = r > 0.955 ? 0.3 : r > 0.89 ? 0.95 : r > 0.85 ? 0.08 : 0;
    if (r <= 0.85) {
      const u = s * 13 + 2.6 * sin(y * 8 + k * 1.7) + (x < 0 ? 0.6 : 0), w = y * 12 + 2.4 * sin(s * 9 + k * 2.3), fold = min(1, 2.2 * Math.abs(sin(u + 0.8 * sin(w)) * 0.7 + sin(w) * 0.6)), deep = min(1, max(0, (r - 0.3) / 0.4));
      v = 0.6 - 0.12 * deep - (0.08 + 0.42 * deep) * (1 - fold) + 0.03 * sin(x * 23 + k * 2) * sin(y * 19);
      v -= 0.5 * exp(-(((s - 0.13 - 0.12 * y * y) / 0.055) ** 2)) * exp(-(((y + 0.02 * k) / (0.2 + 0.05 * sin(k * 2))) ** 4)) + 0.38 * exp(-((s / 0.016) ** 2)) * (Math.abs(y) > 0.24);
    }
    const n = v * 235 + (((i * 7919 + j * 104729) % 97) / 97 - 0.5) * 16, heat = hot ? exp(-((x * x + (y - 0.42) ** 2) / 0.035)) * (r < 0.85) : 0;
    all.data.set([n * (0.9 - 0.2 * heat) + 230 * heat, n * (0.98 - 0.6 * heat) + 70 * heat, n * (1.04 - 0.8 * heat), 255], at);
  }
  g.putImageData(all, 0, 0);
  return c;
}
const DRAWN = {
  snake(b, o, t) {
    const s = 20, x0 = 20, y0 = 36; for (const p of [b, o]) { p.fill('#9bb03a'); p.frame('#20290a', x0 - 4, y0 - 4, 18 * s + 8, 11 * s + 8, 4); p.text('SNAKE', 18, 24, 22, '#20290a'); p.text('NIGHT SHIFT  BEST 2043', 382, 24, 22, '#20290a', { align: 'right' }); }
    // Where it goes, never twice through one place
    const turns = [[1, 1], [6, 1], [6, 4], [3, 4], [3, 8], [9, 8], [9, 2], [14, 2], [14, 5], [11, 5], [11, 9], [16, 9], [16, 1]], way = [turns[0]];
    for (const [x, y] of turns.slice(1)) for (let [u, v] = way.at(-1); u !== x || v !== y;) way.push([u += Math.sign(x - u), v += Math.sign(y - v)]);
    way.forEach(([u, v], i) => {
      const x = x0 + u * s, y = y0 + v * s, last = i === way.length - 1; o.fill('#20290a', x + 1.5, y + 1.5, s - 3, s - 3);
      if (i % 9 === 7) b.blob(x + s / 2, y + s / 2, 6, '#20290a');
      const from = 0.9 * i / way.length; t.eaten(from, last ? 1 : min(1, from + 0.9 * (5 + floor((i + 2) / 9)) / way.length + (i > way.length - 13 ? 1 : 0)), x, y, s, s);
    });
  },
  crash(b, o, t) {
    for (const p of [b, o]) { p.fill('#0b4fa3'); p.text(':(', 28, 78, 74, '#fff', { font: MONO }); p.text('The hospital ran into a problem', 28, 118, 25, '#fff'); p.text('and has to restart.', 28, 146, 25, '#fff'); p.text('Do not switch off the life support.', 28, 178, 19, '#bcd6f5'); p.text('Stop code: PATIENT_NOT_FOUND', 28, 254, 18, '#bcd6f5'); p.frame('#fff', 28, 196, 344, 24, 2.5); }
    for (let i = 0; i < 24; i++) { o.fill('#fff', 33 + i * 14, 201, 11, 14); t.when(min(0.94, 0.03 + 0.75 * (i / 24) ** 1.7 + (i > 21 ? 0.12 : 0)), 1, 32 + i * 14, 199, 14, 18); }
  },
  pulse: (b, o, t) => vitals(b, o, t, false), flat: (b, o, t) => vitals(b, o, t, true),
  brain(b, o, t) {
    for (const p of [b, o]) { p.fill('#05080b'); p.text('HEAD   PATIENT 7', 10, 21, 18, '#a9c3d2'); p.text('SLICE 1 TO 6', 390, 21, 18, '#a9c3d2', { align: 'right' }); }
    for (let i = 0; i < 6; i++) { const x = 10 + i % 3 * 130, y = 30 + floor(i / 3) * 106; b.frame('#16242c', x, y, 120, 100, 1); o.g.drawImage(slice(200, i, i > 2), x + 10, y, 100, 100); for (let k = 0; k < 10; k++) t.when(0.03 + (i + k / 10) * 0.11, 1, x + 5, y + k * 10, 110, 10); }   // it comes from the top to the bottom
    b.text('SCANNING', 10, 264, 22, '#a9c3d2'); o.fill('#e0641e', 0, 244, W, 32); o.text('ACTIVITY IN A DEAD BRAIN', 200, 268, 24, '#160a04', { align: 'center' }); t.blink(0.7, 1, 0, 244, W, 32);
  },
  culture(b, o, t, rnd) {
    for (const p of [b, o]) { p.fill('#0a1214'); p.blob(128, 144, 118, '#d9c9b0'); p.text('SAMPLE 7   x 400', 262, 30, 20, '#a9d6d0'); p.line([[266, 60], [266, 196], [390, 196]], 2, '#5f8a86'); p.text('INFECTED CELLS', 262, 218, 18, '#a9d6d0'); }
    const cells = [];
    for (let k = 0; k < 900 && cells.length < 62; k++) { const a = rnd() * 7, r = 100 * rnd() ** 0.5, x = 128 + r * cos(a), y = 144 + r * sin(a); if (cells.every(c => hypot(c[0] - x, c[1] - y) > 23)) cells.push([x, y]); }
    for (const [x, y] of cells) { b.blob(x, y, 11, '#c98f86', 10); b.blob(x, y, 9, '#dba89c', 8); b.blob(x + 1, y, 3.6, '#7a4a78'); }
    for (const [x, y] of cells) { for (let k = 0; k < 7; k++) o.line([[x, y], [x + 11.5 * cos(k * 0.9 + x), y + 11.5 * sin(k * 0.9 + x)]], 2, '#3c5a1c'); o.blob(x, y, 9, '#587a24'); o.blob(x, y, 5, '#1f2a0c'); const d = hypot(x - 100, y - 120) / 150; t.when(min(0.88, 0.05 + 0.8 * d ** 0.6), 1, x - 11.5, y - 11.5, 23, 23); }
    const up = q => 126 * (1 / (1 + exp(-9 * (q - 0.5)))); o.line(Array.from({ length: 41 }, (_, i) => [268 + i * 3, 195 - up(i / 40)]), 4, '#ff6a3a'); for (let i = 0; i < 40; i++) t.when(0.05 + i / 40 * 0.83, 1, 267 + i * 3, 56, 3, 138);
    b.text('SPREADING', 262, 252, 28, '#ffb03a'); o.text('NO CURE', 262, 252, 32, '#ff4a2a'); t.blink(0.88, 1, 260, 226, 136, 34);
  }
};

// Two halves of one picture, above how it is and below what comes over it. Fills `times` with [what, from, to, x, y, w, h]
function paint(g, w, h, times) {
  IDS.forEach((id, i) => {
    const rnd = dice(60 + i), x = i % COLS * W, y = floor(i / COLS) * H, half = ROWS * H, mine = [];
    const part = down => { const c = Object.assign(document.createElement('canvas'), { width: w / COLS, height: h / ROWS / 2 }), p = c.getContext('2d'); p.scale(c.width / W, c.height / H); return { c, down, p: pens(p) }; }, base = part(0), over = part(half);
    const add = what => (from, to, ...r) => mine.push([what, from, to, ...r]);
    DRAWN[id](base.p, over.p, { when: add(0), blink: add(1), eaten: add(2), trace: (...r) => add(3)(0, 1, ...r) }, rnd);
    for (const { c, down } of [base, over]) g.drawImage(c, x / (COLS * W) * w, (y + down) / (2 * half) * h);
    for (const [what, from, to, a, b, ...size] of mine) times.push([what, from, to, a + x, b + y, ...size]);
  });
}
// Red = when it comes, green = when it goes, blue = how. Nothing at all where nothing changes
function clockwork(g, w, h, times) {
  const kx = w / (COLS * W), ky = h / (ROWS * H), put = (r, gr, b, x0, y0, x1, y1) => { g.fillStyle = `rgb(${round(r)},${round(gr)},${b})`; g.fillRect(x0, y0, x1 - x0, y1 - y0); };
  put(255, 0, 0, 0, 0, w, h);
  for (const [what, from, to, x, y, a, b] of times) {
    const x0 = round(x * kx), y0 = round(y * ky), x1 = round((x + a) * kx), y1 = round((y + b) * ky);
    if (what === 3) for (let u = x0; u < x1; u++) put((u - x0) / (x1 - x0) * 255, 255, 240, u, y0, u + 1, y1);
    else put(from * 250, min(1, to) * 255, what * 80, x0, y0, x1, y1);
  }
}
const time = { get value() { return performance.now() / 1000 % 36000; } };
// `clock.value` = seconds, tools may put another one there
export function createScreens(clock = time) {
  const times = [], map = canvasTexture(1536, 1408, (g, w, h) => paint(g, w, h, times)), when = canvasTexture(768, 352, (g, w, h) => clockwork(g, w, h, times), { srgb: false });
  map.wrapS = map.wrapT = when.wrapS = when.wrapT = THREE.RepeatWrapping;
  when.magFilter = when.minFilter = THREE.NearestFilter; when.generateMipmaps = false; when.anisotropy = 1;
  const m = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.5, 1.5, 1.5) });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { screenWhen: { value: when }, screenTime: clock });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D screenWhen; uniform float screenTime;
const float STORY[ ${IDS.length} ] = float[]( ${IDS.map(id => SCREENS[id].toFixed(1)).join(', ')} );`).replace('#include <map_fragment>', `{
  vec2 at = vMapUv, one = floor( at ), in1 = at - one;
  float later = floor( one.x / ${COLS}.0 ), now = screenTime + later * 5.3;
  int id = int( one.x - later * ${COLS}.0 + one.y * ${COLS}.0 + 0.5 );
  // Now and then the picture tears for a moment
  float beat = floor( now * 11.0 ), bad = step( 0.985, fract( sin( beat * 12.9898 + float( id ) ) * 43758.5453 ) );
  at.x += bad * 0.035 * step( 0.5, fract( in1.y * 2.3 + beat * 0.37 ) ) * smoothstep( 0.0, 0.06, in1.x ) * smoothstep( 1.0, 0.94, in1.x );
  float go = fract( now / STORY[ id ] + later * 0.137 );
  vec2 where = vec2( at.x / ${COLS}.0, 1.0 - at.y / ${2 * ROWS}.0 );
  vec4 how = texture2D( screenWhen, vec2( at.x / ${COLS}.0, 1.0 - at.y / ${ROWS}.0 ) );
  vec3 under = texture2D( map, where ).rgb, over = texture2D( map, where - vec2( 0.0, 0.5 ) ).rgb;
  float kind = how.b * 255.0, from = how.r * 255.0 / 250.0, on = step( from, go ) * ( 1.0 - step( how.g + step( 0.998, how.g ), go ) );
  if ( kind > 200.0 ) { float age = fract( go - how.r ); on = 1.0 - smoothstep( 0.6, 0.93, age ); over *= 1.0 + 1.2 * exp( -age * 45.0 ); }
  else if ( kind > 120.0 ) under = mix( under, textureLod( map, vec2( ( one.x + 0.02 ) / ${COLS}.0, 1.0 - ( one.y + 0.5 ) / ${2 * ROWS}.0 ), 0.0 ).rgb, step( how.g, go ) );
  else if ( kind > 40.0 ) on *= step( fract( now * 1.1 ), 0.6 );
  float band = fract( in1.y - now * 0.13 ), edge = 16.0 * in1.x * ( 1.0 - in1.x ) * in1.y * ( 1.0 - in1.y );
  diffuseColor.rgb *= mix( under, over, on ) * ( 0.95 + 0.08 * smoothstep( 0.85, 1.0, band ) + 0.02 * sin( now * 43.0 ) ) * ( 0.72 + 0.28 * smoothstep( 0.0, 0.35, edge ) );
}`);
  };
  return m;
}
