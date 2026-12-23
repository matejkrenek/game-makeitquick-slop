// Arena view: waves of dummies run at the player, who shoots them with the weapons of the range. The player is hurt, heals after a while and starts again after falling
import { createElement as E, createStage3d } from 'engine';
import { Vector3 } from 'three';
import { CONTROLS, createShooter } from '../range/shooter.js';
import { QUALITY, createStageView, screen } from '../range/view.js';
import { buildArena } from './build.js';
import { createEnemies } from './enemies.js';
import { PLAYER, REST, waveOf } from './waves.js';

const KEY = 'arena-best', text = (name, a, x, y, w, t, more) => ['text', { name, a, x, y, w, h: 14, text: t, font: 'small', align: { l: 0, c: 0.5, r: 1 }[a[0]], edge: 'outline', ...more }];
const qualities = QUALITY.map((q, i) => ['button', { name: 'Quality ' + q, a: 'cb', x: -114 + i * 76, y: -24, w: 70, h: 20, text: q[0].toUpperCase() + q.slice(1), font: 'small', look: 'panel', align: 0.5, action: 'do:quality-' + q }]);
export const screens = () => [
  screen('arena', 'Arena', [
    text('Speed', 'rt', -8, 6, 160, '{fps} fps'), text('Score', 'rt', -8, 22, 200, 'Score {score}'),
    text('Wave', 'lt', 8, 6, 200, 'Wave {wave}', { h: 24, font: 'big' }), text('Left', 'lt', 8, 32, 200, '{left_text}'),
    text('Message', 'ct', 0, 62, 420, '{message}', { h: 24, font: 'big' }), text('Hint', 'ct', 0, 90, 420, '{hint}'),
    ['bar', { name: 'Health', a: 'lb', x: 8, y: -10, w: 130, h: 12, value: 'hp', shape: 'bar', color: '#c8343a', label: '' }],
    text('Rounds', 'rb', -8, -26, 200, '{rounds}', { h: 24, font: 'big' }), text('Weapon', 'rb', -8, -10, 240, '{gun}'), text('Slow motion', 'cb', 0, -10, 300, '{slow}')
  ]),
  screen('arena-away', 'Arena, paused', [
    text('Start', 'cc', 0, -58, 320, 'Click to fight', { h: 24, font: 'big' }),
    ...['They come out of the gates and run at you', ...CONTROLS, 'R to load, T for slow motion', 'V for another sight, H for other gloves', 'A shot to the head is the surest', 'Esc to stop'].map((t, i) => text('Controls ' + (i + 1), 'cc', 0, -34 + i * 15, 420, t)),
    ...qualities
  ]),
  screen('arena-over', 'Arena, over', [
    text('Over', 'cc', 0, -60, 320, 'They got you', { h: 24, font: 'big' }),
    text('Result', 'cc', 0, -30, 420, 'Wave {wave}, {kills} down, score {score}'), text('Best', 'cc', 0, -14, 420, '{best}'),
    ['button', { name: 'Again', a: 'cc', x: 0, y: 16, w: 120, h: 26, text: 'Again', font: 'text', look: 'panel', align: 0.5, action: 'do:again' }]
  ])
];

