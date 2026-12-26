// What is written on the building site: one sheet of 12 signs and plates, each 512 px. signSheet() draws it once for the page, board(w, h, name) is a piece of paper or paint with one of them, sign() a plate of metal with bolts
import * as THREE from 'three';
import { canvasTexture, dice } from '../../../duel/maps/large/kit.js';

const { PI, floor, sin, cos } = Math, WIDE = 4, HIGH = 3, INK = '#15140f', YELLOW = '#d9a514', PALE = '#ece6d6';
export const BOARDS = { edge: 0, hats: 1, hoist: 2, days: 3, luxury: 4, stairs: 5, crew: 6, gap: 7, panel: 8, load: 9, doors: 10, call: 11 };
export function board(w, h, name) { const i = BOARDS[name], g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, (uv.getX(k) + i % WIDE) / WIDE, (uv.getY(k) + HIGH - 1 - floor(i / WIDE)) / HIGH); return g; }
// at = its middle, it looks along z. bolts = how far they are from the edge, 0 = none
export function sign(kit, size, name, at, turn = 0, { bolts = 0.055, far = false } = {}) {
  kit.within(at, turn, () => {
    kit.box('iron', size + 0.008, size + 0.008, 0.006, [0, -size / 2 - 0.004, 0.003], { tint: '#6f7779', edge: 0.002, far }); kit.put('boards', board(size, size, name), [0, 0, 0.0068], { uv: 'own', far });
    if (bolts) for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = size * (0.5 - bolts), r = size * 0.016; kit.put('iron', new THREE.CylinderGeometry(r * 1.7, r * 1.7, 0.002, 14).rotateX(PI / 2), [a * u, b * u, 0.008], { tint: '#8d9598', far }); kit.put('iron', new THREE.CylinderGeometry(r, r, 0.006, 6).rotateX(PI / 2), [a * u, b * u, 0.011], { tint: '#b4babc', turn: [0, 0, a + b * 2], far }); }
  });
}

