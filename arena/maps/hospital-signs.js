// Signs of the hospital: over doors and the way to the lift. A folded sheet of enamel in an aluminium frame, bolted to the wall, with a block at its end, and what happened to it since: dents, a corner somebody bent, chipped paint, rust that runs down, shots, a bolt that gave way
//   signBoard(kit, rnd, { word: 'WARD', w: 1.24, h: 0.24, end: 'number' });   the wall is at z = 0, the middle of the sign at 0, 0
import * as THREE from 'three';
import { canvasTexture, dice } from '../../duel/maps/large/kit.js';

const { PI, abs, max, min, exp, floor, hypot } = Math, OUT = 0.034, FOLD = 0.02, FRAME = 0.011, GLYPHS = '0123456789', WORNS = 3;   // how far from the wall its face is, how deep its edge is folded back
const WIDE = {};   // the share of its row that a word takes
let ROWS = 1, NAMES = [];

// ---- What is painted on them, drawn once for the page
const lattice = dice(5309), GRID = Float32Array.from({ length: 4096 }, () => lattice());
function cloud(x, y) { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = (i, j) => GRID[(i & 63) + 64 * (j & 63)]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; }
// Paint that came off, one pattern under another: rust, a light rim of the undercoat, brown water under it, scratches
function wear(g, w, h) {
  const all = g.createImageData(w, h), high = h / WORNS, px = 1.24 / w;
  for (let n = 0; n < WORNS; n++) {
    const run = new Float32Array(w), rnd = dice(31 + n * 17);
    for (let j = 0; j < high; j++) for (let i = 0; i < w; i++) {
      const x = i * px + n * 5.3, y = j * px, side = min(i * px, 1.24 - i * px, y, (high - j) * px), o = ((n * high + j) * w + i) * 4;
      const fine = cloud(x * 110, y * 110), chip = 0.52 * cloud(x * 8, y * 8 + n) + 0.32 * cloud(x * 29, y * 29) + 0.16 * fine + 0.24 * exp(-side / 0.014), core = min(1, max(0, (chip - 0.775) / 0.03));
      run[i] = max(run[i] * (0.984 + 0.012 * cloud(x * 70, 3)), core * (0.35 + 0.65 * cloud(x * 120, 9)));
      const rim = min(1, max(0, (chip - 0.75) / 0.02)) * (1 - core), wet = run[i] * 0.55 * (1 - core), dust = 0.2 * cloud(x * 5, y * 14) + 0.1 * fine, dark = 0.45 + 0.75 * cloud(x * 55, y * 55 + 7);
      const a = max(core, rim * 0.7, wet, dust), c = core > 0.35 ? [92 * dark, 45 * dark, 24 * dark] : rim > 0.4 ? [176, 170, 152] : wet > dust ? [104, 58, 28] : [48, 40, 28];
      all.data.set([...c, a * 255], o);
    }
    g.putImageData(all, 0, 0);
    for (let k = 0; k < 9; k++) { const x = rnd() * w, y = (n + rnd()) * high, a = rnd.of(-0.5, 0.5), l = rnd.of(20, 130); g.save(); g.beginPath(); g.rect(0, n * high, w, high); g.clip(); g.strokeStyle = rnd() < 0.6 ? 'rgba(190,190,178,0.6)' : 'rgba(30,24,18,0.6)'; g.lineWidth = rnd.of(0.6, 1.6); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + a * l * 0.5 + 3, x + l, y + a * l); g.stroke(); g.restore(); }
  }
}
export function signMaterials(words, plain) {
  NAMES = words; ROWS = words.length + 1;
  const worn = canvasTexture(1024, 200 * WORNS, wear), over = o => plain({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, ...o });
  return {
    worn: over({ map: worn, roughness: 0.85 }),
    sign: over({ roughness: 0.55, map: canvasTexture(1024, 128 * ROWS, (g, w, h) => {
      const row = 128; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${row * 0.8}px "Barlow Condensed", "Arial Narrow", sans-serif`;
      words.forEach((t, i) => { WIDE[t] = min(0.96, g.measureText(t).width / w) + 0.02; g.fillText(t, w / 2, row * (i + 0.54), w * 0.96); });
      const y = row * words.length; [...GLYPHS].forEach((c, i) => g.fillText(c, 64 * i + 32, y + row * 0.54, 60));
      g.beginPath(); for (const [u, v] of [[0.92, 0.5], [0.5, 0.1], [0.5, 0.36], [0.08, 0.36], [0.08, 0.64], [0.5, 0.64], [0.5, 0.9]]) g.lineTo(640 + u * 128, y + v * row); g.fill();
      // Letters lose their paint where it came off, and get thin where hands and brooms went over them
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < ROWS; i++) { const n = i % WORNS, m = 200, s = i % 2 ? -1 : 1; g.save(); g.translate(s < 0 ? w : 0, row * i); g.scale(s, 1); g.globalAlpha = 0.8; g.drawImage(worn.image, 0, m * n + 14, 1024, m - 28, 0, 0, w, row); g.restore(); }
    }) })
  };
}
// Where in the picture: a word, a digit, the arrow
const at = (x0, x1, row) => (u, v) => [x0 + (x1 - x0) * u, 1 - (row + 1 - v) / ROWS], word = t => at(0.5 - WIDE[t] / 2, 0.5 + WIDE[t] / 2, NAMES.indexOf(t)), digit = n => at(n / 16, (n + 1) / 16, NAMES.length), arrow = () => at(10 / 16, 12 / 16, NAMES.length);

// Only the letters of a word on a flat piece `h` m high, of the material 'sign'
export function lettering(text, h) { const g = new THREE.PlaneGeometry(h * 8 * WIDE[text], h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, ...word(text)(uv.getX(i), uv.getY(i))); return g; }

// ---- What happened to one sign: how far out of its plane a point of it is
function harm(rnd, w, h) {
  const dents = Array.from({ length: floor(rnd() * 4) }, () => [rnd.of(-0.5, 0.5) * w, rnd.of(-0.5, 0.5) * h, rnd.of(0.03, 0.09), rnd.of(0.005, 0.014)]), bent = rnd() < 0.42 ? { x: rnd() < 0.5 ? -1 : 1, y: rnd() < 0.6 ? -1 : 1, far: rnd.of(0.07, 0.15), up: rnd.of(0.5, 1.1) } : null, bow = rnd.of(-0.004, 0.004);
  return (x, y) => {
    let z = bow * (1 - (2 * x / w) ** 2);
    for (const [a, b, r, deep] of dents) z -= deep * exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r));
    z = max(z, 0.004 - FOLD * 0.6);
    if (!bent) return [x, y, z];
    const s = max(0, bent.far - (w / 2 - bent.x * x) * 0.6 - (h / 2 - bent.y * y) * 0.8);   // behind the line where it was bent
    return [x - bent.x * s * 0.2 * bent.up, y - bent.y * s * 0.3 * bent.up, z + s * bent.up * (0.6 + 2 * s)];
  };
}
// end = what is on the block at its end: 'number' of the room, 'left', 'right' or 'down' = an arrow
export function signBoard(kit, rnd, { word: text, w, h, red = false, end }) {
  const shape = harm(rnd, w, h), [paint, block, ink] = red ? ['#7d2418', '#d8d2c0', '#f0e6da'] : rnd.pick([['#2c5a54', '#d2d6c8', '#e4efe6'], ['#2c5a54', '#d2d6c8', '#e4efe6'], ['#31536a', '#d4d6ce', '#e6eef2']]);
  // A piece of its face, `lift` m over it
  const skin = (name, x, y, a, b, lift, tint, { uv, steps = 0.055, o = {} } = {}) => {
    const g = new THREE.PlaneGeometry(a, b, max(1, Math.round(a / steps)), max(1, Math.round(b / steps))), p = g.attributes.position, t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const [u, v, z] = shape(x + p.getX(i), y + p.getY(i)); p.setXYZ(i, u, v, z + lift); if (uv) t.setXY(i, ...uv(t.getX(i), t.getY(i))); }
    g.computeVertexNormals(); kit.put(name, g, [0, 0, OUT], { tint, uv: uv ? 'own' : 'metres', ...o });
  };
  const round = (name, r, long, [x, y, z], tint, seg = 12) => kit.put(name, new THREE.CylinderGeometry(r, r, long, seg).rotateX(PI / 2), [x, y, z], { tint });
  const bolts = [-1, 1].flatMap(s => [-1, 1].map(t => [s * (w / 2 - 0.045), t * (h / 2 - 0.035)])), loose = rnd() < 0.3 ? (rnd() < 0.5 ? -1 : 1) : 0, still = -loose * (w / 2 - 0.045);
  // Rails on the wall, they stay where they are when the sign comes off
  for (const s of [-1, 1]) { kit.box('chrome', 0.03, h - 0.02, 0.012, [s * (w / 2 - 0.045), -h / 2 + 0.01, 0.006], { edge: 0.002, tint: '#8f9594' }); }
  if (loose) { kit.box('card', w * 0.94, h * 0.9, 0.002, [0, -h * 0.45, 0.001], { edge: 0, tint: '#b9bcae' }); for (const t of [-1, 1]) round('dark', 0.005, 0.004, [loose * (w / 2 - 0.045), t * (h / 2 - 0.035), 0.0125], '#fff', 8); }
  kit.within([still, 0, 0], loose ? [0, loose * -0.012, -loose * rnd.of(0.05, 0.15)] : [0, 0, rnd.of(-0.008, 0.008)], () => kit.within([-still, 0, 0], 0, () => {
    skin('steel', 0, 0, w, h, 0, paint);
    // Its edge is folded back
    for (const [x, y, dx, dy, n] of [[0, h / 2, -1, 0, w], [0, -h / 2, 1, 0, w], [-w / 2, 0, 0, -1, h], [w / 2, 0, 0, 1, h]]) {
      const g = new THREE.PlaneGeometry(1, 1, Math.round(n / 0.055), 1), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const k = p.getX(i) * n, [a, b, z] = shape(x + dx * k, y + dy * k); p.setXYZ(i, a, b, z - (p.getY(i) > 0 ? 0 : FOLD)); }
      g.index.array.reverse();
      g.computeVertexNormals(); kit.put('steel', g, [0, 0, OUT], { tint: paint });
    }
    // The frame stands a little over it, its inner side catches the light
    for (const s of [-1, 1]) { skin('chrome', 0, s * (h - FRAME) / 2, w, FRAME, 0.0035, '#9ba19f'); skin('chrome', s * (w - FRAME) / 2, 0, FRAME, h - 2 * FRAME, 0.0035, '#9ba19f'); }
    for (const s of [-1, 1]) skin('dark', 0, s * (h / 2 - FRAME - 0.0015), w - 2 * FRAME, 0.003, 0.0008, '#fff');
    // The block: at the end where the arrow goes, else on the left
    const inner = h - 2 * FRAME - 0.012, side = end === 'right' ? 1 : -1, size = inner * 1.05, bx = side * (w / 2 - FRAME - 0.006 - size / 2), lost = end === 'number' && rnd() < 0.16;
    if (lost) skin('steel', bx, 0, size, inner, 0.0012, '#5a4a3c');   // only glue is left of it
    else {
      skin('steel', bx, 0, size, inner, 0.0045, block);
      for (const s of [-1, 1]) skin('dark', bx + s * size / 2, 0, 0.004, inner, 0.002, '#fff');
      const dark = red ? '#6d1c12' : '#22302f';
      if (end === 'number') [1 + floor(rnd() * 4), floor(rnd() * 4), floor(rnd() * 10)].forEach((n, i) => skin('sign', bx + (i - 1) * size * 0.27, 0, size * 0.3, size * 0.6, 0.0065, dark, { uv: digit(n) }));
      else { const turn = { right: (u, v) => [u, v], left: (u, v) => [1 - u, v], down: (u, v) => [1 - v, u] }[end]; skin('sign', bx, 0, size * 0.76, size * 0.76, 0.0065, dark, { uv: (u, v) => arrow()(...turn(u, v)) }); }
    }
    // The word fills what is left
    const room = w - 2 * FRAME - size - 0.11, wide = 8 * WIDE[text], tall = min(room / wide, inner);
    skin('sign', -side * (size + 0.012) / 2, 0, tall * wide, tall, 0.003, ink, { uv: word(text) });
    const n = floor(rnd() * WORNS), a = rnd() < 0.5, b = rnd() < 0.25;
    skin('worn', 0, 0, w, h, 0.0085, '#fff', { uv: (u, v) => [a ? 1 - u : u, 1 - (n + 1 - (b ? 1 - v : v)) / WORNS] });
    // Bolts. Where it came off the wall there are only holes
    for (const [x, y] of bolts) {
      const [u, v, z] = shape(x, y);
      if (loose && Math.sign(x) === loose) { round('dark', 0.0075, 0.002, [u, v, OUT + z + 0.009], '#fff', 10); continue; }
      round('chrome', 0.0125, 0.003, [u, v, OUT + z + 0.0075], '#8a8f8d', 14); kit.put('chrome', new THREE.CylinderGeometry(0.0075, 0.0085, 0.007, 6).rotateX(PI / 2), [u, v, OUT + z + 0.012], { tint: '#6f6a62', turn: [0, 0, rnd() * 3] });
      round('steel', 0.009, OUT - 0.01, [u, v, OUT / 2], '#6d7370', 8);
    }
    // Shots: bare metal around a hole
    if (rnd() < 0.28) for (let i = 0, cx = rnd.of(-0.3, 0.3) * w; i < 1 + floor(rnd() * 3); i++) {
      const x = cx + rnd.of(-0.14, 0.14), y = rnd.of(-0.36, 0.36) * h, [u, v, z] = shape(x, y), g = new THREE.CylinderGeometry(0.0065, 0.017, 0.006, 11, 1, true).rotateX(PI / 2), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const j = 0.8 + 0.4 * GRID[(k % 12) + i * 12]; p.setX(k, p.getX(k) * j); p.setY(k, p.getY(k) * j); }
      kit.put('chrome', g, [u, v, OUT + z + 0.01], { tint: '#a9aeac' }); round('dark', 0.0075, 0.002, [u, v, OUT + z + 0.0115], '#fff', 10);
    }
  }));
}
