// Rolls of glass wool on a pallet, for the thing `rolls` of DRAW: wound layer by layer, in printed film that is gathered at both ends. Either all are strapped down, or one is open and hangs over the side. Bullets meet what is drawn
import * as THREE from 'three';
import { canvasTexture, dice } from '../../../duel/maps/large/kit.js';
import { form } from '../shapes.js';
import { curve, hull, sweep } from './lines.js';
import { PIECES } from './plan.js';
import { shade } from './site.js';
import { lumber } from './supplies.js';

const { PI, abs, cos, max, min, sin, hypot, atan2 } = Math, R = 0.298, HIGH = 0.15;   // m a roll is wide, the top of the pallet
const WOOL = ['#d8b04a', '#b9a77c', '#dccf9f'], BRANDS = 3;

// ---- Materials ----
export function rollMaterials() {
  const tile = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, fibres = (g, rnd, n, w, h, along) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, long = rnd.of(6, 34), a = along + rnd.of(-0.5, 0.5); g.strokeStyle = rnd() < 0.55 ? `rgba(255,255,248,${rnd.of(0.12, 0.5)})` : `rgba(74,54,24,${rnd.of(0.06, 0.24)})`; g.lineWidth = rnd.of(0.5, 1.3); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(a) * long / 2 + rnd.of(-5, 5), y + sin(a) * long / 2 + rnd.of(-5, 5), x + cos(a) * long, y + sin(a) * long); g.stroke(); } };
  // Its end, 0.6 m wide: a spiral of 15 layers, each darker where it touches the next one
  const end = canvasTexture(512, 512, (g, n) => {
    const rnd = dice(1213), c = n / 2, turns = 15, at = (t, off = 0) => { const a = t * 2 * PI, q = (t + off) / turns * c + 2.2 * sin(a * 3 + t) + 1.6 * sin(a * 7.3); return [c + cos(a) * q, c + sin(a) * q]; };
    g.fillStyle = '#d6d2c6'; g.fillRect(0, 0, n, n);
    for (const [wide, ink, off] of [[11, 'rgba(120,96,56,0.28)', 0], [5, 'rgba(70,52,26,0.5)', 0], [2, 'rgba(36,26,12,0.75)', 0], [5, 'rgba(255,253,240,0.4)', 0.5]]) { g.strokeStyle = ink; g.lineWidth = wide; g.beginPath(); for (let i = 8; i <= turns * 60; i++) g.lineTo(...at(i / 60, off)); g.stroke(); }
    for (let i = 0; i < 2600; i++) { const a = rnd() * 2 * PI, q = Math.sqrt(rnd()) * c, t = a + PI / 2 + rnd.of(-0.35, 0.35), long = rnd.of(5, 20), x = c + cos(a) * q, y = c + sin(a) * q; g.strokeStyle = rnd() < 0.5 ? `rgba(255,255,246,${rnd.of(0.12, 0.45)})` : `rgba(78,58,28,${rnd.of(0.08, 0.28)})`; g.lineWidth = rnd.of(0.5, 1.2); g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(t) * long, y + sin(t) * long); g.stroke(); }
  });
  const wool = tile(canvasTexture(512, 512, (g, n) => { const rnd = dice(77); g.fillStyle = '#dcd8cc'; g.fillRect(0, 0, n, n); for (let i = 0; i < 60; i++) { const x = rnd() * n, y = rnd() * n, r = rnd.of(20, 80), s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${rnd() < 0.5 ? '255,252,238' : '110,86,48'},${rnd.of(0.08, 0.22)})`); s.addColorStop(1, 'rgba(128,110,70,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); } fibres(g, rnd, 3600, n, n, 0); }));
  // Film of three makers one over the other, each goes once around a roll. The print is there twice, so that one of them is always seen
  const film = tile(canvasTexture(1024, 1536, (g, w) => {
    const rnd = dice(431), H = 512, font = (px, k = 700) => { g.font = `${k} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; };
    for (const [i, [back, ink, name, line]] of [['#e4e6e0', '#a3261a', 'SLUMBER WOOL', 'KEEPS THE COLD OUT. ONLY THE COLD'], ['#dfe4e6', '#23577f', 'NORDMOR 035', 'QUIET WALLS. YOU WILL HEAR THEM LATE'], ['#e6e3d6', '#2f6a3c', 'EWE & SONS', 'NO SHEEP CAME HOME']].entries()) {
      g.save(); g.translate(0, i * H); g.beginPath(); g.rect(0, 0, w, H); g.clip(); g.fillStyle = back; g.fillRect(0, 0, w, H); g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const x of [w / 4, w * 3 / 4]) {
        g.save(); g.translate(x, H / 2); g.rotate(PI / 2); g.fillStyle = ink; g.fillRect(-H / 2, -150, H, 26); g.fillRect(-H / 2, 126, H, 10);
        font(88); g.fillText(name, 0, -62, 400); g.fillStyle = '#26282a'; font(30, 600); g.fillText(line, 0, 4, 400); font(26, 600); g.fillText('0.035 W/mK    1200 x 100 mm    7.5 m²', 0, 42, 400);
        for (let k = 0; k < 4; k++) { g.strokeStyle = '#26282a'; g.lineWidth = 3; g.strokeRect(-150 + k * 80, 66, 46, 46); g.beginPath(); if (k === 0) { g.moveTo(-127, 106); g.lineTo(-127, 74); g.moveTo(-138, 86); g.lineTo(-127, 74); g.lineTo(-116, 86); } if (k === 1) { g.arc(-47, 84, 8, 0, 7); g.moveTo(-60, 106); g.quadraticCurveTo(-47, 88, -34, 106); } if (k === 2) for (const s of [-1, 1]) { g.moveTo(33 - s * 14, 75); g.lineTo(33 + s * 14, 103); } if (k === 3) { g.moveTo(98, 84); g.quadraticCurveTo(113, 70, 128, 84); g.lineTo(98, 84); g.moveTo(113, 84); g.lineTo(113, 104); } g.stroke(); }
        g.restore();
      }
      for (let k = 0; k < 90; k++) { const x = rnd() * w, y = rnd() * H, long = rnd.of(30, 210), up = rnd.of(-14, 14); g.lineWidth = rnd.of(0.8, 3); for (const [d, c] of [[0, `rgba(255,255,255,${rnd.of(0.15, 0.5)})`], [2.5, `rgba(60,66,70,${rnd.of(0.06, 0.2)})`]]) { g.strokeStyle = c; g.beginPath(); g.moveTo(x, y + d); g.quadraticCurveTo(x + long / 2, y + up + d, x + long, y + rnd.of(-5, 5) + d); g.stroke(); } }
      for (let k = 0; k < 24; k++) { const x = rnd() * w, y = rnd() * H, r = rnd.of(10, 60), s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(96,84,62,${rnd.of(0.08, 0.26)})`); s.addColorStop(1, 'rgba(96,84,62,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      g.restore();
    }
  }));
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  return { rollfilm: plain({ map: film, roughness: 0.34 }), rollend: plain({ map: end, roughness: 1 }), woolly: plain({ map: wool, roughness: 1 }) };
}
const ends = g => { const { uv, position: p } = g.attributes; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 2 / R, 0.5 + p.getY(i) / 2 / R); return g; };

// ---- One roll ----
// Around z, `long` m. brand = which film. bare = m of its length from which the film is gone
function roll(kit, rnd, at, long, { brand, wool, spin = rnd() * 6, lean = 0 }) {
  const seed = rnd() * 9, h = long / 2, N = 32, soft = [0.07, 0.11].map(() => rnd.of(0.8, 1.2));
  // The film goes over the edge and is drawn together there: folds that grow towards the hole. [m along z, r, how deep its folds are]
  const line = [[h - 0.034, 0.168, 1], [h - 0.012, 0.2, 0.9], [h - 0.001, 0.243, 0.6], [h - 0.012, 0.281, 0.3], [h - 0.045, R - 0.002, 0.12], [h * 0.62, R, 0], [h * 0.3, R - 0.003, 0]], all = [...line.map(([z, r, k]) => [-z, r, k]), [0, R - 0.001, 0], ...line.slice().reverse()];
  const skin = form((u, v) => {
    const q = v * (all.length - 1), i = min(all.length - 2, Math.floor(q)), f = q - i, [z, r, k] = all[i].map((a, j) => a + (all[i + 1][j] - a) * f), a = u * 2 * PI, s = z > 0 ? 1 : -1, fold = sin(a * 17 + seed * s) * 0.6 + sin(a * 29 + seed * 2) * 0.4;
    const bulge = 0.004 * sin(a * 2 + seed) + 0.0035 * sin(a * 3 + z * 6 + seed) * soft[0] + 0.002 * sin(z * 24 + a * 5), q2 = r + (1 - k) * bulge - 0.004 * (1 - k) + 0.011 * k * fold;
    return [cos(a) * q2, sin(a) * q2, z - s * 0.012 * k * (fold + 1)];
  }, N, all.length - 1, { round: false, shade: (u, v) => { const q = Math.round(v * (all.length - 1)), k = all[q][2]; return 1 - 0.16 * k * (1 - sin(u * 2 * PI * 17 + seed * (all[q][0] > 0 ? 1 : -1))); } });
  const { uv, position: p } = skin.attributes; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), 1 - (brand + 0.5 - p.getZ(i) / (long + 0.02) * 0.98) / BRANDS);
  kit.within(at, [lean, 0, spin], () => {
    kit.put('rollfilm', skin, [0, 0, 0], { uv: 'own', hit: 'cardboard' });
    // The end of the wool: the core stands out a little, every layer as it likes
    for (const s of [-1, 1]) { const push = rnd.of(-0.02, 0.03); kit.put('rollend', ends(form((u, v) => { const a = u * 2 * PI * s, r = (1 - v) * 0.232; return [cos(a) * r, sin(a) * r, s * (h - 0.03 + push * (1 - r / 0.232) ** 1.5 + 0.005 * sin(r * 160 - a * 1) * min(1, (0.232 - r) * 20))]; }, 22, 8)), [0, 0, 0], { uv: 'own', tint: shade(rnd, wool, 0.05), hit: 'cardboard' }); }
    // Tape where the film ends
    kit.put('plastic', form((u, v) => { const a = 0.2 + u * 0.24, z = (v - 0.5) * 0.09 + (rnd() - 0.5) * 0.002; return [cos(a) * (R + 0.0045), sin(a) * (R + 0.0045), z]; }, 4, 1), [0, 0, 0.2], { tint: '#b9a56a' });
  });
}
// Wool that hangs from the open roll at p over the one below it at q down the side, `wide` m along z
function hanging(kit, rnd, p, q, wide, wool) {
  const thick = 0.05, r = R + 0.004, points = [], add = (c, a) => points.push([c[0] + cos(a) * r, c[1] + sin(a) * r]);
  // Along the upper roll until the line that touches both, around the lower one, then down
  const t = atan2(q[1] - p[1], q[0] - p[0]) + PI / 2; for (let a = 2.2; a > t; a -= 0.16) add(p, a); for (let a = t; a > 0; a -= 0.14) add(q, a);
  const end = points.at(-1)[0]; for (let y = q[1] - 0.04; y > 0.2; y -= 0.05) points.push([end + 0.012 * sin(y * 17), y]); points.push([end + 0.02, 0.17], [end + 0.012, 0.15]);
  const n = points.length, m = 12, way = points.map((_, i) => { const [a, b] = [points[max(0, i - 1)], points[min(n - 1, i + 1)]], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / -l, (b[0] - a[0]) / l]; }), s = rnd() * 9;
  // Around it: the outer side there, the inner one back
  const g = form((u, v) => { const i = Math.round(v * (n - 1)), w = u * 2, back = w > 1, z = (back ? 2 - w : w) * 2 - 1, k = i / (n - 1), torn = k > 0.93 ? (sin(z * 9 + s) + sin(z * 23 + s)) * 0.018 : 0, out = back ? 0.002 : thick * (1 - 0.75 * abs(z) ** 8) * (k < 0.06 ? 0.3 + k * 11 : k > 0.97 ? 0.45 : 1) + 0.006 * sin(z * 7 + i * 0.9 + s) + 0.005 * sin(z * 19 + i * 1.7) + 0.004 * sin(z * 41 - i * 2.9 + s); return [points[i][0] + way[i][0] * out, points[i][1] + way[i][1] * out + torn, z * (wide / 2 + 0.006 * sin(i * 0.8 + s))]; }, 2 * m, n - 1, { round: true });
  const { uv, position: c } = g.attributes; for (let i = 0; i < uv.count; i++) uv.setXY(i, c.getZ(i) / 0.6, uv.getY(i) * n * 0.05 / 0.6);
  kit.put('woolly', g, [0, 0, 0], { uv: 'own', tint: wool });
}

// ---- The pallet ----
export function rolls(kit, rnd) {
  const [[w, , d]] = PIECES.rolls, brand = Math.floor(rnd() * BRANDS), wool = WOOL[brand], open = rnd() < 0.5, low = [-1, 0, 1].map(i => [i * 0.603, HIGH + R]), high = [-0.5, 0.5].map(i => [i * 0.603 + rnd.of(-0.01, 0.01), HIGH + R + 0.603 * 0.862]);
  for (const z of [-d / 2 + 0.06, 0, d / 2 - 0.06]) { for (const x of [-w / 2 + 0.09, 0, w / 2 - 0.09]) kit.box('ply', 0.145, 0.088, 0.1, [x, 0.02, z], { tint: shade(rnd, '#8f7a5a'), edge: 0.005, uv: 'grain', hit: 'wood' }); lumber(kit, rnd, [w, 0.1, 0.02], [0, 0.01, z], { turn: [-PI / 2, 0, 0], nails: 0 }); }
  for (let i = 0; i < 9; i++) lumber(kit, rnd, [d, rnd.of(0.095, 0.125), 0.022], [(i - 4) * (w - 0.12) / 8, 0.119, 0], { turn: [-PI / 2, 0, PI / 2] });
  // A sheet of foil under them, its edges stick out
  const s0 = rnd() * 9; kit.put('plastic', form((u, v) => { const x = (u - 0.5) * (w - 0.04), z = (0.5 - v) * (d + 0.02), k = max(0, abs(z) - d / 2 + 0.08) * 6; return [x, 0.1435 + k * (0.014 * sin(x * 13 + s0) - 0.02), z]; }, 26, 12), [0, 0, 0], { tint: '#50565a' });
  for (const at of low) roll(kit, rnd, [...at, rnd.of(-0.02, 0.02)], d - 0.05, { brand, wool });
  kit.within([0, 0, 0], open && rnd() < 0.5 ? PI : 0, () => {
    for (const [i, at] of high.entries()) roll(kit, rnd, [...at, rnd.of(-0.03, 0.03)], d - 0.05, { brand, wool, lean: rnd.of(-0.01, 0.01) });
    if (open) hanging(kit, rnd, high[1], low[2], 0.9, shade(rnd, wool, 0.05));
    else for (const z of [-0.33, 0.31]) {
      // A strap drawn tight around all of it, with a clip
      const line = hull([...low, ...high].map(([x, y]) => [x, y, R + 0.002]).concat([[-w / 2 + 0.03, 0.128, 0.004], [w / 2 - 0.03, 0.128, 0.004]]), 0.003), n = line.length, pos = [], index = []; line.forEach(([x, y], i) => { for (const u of [-1, 1]) pos.push(x, y, z + u * 0.008); const a = 2 * i, b = 2 * ((i + 1) % n); index.push(a, b, a + 1, b, b + 1, a + 1); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); kit.put('plastic', g, [0, 0, 0], { tint: '#1c1e20' });
      const top = line.reduce((a, b) => b[1] > a[1] ? b : a); kit.box('iron', 0.034, 0.004, 0.021, [min(0.1, top[0]), top[1], z], { tint: '#b4babc', edge: 0.001 });
      kit.put('plastic', sweep(curve([[0.12, top[1] + 0.002, z], [0.17, top[1] + 0.02, z + 0.01], [0.24, top[1] + 0.012, z + 0.03]], 8), 0.003, { seg: 4 }), [0, 0, 0], { tint: '#1c1e20' });
    }
  });
}
