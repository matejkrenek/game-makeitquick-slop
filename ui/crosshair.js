// The crosshair as the player set it: drawn where the weapon really points, only while it is held at the hip and nothing is done with it
import { settings } from './settings.js';

export function drawCrosshair(g, x, y, { shape, colour, length, gap } = settings.now) {
  if (shape === 'off') return;
  const lines = shape === 'cross' || shape === 'dotted', dot = shape === 'dot' || shape === 'dotted';
  g.save();
  for (const [color, more] of [['rgba(0,0,0,.6)', 0.35], [colour, 0]]) {
    g.strokeStyle = g.fillStyle = color; g.lineWidth = 0.9 + more * 2;
    g.beginPath();
    if (lines) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + i * gap, y + j * gap); g.lineTo(x + i * (gap + length), y + j * (gap + length)); }
    if (shape === 'circle') g.arc(x, y, gap + length, 0, 7);
    g.stroke();
    if (dot) { g.beginPath(); g.arc(x, y, (shape === 'dot' ? 0.4 + length * 0.3 : 0.7) + more, 0, 7); g.fill(); }
  }
  g.restore();
}
export function aimAtHip(g, w, h, person, shooter) {
  if (person.aim >= 0.35 || person.carry >= 0.3 || person.work >= 0.2 || shooter.busy) return;
  const { from, way } = person.sightLine(), p = from.addScaledVector(way, 10).project(person.camera);
  g.globalAlpha = 1 - person.aim / 0.35;
  drawCrosshair(g, (p.x + 1) / 2 * w, (1 - p.y) / 2 * h);
  g.globalAlpha = 1;
}
