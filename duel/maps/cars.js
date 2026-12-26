// Parked cars computed in code, no files: a skin over cross sections along the car, painted by drawings from the side, the top, the front and the back.
// Metres, the front looks to -Z, wheels stand on y 0. const car = carShape('sedan'); car.body, car.parts [[geometry, material name, x, y, z, turn]], car.solids [{ min, max }]
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, turned } from 'engine';

const { min, max, abs, sqrt, PI } = Math, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => max(a, min(b, v));
// Smooth line through points [[z, y], ...] that never swings over them
function curve(points) {
  const n = points.length, d = points.slice(1).map(([z, y], i) => (y - points[i][1]) / (z - points[i][0]));
  const t = points.map((_, i) => i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return z => {
    if (z <= points[0][0]) return points[0][1];
    if (z >= points[n - 1][0]) return points[n - 1][1];
    let i = 0; while (z > points[i + 1][0]) i++;
    const h = points[i + 1][0] - points[i][0], k = (z - points[i][0]) / h, q = k * k, c = q * k;
    return (2 * c - 3 * q + 1) * points[i][1] + (c - 2 * q + k) * h * t[i] + (3 * q - 2 * c) * points[i + 1][1] + (c - q) * h * t[i + 1];
  };
}

// top and belt = heights along the car: the middle of the roof and the line under the windows. screen, rear = [z, z] of the front and the rear window, side = [z, z] of the side windows with pillars between, doors = gaps
const KINDS = {
  sedan: {
    long: 4.66, wide: 1.83, wheel: 0.33, axles: [-1.42, 1.36], low: 0.21,
    top: [[-2.33, 0.68], [-2.1, 0.79], [-1.5, 0.9], [-0.98, 0.97], [-0.5, 1.23], [-0.1, 1.4], [0.35, 1.445], [0.85, 1.39], [1.35, 1.19], [1.72, 1.06], [2.15, 1.03], [2.33, 0.98]],
    belt: [[-2.33, 0.62], [-1.9, 0.75], [-1, 0.88], [0, 0.92], [1.3, 0.96], [2.33, 0.92]],
    screen: [-0.98, -0.16], rear: [0.86, 1.66], side: [-0.84, 1.42], pillars: [[0.17, 0.26], [1.02, 1.08]], doors: [-0.98, 0.215, 1.2], cabin: [-0.55, 1.35], mirror: -0.62
  },
  hatch: {
    long: 4.12, wide: 1.78, wheel: 0.315, axles: [-1.24, 1.3], low: 0.2,
    top: [[-2.06, 0.7], [-1.85, 0.83], [-1.4, 0.94], [-0.98, 1.02], [-0.5, 1.29], [-0.12, 1.45], [0.4, 1.5], [1.2, 1.46], [1.6, 1.38], [1.86, 1.1], [2.0, 0.98], [2.06, 0.94]],
    belt: [[-2.06, 0.64], [-1.6, 0.81], [-0.9, 0.92], [0.4, 0.97], [1.5, 1.02], [2.06, 0.9]],
    screen: [-0.98, -0.16], rear: [1.6, 1.87], side: [-0.84, 1.5], pillars: [[0.17, 0.26], [1.02, 1.12]], doors: [-0.96, 0.215, 1.1], cabin: [-0.55, 1.8], mirror: -0.6
  },
  van: {
    long: 4.95, wide: 1.94, wheel: 0.34, axles: [-1.58, 1.5], low: 0.24,
    top: [[-2.475, 0.86], [-2.3, 1.0], [-1.85, 1.16], [-1.62, 1.3], [-1.25, 1.62], [-0.98, 1.83], [-0.5, 1.94], [1, 1.96], [2.3, 1.93], [2.42, 1.86], [2.475, 1.8]],
    belt: [[-2.475, 0.76], [-2.1, 0.94], [-1.5, 1.06], [0, 1.1], [2.475, 1.1]],
    screen: [-1.72, -1.02], rear: [2.44, 2.475], side: [-1.58, -0.32], pillars: [[-1.27, -1.23]], doors: [-1.5, -0.28, 1.0], cabin: [-1.35, 2.475], mirror: -1.3, tall: true
  },
  // Only seen from far, see arena/maps/outside/cars.js
  ambulance: {
    long: 5.9, wide: 2.04, wheel: 0.36, axles: [-1.98, 1.72], low: 0.28,
    top: [[-2.95, 0.98], [-2.76, 1.14], [-2.35, 1.3], [-2.1, 1.42], [-1.6, 1.98], [-1.28, 2.32], [-0.95, 2.5], [-0.4, 2.58], [1, 2.6], [2.75, 2.57], [2.88, 2.5], [2.95, 2.42]],
    belt: [[-2.95, 0.88], [-2.6, 1.06], [-2, 1.24], [-0.6, 1.34], [2.95, 1.34]],
    screen: [-2.16, -1.34], rear: [2.92, 2.95], side: [-1.98, -0.86], pillars: [[-1.66, -1.62]], doors: [-1.9, -0.8, 0.5], cabin: [-1.7, 2.95], mirror: -1.75, tall: true, livery: true
  }
};
const FINE = { pixels: 420, along: 84, end: 7, side: 16, glass: 7, roof: 14 };   // per metre of the drawing, and pieces of the skin: along the car, in the round of each end, from the sill to the windows, over the windows, over the roof
const known = new Map();

// more = less of FINE for one that is only seen from far
export function carShape(kind, more = {}) {
  const key = kind + JSON.stringify(more), { pixels: PIXELS, along: N, end: E, side: SIDE, glass: PANE, roof: ROOF } = { ...FINE, ...more };
  if (known.has(key)) return known.get(key);
  const K = KINDS[kind], front = -K.long / 2, back = -front, half = K.wide / 2, R = K.wheel, top = curve(K.top), belt = curve(K.belt), high = max(...K.top.map(p => p[1]));
  const width = z => { const a = clamp((front + 0.75 - z) / 0.75), b = clamp((z - back + 0.55) / 0.55); return half * (1 - 0.2 * a ** 2.4 - 0.12 * b ** 2.4); };
  // Half of a cross section from the sill to the middle of the roof
  const roofEdge = z => { const g = max(0.02, top(z) - belt(z)); return width(z) - 0.045 - g * (K.tall ? 0.13 : 0.4); };
  function section(z) {
    const w = width(z), yl = belt(z), yt = max(top(z), yl + 0.02), g = yt - yl, out = [];
    for (let i = 0; i <= SIDE; i++) {
      const t = i / SIDE, y = mix(K.low, yl, t);
      // Tucked in at the sill, a line along the doors, over the wheels a little wider
      let x = w * (1 - 0.075 * clamp(1 - t * 3.2) ** 2 - 0.03 * clamp((t - 0.72) / 0.28) ** 2) + 0.009 * Math.exp(-(((t - 0.76) / 0.05) ** 2));
      for (const a of K.axles) x += 0.018 * Math.exp(-(((z - a) / 0.34) ** 2)) * clamp(1.4 - abs(y - R) * 1.6);
      out.push([x, y]);
    }
    const start = out[SIDE][0], xr = roofEdge(z), yr = yl + g * 0.84;
    for (let i = 1; i <= PANE; i++) { const t = i / PANE; out.push([mix(start - 0.02 * min(1, t * 3), xr, t) + Math.sin(t * PI) * 0.018 * min(1, g * 2), mix(yl + 0.012 * min(1, t * 3), yr, t)]); }
    for (let i = 1; i <= ROOF; i++) { const a = i / ROOF * PI / 2; out.push([xr * max(0, Math.cos(a)) ** 0.62, yr + (yt - yr) * Math.sin(a) ** 0.8]); }
    return out;
  }
  // Skin: sections closer to each other at both ends, which are rounded
  const stations = [], ROUND = 0.11;
  for (let i = 0; i <= E; i++) stations.push(front + ROUND * (1 - Math.cos(i / E * PI / 2)));
  for (let i = 1; i < N; i++) stations.push(mix(front + ROUND, back - ROUND, i / N));
  for (let i = 0; i <= E; i++) stations.push(back - ROUND * (1 - Math.sin(i / E * PI / 2)));
  const rows = stations.map(z => {
    const d = min(z - front, back - z), inset = d < ROUND ? ROUND - sqrt(max(0, ROUND ** 2 - (ROUND - d) ** 2)) : 0, s = section(z), mid = (s[0][1] + s.at(-1)[1]) / 2;
    const one = s.map(([x, y]) => { const f = y - mid, hh = s.at(-1)[1] - mid; return [max(0, x - inset * clamp(x / 0.2)), mid + f * (1 - inset / hh), z]; });
    return [...one, ...one.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])];
  });
  const position = [], M = rows[0].length, quad = (a, b, c, d) => position.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < M; j++) quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
  for (const [row, way] of [[rows[0], -1], [rows.at(-1), 1]]) {
    // Ends: rings to the middle, a little domed
    const mid = (row[0][1] + row[(M - 1) / 2][1]) / 2, ring = k => row.map(([x, y, z]) => [x * k, mid + (y - mid) * k, z + way * 0.035 * (1 - k * k)]), rings = [1, 0.85, 0.6, 0.3, 0.001].map(ring);
    for (let r = 0; r < 4; r++) for (let j = 0; j < M; j++) { const n = (j + 1) % M, [a, b, c, d] = [rings[r][j], rings[r][n], rings[r + 1][n], rings[r + 1][j]]; if (way < 0) quad(a, d, c, b); else quad(a, b, c, d); }
  }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo = mergeVertices(geo, 1e-4); geo.computeVertexNormals();
  geo = geo.toNonIndexed();

  // Where each view lies in the drawing, metres
  const paperW = K.long + 0.1, hs = high + 0.1, ws = K.wide + 0.1, paperH = 2 * hs + ws, p = geo.attributes.position, uv = new Float32Array(p.count * 2), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const VIEWS = { side: [K.long / 2 + 0.05, hs - 0.05], top: [K.long / 2 + 0.05, hs + ws / 2], front: [ws / 2, 2 * hs + ws - 0.05], back: [ws * 1.5 + 0.02, 2 * hs + ws - 0.05] };
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const n = e1.subVectors(b, a).cross(e2.subVectors(c, a)).normalize(), y = (a.y + b.y + c.y) / 3;
    const view = abs(n.x) > 0.62 || abs(n.x) > abs(n.y) && abs(n.x) > abs(n.z) ? 'side' : abs(n.z) > n.y ? n.z < 0 ? 'front' : 'back' : 'top', [ox, oy] = VIEWS[view];
    [a, b, c].forEach((v, k) => {
      const [x, h] = view === 'side' ? [v.z, -v.y] : view === 'top' ? [v.z, v.x] : [view === 'front' ? -v.x : v.x, -v.y];
      uv[(i + k) * 2] = (ox + x) / paperW; uv[(i + k) * 2 + 1] = 1 - (oy + h) / paperH;
    });
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));

  // --- Drawing: colour with holes for the wheels, and red = share of the paint of the car, green = roughness, blue = metal
  const canvas = () => Object.assign(document.createElement('canvas'), { width: Math.round(paperW * PIXELS), height: Math.round(paperH * PIXELS) }), C = canvas(), X = canvas(), g = C.getContext('2d'), x = X.getContext('2d'), both = [g, x];
  const PAINT = ['#ffffff', 'rgb(255,82,0)'], GLASS = ['#0b0e10', 'rgb(0,10,0)'], GAP = ['#0a0a0b', 'rgb(0,200,0)'], TRIM = ['#17181a', 'rgb(0,150,0)'], CHROME = ['#c9ccd0', 'rgb(0,40,255)'], RED = ['#8c0a0c', 'rgb(0,26,0)'], LENS = ['#aeb6bd', 'rgb(0,18,120)'], AMBER = ['#c25a08', 'rgb(0,30,0)'], WHITE = ['#e4e5e2', 'rgb(0,90,0)'];
  const each = fn => both.forEach((q, i) => { q.save(); fn(q, i); q.restore(); });
  each((q, i) => { q.fillStyle = PAINT[i]; q.fillRect(0, 0, C.width, C.height); });
  // Draws in metres of one view, y up
  const view = (name, fn) => each((q, i) => { const [ox, oy] = VIEWS[name]; q.scale(PIXELS, PIXELS); q.translate(ox, oy); if (name !== 'top') q.scale(1, -1); q.lineJoin = q.lineCap = 'round'; fn(q, i); });
  const shape = (q, points, style, i, round = 0) => { q.beginPath(); points.forEach(([u, v], k) => k ? q.lineTo(u, v) : q.moveTo(u, v)); q.closePath(); q.fillStyle = q.strokeStyle = style[i]; q.fill(); if (round) { q.lineWidth = round * 2; q.stroke(); } };
  const line = (q, points, style, i, wide = 0.006) => { q.beginPath(); points.forEach(([u, v], k) => k ? q.lineTo(u, v) : q.moveTo(u, v)); q.strokeStyle = style[i]; q.lineWidth = wide; q.stroke(); };
  const bar = (q, u, v, w, h, style, i, r = 0.02) => { q.beginPath(); q.roundRect(u - w / 2, v - h / 2, w, h, min(r, w / 2, h / 2)); q.fillStyle = style[i]; q.fill(); };
  const range = (from, to, n = 30) => Array.from({ length: n + 1 }, (_, i) => mix(from, to, i / n)), up = z => belt(z) + (top(z) - belt(z)) * 0.8;

  // Of an ambulance: both sides use the same drawing, so nothing on it may be read
  const livery = (q, i) => {
    const paint = c => [c, 'rgb(0,70,0)'], z0 = K.doors[1] + 0.06, z1 = back - 0.12, size = 0.27;
    q.fillStyle = paint('#a81a14')[i]; q.fillRect(front + 0.5, 0.86, K.long - 0.6, 0.2);
    for (let z = z0, n = 0; z < z1 - 0.1; z += size, n++) for (const row of [0, 1]) { q.fillStyle = paint((n + row) % 2 ? '#c9b21c' : '#1d6b3a')[i]; q.fillRect(z, 1.1 + row * 0.2, min(size, z1 - z), 0.2); }
    for (const a of [0, PI / 3, -PI / 3]) { q.save(); q.translate(1.55, 1.98); q.rotate(a); q.fillStyle = paint('#1f4f9c')[i]; q.fillRect(-0.075, -0.27, 0.15, 0.54); q.restore(); }
  };
  view('side', (q, i) => {
    // Sill and bumpers without paint
    q.fillStyle = TRIM[i]; q.fillRect(front - 0.05, 0, K.long + 0.1, K.low + 0.075);
    const [z0, z1] = K.side, zs = range(z0, z1), glass = [...zs.map(z => [z, belt(z) + 0.03]), ...zs.reverse().map(z => [z, max(belt(z) + 0.032, up(z))])];
    shape(q, glass, TRIM, i, 0.022); shape(q, glass, GLASS, i);
    for (const [s0, s1] of K.pillars) shape(q, [[s0, belt(s0) + 0.02], [s1, belt(s1) + 0.02], [s1, up(s1) + 0.01], [s0, up(s0) + 0.01]], TRIM, i);
    const least = K.low + 0.1;
    K.doors.forEach((z, n) => {
      const last = n === K.doors.length - 1, over = belt(z) + 0.01, rear = K.axles[1] - R - 0.06, points = last && !K.tall ? [[z, over], [z - 0.02, 0.8], [rear - 0.05, 0.62], [rear - 0.08, least]] : [[z, over], [z + 0.015, 0.7], [z, least]];
      line(q, points, GAP, i); if (i === 0) { q.globalAlpha = 0.25; line(q, points.map(([u, v]) => [u + 0.006, v]), ['#fff'], 0, 0.003); q.globalAlpha = 1; }
    });
    line(q, [[K.doors[0], least], [(K.tall ? K.doors[2] : K.axles[1] - R - 0.13), least]], GAP, i);
    if (K.tall) { const lid = high - 0.14; line(q, [[K.doors[1], belt(0) + 0.01], [K.doors[1], lid]], GAP, i); line(q, [[K.doors[2], belt(1)], [K.doors[2], lid], [K.doors[1], lid]], GAP, i); if (!K.livery) line(q, [[-0.2, 1.02], [2.3, 1.02]], TRIM, i, 0.03); }
    if (K.livery) livery(q, i);
    line(q, [[front + 0.42, K.low], [front + 0.46, 0.62]], GAP, i); line(q, [[back - 0.4, K.low], [back - 0.42, 0.66]], GAP, i);   // bumpers
    line(q, range(front + 0.3, K.doors[0], 10).map(z => [z, belt(z) - 0.005]), GAP, i);   // bonnet
    // Lamps go around the corner
    const yl = belt(front + 0.2);
    shape(q, [[front - 0.05, yl - 0.15], [front + 0.16, yl - 0.13], [front + 0.4, yl - 0.01], [front + 0.2, yl - 0.035], [front - 0.05, yl - 0.05]], GLASS, i, 0.008);
    shape(q, [[front + 0.05, yl - 0.125], [front + 0.16, yl - 0.115], [front + 0.28, yl - 0.055], [front + 0.1, yl - 0.065]], LENS, i);
    if (K.tall) shape(q, [[back + 0.05, 0.86], [back - 0.09, 0.86], [back - 0.07, 1.5], [back + 0.05, 1.5]], RED, i, 0.006);
    else shape(q, [[back + 0.05, 0.72], [back - 0.2, 0.75], [back - 0.32, 0.86], [back + 0.05, 0.88]], RED, i, 0.008);
    bar(q, back - 1.02 + (K.tall ? 0.25 : 0), 0.78, 0.15, 0.15, GAP, i, 0.04); bar(q, back - 1.02 + (K.tall ? 0.25 : 0), 0.78, 0.138, 0.138, PAINT, i, 0.036);   // fuel
    // Holes for the wheels, with a dark edge
    for (const z of K.axles) { q.beginPath(); q.arc(z, R, R + 0.062, 0, 7); q.strokeStyle = TRIM[i]; q.lineWidth = 0.05; q.stroke(); q.globalCompositeOperation = i ? 'source-over' : 'destination-out'; q.beginPath(); q.arc(z, R, R + 0.055, 0, 7); q.fillStyle = '#000'; q.fill(); q.globalCompositeOperation = 'source-over'; }
  });
  // Front and rear windows are drawn from the top and from their end, whichever of them a part of the skin uses
  const windows = [[K.screen, 'front'], [K.rear, 'back']];
  view('top', (q, i) => {
    for (const [[z0, z1], end] of windows) {
      if (K.tall && end === 'back') continue;
      const zs = range(z0, z1), pane = [...zs.map(z => [z, roofEdge(z) - 0.035]), ...zs.reverse().map(z => [z, -roofEdge(z) + 0.035])];
      shape(q, pane, TRIM, i, 0.02); shape(q, pane, GLASS, i);
    }
    const c0 = front + 0.12, c1 = K.screen[0] - 0.05, w = z => width(z) - 0.1;
    for (const s of [-1, 1]) { line(q, range(c0, c1, 12).map(z => [z, s * w(z)]), GAP, i); line(q, range(c0 + 0.25, c1, 8).map(z => [z, s * (w(z) - 0.24 - (z - c0) * 0.05)]), ['rgba(0,0,0,0.16)', 'rgba(0,0,0,0)'], i, 0.014); }
    shape(q, [[c1, -w(c1)], [c1 + 0.05, -w(c1)], [c1 + 0.05, w(c1)], [c1, w(c1)]], TRIM, i);
    if (kind === 'sedan') { const t = K.rear[1] + 0.06; line(q, [[t, -0.72], [t, 0.72]], GAP, i); for (const s of [-1, 1]) line(q, [[t, s * 0.72], [back - 0.05, s * 0.68]], GAP, i); }
    if (K.tall) for (const z of [-0.3, 0.4, 1.1, 1.8]) line(q, [[z, -0.7], [z, 0.7]], ['rgba(0,0,0,0.22)', 'rgba(0,0,0,0)'], i, 0.02);
  });
  const plate = (q, i, y, text) => { bar(q, 0, y, 0.54, 0.125, TRIM, i, 0.012); bar(q, 0, y, 0.52, 0.11, WHITE, i, 0.01); if (i) return; q.fillStyle = '#1c3f94'; q.fillRect(-0.26, y - 0.055, 0.042, 0.11); q.save(); q.translate(0.02, y - 0.032); q.scale(0.001, -0.001); q.fillStyle = '#111'; q.font = '600 88px Barlow Condensed, Arial Narrow, sans-serif'; q.textAlign = 'center'; q.fillText(text, 0, 0); q.restore(); };
  const pane = (q, i, [z0, z1]) => { const zs = range(z0, z1), at = z => [roofEdge(z) - 0.035, belt(z) + (top(z) - belt(z)) * 0.93]; const list = [...zs.map(z => at(z)), ...zs.reverse().map(z => { const [u, v] = at(z); return [-u, v]; })]; shape(q, list, TRIM, i, 0.02); shape(q, list, GLASS, i); };
  view('front', (q, i) => {
    pane(q, i, K.screen);
    const yl = belt(front + 0.2), w = half * 0.98;
    q.fillStyle = TRIM[i]; q.fillRect(-half, 0, K.wide, K.low + 0.06);
    bar(q, 0, 0.36, 1.12, 0.14, GAP, i, 0.05);
    for (let k = -8; k <= 8; k++) line(q, [[k * 0.062, 0.3], [k * 0.062, 0.42]], TRIM, i, 0.008);
    bar(q, 0, yl - 0.105, 0.86, 0.115, CHROME, i, 0.03); bar(q, 0, yl - 0.105, 0.838, 0.095, GAP, i, 0.025);
    for (const k of [-0.03, 0, 0.03]) line(q, [[-0.4, yl - 0.105 + k], [0.4, yl - 0.105 + k]], TRIM, i, 0.01);
    bar(q, 0, yl - 0.1, 0.1, 0.1, CHROME, i, 0.05); bar(q, 0, yl - 0.1, 0.06, 0.06, GAP, i, 0.03);
    for (const s of [-1, 1]) {
      shape(q, [[s * 0.47, yl - 0.13], [s * 0.52, yl - 0.055], [s * w, yl - 0.035], [s * w, yl - 0.15]], GLASS, i, 0.012);
      for (const u of [0.565, 0.665]) { bar(q, s * u, yl - 0.096, 0.076, 0.058, CHROME, i, 0.03); bar(q, s * u, yl - 0.096, 0.05, 0.036, LENS, i, 0.02); }
      line(q, [[s * 0.52, yl - 0.138], [s * w, yl - 0.146]], WHITE, i, 0.01);
      bar(q, s * 0.68, 0.37, 0.15, 0.07, GAP, i, 0.03); bar(q, s * 0.68, 0.37, 0.055, 0.055, LENS, i, 0.03);
    }
    if (K.livery) { q.fillStyle = ['#a81a14', 'rgb(0,70,0)'][i]; q.fillRect(-half, 1.0, K.wide, 0.1); }
    plate(q, i, 0.49, { sedan: '4B7 1938', hatch: '7B3 5062', van: '2B9 6417', ambulance: '1A5 1550' }[kind]);
  });
  view('back', (q, i) => {
    if (K.tall) { const pane_ = high - 0.49; for (const s of [-1, 1]) { bar(q, s * 0.36, pane_, 0.56, 0.42, TRIM, i, 0.06); bar(q, s * 0.36, pane_, 0.52, 0.38, GLASS, i, 0.05); shape(q, [[s * 0.76, 0.86], [s * 0.98, 0.86], [s * 0.98, 1.5], [s * 0.78, 1.5]], RED, i, 0.01); bar(q, s * 0.86, 1.2, 0.16, 0.09, AMBER, i, 0.01); } line(q, [[0, 0.5], [0, high - 0.08]], GAP, i, 0.01); bar(q, 0.12, 1.02, 0.13, 0.035, TRIM, i); }
    else {
      pane(q, i, K.rear);
      for (const s of [-1, 1]) { shape(q, [[s * 0.46, 0.75], [s * 0.5, 0.86], [s * 0.95, 0.88], [s * 0.95, 0.72]], RED, i, 0.012); bar(q, s * 0.62, 0.8, 0.18, 0.035, AMBER, i, 0.01); line(q, [[s * 0.52, 0.845], [s * 0.94, 0.855]], ['#d83a30', RED[1]], i, 0.012); }
      line(q, [[-0.7, 0.62], [0.7, 0.62]], GAP, i);
      bar(q, 0, 0.88, 0.09, 0.09, CHROME, i, 0.045);
    }
    if (K.livery) for (let n = 0; n < 12; n++) { shape(q, [[-half + n * 0.18, 0.8], [-half + n * 0.18 + 0.09, 0.8], [-half + n * 0.18 + 0.19, 1.35], [-half + n * 0.18 + 0.1, 1.35]], ['#a81a14', 'rgb(0,70,0)'], i); }
    q.fillStyle = TRIM[i]; q.fillRect(-half, 0, K.wide, K.low + 0.16);
    for (const s of [-1, 1]) bar(q, s * 0.72, 0.42, 0.14, 0.04, RED, i, 0.01);
    plate(q, i, K.tall ? 0.72 : 0.72, { sedan: '4B7 1938', hatch: '7B3 5062', van: '2B9 6417', ambulance: '1A5 1550' }[kind]);
  });
  // Dust and road dirt at the bottom
  view('side', (q, i) => { if (i) return; q.globalCompositeOperation = 'source-atop'; const d = q.createLinearGradient(0, 0.15, 0, 0.75); d.addColorStop(0, 'rgba(74,68,58,0.5)'); d.addColorStop(1, 'rgba(74,68,58,0)'); q.fillStyle = d; q.fillRect(front - 0.05, 0, K.long + 0.1, 0.8); });
  const texture = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, map = texture(C, true), mixed = texture(X);

  // --- Parts: [geometry, material, x, y, z, turn]
  const parts = [], tub = half - 0.27;
  parts.push([box(2 * tub, 0.5, K.long - 0.3, 0), 'under', 0, 0.45, 0]);
  for (const z of [front + 0.32, 0, back - 0.32]) { const long = z ? 0.44 : K.axles[1] - K.axles[0] - 2 * R - 0.14, at = z || (K.axles[0] + K.axles[1]) / 2; parts.push([box(K.wide - (z ? 0.5 : 0.2), 0.05, long, 0), 'under', 0, K.low + 0.03, at]); }
  for (const z of K.axles) for (const s of [-1, 1]) for (const [geo, mat] of wheelShape(R)) parts.push([geo, mat, s * (half - 0.125), R, z, s > 0 ? PI / 2 : -PI / 2]);
  for (const s of [-1, 1]) {
    const zm = K.mirror, ym = belt(zm) + 0.09;
    parts.push([box(0.2, K.tall ? 0.24 : 0.135, 0.1, 0.045, 4), 'trim', s * (half + 0.075), ym + (K.tall ? 0.06 : 0), zm]);
    parts.push([box(0.1, 0.03, 0.05, 0.01), 'trim', s * (half - 0.03), ym - 0.045, zm]);
    for (const d of K.doors.slice(1)) parts.push([box(0.022, 0.028, 0.19, 0.01, 3), 'trim', s * (width(d - 0.17) + 0.004), belt(d) - 0.115, d - 0.17]);
  }
  for (const u of [-0.42, 0.18]) parts.push([box(0.56, 0.012, 0.016, 0.003), 'trim', u + 0.1, top(K.screen[0] + 0.05) + 0.015, K.screen[0] + 0.045]);
  const box3 = (x, y0, y1, z0, z1) => ({ min: new THREE.Vector3(-x, y0, z0), max: new THREE.Vector3(x, y1, z1) });
  const solids = K.tall ? [box3(half, 0, 1.12, front, back), box3(half - 0.06, 1.1, high, K.cabin[0], back)] : [box3(half, 0, 0.95, front, back), box3(half - 0.16, 0.9, high - 0.03, ...K.cabin)];
  const car = { kind, plan: K, belt, top, pane: SIDE + PANE, body: geo, map, mixed, parts, solids, long: K.long, wide: K.wide, high, section, front, back };   // pane = the corner of a section over the side windows
  known.set(key, car);
  return car;
}

