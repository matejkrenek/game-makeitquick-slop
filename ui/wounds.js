// What the player sees of blows: red from the side they came from and all around when little health is left, and a cross in the middle when a shot of the player hit.
//   const wounds = createWounds(shooter); wounds.hurt(stage, position of who did it, harm); wounds.mark(killed); wounds.update(real dt); wounds.paint(g, w, h, health, aim)
const LASTS = 0.9;   // s

export function createWounds({ sfx }) {
  const hurts = [];
  let mark = 0, killed = false;
  return {
    hurt({ person, senses }, at, harm) {
      const dx = at.x - person.position.x, dz = at.z - person.position.z;
      const side = Math.atan2(dx * Math.cos(person.yaw) - dz * Math.sin(person.yaw), -(dx * Math.sin(person.yaw) + dz * Math.cos(person.yaw)));   // 0 = in front, right is positive
      hurts.push({ side, age: 0, power: Math.min(1, 0.45 + harm / 40) });
      const k = Math.min(1, 0.5 + harm / 60);
      senses.feel({ shake: [0.5, 0.25, 0.9], punch: 0.8, daze: 0.45 }, k);   // the picture jolts and comes back, the aim stays where the player has it
      sfx.play('player-hurt', { force: Math.min(1, 0.4 + harm / 40) }, { pan: 0.5 * Math.sin(side) });
    },
    mark(dead) { mark = 0.16; killed = dead; },
    clear() { hurts.length = 0; mark = 0; },
    update(real) {
      mark -= real;
      for (const h of hurts) h.age += real;
      while (hurts[0]?.age > LASTS) hurts.shift();
    },
    // aim() draws the crosshair, over the red and under the mark
    paint(g, w, h, health, aim) {
      const low = Math.max(0, 1 - health / 45) * (0.55 + 0.12 * Math.sin(performance.now() / 210));
      const red = (x, y, r0, r1, k) => { const f = g.createRadialGradient(x, y, r0, x, y, r1); f.addColorStop(0, 'rgba(130,8,8,0)'); f.addColorStop(1, `rgba(130,8,8,${k.toFixed(3)})`); g.fillStyle = f; g.fillRect(0, 0, w, h); };
      if (low > 0.01) red(w / 2, h / 2, h * 0.35, h * 0.95, low);
      for (const { side, age, power } of hurts) red(w / 2 - Math.sin(side) * w * 0.3, h / 2 + Math.cos(side) * h * 0.25, h * 0.4, h * 1.15, 0.6 * power * (1 - age / LASTS) ** 1.5);
      aim();
      if (mark <= 0) return;
      const r = killed ? 9 : 6.5;
      g.globalAlpha = Math.min(1, mark / 0.08); g.strokeStyle = killed ? '#ff4a38' : '#ffffff'; g.lineWidth = killed ? 1.8 : 1.2;
      g.beginPath(); for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.moveTo(w / 2 + i * r * 0.5, h / 2 + j * r * 0.5); g.lineTo(w / 2 + i * r, h / 2 + j * r); } g.stroke();
      g.globalAlpha = 1;
    }
  };
}
