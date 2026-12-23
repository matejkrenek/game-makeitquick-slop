// Arena view: waves of dummies run at the player, who shoots them with the weapons of the range. The player is hurt, heals after a while and starts again after falling
import { createStage3d } from 'engine';
import { Vector3 } from 'three';
import { KEYS, createShooter } from '../range/shooter.js';
import { carried } from '../range/weapons.js';
import { aimAtHip } from '../ui/crosshair.js';
import { feedLasts } from '../ui/hud.js';
import { behind, controlsScreen, overScreen, pauseScreen, screen, settingsScreen } from '../ui/menu.js';
import { bestScore, keepBest } from './best.js';
import { buildArena } from './build.js';
import { createEnemies } from './enemies.js';
import { PLAYER, REST, waveOf } from './waves.js';
import { createHeat, tensionOf } from '../game/tension.js';

const SAME = 2;   // waves with the same music

export const screens = () => [
  screen('arena', 'Arena', [
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 60, h: 12, text: '{fps} fps', font: 'small', color: '#9aa097', edge: 'none' }],
    ['hud-plate', { a: 'ct', x: 0, y: 7, w: 66, h: 40, over: 'Wave {wave}', value: 'left', under: 'left', show: 'fighting' }],
    ['text', { name: 'Message', a: 'ct', x: 0, y: 66, w: 420, h: 24, text: '{message}', font: 'num', align: 0.5 }],
    ['text', { name: 'Next wave', a: 'ct', x: 0, y: 90, w: 420, h: 14, text: '{hint}', font: 'text', align: 0.5 }],
    ['hud-feed', { a: 'rt', x: -11, y: 8, w: 120, h: 70 }],
    ['hud-score', { a: 'lb', x: 11, y: -8, w: 120, h: 16 }],
    ['hud-health', { a: 'cb', x: -76, y: -10, w: 92, h: 30 }],
    ['hud-rounds', { a: 'cb', x: 76, y: -10, w: 92, h: 30 }],
    ['hud-weapons', { a: 'rb', x: -11, y: -8, w: 130, h: 100 }],
    ['text', { name: 'Slow motion', a: 'lb', x: 11, y: -38, w: 200, h: 14, text: '{slow}', font: 'small' }],
    ['hud-hints', { a: 'cb', x: 0, y: -52, w: 300, h: 14 }]
  ]),
  pauseScreen('arena-away', 'Arena', [['Start again', 'do:again', { show: 'begun' }]], carried),
  settingsScreen('arena-settings', 'Arena, settings'),
  controlsScreen('arena-controls', 'Arena, controls', KEYS),
  overScreen('arena-over', 'Arena, over', 'They got you', [['Wave', 'wave'], ['Dummies down', 'kills'], ['Score', 'score'], ['Best score', 'best']])
];

