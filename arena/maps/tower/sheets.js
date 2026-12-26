// Shapes out of thin sheet and pipe that one can look into, for ducts.js, coils.js and rolls.js, and what is written on those things. Everything has an outer and an inner side, so bullets may meet it (`hit`) and an open end is really open
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, dice } from '../../../duel/maps/large/kit.js';

const { PI, cos, sin, abs, floor } = Math, V = (...p) => new THREE.Vector3(...p), vec = p => p.isVector3 ? p : V(...p);
const CREASE = 0.55, METRES = 0.5;   // how sharp an edge has to be to be seen as one, m that one picture of zinc covers

// Skins that join rings of corners, all of the same number: [[x, y, z], ...] each, seen from where they run on they go round to the left. thick = of the sheet, cross = m that the middle of each side is pressed out, so that it does not drum
export function skins(rings, { thick = 0.002, cross = 0, inner = 0.42, closed = true } = {}) {
  const R = rings.map(ring => ring.map(vec)), m = R[0].length, middle = R.map(ring => ring.reduce((s, p) => s.add(p), V()).divideScalar(m)), sides = [];
  for (const side of closed ? [1, -1] : [1]) {
    const at = R.map((ring, i) => side > 0 ? ring : ring.map(p => { const out = p.clone().sub(middle[i]); return p.clone().sub(out.setLength(thick)); })), pos = [], uv = [];
    let long = 0;
    for (let i = 0; i + 1 < at.length; i++) {
      const next = long + middle[i].distanceTo(middle[i + 1]) / METRES; let round = 0;
      for (let j = 0; j < m; j++) {
        const k = (j + 1) % m, [a, b, c, d] = [at[i][j], at[i][k], at[i + 1][k], at[i + 1][j]], wide = round + (a.distanceTo(b) + d.distanceTo(c)) / 2 / METRES, A = [a, [long, round]], B = [b, [long, wide]], C = [c, [next, wide]], D = [d, [next, round]];
        let list = [A, B, C, A, C, D];
        if (cross) { const o = a.clone().add(b).add(c).add(d).divideScalar(4), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), O = [o.addScaledVector(n, cross), [(long + next) / 2, (round + wide) / 2]]; list = [A, B, O, B, C, O, C, D, O, D, A, O]; }
        for (let q = 0; q < list.length; q += 3) for (const [p, w] of side > 0 ? list.slice(q, q + 3) : [list[q], list[q + 2], list[q + 1]]) { pos.push(p.x, p.y, p.z); uv.push(...w); }
        round = wide;
      }
      long = next;
    }
    const g = new THREE.BufferGeometry(), light = side > 0 ? 1 : inner; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(light), 3));
    sides.push(toCreasedNormals(g, CREASE));
  }
  return mergeGeometries(sides);
}
// A ring of a rectangle that a duct along x has there, a wide (z) and b high (y), around y, z
export const square = (x, a, b, y = 0, z = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([v, u]) => [x, y + v * b / 2, z + u * a / 2]);
// The same with the corners at equal steps all around, so that a square becomes a circle
export const around = (x, n, r, a = 0, b = 0, y = 0, z = 0) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n * 2 * PI, u = cos(t), v = sin(t), k = a ? 1 / Math.max(abs(u) / (b / 2), abs(v) / (a / 2)) : r; return [x, y - u * k, z - v * k]; });