export function createArenaStage(host) {
  const shooter = createShooter({ room: 'arena' }), from = new Vector3(), hurts = [];
  let arena = null, enemies = null, wave = null, waiting = 2.5, gap = 0, calm = 0, over = false, mark = 0, killed = false, best = 0;
  try { best = +localStorage.getItem(KEY) || 0; } catch {}
  const say = (id, values, at) => {
    const p = from.set(at.x ?? at[0], at.y ?? at[1], at.z ?? at[2]).applyMatrix4(stage.person.camera.matrixWorldInverse), distance = p.length();
    shooter.sfx.play(id, { ...values, distance }, { pan: distance ? 0.8 * p.x / distance : 0 });
  };
  function reset() {
    enemies.clear(); wave = null; waiting = 2.5; over = false; hurts.length = 0; calm = 0;
    Object.assign(stage.data, { hp: PLAYER.health, wave: 0, kills: 0, score: 0, message: '', hint: '' });
    stage.person.position.set(0, 0, 0); stage.person.yaw = stage.person.pitch = 0; stage.person.leaning = 0; stage.person.crouching = false;
    shooter.refill();
  }
  function hurt(harm, one) {
    if (over) return;
    const { data, person } = stage, dx = one.position.x - person.position.x, dz = one.position.z - person.position.z;
    data.hp = Math.max(0, data.hp - harm); calm = 0;
    const side = Math.atan2(dx * Math.cos(person.yaw) - dz * Math.sin(person.yaw), -(dx * Math.sin(person.yaw) + dz * Math.cos(person.yaw)));   // 0 = in front, right is positive
    hurts.push({ side, age: 0, power: Math.min(1, 0.45 + harm / 40) });
    person.look(Math.sin(side) * -30 - 12 + Math.random() * 24, 26 + harm);   // the head is thrown aside
    shooter.sfx.play('player-hurt', { force: Math.min(1, 0.4 + harm / 40) }, { pan: 0.5 * Math.sin(side) });
    if (data.hp > 0) return;
    over = true;
    if (data.score > best) { best = data.score; try { localStorage.setItem(KEY, best); } catch {} data.best = 'Your best so far'; } else data.best = `Best score ${best}`;
    shooter.letGo();
    stage.show('arena-over');
  }
  // Who comes next and from where: not from a gate the player stands in front of
  function send(dt) {
    const { data, person } = stage;
    if (!wave) {
      waiting -= dt;
      data.hint = data.wave ? `Next one in ${Math.max(1, Math.ceil(waiting))}` : '';
      if (waiting > 0) return;
      wave = waveOf(++data.wave); gap = 0; wave.shown = 2.4;
      data.message = `Wave ${data.wave}`; data.hint = '';
      shooter.sfx.play('wave-start', { force: 1 });
    }
    if ((wave.shown -= dt) < 0) data.message = '';
    gap -= dt;
    if (wave.list.length && gap <= 0 && enemies.live.length < wave.alive) {
      const far = arena.gates.filter(g => Math.hypot(g.at[0] - person.position.x, g.at[1] - person.position.z) > 8), gate = far[Math.floor(Math.random() * far.length)];
      if (gate && enemies.add(wave.list[0], gate)) { wave.list.shift(); gate.alarm(); gap = wave.gap * (0.6 + Math.random() * 0.8); }
    }
    if (!wave.list.length && !enemies.live.length) { wave = null; waiting = REST; data.message = 'Clear'; enemies.sweep(); }
  }
  const stage = createStage3d(host, {
    live: ['arena'], away: 'arena-away', light: [0, 1.6, 0], person: { x: 0, z: 0, speed: 2.3, runSpeed: 4.2, aimSpeed: 1.2 },
    data: { fps: 0, slow: '', gun: '', rounds: '', hp: PLAYER.health, max_hp: PLAYER.health, wave: 0, kills: 0, score: 0, left_text: '', message: '', hint: '', best: '' },
    actions: { ...shooter.actions },
    async build(s) {
      arena = await buildArena(s, shooter);
      enemies = await createEnemies(s, shooter, {
        say, onHurt: hurt,
        onHit(one, part, dead) { mark = 0.16; killed = dead; },
        onKill(one, part) { s.data.kills++; s.data.score += Math.round(one.data.kind.points * (part === 'head' ? 1.5 : 1)); }
      });
      Object.assign(stage, { arena, enemies, shooter, reset, send: n => { stage.data.wave = n - 1; wave = null; waiting = 0; } });   // for tests
    },
    frame(dt, s) {
      const real = dt / s.loop.speed, { data } = s;
      shooter.update(dt, s);
      arena.update(dt);
      send(dt);
      enemies.update(dt, !over);
      shooter.after(dt, s);
      calm += dt;
      if (calm > PLAYER.wait) data.hp = Math.min(PLAYER.health, data.hp + PLAYER.heal * dt);
      mark -= real;
      for (const h of hurts) h.age += real;
      while (hurts[0]?.age > 0.9) hurts.shift();
      const left = enemies.live.length + (wave?.list.length ?? 0);
      data.left_text = left ? `${left} left` : '';
      data.rounds = `${shooter.rounds}`;
      data.gun = shooter.label;
      data.slow = shooter.slow ? `Time runs ${shooter.slow} times slower` : '';
      data.fps = s.loop.fps;
    },
    paint(g, w, h, s) {
      if (s.ui.screen !== 'arena') return;
      const { person } = s, middle = [w / 2, h / 2];
      // Blood in the eyes: from the side of the blow, and all around when little is left
      const low = Math.max(0, 1 - s.data.hp / 45) * (0.55 + 0.12 * Math.sin(performance.now() / 210));
      const red = (x, y, r0, r1, k) => { const f = g.createRadialGradient(x, y, r0, x, y, r1); f.addColorStop(0, 'rgba(130,8,8,0)'); f.addColorStop(1, `rgba(130,8,8,${k.toFixed(3)})`); g.fillStyle = f; g.fillRect(0, 0, w, h); };
      if (low > 0.01) red(...middle, h * 0.35, h * 0.95, low);
      for (const { side, age, power } of hurts) red(w / 2 - Math.sin(side) * w * 0.3, h / 2 + Math.cos(side) * h * 0.25, h * 0.4, h * 1.15, 0.6 * power * (1 - age / 0.9) ** 1.5);
      // A small cross where the weapon really points, while it is not aimed
      if (person.aim < 0.35 && person.carry < 0.3 && person.work < 0.2 && !shooter.busy) {
        const { from: a, way } = person.sightLine(), p = a.addScaledVector(way, 10).project(person.camera), x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h;
        g.globalAlpha = 1 - person.aim / 0.35;
        for (const [color, r] of [['rgba(0,0,0,.55)', 1.7], ['#f2efe6', 0.8]]) { g.strokeStyle = color; g.lineWidth = r; g.beginPath(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + i * 3, y + j * 3); g.lineTo(x + i * 7, y + j * 7); } g.stroke(); }
        g.globalAlpha = 1;
      }
      if (mark > 0) {   // it was hit
        const r = killed ? 9 : 6.5;
        g.globalAlpha = Math.min(1, mark / 0.08); g.strokeStyle = killed ? '#ff4a38' : '#ffffff'; g.lineWidth = killed ? 1.8 : 1.2;
        g.beginPath(); for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.moveTo(w / 2 + i * r * 0.5, h / 2 + j * r * 0.5); g.lineTo(w / 2 + i * r, h / 2 + j * r); } g.stroke();
        g.globalAlpha = 1;
      }
    },
    onScreen(id) { if (id !== 'arena') shooter.letGo(); },
    onUse(el, kind, id, s) {
      if (kind !== 'do') return;
      if (id === 'again') { reset(); s.enter('arena'); return false; }
      if (id.startsWith('quality-')) { s.setQuality(id.slice(8)); return false; }
      if (shooter.use(id)) return false;
    }
  });
  return Object.assign(stage, { sound: shooter.sound });
}
export const createArenaView = root => createStageView(root, createArenaStage, 'The arena');
