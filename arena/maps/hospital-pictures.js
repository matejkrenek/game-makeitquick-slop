// Pictures in the hospital, drawn once for the page: `posters` hang on walls and lie on tables, `shown` shine by themselves (screens, X-rays, coloured glass), `goods` are what the vending machine sells
//   kit.put('posters', sheet(3, 0.42, 0.56), at, { uv: 'own' });   kit.put('shown', lit(0, 0.4, 0.5), at, { uv: 'own' });   kit.put('telly', telly('old', 0.5, 0.4), at, { uv: 'own' })
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, canvasTexture, dice } from '../../duel/maps/large/kit.js';

const { PI, sin, cos, floor } = Math, FONT = '"Barlow Condensed", "Arial Narrow", sans-serif';
export const SHEETS = { eyes: 0, body: 1, hands: 2, escape: 3, smoking: 4, heart: 5, missing: 6, calendar: 7, house: 8, family: 9, monster: 10, note: 11, lake: 12, saint: 13, danger: 14, voltage: 15 }, LIT = { chest: 0, skull: 1, hand: 2, window: 3, pulse: 4, flat: 5, brain: 7 };
const cut = (g, i, cols, rows) => { const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (i % cols + 0.004 + uv.getX(k) * 0.992) / cols, 1 - (floor(i / cols) + 0.996 - uv.getY(k) * 0.992) / rows); return g; };
export const sheet = (i, w, h) => cut(new THREE.PlaneGeometry(w, h), i, 4, 4);
export const lit = (i, w, h) => cut(new THREE.PlaneGeometry(w, h), i, 4, 2);

// The screen of a television without a signal: 'old' = snow, 'flat' = words that float over blue. u from 2 on says that it is the flat one
export const telly = (kind, w, h) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) + (kind === 'flat' ? 2 : 0)); return g; };

