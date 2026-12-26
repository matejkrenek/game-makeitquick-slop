// What the floors of the hospital are made of. Computed once for the page: the next floor is only other shapes, nothing new goes to the graphics card but them
import * as THREE from 'three';
import { makeSurface, rough, tiled } from 'engine';
import { createPictures } from './hospital-pictures.js';
import { photo } from '../../duel/maps/surfaces/photo.js';
import { blend, canvasTexture, clamp, dice, soft, spotted } from '../../duel/maps/large/kit.js';

const { PI, sin, cos, abs, min, max, floor } = Math;
export const WORDS = ['RECEPTION', 'WARD', 'LABORATORY', 'SURGERY', 'STORAGE', 'CANTEEN', 'MORGUE', 'OFFICE', 'RADIOLOGY', 'PHARMACY', 'INTENSIVE CARE', 'EMERGENCY', 'CHILDREN', 'CHAPEL', 'LAUNDRY', 'BOILER ROOM', 'DENTIST', 'WASHROOM', 'THERAPY', 'ARCHIVE', 'KITCHEN', 'STAFF ROOM', 'ISOLATION', 'EXIT', 'LIFT', 'THEY HEAR YOU', 'DO NOT SLEEP', 'NO WAY OUT', 'HE IS STILL OPERATING'];
const PRINTED = WORDS.indexOf('LIFT') + 1;   // the rest is written with fingers
// One of them on a plane w x h
export function board(i, w, h) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / WORDS.length); return g; }
let made = null;
export const createMaterials = () => made ??= make();
function make() {
  const cloud = rough('ward-cloud', 3, 3, 5), grit = rough('ward-grit', 64, 64, 2), lump = rough('ward-lump', 8, 8, 4), run = rough('ward-run', 26, 3, 3), fine = tiled('ward-fine', 256), wide = rough('ward-wide', 2, 2, 5);
  const paint = o => makeSurface({ size: 512, vertexColors: true, ...o });
  const grid = (n, low, high, seam, shine, gap = 0.03, check = 0) => (p, x, y) => {
    const i = floor(x * n), j = floor(y * n), u = x * n - i, v = y * n - j, joint = 1 - soft(gap * 0.4, gap, min(u, 1 - u, v, 1 - v)), id = ((i * 31 + j * 17 + i * j * 7) % 13) / 13, dirt = soft(0.42, 0.75, wide(x, y) * 0.6 + lump(x, y) * 0.4), crack = soft(0.008, 0, abs(lump(y, x) - 0.5)) * (id > 0.72 ? 1 : 0), dark = check && (i + j) % 2 ? check : 1;
    p.color = blend(blend(blend(low, high, id * 0.5 + cloud(x, y) * 0.5).map(c => c * dark), seam, max(joint * 0.8, crack * 0.7)), [0.2, 0.17, 0.12], dirt * 0.36 + joint * dirt * 0.4); p.height = -joint * 0.0014 - crack * 0.0006; p.rough = clamp(shine + dirt * 0.45 + joint * 0.3 + grit(x, y) * 0.08);
  };
  const tiles = paint({ metres: 1.2, size: 1024, paint: grid(8, [0.78, 0.8, 0.78], [0.95, 0.96, 0.94], [0.4, 0.41, 0.38], 0.16) });
  const check = paint({ metres: 2.4, size: 1024, sharp: 16, paint: grid(6, [0.52, 0.55, 0.51], [0.63, 0.65, 0.6], [0.2, 0.2, 0.18], 0.2, 0.02, 0.5) });
  const white = paint({ metres: 1.6, size: 1024, sharp: 16, paint: grid(8, [0.62, 0.65, 0.62], [0.76, 0.78, 0.75], [0.3, 0.31, 0.28], 0.18) });
  const lino = paint({ metres: 3, size: 1024, sharp: 16, paint(p, x, y) { const f = fine(x, y), g = grit(x, y), dirt = soft(0.42, 0.72, wide(x, y) * 0.65 + lump(x, y) * 0.35), seam = 1 - soft(0.001, 0.003, min(x % 0.5, 0.5 - x % 0.5)); p.color = blend(blend([0.66, 0.66, 0.64], [0.8, 0.8, 0.78], f * 0.6 + g * 0.4), [0.24, 0.21, 0.16], dirt * 0.4 + seam * 0.6); p.height = g * 0.0002 - seam * 0.0006; p.rough = 0.26 + dirt * 0.45 + g * 0.08; } });
  // Paint that comes off the wall, water ran down it
  const plaster = paint({ metres: 4.7, size: 1024, close: 0.5, paint(p, x, y) { const g = grit(x, y), off = soft(0.66, 0.675, lump(x, y) * 0.5 + wide(y, x) * 0.42 + g * 0.08), wet = soft(0.5, 0.78, run(x, y)); p.color = blend(blend([0.86, 0.87, 0.82], [0.97, 0.97, 0.93], cloud(x, y)), [0.83, 0.81, 0.74], off).map(v => v * (1 - wet * 0.18) * (0.96 + g * 0.06)); p.height = -off * 0.0014 + g * 0.0004 * (1 + off * 2); p.rough = 0.72 + off * 0.2; } });
  const panels = paint({ metres: 1.2, paint(p, x, y) { const u = x * 2 % 1, v = y * 2 % 1, bar = 1 - soft(0.02, 0.028, min(u, 1 - u, v, 1 - v)), hole = soft(0.7, 0.8, grit(x, y)), wet = soft(0.55, 0.75, wide(x, y)); p.color = blend(blend([0.6, 0.6, 0.55], [0.36, 0.29, 0.18], wet * 0.45), [0.42, 0.43, 0.41], bar).map(c => c * (1 - hole * 0.25 * (1 - bar))); p.height = bar * 0.004 - hole * 0.001; p.rough = 0.9 - bar * 0.4; } });
  const steel = paint({ metres: 1.4, close: 0.4, paint(p, x, y) { const g = grit(x, y), r = soft(0.66, 0.84, lump(x, y) * 0.6 + run(x, y) * 0.3 + g * 0.1); p.color = blend([0.94, 0.94, 0.94].map(v => v * (0.88 + 0.12 * cloud(x, y))), [0.46, 0.29, 0.18], r * 0.7); p.height = g * 0.0003 - r * 0.0005; p.rough = 0.34 + r * 0.45 + g * 0.1; } });
  const cloth = paint({ metres: 0.4, size: 256, side: THREE.DoubleSide, paint(p, x, y) { const w = (abs(sin(x * 60 * PI)) + abs(sin(y * 60 * PI))) / 2; p.color = [1, 1, 1].map(v => v * (0.78 + 0.16 * w) * (0.85 + 0.15 * cloud(x, y))); p.height = w * 0.0003; p.rough = 0.92; } });
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), shine = (...c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) }), flat = o => plain({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o });
  // Four pictures: a pool, splashes, a hand that slid down, a trace of something dragged
  const blood = canvasTexture(1024, 1024, (g, n) => {
    const rnd = dice(66), h = n / 2, drop = (x, y, r) => { g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * 2 * PI, q = r * rnd.of(0.82, 1.15); g.lineTo(x + cos(a) * q, y + sin(a) * q); } g.fill(); };
    const inside = (i, j, fn) => { g.save(); g.beginPath(); g.rect(i * h + 2, j * h + 2, h - 4, h - 4); g.clip(); g.translate(i * h + h / 2, j * h + h / 2); fn(); g.restore(); };
    g.fillStyle = 'rgba(58,5,4,0.94)';
    inside(0, 1, () => { for (let i = 0; i < 26; i++) { const a = rnd() * 6.3, d = rnd() * h * 0.2; drop(cos(a) * d, sin(a) * d, rnd.of(30, 62)); } for (let i = 0; i < 40; i++) { const a = rnd() * 6.3, d = rnd.of(0.24, 0.44) * h; drop(cos(a) * d, sin(a) * d, rnd.of(2, 9)); } });
    inside(1, 1, () => { for (let i = 0; i < 170; i++) { const a = rnd.of(-0.8, 0.8) + (rnd() < 0.3 ? 2 : 0), d = rnd() ** 0.7 * h * 0.46; drop(cos(a) * d - 60, sin(a) * d, rnd.of(2, 16) * (1.2 - d / h)); } drop(-60, 0, 42); });
    inside(0, 0, () => { drop(0, -90, 34); for (let i = 0; i < 5; i++) { const x = -44 + i * 22; g.lineWidth = 15; g.lineCap = 'round'; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(x, -120 - (i === 0 ? -30 : 20)); g.lineTo(x * 0.7, -80); g.stroke(); const l = rnd.of(120, 260), s = g.createLinearGradient(0, -80, 0, l - 60); s.addColorStop(0, 'rgba(58,5,4,0.85)'); s.addColorStop(1, 'rgba(58,5,4,0)'); g.fillStyle = s; g.fillRect(x - 7, -80, 13, l); g.fillStyle = 'rgba(58,5,4,0.94)'; } });
    inside(1, 0, () => { for (let i = 0; i < 90; i++) { const y = rnd.of(-54, 54), x = rnd.of(-h / 2, h * 0.1); g.globalAlpha = rnd.of(0.25, 0.8); g.fillRect(x, y + 9 * sin(x * 0.02), rnd.of(80, 260), rnd.of(2, 9)); } g.globalAlpha = 1; });
  });
  // Damp and soot, four pieces, so that no two walls are alike
  const grime = canvasTexture(1024, 1024, (g, n) => {
    const rnd = dice(301), h = n / 2;
    for (let q = 0; q < 4; q++) {
      const cx = (q % 2 + 0.5) * h, cy = (floor(q / 2) + 0.5) * h;
      for (let i = 0; i < 70; i++) { const a = rnd() * 6.3, d = rnd() ** 0.7 * h * 0.27, r = rnd.of(24, 92), x = cx + cos(a) * d, y = cy + sin(a) * d * 0.8, s = g.createRadialGradient(x, y, 0, x, y, min(r, h * 0.48 - d)); s.addColorStop(0, `rgba(${q % 2 ? '22,26,18' : '38,27,14'},0.16)`); s.addColorStop(1, 'rgba(20,18,12,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      if (q < 2) for (let i = 0; i < 16; i++) { const x = cx + rnd.of(-0.26, 0.26) * h, y = cy + rnd.of(-0.1, 0.1) * h, l = rnd.of(0.12, 0.34) * h, s = g.createLinearGradient(0, y, 0, y + l); s.addColorStop(0, 'rgba(30,22,12,0.3)'); s.addColorStop(1, 'rgba(30,22,12,0)'); g.fillStyle = s; g.fillRect(x, y, rnd.of(3, 12), l); }
    }
  });
  const night = canvasTexture(64, 128, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#16233c'); s.addColorStop(1, '#31486a'); g.fillStyle = s; g.fillRect(0, 0, w, h); });
  const screen = canvasTexture(256, 192, (g, w, h) => { g.fillStyle = '#04120e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4dffb0'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x < w; x += 2) { const k = x % 86, y = k > 36 && k < 50 ? -46 * sin((k - 36) / 14 * 2 * PI) : 0; g.lineTo(x, h * 0.45 + y); } g.stroke(); g.fillStyle = '#4dffb0'; g.font = '700 30px monospace'; g.fillText('NO SIGNAL', 20, h - 18); });
  const m = {
    ...createPictures(),
    tiles, check, white, lino, plaster, panels, steel, cloth, lawn: spotted(photo('grass', { tone: [0.1, 0.11, 0.08], close: 0.3 }), { spots: 0.3 }), bark: photo('bark', { metres: 1.1, vertexColors: true, tone: [0.3, 0.25, 0.21] }), wood: photo('planks', { vertexColors: true, tone: [0.8, 0.76, 0.7], close: 0.4, along: [0.12, 1] }), leather: photo('leather', { metres: 0.5, vertexColors: true, roughness: 0.95 }),
    card: photo('plaster', { vertexColors: true, tone: [0.95, 0.95, 0.95], close: 0.3 }), trim: plain({ roughness: 0.6 }), white2: plain({ roughness: 0.25 }), plastic: plain({ roughness: 0.5 }), rubber: plain({ roughness: 0.85 }), dark: plain({ color: '#0b0d0d', roughness: 0.6 }), gloom: plain({ color: '#17191a', roughness: 1, envMapIntensity: 0.05 }), glow: shine(7, 8, 7.4), lampRed: shine(5, 0.35, 0.15), lampGreen: shine(0.3, 5, 1.2), hollow: shine(0.004, 0.005, 0.005), paper: plain({ roughness: 0.9 }), glass: plain({ roughness: 0.08, metalness: 0.1 }), mirror: plain({ color: '#cfd8d4', roughness: 0.06, metalness: 1 }), stripes: plain({ color: '#b08a1c', roughness: 0.6 }),
    tube: shine(9, 11, 10), tube1: shine(9, 11, 10), tube2: shine(11, 9, 6), off: plain({ color: '#7d8682', roughness: 0.3 }), exit: shine(0.05, 0.75, 0.32), screen: new THREE.MeshBasicMaterial({ map: screen, color: new THREE.Color(1.6, 1.6, 1.6) }), night: new THREE.MeshBasicMaterial({ map: night }),
    blood: flat({ map: blood, roughness: 0.22 }), grime: flat({ map: grime, roughness: 0.95 }), wet: new THREE.MeshStandardMaterial({ color: '#2a332f', transparent: true, depthWrite: false, roughness: 0.03, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, alphaMap: canvasTexture(256, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.filter = 'blur(5px)'; const rnd = dice(9); g.fillStyle = '#999'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(w / 2 + rnd.of(-60, 60), h / 2 + rnd.of(-26, 26), rnd.of(18, 44), rnd.of(12, 26), 0, 0, 7); g.fill(); } }, { srgb: false }) }),
    sign: plain({ transparent: true, depthWrite: false, roughness: 0.6, map: canvasTexture(1024, 128 * WORDS.length, (g, w, h) => { const row = h / WORDS.length; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${row * 0.72}px "Barlow Condensed", "Arial Narrow", sans-serif`; WORDS.forEach((t, i) => {
        if (i < PRINTED) { g.fillText(t, w / 2, row * (i + 0.54), w * 0.94); return; }
        const rnd = dice(70 + i), step = w * 0.9 / t.length;
        g.save(); g.beginPath(); g.rect(0, row * i, w, row); g.clip(); g.font = `900 ${row * 0.74}px "Barlow Condensed", "Arial Narrow", sans-serif`;
        [...t].forEach((c, k) => { const x = w * 0.05 + (k + 0.5) * step, y = row * (i + 0.44) + rnd.of(-8, 8); g.save(); g.translate(x, y); g.rotate(rnd.of(-0.13, 0.13)); g.globalAlpha = rnd.of(0.75, 1); g.fillText(c, 0, 0); g.restore(); if (c !== ' ' && rnd() < 0.7) { g.globalAlpha = 0.7; g.fillRect(x + rnd.of(-14, 14), y + 20, rnd.of(3, 6), rnd.of(20, 58)); g.globalAlpha = 1; } });
        g.restore();
      }); }) })
  };
  // The number of the floor over the doors of the lift, m.number.show(n)
  const ink = canvasTexture(96, 64, () => {}), pen = ink.image.getContext('2d');
  m.number = Object.assign(new THREE.MeshBasicMaterial({ map: ink, color: new THREE.Color(2.4, 2.4, 2.4) }), { show(n) { pen.fillStyle = '#120302'; pen.fillRect(0, 0, 96, 64); pen.fillStyle = '#ff4a24'; pen.font = '700 54px monospace'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(n, 48, 35, 88); ink.needsUpdate = true; } });
  m.number.show('1');
  return m;
}
