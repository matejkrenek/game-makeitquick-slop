// Paper with a printed target, slightly bent. 0.5 x 0.707 m, the middle of the rings is 0.028 m above the middle of the paper
import * as THREE from 'three';
import { tiled } from 'engine';

export function createTarget() {
  const c = document.createElement('canvas'), W = 1024, H = 1448, g = c.getContext('2d');
  c.width = W; c.height = H;
  g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, W, H);
  const r = tiled('paper', 200);
  const x = W / 2, y = H * 0.46, ring = W * 0.047;
  for (let n = 1; n <= 10; n++) {
    const R = ring * (11 - n), inside = n >= 6;
    g.beginPath(); g.arc(x, y, R, 0, 7);
    if (n === 6) { g.fillStyle = '#17171a'; g.fill(); }
    g.lineWidth = 3; g.strokeStyle = inside ? '#d9d5c9' : '#26262a'; g.stroke();
    if (n < 10) { g.fillStyle = inside ? '#d9d5c9' : '#26262a'; g.font = `600 ${ring * 0.5}px Inter, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.fillText(n, x + i * (R - ring / 2), y + j * (R - ring / 2)); }
  }
  g.fillStyle = '#d9d5c9'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
  g.fillStyle = '#26262a'; g.font = '600 34px Inter, Arial, sans-serif'; g.textAlign = 'left'; g.fillText('10 m', 60, H - 70);
  g.globalAlpha = 0.05; for (let i = 0; i < 9000; i++) { g.fillStyle = r(i * 0.137 % 1, i * 0.0731 % 1) > 0.5 ? '#fff' : '#5a4a30'; g.fillRect((i * 97.13) % W, (i * 61.7) % H, 3, 2); }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(0.5, 0.707, 14, 14), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.012 * Math.cos(p.getX(i) * 6) + 0.006 * Math.sin(p.getY(i) * 5 + p.getX(i) * 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.DoubleSide }));
}