// Every picture is drawn into 300 x 400
function posters(g, w, h) {
  const rnd = dice(812), fill = (c, x = 0, y = 0, a = 300, b = 400) => { g.fillStyle = c; g.fillRect(x, y, a, b); }, text = (t, x, y, size, c = '#222', max = 270) => { g.fillStyle = c; g.font = `700 ${size}px ${FONT}`; g.textAlign = 'center'; g.fillText(t, x, y, max); }, line = (points, width = 4, c = '#222') => { g.strokeStyle = c; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.beginPath(); points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); }, round = (x, y, r, c, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); }, ring = (x, y, r, width, c) => { g.strokeStyle = c; g.lineWidth = width; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
  const crayon = (points, c, width = 6) => { for (let k = 0; k < 3; k++) line(points.map(([x, y]) => [x + rnd.of(-3, 3), y + rnd.of(-3, 3)]), width * 0.6, c); };
  const person = (x, y, k, c) => { ring(x, y - 60 * k, 20 * k, 5, c); crayon([[x, y - 38 * k], [x, y + 20 * k]], c); crayon([[x - 26 * k, y - 20 * k], [x + 26 * k, y - 20 * k]], c); crayon([[x - 20 * k, y + 60 * k], [x, y + 20 * k], [x + 20 * k, y + 60 * k]], c); };
  const all = [
    () => { fill('#e4e1d3'); [['E', 120], ['F P', 84], ['T O Z', 62], ['L P E D', 46], ['P E C F D', 34], ['E D F C Z P', 25], ['F E L O P Z D', 18]].reduce((y, [t, s]) => { text(t, 150, y + s * 0.8, s); return y + s * 0.8 + 16; }, 14); },
    () => { fill('#d8cfb4'); text('THE HUMAN BODY', 150, 34, 27, '#5a2b22'); g.save(); g.translate(150, 0); round(0, 82, 21, '#efe8d2', 26); round(-8, 80, 5, '#4a3a2a'); round(8, 80, 5, '#4a3a2a'); const b = '#efe8d2'; line([[0, 108], [0, 226]], 9, b); for (let i = 0; i < 6; i++) { const y = 130 + i * 13, a = 34 - Math.abs(i - 2) * 3; line([[-a, y + 8], [0, y], [a, y + 8]], 5, b); } line([[-46, 122], [46, 122]], 7, b); for (const s of [-1, 1]) { line([[s * 46, 122], [s * 56, 182], [s * 62, 240]], 7, b); line([[s * 18, 232], [s * 24, 300], [s * 22, 372]], 9, b); round(s * 62, 250, 7, b); round(s * 14, 228, 17, b, 12); } round(-8, 150, 12, '#9a2f24', 15); g.restore(); for (const [x, y] of [[40, 90], [36, 170], [262, 150], [266, 260], [40, 300]]) { line([[x - 18, y], [x + 18, y]], 2, '#5a4a3a'); line([[x - 18, y + 7], [x + 8, y + 7]], 2, '#5a4a3a'); } },
    () => { fill('#dfe6e4'); fill('#2f6f86', 0, 0, 300, 70); text('WASH YOUR HANDS', 150, 48, 38, '#fff'); for (const s of [-1, 1]) { g.save(); g.translate(150 + s * 46, 210); g.rotate(s * -0.35); round(0, 20, 34, '#d6a98a', 40); for (let i = 0; i < 4; i++) line([[-24 + i * 16, 0], [-28 + i * 18, -62 + Math.abs(i - 1.5) * 9]], 14, '#d6a98a'); line([[s * -30, 30], [s * -50, -4]], 14, '#d6a98a'); g.restore(); } for (let i = 0; i < 9; i++) ring(rnd.of(70, 230), rnd.of(120, 280), rnd.of(8, 18), 3, '#8fc0d0'); text('20 SECONDS', 150, 330, 36, '#2f6f86'); text('THEY SMELL IT', 150, 372, 22, '#7a1c14'); },
    () => { fill('#e8e8de'); fill('#2f7a4f', 0, 0, 300, 52); text('EVACUATION PLAN', 150, 38, 32, '#fff'); g.strokeStyle = '#333'; g.lineWidth = 4; g.strokeRect(24, 74, 252, 230); for (const [a, b, c, d] of [[24, 150, 276, 150], [24, 190, 276, 190], [100, 74, 100, 150], [190, 74, 190, 150], [80, 190, 80, 304], [170, 190, 170, 304], [226, 190, 226, 304]]) line([[a, b], [c, d]], 4, '#333'); line([[50, 250], [50, 170], [240, 170]], 7, '#2f9a4f'); g.fillStyle = '#2f9a4f'; g.beginPath(); g.moveTo(262, 170); g.lineTo(238, 156); g.lineTo(238, 184); g.fill(); round(50, 250, 9, '#b3261a'); text('YOU ARE HERE', 150, 344, 26, '#b3261a'); line([[40, 366], [260, 366]], 2, '#777'); line([[40, 380], [220, 380]], 2, '#777'); },
    () => { fill('#e6e4da'); ring(150, 170, 104, 26, '#b3261a'); fill('#ddd8c8', 84, 158, 110, 24); fill('#c7843a', 180, 158, 30, 24); line([[78, 98], [222, 242]], 24, '#b3261a'); text('NO SMOKING', 150, 350, 48, '#222'); },
    () => { fill('#7a1c1c'); text('YOUR HEART', 150, 54, 46, '#f0e0cc'); g.fillStyle = '#d8574a'; g.beginPath(); g.moveTo(150, 290); g.bezierCurveTo(20, 190, 60, 90, 150, 150); g.bezierCurveTo(240, 90, 280, 190, 150, 290); g.fill(); line([[20, 210], [100, 210], [118, 170], [140, 260], [162, 150], [180, 210], [280, 210]], 6, '#fff3e0'); text('LISTEN TO IT', 150, 350, 36, '#f0e0cc'); },
    () => { fill('#d8d2bc'); text('MISSING', 150, 58, 62, '#8f1f16'); fill('#8d8a80', 62, 78, 176, 200); round(150, 158, 42, '#c9bfae', 52); fill('#3a3632', 104, 98, 92, 36); g.fillStyle = '#4a4a4c'; g.beginPath(); g.ellipse(150, 282, 78, 70, 0, PI, 0); g.fill(); round(134, 156, 5, '#222'); round(166, 156, 5, '#222'); line([[136, 184], [164, 184]], 3, '#5a3a32'); text('NURSE, NIGHT SHIFT', 150, 316, 25); text('LAST SEEN ON THIS FLOOR', 150, 346, 22); line([[60, 366], [240, 366]], 2); },
    () => { fill('#dedbd0'); fill('#8f3a2e', 0, 0, 300, 92); text('OCTOBER', 150, 64, 56, '#f0e8d8'); for (let i = 0; i < 31; i++) { const x = 36 + (i % 7) * 38, y = 134 + floor(i / 7) * 52; text(String(i + 1), x, y, 24); if (i < 17) { line([[x - 12, y - 20], [x + 12, y + 4]], 3, '#a3261a'); line([[x + 12, y - 20], [x - 12, y + 4]], 3, '#a3261a'); } } },
    () => { fill('#e6e2d2'); crayon([[60, 320], [60, 190], [200, 190], [200, 320], [60, 320]], '#a3483a'); crayon([[46, 194], [130, 110], [214, 194]], '#5a3a8a'); crayon([[112, 320], [112, 256], [148, 256], [148, 320]], '#3a6a3a'); round(248, 64, 26, '#d8a82c'); for (let i = 0; i < 9; i++) { const a = i * 0.7; crayon([[248 + 34 * cos(a), 64 + 34 * sin(a)], [248 + 52 * cos(a), 64 + 52 * sin(a)]], '#d8a82c', 5); } for (let x = 8; x < 296; x += 11) crayon([[x, 352], [x + 4, 326]], '#3f8a3f', 5); person(246, 270, 0.8, '#2f5a8a'); },
    () => { fill('#e2dfcf'); person(70, 240, 1.15, '#2f5a8a'); person(150, 226, 1.3, '#8a3a6a'); person(224, 268, 0.75, '#3f8a3f'); for (let k = 0; k < 40; k++) crayon([[rnd.of(118, 182), rnd.of(120, 180)], [rnd.of(118, 182), rnd.of(120, 180)]], '#1c1a1a', 4); text('MOMMY IS ILL', 150, 370, 34, '#8a2a2a'); },
    () => { fill('#dcd8c8'); for (let k = 0; k < 110; k++) crayon([[rnd.of(90, 210), rnd.of(110, 320)], [rnd.of(90, 210), rnd.of(110, 320)]], '#17171a', 5); for (const s of [-1, 1]) { crayon([[150 + s * 40, 180], [150 + s * 110, 130], [150 + s * 126, 60]], '#17171a', 9); round(150 + s * 24, 158, 13, '#c4261a'); } crayon([[106, 214], [124, 236], [140, 214], [156, 238], [174, 214], [192, 234]], '#e6e2d2', 5); text('HE COMES AT NIGHT', 150, 380, 34, '#8a1a1a'); },
    () => { fill('#d9d4bd'); for (let i = 0; i < 11; i++) { const y = 60 + i * 28; line([[30, y], [rnd.of(170, 270), y + rnd.of(-2, 2)]], 3, '#4a4a58'); } text('SHIFT', 80, 38, 30, '#4a4a58'); fill('rgba(110,70,30,0.25)', 180, 280, 90, 90); ring(224, 324, 40, 5, 'rgba(90,55,25,0.5)'); },
    () => { const s = g.createLinearGradient(0, 0, 0, 220); s.addColorStop(0, '#6f8f9f'); s.addColorStop(1, '#d6b48a'); fill('#3a2a1c'); g.fillStyle = s; g.fillRect(18, 18, 264, 364); g.fillStyle = '#4a5f5a'; g.beginPath(); g.moveTo(18, 210); g.lineTo(90, 110); g.lineTo(150, 190); g.lineTo(214, 90); g.lineTo(282, 200); g.lineTo(282, 230); g.lineTo(18, 230); g.fill(); fill('#5a7f8a', 18, 226, 264, 156); for (let i = 0; i < 26; i++) { g.globalAlpha = 0.4; fill('#cfe0dc', rnd.of(24, 210), rnd.of(236, 370), rnd.of(20, 66), 3); } g.globalAlpha = 1; for (let i = 0; i < 9; i++) { const x = 30 + i * 13, y = rnd.of(150, 180); g.fillStyle = '#1f332a'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 13, 240); g.lineTo(x + 13, 240); g.fill(); } },
    () => { fill('#4a3518'); fill('#a8894a', 14, 14, 272, 372); fill('#26303f', 28, 28, 244, 344); round(150, 140, 66, '#c9a23f'); round(150, 146, 34, '#c79a7a', 44); g.fillStyle = '#5a2430'; g.beginPath(); g.moveTo(150, 84); g.quadraticCurveTo(84, 100, 78, 372); g.lineTo(222, 372); g.quadraticCurveTo(216, 100, 150, 84); g.fill(); round(150, 146, 30, '#c79a7a', 40); round(138, 142, 4, '#22160f'); round(162, 142, 4, '#22160f'); line([[142, 168], [158, 168]], 3, '#6a3a2a'); line([[128, 260], [150, 226], [172, 260]], 14, '#c79a7a'); },
    () => { fill('#c7a21c'); g.lineWidth = 12; g.strokeStyle = '#1a1a1a'; g.strokeRect(12, 12, 276, 376); g.save(); g.translate(150, 170); for (let i = 0; i < 3; i++) { g.rotate(2 * PI / 3); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(0, -46, 46, 0, 7); g.fill(); g.fillStyle = '#c7a21c'; g.beginPath(); g.arc(0, -58, 34, 0, 7); g.fill(); } ring(0, 0, 40, 12, '#1a1a1a'); round(0, 0, 13, '#c7a21c'); g.restore(); text('BIOHAZARD', 150, 320, 56); text('DO NOT ENTER', 150, 362, 34); },
    () => { fill('#c7a21c'); g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(150, 40); g.lineTo(282, 300); g.lineTo(18, 300); g.fill(); g.fillStyle = '#c7a21c'; g.beginPath(); g.moveTo(150, 82); g.lineTo(250, 282); g.lineTo(50, 282); g.fill(); g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(166, 120); g.lineTo(118, 208); g.lineTo(148, 208); g.lineTo(134, 268); g.lineTo(186, 184); g.lineTo(154, 184); g.fill(); text('HIGH VOLTAGE', 150, 358, 50); }
  ];
  all.forEach((draw, i) => { g.save(); g.translate(i % 4 * w / 4, floor(i / 4) * h / 4); g.beginPath(); g.rect(0, 0, w / 4, h / 4); g.clip(); g.scale(w / 1200, h / 1600); draw(); g.globalAlpha = 1; for (let k = 0; k < 9; k++) { const x = rnd() * 300, y = rnd() * 400, r = rnd.of(30, 120), s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, 'rgba(70,52,24,0.2)'); s.addColorStop(1, 'rgba(70,52,24,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.restore(); });
}
// Each into 200 x 200
function shown(g, w, h) {
  const rnd = dice(77), line = (points, width, c) => { g.strokeStyle = c; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.beginPath(); points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); }, blob = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }, fill = c => { g.fillStyle = c; g.fillRect(0, 0, 200, 200); }, bone = 'rgba(205,228,238,0.75)', flesh = 'rgba(150,185,205,0.2)';
  const film = () => fill('#0c1a24');
  const vital = flat => { fill('#030a0a'); for (const [y, c, k] of [[45, '#4dffb0', 1], [95, '#ffd84d', 0.5], [145, '#58c8ff', 0.7]]) line(Array.from({ length: 76 }, (_, i) => { const q = i % 19; return [i * 2, y - (flat ? rnd.of(-0.6, 0.6) : q === 8 ? 26 * k : q === 9 ? -12 * k : q === 13 ? 7 * k : 0)]; }), 2.4, c); g.font = `700 34px monospace`; g.textAlign = 'right'; for (const [y, c, t] of [[54, '#4dffb0', flat ? '0' : '31'], [104, '#ffd84d', flat ? '--' : '64'], [154, '#58c8ff', flat ? '0' : '9']]) { g.fillStyle = c; g.fillText(t, 196, y); } if (flat) { g.fillStyle = '#c4261a'; g.fillRect(0, 172, 200, 28); g.fillStyle = '#fff'; g.font = '700 20px monospace'; g.textAlign = 'center'; g.fillText('NO PULSE', 100, 193); } };
  const all = [
    () => { film(); blob(100, 110, 74, 88, flesh); line([[100, 12], [100, 196]], 13, bone); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const y = 34 + i * 16, a = 44 + 22 * sin((i + 1) / 10 * PI); line([[100, y], [100 + s * a * 0.7, y - 4], [100 + s * a, y + 16], [100 + s * a * 0.72, y + 30]], 5, 'rgba(190,215,228,0.45)'); } blob(118, 120, 30, 36, 'rgba(190,215,228,0.35)'); for (const s of [-1, 1]) line([[100 + s * 8, 26], [100 + s * 80, 14]], 8, bone); },
    () => { film(); blob(100, 84, 62, 66, 'rgba(180,208,222,0.55)'); blob(100, 84, 54, 58, 'rgba(12,26,36,0.4)'); for (const s of [-1, 1]) blob(100 + s * 24, 96, 15, 14, '#081219'); blob(100, 122, 7, 12, '#081219'); blob(100, 158, 32, 24, 'rgba(180,208,222,0.45)'); for (let i = 0; i < 8; i++) { g.fillStyle = bone; g.fillRect(72 + i * 7.2, 144, 5, 11); g.fillRect(74 + i * 6.8, 157, 5, 9); } line([[60, 40], [86, 62], [78, 76]], 2, '#081219'); },
    () => { film(); blob(100, 140, 44, 44, flesh); const f = [[-38, 60, -0.3], [-15, 34, -0.1], [8, 28, 0.03], [30, 42, 0.16]]; for (const [x, y, a] of f) { const pts = Array.from({ length: 4 }, (_, i) => [100 + x * (0.6 + i * 0.16) + a * i * 9, 148 - i * (148 - y) / 3.4]); pts.slice(1).forEach((p, i) => { line([pts[i], p].map(([u, v], k) => [u, v + (k ? 5 : -5)]), 8, bone); }); } line([[70, 158], [40, 130]], 8, bone); line([[36, 124], [22, 100]], 7, bone); for (let i = 0; i < 6; i++) blob(80 + i % 3 * 18, 164 + floor(i / 3) * 14, 8, 7, bone); for (const s of [-1, 1]) line([[100 + s * 13, 186], [100 + s * 14, 200]], 13, bone); },
    // Coloured glass of a chapel
    () => { fill('#0a0c10'); const c = ['#a3261a', '#1f4f9a', '#c9962c', '#2a7a4a', '#5a2a7a', '#b8602a']; for (let j = 0; j < 10; j++) for (let i = 0; i < 8; i++) { const k = 3; g.fillStyle = rnd.pick(c); g.globalAlpha = rnd.of(0.45, 1); g.beginPath(); g.moveTo(i * 25 + k, j * 20 + k); g.lineTo(i * 25 + 23, j * 20 + k); g.lineTo(i * 25 + 23, j * 20 + 18); g.lineTo(i * 25 + k, j * 20 + 18); g.fill(); } g.globalAlpha = 1; line([[100, 22], [100, 178]], 28, '#0a0c10'); line([[50, 72], [150, 72]], 28, '#0a0c10'); line([[100, 24], [100, 176]], 18, '#e8c766'); line([[52, 72], [148, 72]], 18, '#e8c766'); },
    () => vital(false), () => vital(true),
    () => {},   // free
    () => { film(); for (let i = 0; i < 9; i++) { const x = 34 + i % 3 * 66, y = 34 + floor(i / 3) * 66, k = 0.7 + 0.3 * sin(i / 8 * PI); g.strokeStyle = bone; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 24 * k, 29 * k, 0, 0, 7); g.stroke(); blob(x, y, 20 * k, 25 * k, 'rgba(120,150,170,0.45)'); for (const s of [-1, 1]) blob(x + s * 5 * k, y, 3 * k, 9 * k, '#081219'); if (i > 3 && i < 7) blob(x + 9, y - 6, 6, 5, '#e8f4fa'); } }
  ];
  all.forEach((draw, i) => { g.save(); g.translate(i % 4 * w / 4, floor(i / 4) * h / 2); g.beginPath(); g.rect(0, 0, w / 4, h / 2); g.clip(); g.scale(w / 800, h / 400); draw(); g.restore(); });
}

