// Pictures in the hospital, drawn once for the page: `posters` hang on walls and lie on tables, `shown` shine by themselves (screens, X-rays, coloured glass)
//   kit.put('posters', sheet(3, 0.42, 0.56), at, { uv: 'own' });   kit.put('shown', lit(0, 0.4, 0.5), at, { uv: 'own' });   kit.put('telly', telly('old', 0.5, 0.4), at, { uv: 'own' })
import * as THREE from 'three';
import { NOISE, canvasTexture, dice } from '../../duel/maps/large/kit.js';

const { PI, sin, cos, floor } = Math, FONT = '"Barlow Condensed", "Arial Narrow", sans-serif';
export const SHEETS = { eyes: 0, body: 1, hands: 2, escape: 3, smoking: 4, heart: 5, missing: 6, calendar: 7, house: 8, family: 9, monster: 10, note: 11, lake: 12, saint: 13, danger: 14, voltage: 15 }, LIT = { chest: 0, skull: 1, hand: 2, window: 3, brain: 7 };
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
  const all = [
    () => { film(); blob(100, 110, 74, 88, flesh); line([[100, 12], [100, 196]], 13, bone); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const y = 34 + i * 16, a = 44 + 22 * sin((i + 1) / 10 * PI); line([[100, y], [100 + s * a * 0.7, y - 4], [100 + s * a, y + 16], [100 + s * a * 0.72, y + 30]], 5, 'rgba(190,215,228,0.45)'); } blob(118, 120, 30, 36, 'rgba(190,215,228,0.35)'); for (const s of [-1, 1]) line([[100 + s * 8, 26], [100 + s * 80, 14]], 8, bone); },
    () => { film(); blob(100, 84, 62, 66, 'rgba(180,208,222,0.55)'); blob(100, 84, 54, 58, 'rgba(12,26,36,0.4)'); for (const s of [-1, 1]) blob(100 + s * 24, 96, 15, 14, '#081219'); blob(100, 122, 7, 12, '#081219'); blob(100, 158, 32, 24, 'rgba(180,208,222,0.45)'); for (let i = 0; i < 8; i++) { g.fillStyle = bone; g.fillRect(72 + i * 7.2, 144, 5, 11); g.fillRect(74 + i * 6.8, 157, 5, 9); } line([[60, 40], [86, 62], [78, 76]], 2, '#081219'); },
    () => { film(); blob(100, 140, 44, 44, flesh); const f = [[-38, 60, -0.3], [-15, 34, -0.1], [8, 28, 0.03], [30, 42, 0.16]]; for (const [x, y, a] of f) { const pts = Array.from({ length: 4 }, (_, i) => [100 + x * (0.6 + i * 0.16) + a * i * 9, 148 - i * (148 - y) / 3.4]); pts.slice(1).forEach((p, i) => { line([pts[i], p].map(([u, v], k) => [u, v + (k ? 5 : -5)]), 8, bone); }); } line([[70, 158], [40, 130]], 8, bone); line([[36, 124], [22, 100]], 7, bone); for (let i = 0; i < 6; i++) blob(80 + i % 3 * 18, 164 + floor(i / 3) * 14, 8, 7, bone); for (const s of [-1, 1]) line([[100 + s * 13, 186], [100 + s * 14, 200]], 13, bone); },
    // Coloured glass of a chapel
    () => { fill('#0a0c10'); const c = ['#a3261a', '#1f4f9a', '#c9962c', '#2a7a4a', '#5a2a7a', '#b8602a']; for (let j = 0; j < 10; j++) for (let i = 0; i < 8; i++) { const k = 3; g.fillStyle = rnd.pick(c); g.globalAlpha = rnd.of(0.45, 1); g.beginPath(); g.moveTo(i * 25 + k, j * 20 + k); g.lineTo(i * 25 + 23, j * 20 + k); g.lineTo(i * 25 + 23, j * 20 + 18); g.lineTo(i * 25 + k, j * 20 + 18); g.fill(); } g.globalAlpha = 1; line([[100, 22], [100, 178]], 28, '#0a0c10'); line([[50, 72], [150, 72]], 28, '#0a0c10'); line([[100, 24], [100, 176]], 18, '#e8c766'); line([[52, 72], [148, 72]], 18, '#e8c766'); },
    () => {}, () => {}, () => {},   // free
    () => { film(); for (let i = 0; i < 9; i++) { const x = 34 + i % 3 * 66, y = 34 + floor(i / 3) * 66, k = 0.7 + 0.3 * sin(i / 8 * PI); g.strokeStyle = bone; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 24 * k, 29 * k, 0, 0, 7); g.stroke(); blob(x, y, 20 * k, 25 * k, 'rgba(120,150,170,0.45)'); for (const s of [-1, 1]) blob(x + s * 5 * k, y, 3 * k, 9 * k, '#081219'); if (i > 3 && i < 7) blob(x + 9, y - 6, 6, 5, '#e8f4fa'); } }
  ];
  all.forEach((draw, i) => { g.save(); g.translate(i % 4 * w / 4, floor(i / 4) * h / 2); g.beginPath(); g.rect(0, 0, w / 4, h / 2); g.clip(); g.scale(w / 800, h / 400); draw(); g.restore(); });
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
  shown: new THREE.MeshBasicMaterial({ map: canvasTexture(1024, 512, shown), color: new THREE.Color(1.5, 1.5, 1.5) }),
  flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 3.6, 0.9) })
});
