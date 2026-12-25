// Surfaces of the Christmas square, computed in code. All of them take the colour of a vertex on top, so one plaster is enough for every house
import * as THREE from 'three';
import { makeSurface, rough, tiled } from 'engine';

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), clamp = v => Math.max(0, Math.min(1, v)), step = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

export function createMaterials() {
  const cloud = rough('xmas-cloud', 3, 3, 5), grit = rough('xmas-grit', 40, 40, 3), fine = tiled('xmas-fine', 200), fibre = tiled('xmas-fibre', 9, 200), bend = rough('xmas-bend', 2, 4, 3), lump = rough('xmas-lump', 9, 9, 4);
  const make = o => makeSurface({ size: 512, vertexColors: true, ...o });
  const snow = make({ metres: 2.2, close: 0.35, size: 1024, paint(p, x, y) {
    const c = cloud(x, y), l = lump(x, y), f = fine(x, y), shine = f > 0.93 ? 1 : 0;
    p.color = mix([0.86, 0.9, 0.96], [0.97, 0.98, 1], c * 0.6 + l * 0.4);
    p.height = l * 0.03 + c * 0.02 + grit(x, y) * 0.0035;
    p.rough = 0.88 - shine * 0.5;   // single crystals
  } });
  const cobble = make({ metres: 1.6, close: 0.8, size: 1024, paint(p, x, y) {
    // Rows of stones, every other one shifted, no two the same
    const ny = y * 16 + (lump(x, y) - 0.5) * 0.7, row = Math.floor(ny), u = x * 13 + (row % 2) * 0.5 + (lump(y, x) - 0.5) * 0.9, col = Math.floor(u) % 13, a = u - Math.floor(u) - 0.5, b = ny - row - 0.5, size = 1 + ((col * 7 + row * 11) % 5) * 0.03, r = (Math.hypot(a, b) * 0.5 + Math.max(Math.abs(a), Math.abs(b)) * 1.3) * size;
    const stone = 1 - step(0.72, 0.88, r + (grit(x, y) - 0.5) * 0.16), tone = ((col * 37 + row * 91) % 17) / 17, ice = step(0.5, 0.75, cloud(x, y));
    p.color = mix(mix(mix([0.13, 0.135, 0.15], [0.62, 0.66, 0.72], step(0.5, 0.7, lump(x, y))), [0.3, 0.305, 0.32].map(v => v * (0.62 + tone * 0.75)), stone), [0.72, 0.76, 0.82], ice * 0.3);
    p.height = stone * 0.014 * (1 - r * 0.5) + grit(x, y) * 0.002;
    p.rough = 0.85 - stone * 0.35;   // wet from melted snow
  } });
  const stone = make({ metres: 1.4, close: 1, paint(p, x, y) {
    const row = Math.floor(y * 4), u = x * 3 + (row % 2) * 0.5, a = Math.abs(u - Math.floor(u) - 0.5), b = Math.abs(y * 4 - row - 0.5), joint = Math.max(step(0.47, 0.495, a), step(0.44, 0.49, b)), tone = ((Math.floor(u) % 3 * 5 + row * 7) % 11) / 11, g = grit(x, y);
    p.color = mix([0.36, 0.36, 0.37], [0.5, 0.49, 0.48], g * 0.6 + tone * 0.4).map(v => v * (1 - joint * 0.5));
    p.height = g * 0.004 - joint * 0.012; p.rough = 0.9;
  } });
  const plaster = make({ metres: 2.6, close: 0.8, paint(p, x, y) {
    const c = cloud(x, y), g = grit(x, y);
    p.color = [1, 1, 1].map(v => v * (0.8 + c * 0.2)); p.height = g * 0.003 + c * 0.004; p.rough = 0.92;
  } });
  // Boards 14 cm wide along X
  const boards = make({ metres: 1.12, close: 0.6, along: [0.12, 1], size: 1024, paint(p, x, y) {
    const n = y * 8, i = Math.floor(n), v = n - i, gap = 1 - step(0.02, 0.05, Math.min(v, 1 - v)), hair = fibre(y + i * 0.13, x) * 0.5 + fibre(y * 1.7 % 1, x + 0.4) * 0.5, ring = Math.sin((v * 3 + bend(x, y) * 4 + i) * 6.28) * 0.5 + 0.5, tone = (i * 5 % 8) / 8;
    p.color = mix([0.46, 0.38, 0.3], [0.62, 0.53, 0.43], ring * 0.4 + hair * 0.35 + tone * 0.25).map(c => c * (1 - gap * 0.75));
    p.height = -gap * 0.006 + hair * 0.0006 + ring * 0.0003; p.rough = 0.78 + hair * 0.15;
  } });
  const bark = make({ metres: 0.6, paint(p, x, y) {
    const h = fibre(y, x), g = grit(x, y), k = clamp(h * 0.7 + g * 0.5 - 0.1);
    p.color = mix([0.16, 0.12, 0.09], [0.42, 0.33, 0.25], k); p.height = k * 0.012; p.rough = 0.95;
  } });
  const metal = make({ metres: 0.5, size: 256, paint(p, x, y) { const g = grit(x, y); p.color = [0.075, 0.085, 0.085].map(v => v + g * 0.03); p.height = g * 0.0004; p.rough = 0.5 + g * 0.2; } });
  const plain = o => new THREE.MeshPhysicalMaterial({ vertexColors: true, ...o });
  return {
    snow, cobble, stone, plaster, boards, bark, metal,
    paper: plain({ roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3 }),       // presents and ribbons
    cloth: plain({ roughness: 0.95, sheen: 0.6, sheenRoughness: 0.6 }),
    painted: plain({ roughness: 0.55 }),
    gloss: plain({ roughness: 0.16, metalness: 0.75, clearcoat: 1, clearcoatRoughness: 0.08 }),   // baubles
    ice: plain({ roughness: 0.12, transparent: true, opacity: 0.62, envMapIntensity: 1.6 }),
    ground: snow, needles: needles(),
    window: windows()
  };
}