// ---- The sheet ----
export const signSheet = () => canvasTexture(2048, 1536, g => {
  const rnd = dice(77);
  const text = (t, x, y, px, color, { weight = 700, wide = 480, align = 'center' } = {}) => { g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.font = `${weight} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(t, x, y, wide); };
  const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); }, fill = c => { g.fillStyle = c; g.fill(); }, line = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); }, disc = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); fill(c); };
  const path = (c, w, ...points) => { g.beginPath(); g.lineCap = g.lineJoin = 'round'; points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); line(c, w); };
  const frame = (c, w = 9, r = 26) => { round(20, 20, 472, 472, r); line(c, w); };
  // A person out of thick lines, around the hip. limbs = [hand, elbow, elbow, hand], [foot, knee, knee, foot] as [x, y]
  const man = (x, y, s, c, { neck = [0, -62], head = [4, -92], arms, legs }) => { g.save(); g.translate(x, y); g.scale(s, s); path(c, 27, [0, 0], neck); path(c, 14, arms[0], arms[1], neck, arms[2], arms[3]); path(c, 17, legs[0], legs[1], [0, 0], legs[2], legs[3]); disc(...head, 17, c); g.restore(); };
  const triangle = (x, y, r) => { const p = [[0, -1], [0.98, 0.72], [-0.98, 0.72]].map(([a, b]) => [x + a * r, y + b * r]); g.beginPath(); g.lineJoin = 'round'; p.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); fill('#e0ac1a'); line(INK, r * 0.13); };
  // Years outside: dirt from above, scratches to the metal, rust around the bolts
  const worn = (much = 1) => {
    for (let k = 0; k < 34 * much; k++) { g.fillStyle = `rgba(66,54,36,${rnd.of(0.02, 0.1)})`; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, rnd.of(6, 80), rnd.of(4, 34), rnd() * 3, 0, 7); g.fill(); }
    for (let k = 0; k < 9 * much; k++) { const x = rnd() * 512, h = rnd.of(60, 260), w = rnd.of(3, 14), s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(50,38,24,0.2)'); s.addColorStop(1, 'rgba(50,38,24,0)'); g.fillStyle = s; g.fillRect(x, 0, w, h); }
    for (let k = 0; k < 20 * much; k++) { const x = rnd() * 512, y = rnd() * 512, a = rnd() * 7, l = rnd.of(8, 70); path(rnd() < 0.5 ? 'rgba(190,192,188,0.4)' : 'rgba(30,26,20,0.3)', rnd.of(0.7, 2.2), [x, y], [x + cos(a) * l, y + sin(a) * l]); }
    for (const x of [28, 484]) for (const y of [28, 484]) { const s = g.createRadialGradient(x, y, 3, x, y, 30); s.addColorStop(0, 'rgba(96,44,16,0.75)'); s.addColorStop(1, 'rgba(96,44,16,0)'); g.fillStyle = s; g.fillRect(x - 30, y - 30, 60, 60); const d = g.createLinearGradient(0, y, 0, y + 66); d.addColorStop(0, 'rgba(96,44,16,0.4)'); d.addColorStop(1, 'rgba(96,44,16,0)'); g.fillStyle = d; g.fillRect(x - 4, y, 7, 66); }
    for (let k = 0; k < 7 * much; k++) { const [x, y] = rnd() < 0.5 ? [rnd() < 0.5 ? 0 : 512, rnd() * 512] : [rnd() * 512, rnd() < 0.5 ? 0 : 512]; g.beginPath(); for (let i = 0; i < 9; i++) { const r = rnd.of(3, 17); g.lineTo(x + cos(i * 0.7) * r, y + sin(i * 0.7) * r); } fill(rnd() < 0.5 ? '#6b3a20' : '#8b9092'); }
  };
  const at = (name, back, fn, much) => { const i = BOARDS[name]; g.save(); g.translate(i % WIDE * 512, floor(i / WIDE) * 512); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); g.fillStyle = back; g.fillRect(0, 0, 512, 512); fn(); worn(much); g.restore(); };
  const falls = { neck: [34, -52], head: [62, -72], arms: [[-6, -118], [2, -80], [78, -30], [104, -62]], legs: [[-70, -28], [-40, -4], [-6, 42], [-44, 66]] };
  const warns = (word, small, fn) => () => { frame(INK); round(40, 40, 432, 104, 14); fill(INK); text(word, 256, 95, 96, YELLOW, { wide: 400 }); triangle(256, 272, 104); fn(); text(small, 256, 440, 62, INK, { weight: 600, wide: 420 }); };
  at('edge', YELLOW, warns('OPEN EDGE', 'CLIP ON OR FLY', () => { man(250, 290, 0.72, INK, falls); path(INK, 9, [178, 326], [222, 326], [222, 340]); }));
  at('gap', YELLOW, warns('MIND THE GAP', 'ALL 200 M OF IT', () => { man(258, 270, 0.62, INK, { arms: [[-52, -30], [-30, -52], [36, -50], [54, -22]], legs: [[-34, 76], [-22, 38], [30, 34], [44, 92]] }); g.fillStyle = INK; g.fillRect(186, 327, 62, 12); g.fillRect(300, 327, 30, 12); }));
  at('hats', '#1d4f8a', () => {
    frame(PALE, 8); disc(256, 158, 112, '#e8ecee'); g.beginPath(); g.arc(256, 176, 64, PI, 0); g.closePath(); fill('#1d4f8a'); round(172, 176, 168, 17, 8); fill('#1d4f8a'); round(244, 104, 24, 50, 9); fill('#e8ecee'); round(248, 100, 16, 62, 7); fill('#1d4f8a'); g.beginPath(); g.arc(256, 194, 46, 0, PI); g.closePath(); fill('#1d4f8a'); path('#e8ecee', 5, [216, 202], [256, 252], [296, 202]);
    text('HARD HATS', 256, 326, 92, '#e8ecee', { wide: 410 }); text('MUST BE WORN', 256, 392, 56, '#e8ecee', { wide: 410 }); text('BITES NOT COVERED', 256, 446, 42, '#b9cadb', { weight: 600, wide: 410 });
  });
  at('hoist', '#8f1710', () => {
    frame(PALE, 8); text('HOIST', 178, 98, 126, PALE, { wide: 260 }); round(338, 46, 122, 152, 8); line(PALE, 8); path(PALE, 7, [399, 46], [399, 30]); for (const x of [376, 424]) man(x, 146, 0.52, PALE, { head: [0, -90], arms: [[-24, 0], [-22, -34], [22, -34], [24, 0]], legs: [[-10, 82], [-9, 40], [9, 40], [10, 82]] });
    g.fillStyle = PALE; g.fillRect(48, 218, 416, 5); text('MAX', 54, 290, 52, PALE, { align: 'left', wide: 100 }); text('1200 KG', 458, 284, 98, PALE, { align: 'right', wide: 280 }); text('OR 12 PERSONS', 256, 360, 60, PALE, { wide: 400 }); round(48, 402, 416, 62, 8); fill(PALE); text('LIVING PERSONS ONLY', 256, 435, 48, '#8f1710', { wide: 396 });
  });
  at('days', '#d8d6cb', () => {
    round(18, 18, 476, 118, 16); fill('#23573c'); text('SAFETY FIRST', 256, 80, 84, '#e6ebe2', { wide: 400 }); round(18, 18, 476, 476, 18); line('#23573c', 9); text('DAYS WITHOUT', 256, 182, 66, '#22211c', { wide: 420 }); text('AN ACCIDENT', 256, 240, 66, '#22211c', { wide: 420 });
    for (const [x, t] of [[112, '0'], [212, '0'], [312, '0']]) { round(x, 284, 90, 158, 8); fill('#f0eee4'); line('#22211c', 6); if (t) text(t, x + 45, 368, 158, '#a3170f', { wide: 82 }); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, 361, 90, 3); disc(x + 45, 290, 6, '#57564e'); } text('RECORD: 4', 256, 468, 32, '#22211c', { weight: 600 });
  });
  at('luxury', '#e2dfd2', () => {
    const s = g.createLinearGradient(0, 0, 0, 250); s.addColorStop(0, '#20382d'); s.addColorStop(1, '#4d7560'); g.fillStyle = s; g.fillRect(0, 0, 512, 250); disc(400, 72, 30, '#ddd3ae');
    for (const [x, w, h] of [[24, 60, 90], [92, 44, 140], [300, 70, 110], [380, 50, 150], [440, 56, 84]]) { g.fillStyle = '#16271f'; g.fillRect(x, 250 - h, w, h); } g.fillStyle = '#c9b06a'; g.fillRect(166, 34, 108, 216); g.fillStyle = '#20382d'; for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) if ((i * 7 + j * 3) % 5) g.fillRect(177 + j * 23, 46 + i * 18, 15, 10);
    text('LUXURY', 256, 310, 106, '#20382d', { wide: 420 }); text('APARTMENTS', 256, 378, 62, '#20382d', { wide: 420 }); g.fillStyle = '#b3964a'; g.fillRect(90, 414, 332, 4); text('QUIET NEIGHBOURS', 256, 452, 46, '#8a6f2c', { weight: 600, wide: 420 });
  });
  at('stairs', '#1f5a40', () => {
    frame('#dbe2d6', 9); path('#dbe2d6', 15, [70, 300], [146, 300], [146, 252], [222, 252], [222, 204], [298, 204], [298, 156], [374, 156]); man(216, 158, 0.86, '#dbe2d6', { neck: [16, -56], head: [32, -88], arms: [[-34, -22], [-24, -56], [48, -34], [66, -58]], legs: [[-58, 88], [-28, 46], [36, 14], [30, 54]] }); path('#dbe2d6', 13, [408, 214], [408, 84]); path('#dbe2d6', 13, [374, 120], [408, 82], [442, 120]);
    text('STAIRS', 256, 370, 112, '#dbe2d6', { wide: 400 }); text('NOT FINISHED', 256, 448, 58, '#dbe2d6', { weight: 600, wide: 400 });
  });
  at('crew', '#d6d0b8', () => {
    g.fillStyle = 'rgba(40,70,110,0.16)'; for (let y = 60; y < 512; y += 36) g.fillRect(0, y, 512, 2); g.fillStyle = 'rgba(160,30,20,0.25)'; g.fillRect(52, 0, 3, 512); text('CREW MEETING', 270, 88, 84, '#25211a', { wide: 420 }); path('#25211a', 5, [70, 134], [470, 130]); text('7:00', 262, 236, 176, '#a3170f'); g.save(); g.translate(262, 234); g.rotate(-0.06); g.beginPath(); g.ellipse(0, 0, 176, 84, 0, 0.3, 6.9); line('#a3170f', 7); g.restore();
    text('BRING YOUR ARM', 266, 372, 72, '#25211a', { weight: 600, wide: 410 }); text('(BOTH IF YOU HAVE THEM)', 266, 440, 40, '#5a5344', { weight: 600, wide: 400 });
  }, 0.7);
  // Plates of the hoist. The panel: dials, marks for the lever, names of buttons. Where they are is known to console() in hoist.js
  at('panel', '#2b3134', () => {
    round(12, 12, 488, 488, 18); line('#6f7a7e', 4); text('HOIST CONTROL', 256, 40, 36, '#d5dad8', { weight: 600 });
    for (const [x, name, unit, red] of [[96, 'LOAD', 'kg', 0.8], [256, 'HEIGHT', 'm', 2], [416, 'WIND', 'm/s', 0.6]]) {
      disc(x, 132, 62, '#0f1213'); disc(x, 132, 54, '#dfe2db'); g.beginPath(); g.arc(x, 132, 46, 0.75 * PI + 1.5 * PI * Math.min(red, 1), 2.25 * PI); if (red < 1) line('#b3261a', 8);
      for (let i = 0; i <= 20; i++) { const a = (0.75 + 1.5 * i / 20) * PI, r = i % 5 ? 42 : 35; path('#16191a', i % 5 ? 1.8 : 3.5, [x + cos(a) * r, 132 + sin(a) * r], [x + cos(a) * 50, 132 + sin(a) * 50]); } text(unit, x, 164, 18, '#16191a', { weight: 600 }); text(name, x, 210, 24, '#d5dad8', { weight: 600 });
    }
    round(26, 236, 224, 250, 12); line('#5b6669', 3); for (const [y, t, c] of [[266, 'UP', '#7fd08f'], [361, 'STOP', '#e0584a'], [456, 'DOWN', '#d5dad8']]) { text(t, 84, y, 36, c, { wide: 84 }); path(c, 4, [130, y], [146, y]); } g.beginPath(); for (const p of [[62, 306], [84, 288], [106, 306]]) g.lineTo(...p); line('#7fd08f', 5); g.beginPath(); for (const p of [[62, 414], [84, 432], [106, 414]]) g.lineTo(...p); line('#d5dad8', 5);
    for (const [x, t] of [[296, 'POWER'], [376, 'DOOR'], [456, 'OVERLOAD']]) text(t, x, 288, 18, '#d5dad8', { weight: 600, wide: 70 });
    disc(330, 382, 66, YELLOW); g.save(); g.translate(330, 382); for (const [t, a] of [['EMERGENCY', 0], ['STOP', PI]]) for (let i = 0; i < t.length; i++) { g.save(); g.rotate(a + (i - (t.length - 1) / 2) * 0.27); text(t[i], 0, -55, 17, INK); g.restore(); } g.restore();
    text('KEY', 446, 340, 20, '#d5dad8', { weight: 600 }); text('OFF', 420, 430, 16, '#9aa4a6', { weight: 600 }); text('ON', 472, 430, 16, '#9aa4a6', { weight: 600 });
  }, 0.55);
  at('load', '#b9bdb8', () => {
    round(16, 16, 480, 480, 14); line('#22282a', 5); round(16, 16, 480, 74, 14); fill('#22282a'); text('RATOS HOISTS', 256, 56, 56, '#d5d8d2', { wide: 420 });
    for (const [i, [a, b]] of [['TYPE', 'RH 1200'], ['SERIAL NO.', '0013-666'], ['LOAD', '1200 kg'], ['SPEED', '1.4 m/s'], ['BUILT', '1998'], ['LAST CHECK', '']].entries()) { const y = 126 + i * 54; text(a, 38, y, 32, '#22282a', { align: 'left', weight: 600, wide: 170 }); text(b, 226, y, 38, '#22282a', { align: 'left', wide: 240 }); g.fillStyle = '#5c6465'; g.fillRect(34, y + 26, 444, 2); } g.save(); g.translate(330, 392); g.rotate(-0.07); round(-104, -21, 208, 42, 6); line('#a3170f', 4); text('OVERDUE', 0, 2, 38, '#a3170f'); g.restore(); text('DO NOT USE WITH ZOMBIES INSIDE', 256, 456, 30, '#22282a', { weight: 600, wide: 430 });
  }, 0.8);
  at('doors', YELLOW, () => { frame(INK); triangle(256, 178, 132); for (const s of [-1, 1]) { g.fillStyle = INK; g.fillRect(256 + s * 44 - 9, 142, 18, 108); } path(INK, 13, [256, 246], [256, 172]); for (const [a, b] of [[-15, 158], [-5, 146], [6, 146], [16, 156]]) path(INK, 8, [256 + a * 0.8, 196], [256 + a, b]); text('KEEP HANDS CLEAR', 256, 346, 66, INK, { wide: 420 }); text('DOORS DO NOT', 256, 402, 48, INK, { weight: 600 }); text('OPEN AGAIN', 256, 446, 48, INK, { weight: 600 }); });
  at('call', '#d8d6cb', () => { round(16, 16, 480, 480, 22); line('#22282a', 6); text('CALL', 256, 62, 74, '#22282a'); for (const [y, c, t] of [[196, '#2c6a3b', 'UP'], [356, '#8f1710', 'STOP']]) { disc(180, y, 74, '#22282a'); disc(180, y, 62, c); text(t, 370, y, 78, '#22282a', { wide: 180 }); } text('RING ONCE. IT HEARS YOU.', 256, 464, 34, '#22282a', { weight: 600, wide: 430 }); });
});
