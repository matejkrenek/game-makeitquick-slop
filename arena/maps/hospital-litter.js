// What is printed on small things in the hospital: papers and labels on the floor, faces of clocks. All of it is one picture, drawn once for the page
//   kit.put('litter', printed('soup', new THREE.CylinderGeometry(...)), at, { uv: 'own' });   the picture `soup` over all of its uv
import * as THREE from 'three';
import { canvasTexture, dice } from '../../duel/maps/large/kit.js';

const { PI, sin, cos, floor } = Math, FONT = '"Barlow Condensed", "Arial Narrow", sans-serif', SIZE = 2048;
// [x, y, w, h] in the picture
const PAGES = ['record', 'chart', 'results', 'notes', 'letter'], ROUND = ['soup', 'beans', 'peas', 'kola'], BOTTLES = ['pills', 'syrup', 'spirit', 'saline'], LETTERS = [...'ABCDEF'];
const CELLS = { cover: [0, 570, 400, 520], clock: [404, 570, 512, 512], carton: [920, 570, 400, 200], blister: [920, 774, 320, 200], card: [1244, 774, 320, 200], tag: [920, 978, 240, 110], bag: [0, 1542, 256, 380], white: [1700, 1000, 40, 40] };
PAGES.forEach((id, i) => { CELLS[id] = [i * 404, 0, 400, 566]; });
ROUND.forEach((id, i) => { CELLS[id] = [i * 512, 1094, 512, 220]; });
BOTTLES.forEach((id, i) => { CELLS[id] = [i * 512, 1318, 512, 220]; });
LETTERS.forEach((id, i) => { CELLS[id] = [260 + i * 132, 1542, 128, 128]; });
export { PAGES, ROUND, BOTTLES, LETTERS };

export function printed(id, g) {
  const [x, y, w, h] = CELLS[id], uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (x + 1 + uv.getX(k) * (w - 2)) / SIZE, 1 - (y + 1 + (1 - uv.getY(k)) * (h - 2)) / SIZE);
  return g;
}