// menu() = back to the main menu, see game/view.js
export function createArenaStage(host, { menu, music }) {
  const heat = createHeat();
  const shooter = createShooter({ room: 'arena' }), from = new Vector3(), hurts = [];
  let arena = null, enemies = null, wave = null, waiting = 2.5, gap = 0, calm = 0, over = false, mark = 0, killed = false, best = bestScore();
  const say = (id, values, at) => {
    const p = from.set(at.x ?? at[0], at.y ?? at[1], at.z ?? at[2]).applyMatrix4(stage.person.camera.matrixWorldInverse), distance = p.length();
    shooter.sfx.play(id, { ...values, distance }, { pan: distance ? 0.8 * p.x / distance : 0 });
  };
  function reset() {
    enemies.clear(); wave = null; waiting = 2.5; over = false; hurts.length = 0; calm = 0;
    Object.assign(stage.data, { hp: PLAYER.health, wave: 0, left: 0, kills: 0, score: 0, message: '', hint: '', feed: [] });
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
    const record = data.score > best;
    if (record) { best = data.score; keepBest(best); }
    data.best = record ? `${best}, a new one` : best;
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
      wave = waveOf(++data.wave); gap = 0; music.ready(); wave.shown = 2.4;
      data.message = `Wave ${data.wave}`; data.hint = '';
      shooter.sfx.play('wave-start', { force: 1 });
    }
    if ((wave.shown -= dt) < 0) data.message = '';
    gap -= dt;
    if (wave.list.length && gap <= 0 && enemies.live.length < wave.alive) {
      const far = arena.gates.filter(g => Math.hypot(g.at[0] - person.position.x, g.at[1] - person.position.z) > 8), gate = far[Math.floor(Math.random() * far.length)];
      if (gate && enemies.add(wave.list[0], gate)) { wave.list.shift(); gate.alarm(); gap = wave.gap * (0.6 + Math.random() * 0.8); }
    }
    if (!wave.list.length && !enemies.live.length) { wave = null; waiting = REST; data.message = 'Clear'; enemies.sweep(); if (data.wave % SAME === 0) music.next(); }
  }
  const stage = createStage3d(host, {
    live: ['arena'], away: 'arena-away', light: [0, 1.6, 0], person: { x: 0, z: 0, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2 },
    data: { fps: 0, slow: '', hp: PLAYER.health, max_hp: PLAYER.health, wave: 0, left: 0, kills: 0, score: 0, message: '', hint: '', best: 0, feed: [], begun: false, shooter },
    actions: { ...shooter.actions },
    async build(s) {
      arena = await buildArena(s, shooter);
      for (const gun of shooter.guns) gun.weapon.on(e => { if (e.name === 'fire') heat.add(); });
      enemies = await createEnemies(s, shooter, {
        say, onHurt: hurt,
        onHit(one, part, dead) { mark = 0.16; killed = dead; },
        onKill(one, part) {
          const { kind } = one.data, head = part === 'head';
          s.data.kills++; s.data.score += Math.round(kind.points * (head ? 1.5 : 1));
          s.data.feed.unshift({ weapon: shooter.kind.id, name: kind.name, head, age: 0 });
          s.data.feed.length = Math.min(4, s.data.feed.length);
        }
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
      heat.update(real);
      music.feel(tensionOf({ on: !!wave, health: data.hp / PLAYER.health, heat: heat.now, foes: enemies.live.map(({ position: p, data: { kind } }) => ({ far: Math.hypot(p.x - s.person.position.x, p.z - s.person.position.z), weight: kind.harm / 12 })) }));
      music.update(real);
      for (const h of hurts) h.age += real;
      while (hurts[0]?.age > 0.9) hurts.shift();
      for (const f of data.feed) f.age += real;
      while (data.feed.at(-1)?.age > feedLasts) data.feed.pop();
      data.left = enemies.live.length + (wave?.list.length ?? 0);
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
      aimAtHip(g, w, h, person, shooter);
      if (mark > 0) {   // it was hit
        const r = killed ? 9 : 6.5;
        g.globalAlpha = Math.min(1, mark / 0.08); g.strokeStyle = killed ? '#ff4a38' : '#ffffff'; g.lineWidth = killed ? 1.8 : 1.2;
        g.beginPath(); for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.moveTo(w / 2 + i * r * 0.5, h / 2 + j * r * 0.5); g.lineTo(w / 2 + i * r, h / 2 + j * r); } g.stroke();
        g.globalAlpha = 1;
      }
    },
    onScreen(id, s) { music.enter('fight'); music.behind(id !== 'arena'); behind(s, id !== 'arena'); if (id === 'arena') s.data.begun = true; else shooter.letGo(); },
    onUse(el, kind, id, s) {
      if (kind !== 'do') return;
      s.uiSounds.use(el);
      if (id === 'continue') s.enter('arena');
      else if (id === 'again') { reset(); s.enter('arena'); }
      else if (id === 'settings' || id === 'controls') s.show('arena-' + id);
      else if (id === 'menu') menu();
      else if (id === 'back') s.show(over ? 'arena-over' : 'arena-away');
      else shooter.use(id);
      return false;
    }
  });
  return Object.assign(stage, {
    sound: shooter.sound,
    // From the main menu, right after a click: a new game, or the menu of one that was left in the middle
    play() { if (over) reset(); else if (stage.data.begun) return; stage.enter('arena'); }
  });
}