// A pipe through points with a wall `thick` and both ends open, out = its radius at each point: two points at one place make a step. Its uv: x every `metres` along it, y once around
export function hollow(points, out, { thick = 0.004, seg = 14, metres = 2, inner = 0.4 } = {}) {
  const p = points.map(vec), n = p.length, r = i => Array.isArray(out) ? out[i] : out, pos = [], uv = [], col = [], index = [], t = V(), u = V(), w = V(), a = V();
  const way = i => { t.set(0, 0, 0); let k = i; while (k > 0 && p[k].distanceToSquared(p[i]) < 1e-10) k--; let q = i; while (q < n - 1 && p[q].distanceToSquared(p[i]) < 1e-10) q++; if (k !== i) t.add(a.subVectors(p[i], p[k]).normalize()); if (q !== i) t.add(a.subVectors(p[q], p[i]).normalize()); return t.normalize(); };
  way(0); u.set(abs(t.y) > 0.9 ? 1 : 0, abs(t.y) > 0.9 ? 0 : 1, 0);
  const frames = p.map((_, i) => { way(i); u.addScaledVector(t, -u.dot(t)).normalize(); return [u.clone(), w.crossVectors(t, u).clone()]; }), walk = [...p.keys()].map(i => [i, 0]);
  walk.push(...walk.slice().reverse().map(([i]) => [i, thick]), [0, 0]);
  let long = 0;
  walk.forEach(([i, off], row) => {
    const [x, y] = frames[i], k = off ? inner : 1; if (row) long += p[i].distanceTo(p[walk[row - 1][0]]);
    for (let j = 0; j <= seg; j++) { const b = j / seg * 2 * PI; a.copy(x).multiplyScalar(cos(b)).addScaledVector(y, sin(b)).multiplyScalar(r(i) - off).add(p[i]); pos.push(a.x, a.y, a.z); uv.push(long / metres, 1 - j / seg); col.push(k, k, k); }
    if (row) for (let j = 0; j < seg; j++) { const q = (row - 1) * (seg + 1) + j, o = q + seg + 1; index.push(q, q + 1, o, o, q + 1, o + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index);
  return toCreasedNormals(g, CREASE);
}

// ---- What is written on them ----
const SLIPS = { duct: 0, up: 1, cable: 2, conduit: 3, box: 4, crawl: 5, wire: 6, glue: 7 };
const slipSheet = () => canvasTexture(1024, 1024, g => {
  const rnd = dice(4177), font = (px, w = 700) => { g.font = `${w} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; }, put = (word, x, y, px, ink, wide = 460, w = 700) => { g.fillStyle = ink; font(px, w); g.fillText(word, x, y, wide); };
  const cell = (name, back, fn) => { const i = SLIPS[name]; g.save(); g.translate(i % 2 * 512, floor(i / 2) * 256); g.beginPath(); g.rect(0, 0, 512, 256); g.clip(); if (back) { g.fillStyle = back; g.fillRect(4, 4, 504, 248); } g.textAlign = 'center'; g.textBaseline = 'middle'; fn(); if (back) for (let k = 0; k < 22; k++) { g.fillStyle = `rgba(60,48,32,${rnd.of(0.03, 0.12)})`; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 256, rnd.of(5, 60), rnd.of(3, 18), rnd() * 3, 0, 7); g.fill(); } g.restore(); };
  // A pen that is nearly dry, on the sheet itself
  const pen = (...lines) => { g.strokeStyle = 'rgba(16,18,24,0.86)'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 9; for (const l of lines) { g.beginPath(); for (const [x, y] of l) g.lineTo(x + rnd.of(-3, 3), y + rnd.of(-3, 3)); g.stroke(); } };
  cell('duct', '#e6e6de', () => { g.fillStyle = '#1f5f8f'; g.fillRect(4, 4, 504, 66); put('SUPPLY AIR', 256, 40, 52, '#f2f2ea'); put('LINE 3   FLOOR 41', 256, 108, 46, '#1d1e1c', 440, 600); put('500 x 460   1.25 m', 256, 158, 40, '#1d1e1c', 440, 600); for (let x = 70; x < 440; x += rnd.of(5, 13)) { g.fillStyle = '#1d1e1c'; g.fillRect(x, 188, rnd.of(2, 6), 50); } });
  cell('up', null, () => { pen([[80, 210], [80, 50]], [[44, 96], [80, 46], [116, 96]]); g.save(); g.translate(300, 130); g.rotate(-0.05); g.fillStyle = 'rgba(16,18,24,0.86)'; g.font = '700 74px "Comic Sans MS", "Segoe Print", "Barlow Condensed", sans-serif'; g.fillText('NOT THIS', 0, -42, 330); g.fillText('ONE', 0, 44, 300); g.restore(); pen([[170, 236], [430, 226]]); });
  cell('cable', '#d9a514', () => { put('COPPER', 256, 60, 84, '#17150f'); put('4 x 16 mm²   25 m', 256, 134, 50, '#17150f', 440, 600); put('COUNTED EVERY NIGHT', 256, 200, 44, '#8a1c12', 440); });
  cell('conduit', '#e9e7dd', () => { g.fillStyle = '#c0561b'; g.fillRect(4, 4, 504, 90); put('RATOS FLEX 25', 256, 52, 70, '#f4f1e6'); put('50 m, OR WHAT IS LEFT', 256, 138, 44, '#22211c', 460, 600); put('WITH A WIRE TO PULL', 256, 196, 40, '#22211c', 460, 600); });
  cell('box', null, () => { g.strokeStyle = 'rgba(30,22,14,0.85)'; g.lineWidth = 6; g.strokeRect(20, 20, 472, 216); put('FITTINGS', 256, 82, 96, 'rgba(30,22,14,0.88)'); put('MIXED.  NONE OF THEM FIT', 256, 178, 46, 'rgba(30,22,14,0.88)', 430, 600); });
  cell('crawl', '#e0ac1a', () => { g.strokeStyle = '#15140f'; g.lineWidth = 9; g.strokeRect(16, 16, 480, 224); put('DO NOT CRAWL IN', 256, 92, 74, '#15140f', 440); put('IT NEVER WORKS', 256, 172, 56, '#15140f', 440, 600); });
  cell('wire', '#f0efe8', () => { g.fillStyle = '#2b5f9a'; g.fillRect(4, 180, 504, 72); put('H07V-U 2.5', 256, 66, 82, '#1b2a3a'); put('100 m', 256, 138, 54, '#1b2a3a', 440, 600); put('RATOS CABLE', 256, 218, 50, '#f0efe8'); });
  cell('glue', '#2f6a3c', () => { put('PIPE GLUE', 256, 80, 96, '#f0ece2'); put('HOLDS LONGER THAN YOU', 256, 170, 48, '#e0ac1a', 450, 600); });
});
const onSlip = (g, name) => { const i = SLIPS[name], { uv } = g.attributes; for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + i % 2) / 2, (uv.getY(k) + 3 - floor(i / 2)) / 4); return g; };
export const slip = (w, h, name) => onSlip(new THREE.PlaneGeometry(w, h), name);
// One around something round that lies along z: `r` large, wide = how far around it goes
export const slipRound = (r, wide, long, name, n = 8) => { const g = new THREE.CylinderGeometry(r, r, long, n, 1, true, -wide / r / 2, wide / r); return onSlip(g, name); };

// ---- Materials ----
// Hot zinc: flat crystals about 2 cm large, each shines another way, and dirt that ran down
const crystals = () => canvasTexture(512, 512, (g, n) => {
  const rnd = dice(607), C = 22, cell = n / C, list = Array.from({ length: C * C }, (_, i) => { const t = rnd() * 6.3; return [(i % C + rnd()) * cell, (floor(i / C) + rnd()) * cell, rnd.of(208, 230), cos(t), sin(t)]; }), image = g.createImageData(n, n), { data } = image;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = floor(x / cell), j = floor(y / cell); let best = 1e9, second = 1e9, of = null, dx = 0, dy = 0;
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const s = list[(j + b + C) % C * C + (i + a + C) % C]; let u = x - s[0], v = y - s[1]; u -= n * Math.round(u / n); v -= n * Math.round(v / n); const d = u * u * 1.3 + v * v; if (d < best) { second = best; best = d; of = s; dx = u; dy = v; } else if (d < second) second = d; }
    const edge = Math.min(1, (Math.sqrt(second) - Math.sqrt(best)) / 3), v = of[2] + (dx * of[3] + dy * of[4]) * 0.42 + (edge - 1) * 5 + 2 * sin((dx * of[4] - dy * of[3]) * 1.7), k = (y * n + x) * 4;
    data[k] = v; data[k + 1] = v + 2; data[k + 2] = v + 3; data[k + 3] = 255;
  }
  g.putImageData(image, 0, 0);
  for (let i = 0; i < 70; i++) { g.strokeStyle = rnd() < 0.5 ? `rgba(255,255,255,${rnd.of(0.1, 0.4)})` : `rgba(50,52,52,${rnd.of(0.08, 0.25)})`; g.lineWidth = rnd.of(0.5, 1.4); const x = rnd() * n, y = rnd() * n, a = rnd() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * rnd.of(8, 90), y + sin(a) * rnd.of(8, 40)); g.stroke(); }
});
export function sheetMaterials() {
  const map = crystals(); map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return {
    zincked: new THREE.MeshStandardMaterial({ vertexColors: true, map, roughnessMap: map, roughness: 0.62, metalness: 0.5 }),
    slips: new THREE.MeshStandardMaterial({ vertexColors: true, map: slipSheet(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.6 })
  };
}