function draw(g) {
  const rnd = dice(1977), fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const text = (t, x, y, size, c = '#26282c', { align = 'left', max = 380, weight = 600, font = FONT } = {}) => { g.fillStyle = c; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(t, x, y, max); };
  const line = (points, width = 2, c = '#26282c') => { g.strokeStyle = c; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.beginPath(); points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
  const oval = (x, y, a, b, c, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, 7); g.fill(); };
  const type = (t, x, y, size = 15, c = '#33353a') => text(t, x, y, size, c, { font: '"Courier New", monospace', weight: 700 });
  // Somebody wrote it in a hurry: a line of joined loops from x to x1
  const scrawl = (x, x1, y, c = '#1f3a7a', high = 7) => { const p = []; for (let u = x, k = rnd() * 9; u < x1; u += 2.2) { k += 0.75 + rnd() * 0.5; if (rnd() < 0.045) { if (p.length > 2) line(p, 1.8, c); p.length = 0; u += 8; } p.push([u + 2.5 * cos(k), y - high * 0.4 + high * 0.5 * sin(k) * (rnd() < 0.12 ? 2.1 : 1)]); } if (p.length > 1) line(p, 1.8, c); };
  const stamp = (t, x, y, turn, c, size = 34) => { g.save(); g.translate(x, y); g.rotate(turn); g.globalAlpha = 0.75; g.font = `800 ${size}px ${FONT}`; const w = g.measureText(t).width + 22; g.strokeStyle = c; g.lineWidth = 4; g.strokeRect(-w / 2, -size * 0.62, w, size * 1.24); text(t, 0, size * 0.36, size, c, { align: 'center', weight: 800 }); g.restore(); };
  const ring = (x, y, r) => { g.strokeStyle = 'rgba(96,58,24,0.4)'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, r, 0.3, 6); g.stroke(); };
  const head = title => { fill('#1f4f5a', 0, 0, 400, 46); text('CITY HOSPITAL', 18, 33, 27, '#eef2ec', { weight: 800, max: 180 }); text(title, 384, 32, 20, '#cfe0dc', { align: 'right', max: 160 }); };
  const field = (name, x, y, w, value) => { text(name, x, y - 21, 11, '#6a7076'); line([[x, y], [x + w, y]], 1.4, '#8d9296'); if (value) type(value, x + 4, y - 5); else scrawl(x + 6, x + w * rnd.of(0.5, 0.9), y - 3); };
  const art = {
    record() {
      fill('#dcdacb', 0, 0, 400, 566); head('PATIENT RECORD');
      fill('#b9b8aa', 300, 62, 82, 100); oval(341, 104, 19, 24, '#77756c'); g.fillStyle = '#5c5b55'; g.beginPath(); g.ellipse(341, 162, 34, 30, 0, PI, 0); g.fill();
      field('NAME', 18, 92, 262, 'WARD 4, BED 11'); field('BORN', 18, 128, 120, '14. 02. 1961'); field('BLOOD', 156, 128, 60, 'AB-'); field('ADMITTED', 18, 164, 262);
      text('COMPLAINTS', 18, 200, 17, '#1f4f5a', { weight: 800 }); for (let i = 0; i < 4; i++) { line([[18, 226 + i * 24], [382, 226 + i * 24]], 1, '#a9aca6'); scrawl(22, rnd.of(200, 372), 222 + i * 24); }
      text('TREATMENT', 18, 332, 17, '#1f4f5a', { weight: 800 }); for (let i = 0; i < 7; i++) { g.strokeStyle = '#55595c'; g.lineWidth = 1.6; g.strokeRect(20, 346 + i * 25, 13, 13); if (rnd() < 0.55) line([[22, 352 + i * 25], [26, 357 + i * 25], [36, 342 + i * 25]], 2.4, '#1f3a7a'); type(['SEDATION', 'BLOOD TAKEN', 'X-RAY', 'QUARANTINE', 'RESTRAINTS', 'SECOND OPINION', 'DISCHARGED'][i], 44, 358 + i * 25, 15); }
      stamp('DECEASED', 280, 420, -0.24, '#a3261a', 38); type('returned to the ward 02:40', 150, 552, 13, '#8a1f16');
    },
    chart() {
      fill('#ead9d2', 0, 0, 400, 566); for (let i = 0; i <= 400; i += 10) line([[i, 46], [i, 566]], i % 50 ? 0.6 : 1.6, '#d99a90'); for (let i = 46; i <= 566; i += 10) line([[0, i], [400, i]], (i - 46) % 50 ? 0.6 : 1.6, '#d99a90');
      head('ECG'); const beat = [0, 0, 3, 5, 3, 0, 0, -4, 34, -12, 0, 0, 0, 6, 9, 6, 0, 0, 0, 0, 0];
      for (let j = 0; j < 5; j++) { const y = 120 + j * 86, p = []; for (let i = 0; i < 190; i++) { const dead = j === 4 && i > 80; p.push([10 + i * 2, y - (dead ? 0 : beat[(i + j * 5) % beat.length] * rnd.of(0.92, 1.08)) + rnd.of(-0.8, 0.8)]); } line(p, 2.2, '#22242a'); text(['I', 'II', 'III', 'aVR', 'V1'][j], 12, y - 38, 17); }
      type('04:12:09  RATE 000', 206, 552, 14);
    },
    results() {
      fill('#e2e2d8', 0, 0, 400, 566); head('LABORATORY'); field('SAMPLE', 18, 92, 130, 'B-1187'); field('TAKEN BY', 170, 92, 210);
      fill('#c3cfcb', 18, 108, 364, 24); ['TEST', 'FOUND', 'NORMAL'].forEach((t, i) => text(t, [26, 190, 296][i], 126, 16, '#1f4f5a', { weight: 800 }));
      [['Haemoglobin', '4.1', '13-17'], ['White cells', '88.0', '4-10'], ['Glucose', '0.2', '4-6'], ['Potassium', '9.7', '3.5-5'], ['Adrenaline', '++++', '-'], ['Temperature', '21.4', '36.6'], ['Pulse', '0', '60-90'], ['Reflexes', 'YES', 'YES'], ['Appetite', 'HIGH', '-']].forEach((r, i) => { const y = 156 + i * 27; if (i % 2) fill('#d6d9cf', 18, y - 19, 364, 27); r.forEach((t, k) => type(t, [26, 190, 296][k], y, 15, k === 1 ? '#a3261a' : '#33353a')); });
      text('REMARKS', 18, 428, 17, '#1f4f5a', { weight: 800 }); for (let i = 0; i < 4; i++) { line([[18, 456 + i * 25], [382, 456 + i * 25]], 1, '#a9aca6'); if (i < 3) scrawl(22, rnd.of(180, 370), 452 + i * 25, '#26282c'); }
      stamp('REPEAT', 316, 520, 0.16, '#1f4f8a', 28); g.strokeStyle = '#a3261a'; g.lineWidth = 3; g.beginPath(); g.ellipse(206, 310, 34, 14, -0.1, 0, 7); g.stroke();
    },
    notes() {
      fill('#ddd8b8', 0, 0, 400, 566); for (let y = 60; y < 566; y += 24) line([[0, y], [400, y]], 1.1, '#9fb4bf'); line([[48, 0], [48, 566]], 1.6, '#c98a82'); for (const y of [90, 283, 476]) oval(20, y, 9, 9, '#57564a');
      for (let i = 0; i < 17; i++) if (![5, 11].includes(i)) scrawl(58, rnd.of(210, 385), 57 + i * 24, i > 11 ? '#26282c' : '#1f3a7a', i > 11 ? 10 : 7);
      text("DON'T OPEN 14", 64, 514, 50, '#8a1f16', { weight: 800, max: 310 }); line([[60, 526], [368, 520]], 4, '#8a1f16'); ring(316, 90, 44);
    },
    letter() {
      fill('#e4e1d4', 0, 0, 400, 566); text('CITY HOSPITAL', 200, 48, 30, '#1f4f5a', { align: 'center', weight: 800 }); line([[40, 62], [360, 62]], 2, '#1f4f5a'); type('To all staff', 40, 104, 17);
      ['The night shift will not be', 'relieved. Please remain at', 'your stations and keep the', 'doors of the wards shut.', '', 'Do not use the lift. Do not', 'answer the calls from the', 'lower floors.', '', 'If a patient does not know', 'you, leave the room at once.'].forEach((t, i) => type(t, 40, 144 + i * 26, 17));
      type('The management', 40, 462, 16); scrawl(210, 340, 480, '#1f3a7a', 18); stamp('URGENT', 300, 104, 0.12, '#a3261a', 26); ring(110, 516, 40);
    },
    cover() {
      fill('#c9a566', 0, 0, 400, 520); for (let i = 0; i < 260; i++) { g.globalAlpha = 0.12; fill(rnd() < 0.5 ? '#7a5a2a' : '#f0dcae', rnd() * 400, rnd() * 520, rnd.of(2, 16), 1.2); } g.globalAlpha = 1;
      fill('#e6e2d2', 70, 66, 260, 118); g.strokeStyle = '#7a3a2a'; g.lineWidth = 3; g.strokeRect(76, 72, 248, 106); text('CITY HOSPITAL', 200, 98, 20, '#7a3a2a', { align: 'center', weight: 800 }); scrawl(96, 300, 128); type('No. 4-0713', 96, 164, 19);
      for (let i = 0; i < 3; i++) line([[90, 330 + i * 34], [310, 330 + i * 34]], 1.6, '#8a6a34'); stamp('CONFIDENTIAL', 206, 258, -0.1, '#9a2418', 36); g.globalAlpha = 0.25; for (const x of [6, 14]) line([[x, 0], [x, 520]], 2, '#5a401c'); g.globalAlpha = 1;
    },
    // A round face on what the hands turn
    clock() {
      fill('#d6d3c2', 0, 0, 512, 512); const s = g.createRadialGradient(256, 256, 120, 256, 256, 256); s.addColorStop(0, 'rgba(120,96,50,0)'); s.addColorStop(1, 'rgba(120,96,50,0.42)'); g.fillStyle = s; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 60; i++) { const a = i * PI / 30, r = i % 5 ? 222 : 208; line([[256 + r * sin(a), 256 - r * cos(a)], [256 + 236 * sin(a), 256 - 236 * cos(a)]], i % 5 ? 3 : 9, '#1c1e20'); }
      g.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i * PI / 6; g.fillStyle = '#1c1e20'; g.font = `700 62px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i, 256 + 170 * sin(a), 260 - 170 * cos(a)); }
      text('MERIDIAN', 256, 178, 24, '#3a3c3e', { align: 'center' }); text('ELECTRIC', 256, 350, 16, '#7a2a1c', { align: 'center' });
      for (let i = 0; i < 26; i++) { g.globalAlpha = 0.2; oval(rnd() * 512, rnd() * 512, rnd.of(1, 6), rnd.of(1, 5), '#5a4420'); } g.globalAlpha = 1;
    },
    soup() { fill('#e8dfc6', 0, 0, 512, 220); fill('#a3241a', 0, 0, 512, 104); for (const x of [128, 384]) { oval(x, 104, 44, 34, '#c9a24a'); oval(x, 104, 37, 28, '#e8dfc6'); oval(x, 106, 18, 16, '#c43a24'); line([[x, 92], [x, 84]], 5, '#3f7a34'); text('TOMATO', x, 56, 50, '#f4ead0', { align: 'center', weight: 800, max: 200 }); text('SOUP', x, 190, 52, '#a3241a', { align: 'center', weight: 800 }); } },
    beans() { fill('#1f5f6e', 0, 0, 512, 220); fill('#e2b13a', 0, 150, 512, 14); for (const x of [128, 384]) { text('BAKED', x, 62, 48, '#f2e6c4', { align: 'center', weight: 800 }); text('BEANS', x, 122, 66, '#f0b83a', { align: 'center', weight: 800 }); for (let i = 0; i < 7; i++) oval(x - 78 + i * 26, 190 + (i % 2) * 7, 13, 9, '#b0521e', 0.5 + i); } },
    peas() { fill('#dcd9c4', 0, 0, 512, 220); fill('#2f6b34', 0, 0, 512, 46); fill('#2f6b34', 0, 190, 512, 30); for (const x of [128, 384]) { text('GARDEN PEAS', x, 36, 34, '#e8ecd4', { align: 'center', weight: 800, max: 220 }); for (let i = 0; i < 15; i++) { const u = x - 66 + (i % 5) * 32 + floor(i / 5) * 6, v = 88 + floor(i / 5) * 32; oval(u, v, 17, 17, '#356f2a'); oval(u - 2, v - 2, 14, 14, '#6fa83f'); oval(u - 6, v - 7, 4, 3, '#c9e09a'); } } },
    kola() { fill('#a81a1c', 0, 0, 512, 220); g.fillStyle = '#ece8de'; g.beginPath(); g.moveTo(0, 160); g.bezierCurveTo(128, 60, 200, 230, 512, 110); g.lineTo(512, 142); g.bezierCurveTo(220, 252, 128, 96, 0, 190); g.fill(); for (const x of [128, 384]) text('KOLA 9', x, 84, 70, '#f4f0e4', { align: 'center', weight: 800, max: 200 }); },
    pills() { fill('#e6e5da', 0, 0, 512, 220); fill('#2a6a8a', 0, 0, 512, 34); text('PHARMACY  CITY HOSPITAL', 14, 26, 24, '#eef2ec', { weight: 800, max: 480 }); type('CALMODOL 50 mg', 14, 74, 30); type('TAKE 1 TABLET EVERY', 14, 112, 23); type('4 HOURS. DO NOT SLEEP.', 14, 140, 23); for (let x = 340, i = 0; x < 498; i++) { const w = 2 + floor(rnd() * 5); if (i % 2) fill('#1c1e20', x, 160, w, 48); x += w; } type('No refills', 14, 190, 21, '#a3261a'); fill('#d8a42a', 400, 48, 98, 34); text('DROWSY', 449, 74, 24, '#1c1e20', { align: 'center', weight: 800, max: 88 }); },
    syrup() { fill('#e4dcc2', 0, 0, 512, 220); g.strokeStyle = '#6a3a1c'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 204); for (const x of [132, 384]) { text('IODINE', x, 84, 62, '#6a2a14', { align: 'center', weight: 800 }); text('SOLUTION 5%', x, 124, 28, '#6a3a1c', { align: 'center' }); text('FOR EXTERNAL USE ONLY', x, 180, 20, '#a3261a', { align: 'center', max: 210 }); line([[x - 90, 142], [x + 90, 142]], 2, '#6a3a1c'); } },
    spirit() { fill('#dfe5e2', 0, 0, 512, 220); fill('#1f4f8a', 0, 58, 512, 74); for (const x of [132, 384]) { text('ETHER', x, 114, 62, '#f0f4f2', { align: 'center', weight: 800 }); text('250 ml', x, 44, 28, '#1f4f8a', { align: 'center' }); g.save(); g.translate(x - 60, 176); g.rotate(PI / 4); fill('#c4391c', -20, -20, 40, 40); g.restore(); text('!', x - 60, 188, 34, '#fff', { align: 'center', weight: 800 }); text('FLAMMABLE', x - 26, 184, 24, '#c4391c', { weight: 800 }); } },
    saline() { fill('#e4e8e4', 0, 0, 512, 220); fill('#2f7a5a', 0, 0, 512, 12); fill('#2f7a5a', 0, 208, 512, 12); for (const x of [132, 384]) { text('SODIUM CHLORIDE', x, 60, 32, '#1f4a3a', { align: 'center', weight: 800, max: 220 }); text('0.9%', x, 128, 68, '#2f7a5a', { align: 'center', weight: 800 }); text('STERILE  500 ml', x, 178, 25, '#33403c', { align: 'center' }); } },
    bag() { fill('#c3cfca', 0, 0, 256, 380); for (let i = 0; i < 9; i++) { const y = 70 + i * 30; line([[214, y], [i % 2 ? 228 : 244, y]], 3, '#2a4a6a'); if (!(i % 2)) text(String(100 * (5 - i / 2)), 208, y + 7, 18, '#2a4a6a', { align: 'right' }); } fill('#e6eae6', 22, 92, 140, 150); fill('#2a4a7a', 22, 92, 140, 34); text('GLUCOSE', 92, 118, 27, '#eef2f4', { align: 'center', weight: 800 }); text('5%', 92, 178, 52, '#2a4a7a', { align: 'center', weight: 800 }); text('500 ml', 92, 206, 22, '#2a4a7a', { align: 'center' }); type('WARD 4', 56, 234, 18, '#a3261a'); g.globalAlpha = 0.5; fill('#a8b8b2', 0, 286, 256, 94); g.globalAlpha = 1; line([[0, 286], [256, 286]], 3, '#7d918a'); },
    carton() { fill('#e4e6de', 0, 0, 400, 200); fill('#b03a24', 0, 128, 400, 72); fill('#d8a42a', 0, 120, 400, 8); text('CALMODOL', 22, 70, 62, '#22405a', { weight: 800 }); text('50 mg   20 TABLETS', 22, 106, 26, '#22405a'); text('SLEEP WELL', 22, 176, 40, '#f0ece0', { weight: 800 }); for (const [x, y] of [[338, 48], [364, 82]]) { oval(x, y, 20, 20, '#b8bcb4'); oval(x - 1, y - 2, 18, 18, '#fbfaf4'); line([[x - 11, y - 2], [x + 10, y - 2]], 2, '#b8bcb4'); } },
    blister() { fill('#a9b0b2', 0, 0, 320, 200); for (let i = -200; i < 320; i += 7) line([[i, 0], [i + 200, 200]], 1, i % 2 ? '#bcc3c4' : '#959c9f'); for (let y = 26; y < 200; y += 50) text('CALMODOL   CALMODOL   CALMODOL', 8, y, 13, '#4f6a80', { max: 306 }); },
    card() { fill('#dfe3dc', 0, 0, 320, 200); fill('#1f4f5a', 0, 0, 320, 44); text('CITY HOSPITAL', 14, 32, 27, '#eef2ec', { weight: 800 }); fill('#9aa39c', 16, 60, 92, 116); oval(62, 108, 22, 28, '#d0a588'); g.fillStyle = '#3f6f7a'; g.beginPath(); g.ellipse(62, 176, 38, 34, 0, PI, 0); g.fill(); g.fillStyle = '#4a3222'; g.beginPath(); g.ellipse(62, 94, 25, 22, 0, PI, 0); g.fill(); text('STAFF', 124, 94, 36, '#a3261a', { weight: 800 }); type('NIGHT SHIFT', 124, 124, 18); type('ACCESS 1-4', 124, 148, 18); scrawl(126, 300, 178); },
    tag() { fill('#cdb98a', 0, 0, 240, 110); oval(24, 55, 9, 9, '#3a3226'); field('NAME', 48, 44, 176); field('TIME', 48, 90, 90, '03:15'); },
    white() { fill('#fff', 0, 0, 40, 40); }
  };
  LETTERS.forEach((t, i) => { art[t] = () => { const c = ['#b8392c', '#2a5f9a', '#3a8348', '#c98a1c', '#7a3f8a', '#c25a24'][i]; fill('#d8c096', 0, 0, 128, 128); g.strokeStyle = c; g.lineWidth = 11; g.strokeRect(9, 9, 110, 110); text(t, 64, 100, 104, c, { align: 'center', weight: 800 }); }; });
  for (const id in art) {
    const [x, y, w, h] = CELLS[id];
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); art[id]();
    // Years, damp and shoes
    if (id !== 'white') for (let k = 0; k < 7; k++) { const u = rnd() * w, v = rnd() * h, r = rnd.of(0.15, 0.5) * w, s = g.createRadialGradient(u, v, 0, u, v, r); s.addColorStop(0, 'rgba(74,54,26,0.2)'); s.addColorStop(0.9, 'rgba(74,54,26,0.1)'); s.addColorStop(1, 'rgba(74,54,26,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }
    g.restore();
  }
}
export const createLitter = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, map: canvasTexture(SIZE, SIZE, draw) });