// A fir twig on a card: needles to both sides of every shoot, snow on some of them
function needles() {
  const W = 512, H = 256, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  c.width = W; c.height = H;
  let s = 5;
  const rnd = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
  function shoot(x, y, angle, long, size) {
    g.lineCap = 'round';
    g.strokeStyle = '#3a2a1c'; g.lineWidth = 3 * size;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(angle) * long, y + Math.sin(angle) * long); g.stroke();
    for (let d = 0; d < long; d += 1.7) for (const side of [-1, 1]) {
      const k = d / long, a = angle + side * rnd(0.45, 1.05) * (1 - k * 0.4), l = rnd(15, 25) * size * (1 - k * 0.35), px = x + Math.cos(angle) * d, py = y + Math.sin(angle) * d, tone = rnd(0.6, 1.25);
      g.strokeStyle = `rgb(${34 * tone | 0},${74 * tone | 0},${46 * tone | 0})`; g.lineWidth = rnd(1.6, 2.6);
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke();
    }
  }
  const twigs = [];
  for (let i = 0; i < 11; i++) { const k = 0.08 + i * 0.078; for (const side of [-1, 1]) twigs.push([k * W, H / 2, side * rnd(0.62, 0.9), (1 - k) * 175 * rnd(0.75, 1) + 22, 0.95]); }
  for (const t of twigs) shoot(...t);
  shoot(0, H / 2, 0, W - 26, 1.15);
  for (const [x, y, a, l] of [...twigs, [0, H / 2, 0, W - 30]]) for (let d = l * 0.15; d < l * 0.95; d += 7) if (rnd(0, 1) < 0.4) {
    const r = rnd(3, 8.5), v = rnd(222, 250) | 0;
    g.fillStyle = `rgba(${v - 10},${v - 3},${v + 5},${rnd(0.75, 1)})`;
    g.beginPath(); g.ellipse(x + Math.cos(a) * d + rnd(-3, 3), y + Math.sin(a) * d + rnd(-3, 3), r * 1.25, r * 0.8, a, 0, 7); g.fill();
  }
  // Under the empty places the same green, otherwise edges would be black from afar
  const { data } = g.getImageData(0, 0, W, H);
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] < 8) { data[i] = 40; data[i + 1] = 70; data[i + 2] = 50; }
  const map = new THREE.DataTexture(new Uint8Array(data.buffer), W, H);
  map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.34, side: THREE.DoubleSide, roughness: 0.85 });
  // Lights hang right in the branches. What is that near to them would be only white, so needles never get lighter than their own colour
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, diffuseColor.rgb * 0.9);\n#include <opaque_fragment>'); };
  return m;
}