// The wheel along Z, its outer side at +Z
const wheels = new Map();
function wheelShape(R) {
  if (wheels.has(R)) return wheels.get(R);
  const rim = R * 0.66, list = [];
  list.push([turned([[-0.1, rim], [-0.105, R - 0.035], [-0.085, R - 0.005], [-0.03, R], [-0.028, R - 0.007], [-0.02, R - 0.007], [-0.018, R], [0.018, R], [0.02, R - 0.007], [0.028, R - 0.007], [0.03, R], [0.085, R - 0.005], [0.105, R - 0.035], [0.1, rim]], { bevel: 0.006, seg: 40 }), 'tyre']);
  list.push([turned([[-0.1, rim - 0.02], [-0.1, rim + 0.004], [0.1, rim + 0.004], [0.104, rim - 0.006], [0.096, rim - 0.016], [0.02, rim - 0.03], [-0.1, rim - 0.02]], { bevel: 0.002, seg: 40 }), 'rim']);
  list.push([turned([[0.0, 0], [0.0, rim * 0.78], [0.012, rim * 0.78], [0.012, 0.05], [0.012, 0]], { bevel: 0.001, seg: 40 }), 'disc']);
  list.push([turned([[0.04, 0], [0.04, 0.062], [0.072, 0.058], [0.08, 0.03], [0.08, 0]], { bevel: 0.004, seg: 32 }), 'rim']);
  // Five pairs of spokes
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const spoke = new THREE.Shape([[-0.014, 0.035], [0.014, 0.035], [0.011, rim - 0.008], [-0.011, rim - 0.008]].map(([u, v]) => new THREE.Vector2(u + s * v * 0.13, v)));
    const g = new THREE.ExtrudeGeometry(spoke, { depth: 0.026, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 });
    g.translate(0, 0, 0.056); g.rotateZ(i * 2 * PI / 5);
    list.push([g, 'rim']);
  }
  wheels.set(R, list);
  return list;
}

