// The crosshair as the player set it: drawn where the weapon really points, only while it is held at the hip and nothing is done with it
import { settings } from './settings.js';

// spread = radius of the pattern of pellets on the screen, four arcs show where they will go
export function drawCrosshair(g, x, y, { shape, colour, length, gap } = settings.now, spread = 0) {
  if (shape === 'off') return;
  const lines = shape === 'cross' || shape === 'dotted', dot = shape === 'dot' || shape === 'dotted';
  g.save();
  for (const [color, more] of [['rgba(0,0,0,.6)', 0.35], [colour, 0]]) {
    g.strokeStyle = g.fillStyle = color; g.lineWidth = 0.9 + more * 2;
    g.beginPath();
    if (lines) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + i * gap, y + j * gap); g.lineTo(x + i * (gap + length), y + j * (gap + length)); }
    if (shape === 'circle') g.arc(x, y, gap + length, 0, 7);
    g.stroke();
    if (spread) for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; g.beginPath(); g.arc(x, y, spread, a - 0.5, a + 0.5); g.stroke(); }
    if (dot) { g.beginPath(); g.arc(x, y, (shape === 'dot' ? 0.4 + length * 0.3 : 0.7) + more, 0, 7); g.fill(); }
  }
  g.restore();
}
export function aimAtHip(g, w, h, person, shooter) {
  if (shooter.kind.data.shooting?.pose.scope) return;   // a rifle with a scope is not aimed from the hip
  if (person.aim >= 0.35 || person.carry >= 0.3 || person.work >= 0.2 || shooter.busy) return;
  const { from, way } = person.sightLine(), p = from.addScaledVector(way, 10).project(person.camera);
  g.globalAlpha = 1 - person.aim / 0.35;
  const wide = (shooter.kind.data.shooting?.pellets?.spread ?? 0) * (shooter.gun?.device?.spread ?? 1) / Math.tan(person.camera.fov * Math.PI / 360) * h / 2;
  drawCrosshair(g, (p.x + 1) / 2 * w, (1 - p.y) / 2 * h, settings.now, wide);
  g.globalAlpha = 1;
}