// Four windows beside each other: warm rooms behind curtains, with a candle arch, a small tree or a star, and a dark one. Panes and bars are on the picture, the frame is a real one
function windows() {
  const S = 256, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = S * 4; c.height = S;
  for (let i = 0; i < 4; i++) {
    g.save(); g.translate(i * S, 0);
    g.beginPath(); g.rect(0, 0, S, S); g.clip();
    if (i === 3) { const d = g.createLinearGradient(0, 0, S, S); d.addColorStop(0, '#131c30'); d.addColorStop(0.5, '#25334f'); d.addColorStop(1, '#0c1220'); g.fillStyle = d; g.fillRect(0, 0, S, S); } else {
      const warm = g.createRadialGradient(S * 0.5, S * 0.42, 10, S * 0.5, S * 0.5, S * 0.75);
      warm.addColorStop(0, '#ffdf9e'); warm.addColorStop(0.55, '#f2a24a'); warm.addColorStop(1, '#8a4213');
      g.fillStyle = warm; g.fillRect(0, 0, S, S);
      if (i === 0) {   // candle arch
        g.fillStyle = g.strokeStyle = '#4a230c'; g.lineWidth = 7;
        g.beginPath(); g.arc(S / 2, S * 0.98, S * 0.33, Math.PI, 0); g.stroke();
        for (let k = 0; k < 7; k++) { const a = Math.PI * (k + 0.5) / 7, x = S / 2 - Math.cos(a) * S * 0.33, y = S * 0.98 - Math.sin(a) * S * 0.33; g.fillStyle = '#5a2c10'; g.fillRect(x - 4, y - 24, 8, 24); g.fillStyle = '#fffbe6'; g.beginPath(); g.ellipse(x, y - 34, 6, 11, 0, 0, 7); g.fill(); }
      } else if (i === 1) {   // a small tree
        g.fillStyle = '#23401f';
        for (let k = 0; k < 4; k++) { const y = S * (0.42 + k * 0.13), w = S * (0.09 + k * 0.05); g.beginPath(); g.moveTo(S / 2, y - S * 0.13); g.lineTo(S / 2 + w, y + S * 0.06); g.lineTo(S / 2 - w, y + S * 0.06); g.fill(); }
        for (let k = 0; k < 16; k++) { g.fillStyle = ['#fff3c0', '#ff6a50', '#ffe08a'][k % 3]; const t = (k * 0.618) % 1; g.beginPath(); g.arc(S / 2 + ((k * 0.37) % 1 - 0.5) * S * 0.44 * t, S * (0.36 + t * 0.5), 4.5, 0, 7); g.fill(); }
      } else {   // a paper star
        g.fillStyle = '#fff2c4'; g.beginPath();
        for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, r = k % 2 ? S * 0.07 : S * 0.2; g.lineTo(S / 2 + Math.sin(a) * r, S * 0.47 - Math.cos(a) * r); }
        g.fill();
      }
      for (const side of [0, 1]) for (let k = 0; k < 5; k++) { const w = S * 0.052; g.fillStyle = k % 2 ? 'rgba(160,60,35,.88)' : 'rgba(196,84,48,.88)'; g.fillRect(side ? S - (k + 1) * w : k * w, 0, w, S); }
    }
    // Frost in the corners
    for (const [x, y] of [[0, S], [S, S]]) { const f = g.createRadialGradient(x, y, 5, x, y, S * 0.36); f.addColorStop(0, i === 3 ? 'rgba(150,175,210,.7)' : 'rgba(255,226,190,.75)'); f.addColorStop(1, 'rgba(255,230,200,0)'); g.fillStyle = f; g.fillRect(0, 0, S, S); }
    g.restore();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ color: '#0a0a0c', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 1.5, roughness: 0.12 });
}