// Paint of one car over the drawing
export function carPaint(car, color, { metallic = 0.35 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ map: car.map, roughnessMap: car.mixed, metalnessMap: car.mixed, clearcoatMap: car.mixed, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.06, alphaTest: 0.5, side: THREE.DoubleSide });
  const paint = { value: new THREE.Color(color) }, flakes = { value: metallic };
  m.onBeforeCompile = s => {
    s.uniforms.paint = paint; s.uniforms.flakes = flakes;
    s.fragmentShader = 'uniform vec3 paint;\nuniform float flakes;\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat painted = texture2D(roughnessMap, vRoughnessMapUv).r;\ndiffuseColor.rgb *= mix(vec3(1.0), paint, smoothstep(0.0, 0.3, painted));\nif (!gl_FrontFacing) { diffuseColor.rgb *= 0.02; painted = 0.0; }')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(metalnessFactor, painted * flakes);');
  };
  m.customProgramCacheKey = () => 'car-paint';
  return m;
}

// A car under a cloth: the same outline, loose, in folds down to the ground
export function coveredCar(kind) {
  const car = carShape(kind), rows = [], N = 110, long = car.long / 2 + 0.05, noise = (a, b) => Math.sin(a * 3.1 + Math.sin(b * 2.3) * 1.4) * 0.5 + Math.sin(a * 7.7 + b * 3.9) * 0.3 + Math.sin(a * 13.1 - b * 2.1) * 0.2;
  for (let i = 0; i <= N; i++) {
    const u = -Math.cos(i / N * PI), z = u * long, near = clamp((long - abs(z)) / 0.3), s = car.section(clamp(z, car.front + 0.1, car.back - 0.1)), roof = s.at(-1)[1] + 0.02, wide = max(...s.map(p => p[0])) + 0.03, round = sqrt(1 - (1 - near) ** 2), row = [];
    for (let j = 0; j <= 60; j++) {
      const a = j / 60 * 2 - 1, k = abs(a), side = Math.sign(a);
      // From the ground up the side, over the shoulder and across the roof
      const t = 1 - k, e = t * s.length * 0.98, q = s[min(s.length - 1, Math.floor(e))], q2 = s[min(s.length - 1, Math.floor(e) + 1)], f = e % 1;
      let x = mix(q[0], q2[0], f), y = mix(q[1], q2[1], f);
      if (t < 0.38) { const d = t / 0.38; y = mix(0.03, s[14][1], d); x = wide + 0.03 * (1 - d) + 0.035 * (1 - d) * noise(z * 2.2, side * 2); }   // hangs straight
      else { x += 0.022; y += 0.022; }
      const loose = 0.012 * noise(z * 1.6 + 2, a * 3) + 0.006 * noise(z * 5, a * 9);
      row.push([side * max(0, x * mix(0.8, 1, round) + loose * clamp(k * 3)), max(0.015, mix(y * 0.94, y, round) + loose * (t > 0.38)), z]);
    }
    rows.push(row);
  }
  const position = [], uv = [], put = (...v) => v.forEach(([x, y, z]) => { position.push(x, y, z); uv.push(z, x + y); });
  for (let i = 0; i < N; i++) for (let j = 0; j < 60; j++) { const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j + 1], d = rows[i][j + 1]; put(a, b, c, a, c, d); }
  for (const [row, way] of [[rows[0], -1], [rows[N], 1]]) for (let j = 0; j < 30; j++) { const a = row[j], b = row[j + 1], c = row[59 - j], d = row[60 - j]; if (way < 0) put(a, b, c, a, c, d); else put(a, c, b, a, d, c); }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo = mergeVertices(geo, 1e-3); geo.computeVertexNormals();
  return { ...car, body: geo.toNonIndexed(), parts: [], covered: true };
}