// ---- What the vending machine sells ----
// All of it is one picture, 8 x 2 cells of 256 x 512, and it shines by itself, as the light in the machine would show it: kit.put('goods', ware(0), at, { uv: 'own' }). In a pack or a box the picture is its front, in a tin or a bottle all that is seen of it from the front.
// form = pack (a bag with welded ends), tin (turned, `side` = [height, radius] in shares of h and w / 2) or crate. w, h, d in metres
const CAN = [[0, 0.8], [0.04, 1], [0.86, 1], [0.95, 0.84], [1, 0.84], [0.985, 0.76]], FLASK = [[0, 0.8], [0.03, 1], [0.3, 1], [0.33, 0.94], [0.36, 1], [0.6, 1], [0.7, 0.86], [0.82, 0.42], [0.88, 0.38], [0.885, 0.46], [1, 0.46]];
export const GOODS = [
  { form: 'pack', w: 0.128, h: 0.178, d: 0.05 }, { form: 'pack', w: 0.128, h: 0.178, d: 0.05 }, { form: 'pack', w: 0.128, h: 0.178, d: 0.05 }, { form: 'pack', w: 0.128, h: 0.178, d: 0.05 },
  { form: 'pack', w: 0.046, h: 0.14, d: 0.022 }, { form: 'pack', w: 0.046, h: 0.14, d: 0.022 }, { form: 'pack', w: 0.046, h: 0.14, d: 0.022 },
  { form: 'crate', w: 0.084, h: 0.128, d: 0.034 }, { form: 'crate', w: 0.084, h: 0.128, d: 0.034 }, { form: 'pack', w: 0.09, h: 0.132, d: 0.036 },
  { form: 'tin', w: 0.064, h: 0.12, side: CAN }, { form: 'tin', w: 0.064, h: 0.12, side: CAN }, { form: 'tin', w: 0.054, h: 0.146, side: CAN }, { form: 'tin', w: 0.064, h: 0.205, side: FLASK }, { form: 'tin', w: 0.064, h: 0.205, side: FLASK }
];
// The last cell is what belongs to the machine: [x, y, w, h] in it
const FITTINGS = { white: [8, 8, 40, 40], strip: [0, 62, 6, 28], keys: [0, 100, 128, 260], name: [0, 370, 256, 60], coin: [136, 100, 112, 260] };
export const PRICES = ['1.20', '1.50', '0.90', '2.00'];
PRICES.forEach((_, i) => { FITTINGS['price' + i] = [8 + i * 64, 62, 48, 28]; });
const inCell = (g, i, [x, y, w, h] = [0, 0, 256, 512]) => { const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (i % 8 + (x + 1 + uv.getX(k) * (w - 2)) / 256) / 8, 1 - (floor(i / 8) + (y + 1 + (1 - uv.getY(k)) * (h - 2)) / 512) / 2); return g; };
// Light in the machine comes from above and in front, and little of it gets to the back. The machine looks to +z, dim = 1 in front, less behind
function lightened(g, dim) { const n = g.attributes.normal, c = new Float32Array(n.count * 3); for (let k = 0; k < n.count; k++) c.fill(dim * (0.34 + 0.4 * Math.max(0, n.getZ(k)) + 0.38 * Math.max(0, n.getY(k)) + 0.08 * n.getX(k)), k * 3, k * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
export const fitting = (what, w, h, dim = 1) => lightened(inCell(new THREE.PlaneGeometry(w, h), 15, FITTINGS[what]), dim);
export const lining = (g, dim = 1) => lightened(inCell(g, 15, FITTINGS.white), dim);
// One of GOODS around the middle of its bottom, only what is seen from the front. seed = any number, no two bags are creased the same
export function ware(i, dim = 1, seed = 0) {
  const { form, w, h, d, side } = GOODS[i];
  let g;
  if (form === 'tin') {
    g = new THREE.LatheGeometry(side.map(([y, r]) => new THREE.Vector2(Math.max(r * w / 2, 1e-4), y * h)), 12, -PI / 2, PI);
    const { position: p, uv } = g.attributes; for (let k = 0; k < p.count; k++) uv.setXY(k, 0.5 + p.getX(k) / w, p.getY(k) / h);
    const [y, r] = side.at(-1), lid = new THREE.CircleGeometry(r * w / 2, 14).rotateX(-PI / 2).translate(0, y * h, 0); for (let k = 0; k < lid.attributes.uv.count; k++) lid.attributes.uv.setXY(k, 0.36, 0.95);
    g = mergeGeometries([g, lid]);
  } else if (form === 'crate') {
    g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
    const uv = g.attributes.uv; for (let k = 0; k < 24; k++) if (k < 16 || k > 19) uv.setXY(k, 0.03, 0.03 + 0.02 * uv.getY(k));   // its sides have the colour of its edge
  } else {
    const nx = w > 0.06 ? 8 : 4, ny = w > 0.06 ? 10 : 8; g = new THREE.PlaneGeometry(w, h, nx, ny).translate(0, h / 2, 0);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) / w * 2, v = p.getY(k) / h * 2 - 1, end = Math.max(0, 1 - (Math.abs(v) / 0.9) ** 4), full = Math.sqrt(Math.max(0, 1 - u * u)) * Math.sqrt(end);
      p.setZ(k, d / 2 * full + d * 0.07 * full * (sin(u * 6 + v * 4 + seed) + sin(v * 9 - u * 5 + seed * 2)) + (end ? 0 : 0.002 * sin(u * 14 + seed)));
      p.setX(k, p.getX(k) * (1 - 0.07 * end));   // a full bag is narrower than its welded ends
    }
    g.computeVertexNormals();
  }
  return lightened(inCell(g, i), dim);
}
function goods(g) {
  const rnd = dice(4242), box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, oval = (x, y, a, b, c, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, 7); g.fill(); }, path = (points, c) => { g.fillStyle = c; g.beginPath(); for (const p of points) g.lineTo(...p); g.fill(); };
  const say = (t, x, y, size, c, { max = 220, turn = 0, edge } = {}) => { g.save(); g.translate(x, y); g.rotate(turn); g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (edge) { g.lineJoin = 'round'; g.lineWidth = size * 0.2; g.strokeStyle = edge; g.strokeText(t, 0, 0, max); } g.fillStyle = c; g.fillText(t, 0, 0, max); g.restore(); };
  const down = (...stops) => { const s = g.createLinearGradient(0, 0, 0, 512); stops.forEach((c, i) => s.addColorStop(i / (stops.length - 1), c)); g.fillStyle = s; g.fillRect(0, 0, 256, 512); };
  // Light on foil, in stripes from the top to the bottom, and the welded ends of a bag
  const foil = (power = 0.16) => { for (let i = 0; i < 9; i++) { const x = rnd() * 256, w = rnd.of(8, 34), s = g.createLinearGradient(x, 0, x + w, 0); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.5, rnd() < 0.6 ? `rgba(255,255,255,${power})` : `rgba(0,0,0,${power})`); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(x, 0, w, 512); } };
  const welds = (size = 26) => { for (const y of [0, 512 - size]) for (let x = 0; x < 256; x += 8) { box('rgba(255,255,255,0.28)', x, y, 3, size); box('rgba(0,0,0,0.28)', x + 4, y, 3, size); } };
  const chip = (x, y, r, turn, c = '#e8b23c') => { oval(x, y + 5, r, r * 0.72, 'rgba(0,0,0,0.3)', turn); oval(x, y, r, r * 0.72, '#b87a1c', turn); oval(x - 1, y - 2, r * 0.94, r * 0.65, c, turn); oval(x - r * 0.2, y - r * 0.18, r * 0.5, r * 0.22, 'rgba(255,240,170,0.55)', turn); for (let i = 0; i < 6; i++) oval(x + rnd.of(-0.6, 0.6) * r, y + rnd.of(-0.4, 0.4) * r, 2, 2, 'rgba(140,70,10,0.6)'); };
  const crisps = (name, taste, a, b, extra, c) => () => {
    down(a, b, a); path([[0, 90], [256, 50], [256, 205], [0, 245]], 'rgba(255,255,255,0.94)'); say(name, 128, 148, 88, a, { turn: -0.155, max: 226 }); say(taste, 128, 262, 36, '#fff', { max: 214 });
    for (const [x, y, r, t] of [[70, 408, 42, 0.4], [186, 414, 44, -0.5], [128, 372, 46, 0.1], [104, 442, 40, -0.2], [168, 354, 34, 0.8]]) chip(x, y, r, t, c); extra(); say('60 g', 222, 474, 20, '#fff', { max: 50 }); foil(); welds();
  };
  // A bar stands on its end, so its name goes up
  const sweet = (name, a, b, ink, inside) => () => { down(a, b, a); box('rgba(255,255,255,0.18)', 26, 0, 12, 512); box('rgba(0,0,0,0.18)', 218, 0, 12, 512); say(name, 112, 262, 122, ink, { turn: -PI / 2, max: 390, edge: b }); say(inside, 194, 262, 34, ink, { turn: -PI / 2, max: 340 }); foil(0.2); welds(36); };
  const metal = () => { box('#c4cacc', 0, 0, 256, 68); box('#8b9396', 0, 58, 256, 10); box('#b4babc', 0, 496, 256, 16); }, around = () => { const s = g.createLinearGradient(0, 0, 256, 0); for (const [k, c] of [[0, 'rgba(0,0,0,0.6)'], [0.2, 'rgba(0,0,0,0.05)'], [0.3, 'rgba(255,255,255,0.42)'], [0.4, 'rgba(255,255,255,0.02)'], [0.75, 'rgba(0,0,0,0.05)'], [1, 'rgba(0,0,0,0.65)']]) s.addColorStop(k, c); g.fillStyle = s; g.fillRect(0, 0, 256, 512); };
  const drink = (a, b, draw) => () => { down(a, b); draw(); metal(); around(); };
  const flask = (liquid, cap, label, draw) => () => { down(liquid, liquid); box('rgba(255,255,255,0.3)', 0, 60, 256, 78); box(cap, 0, 0, 256, 60); for (let x = 0; x < 256; x += 12) box('rgba(0,0,0,0.25)', x, 4, 4, 48); box(label, 0, 208, 256, 156); draw(); for (const y of [392, 424, 456]) { box('rgba(255,255,255,0.22)', 0, y, 256, 5); box('rgba(0,0,0,0.2)', 0, y + 6, 256, 6); } around(); };
  const drop = (x, y, r, c) => { oval(x, y, r, r, c); path([[x - r * 0.93, y - r * 0.4], [x, y - r * 2.1], [x + r * 0.93, y - r * 0.4]], c); };
  const all = [
    crisps('KRASP', 'SALTED', '#b51f1c', '#e0432a', () => {}),
    crisps('KRASP', 'PAPRIKA', '#c4620c', '#f09a22', () => { path([[196, 296], [232, 290], [240, 320], [214, 362], [198, 330]], '#c4231a'); box('#3f8a3a', 208, 276, 9, 20); }, '#e88a34'),
    crisps('KRASP', 'ONION & CREAM', '#1f6b3a', '#3fa35a', () => { for (const r of [30, 21, 12]) { g.strokeStyle = '#f0f4e0'; g.lineWidth = 5; g.beginPath(); g.arc(46, 326, r, 0, 7); g.stroke(); } }, '#ecc65c'),
    () => { down('#191a2c', '#3a2a6a', '#191a2c'); path([[20, 60], [236, 40], [226, 190], [30, 206]], '#f2c21c'); say('TORTO', 128, 124, 92, '#191a2c', { turn: -0.08, max: 190 }); say('NACHO CHEESE', 128, 240, 36, '#f2c21c'); for (const [x, y, t] of [[74, 390, 0.2], [180, 396, 1.1], [128, 344, 2.2], [122, 432, 0.7]]) { const q = (r, dy = 0) => [0, 1, 2].map(i => [x + r * cos(t + i * 2.094), y + dy + r * sin(t + i * 2.094)]); path(q(54, 5), 'rgba(0,0,0,0.4)'); path(q(52), '#c4761a'); path(q(46), '#eba030'); for (let i = 0; i < 8; i++) oval(x + rnd.of(-18, 18), y + rnd.of(-18, 18), 2.5, 2.5, '#b3421a'); } foil(); welds(); },
    sweet('KOKO', '#4a1d10', '#7a3018', '#ffd98a', 'MILK CHOCOLATE'), sweet('NUGGO', '#c98a10', '#f0b82a', '#5a1408', 'PEANUT & CARAMEL'), sweet('POLAR', '#1c4f9a', '#3a86d0', '#ffffff', 'COCONUT'),
    () => { down('#e8dcc0', '#d8c294'); box('#8a2a1c', 0, 0, 256, 128); say('DR. CRUMB', 128, 48, 58, '#fff3d8'); say('BUTTER BISCUITS', 128, 98, 30, '#f2c878'); for (const [x, y] of [[84, 230], [172, 262], [92, 344], [180, 384], [90, 440]]) { oval(x, y + 6, 54, 54, 'rgba(60,30,0,0.35)'); oval(x, y, 54, 54, '#b8752a'); oval(x, y, 47, 47, '#dca252'); for (let i = 0; i < 9; i++) oval(x + 30 * cos(i * 0.7), y + 30 * sin(i * 0.7), 4, 4, '#a8662a'); oval(x, y, 5, 5, '#a8662a'); } },
    () => { down('#f0f2ee', '#cfe2d8'); box('#1f7a72', 0, 130, 256, 150); say('PLASTERS', 128, 182, 60, '#fff'); say('20 PIECES', 128, 242, 36, '#cdeee6'); box('#c4261a', 104, 22, 48, 88); box('#c4261a', 84, 42, 88, 48); for (const [y, t] of [[352, -0.25], [434, 0.18]]) { g.save(); g.translate(128, y); g.rotate(t); g.fillStyle = '#d8a27a'; g.beginPath(); g.roundRect(-88, -24, 176, 48, 24); g.fill(); box('#eed0b0', -30, -20, 60, 40); g.restore(); } },
    () => { down('#8a1f5a', '#d84a8a', '#8a1f5a'); say('GUMMY', 128, 88, 80, '#fff', { edge: '#5a1038' }); say('BRAINS', 128, 158, 80, '#ffe46a', { edge: '#5a1038' }); for (const [x, y, c] of [[70, 262, '#e8443a'], [176, 254, '#f2b02a'], [122, 336, '#5ac04a'], [200, 360, '#e8443a'], [56, 392, '#f2b02a'], [138, 432, '#e87ab8']]) { oval(x, y + 5, 40, 32, 'rgba(0,0,0,0.3)'); oval(x, y, 40, 32, c); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 31); g.lineTo(x, y + 31); for (const s of [-1, 1]) for (const k of [-12, 8]) { g.moveTo(x + s * 32, y + k); g.quadraticCurveTo(x + s * 16, y + k + 12, x + s * 10, y + k - 6); } g.stroke(); oval(x - 14, y - 16, 12, 5, 'rgba(255,255,255,0.5)', -0.4); } foil(0.12); welds(); },
    drink('#a3161a', '#d02a24', () => { path([[0, 330], [256, 210], [256, 262], [0, 392]], '#fff'); path([[0, 410], [256, 280], [256, 294], [0, 426]], '#fff'); say('KOLA', 128, 180, 96, '#fff', { turn: -0.2, max: 190 }); say('9', 176, 420, 96, '#fff'); }),
    drink('#e07a10', '#f2a82a', () => { oval(128, 356, 84, 84, '#fff2d0'); oval(128, 356, 74, 74, '#f08a1c'); for (let i = 0; i < 8; i++) { const a = i * PI / 4; path([[128 + 10 * cos(a + 0.39), 356 + 10 * sin(a + 0.39)], [128 + 66 * cos(a + 0.08), 356 + 66 * sin(a + 0.08)], [128 + 66 * cos(a + 0.7), 356 + 66 * sin(a + 0.7)]], '#ffc05a'); } say('ORANZ', 128, 168, 92, '#fff', { edge: '#a8480a', max: 200 }); }),
    drink('#101418', '#1c2a24', () => { path([[150, 90], [70, 300], [120, 300], [92, 470], [196, 240], [142, 240], [190, 90]], '#8af03a'); say('NIGHT', 128, 176, 84, '#fff', { edge: '#101418', max: 190 }); say('SHIFT', 128, 380, 84, '#fff', { edge: '#101418', max: 190 }); }),
    flask('#9fc8d8', '#2a66b0', '#e8f2f6', () => { say('SPRING', 128, 258, 66, '#1f5a9a', { max: 180 }); say('STILL WATER', 128, 306, 28, '#3a7ab0', { max: 170 }); for (const x of [84, 128, 172]) drop(x, 342, 8, '#3a8ac8'); }),
    flask('#a8561c', '#d8b02a', '#f2d23a', () => { say('ICE TEA', 128, 254, 66, '#7a2a0c', { max: 180 }); say('LEMON', 128, 304, 36, '#2f7a3a', { max: 170 }); oval(128, 344, 34, 14, '#fff6c0'); oval(128, 344, 28, 10, '#f0c020'); }),
    () => {
      box('#fff', 0, 0, 256, 56);
      box('#d8dcd8', 0, 60, 256, 32); for (let i = 0; i < 4; i++) { box('#fbfaf0', 8 + i * 64, 63, 48, 26); say(PRICES[i], 32 + i * 64, 77, 23, '#1c1c1c'); }
      box('#23282a', ...FITTINGS.keys); box('#0a1c12', 12, 112, 104, 40); say('SELECT', 64, 133, 32, '#5affa0', { max: 90 }); [...'123456789*0#'].forEach((c, i) => { const x = 12 + i % 3 * 36, y = 168 + floor(i / 3) * 46; box('#0c0e0f', x, y + 3, 32, 38); box('#b4bab6', x, y, 32, 36); say(c, x + 16, y + 19, 28, '#1a1c1c'); });
      box('#8f2018', ...FITTINGS.name); say('SNACKS & DRINKS', 128, 402, 44, '#ffe9b0', { max: 236 });
      box('#9aa19e', ...FITTINGS.coin); box('#2a2e30', 144, 110, 96, 74); say('COINS', 192, 130, 24, '#e8e8e0'); box('#000', 188, 144, 8, 34); box('#2a2e30', 144, 196, 96, 66); say('NOTES', 192, 214, 24, '#e8e8e0'); box('#000', 154, 234, 76, 8); box('#4ad07a', 154, 246, 76, 4); box('#141617', 152, 282, 80, 66); box('#3a4042', 158, 288, 68, 40);
    }
  ];
  all.forEach((draw, i) => { g.save(); g.translate(i % 8 * 256, floor(i / 8) * 512); g.beginPath(); g.rect(0, 0, 256, 512); g.clip(); draw(); g.restore(); });
}
// Both screens move by themselves in one shader, it takes the time when it is drawn. Without a branch, so that the words keep their mipmaps
function television() {
  const time = { value: 0 }, m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5), map: canvasTexture(512, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 82px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NO SIGNAL', w / 2, h / 2 + 4, w * 0.92); }) });
  m.onBeforeRender = () => { time.value = performance.now() / 1000 % 600; };
  m.onBeforeCompile = s => {
    s.uniforms.time = time;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float time;\n' + NOISE).replace('#include <map_fragment>', `{
  float flat_ = step( 1.5, vMapUv.x ), frame = mod( floor( time * 24.0 ), 240.0 );
  vec2 at = vec2( vMapUv.x - 2.0 * flat_, vMapUv.y ), wide = fwidth( at );
  // The old one: lines tremble, a band climbs over the picture and pulls it aside, now and then all of it jumps
  float band = 1.0 - smoothstep( 0.0, 0.11, abs( at.y - fract( time * 0.21 ) * 1.4 + 0.2 ) ), jump = step( 0.94, dice2( vec2( floor( time * 8.0 ), 3.0 ) ) );
  float pull = ( dice2( vec2( floor( at.y * 110.0 ), frame ) ) - 0.5 ) * ( 0.012 + 0.09 * band + 0.05 * jump ) + 0.05 * band;
  vec2 grain = at * vec2( 190.0, 140.0 ); float far = smoothstep( 0.6, 1.6, wide.x * 190.0 );
  float snow = mix( dice2( floor( grain ) + frame * vec2( 13.0, 29.0 ) ), 0.45, far );   // from far away its grains are smaller than a pixel
  vec3 old = vec3( 0.80, 0.86, 1.0 ) * ( 0.03 + 0.42 * snow * snow + 0.16 * band * snow ) * ( 0.88 + 0.12 * sin( at.y * 20.0 - time * 7.0 ) );
  // The flat one: the words float from edge to edge
  vec2 half_ = mix( vec2( 0.34, 0.112 ), vec2( 0.2, 0.0846 ), flat_ ), path = abs( fract( vec2( time * 0.047 + 0.13, time * 0.071 + 0.4 ) ) * 2.0 - 1.0 );
  vec2 middle = mix( vec2( 0.5 + pull, 0.5 + 0.14 * jump ), mix( half_ + 0.03, 0.97 - half_, path ), flat_ ), on = ( at - middle ) / half_;
  float words = texture2D( map, on * 0.5 + 0.5 ).r, box = step( max( abs( on.x ), abs( on.y ) ), 1.0 );
  vec3 blue = vec3( 0.008, 0.03, 0.26 ) * ( 0.8 + 0.35 * at.y ) * ( 0.97 + 0.03 * sin( time * 50.0 ) );
  vec3 seen = mix( mix( old, blue, flat_ ), mix( vec3( 0.012 ), vec3( 0.75, 0.8, 0.85 ) * ( 1.0 - 0.3 * ( 1.0 - flat_ ) * snow ), words ), box * mix( 0.88, 1.0, flat_ ) );
  // Glass of the old one is round, dark at its corners
  vec2 edge = abs( at * 2.0 - 1.0 ); edge *= edge * edge;
  seen *= mix( 1.0 - smoothstep( 0.55, 1.15, edge.x * edge.x + edge.y * edge.y ), 1.0, flat_ );
  diffuseColor.rgb *= seen;
}`);
  };
  return m;
}
export const createPictures = () => ({
  telly: television(),
  posters: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, map: canvasTexture(1536, 2048, posters) }),
  goods: new THREE.MeshBasicMaterial({ vertexColors: true, map: canvasTexture(2048, 1024, goods), color: new THREE.Color(1.15, 1.15, 1.1) }),
  shown: new THREE.MeshBasicMaterial({ vertexColors: true, map: canvasTexture(1024, 512, shown), color: new THREE.Color(1.5, 1.5, 1.5) }),
  flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 3.6, 0.9) })
});
