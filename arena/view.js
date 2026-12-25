// Arena view: waves of dummies run at the player, who shoots them with the weapons of the range. The player is hurt, heals after a while and starts again after falling
import { createBlood, createStage3d } from 'engine';
import { LOOK } from '../game/look.js';
import { Vector3 } from 'three';
import { createComboing } from '../range/combo.js';
import { createFocusing } from '../range/focus.js';
import { KEYS, createShooter } from '../range/shooter.js';
import { tr } from '../lang/index.js';
import { slowed } from '../ui/hud.js';
import { createWounds } from '../ui/wounds.js';
import { achieve } from '../achievements/own.js';
import { createWitness } from '../achievements/witness.js';
import { collection } from '../collection/own.js';
import { forArena, forWave } from '../collection/rewards.js';
import { CRATES, behind, controlsScreen, graphicsScreen, keysScreen, overScreen, pauseScreen, screen, settingsScreen, startScreen } from '../ui/menu.js';
import { bestScore, keepBest } from './best.js';
import { finishOf, pointsOf } from './combo.js';
import { buildArena } from './build.js';
import { createKit } from './kit.js';
import { createEnemies } from './enemies.js';
import { KINDS, PLAYER, REST, WEAPONS, harmOf, waveOf } from './waves.js';
import { createOwnBody, shootsSelf } from '../game/body.js';
import { createHeat, tensionOf } from '../game/tension.js';

export const screens = () => [
  screen('arena', 'Arena', [
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 60, h: 12, text: '{fps} fps', font: 'small', color: '#9aa097', edge: 'none' }],
    ['hud-plate', { a: 'ct', x: 0, y: 7, w: 66, h: 40, over: 'Wave {wave}', value: 'left', under: 'left', show: 'fighting' }],
    ['text', { name: 'Message', a: 'ct', x: 0, y: 66, w: 420, h: 24, text: '{message}', font: 'num', align: 0.5 }],
    ['text', { name: 'Next wave', a: 'ct', x: 0, y: 90, w: 420, h: 14, text: '{hint}', font: 'text', align: 0.5 }],
    ['hud-score', { a: 'lb', x: 11, y: -8, w: 120, h: 16 }],
    ['hud-brass', { a: 'lb', x: 11, y: -54, w: 90, h: 14 }],
    ['hud-health', { a: 'cb', x: -76, y: -10, w: 92, h: 30 }],
    ['hud-rounds', { a: 'cb', x: 76, y: -10, w: 92, h: 30 }],
    ['hud-weapons', { a: 'rb', x: -11, y: -8, w: 130, h: 100 }],
    ['hud-focus', { a: 'cb', x: 0, y: -10, w: 44, h: 30 }],
    ['hud-combo', { a: 'cc', x: 150, y: 24, w: 120, h: 72 }],
    ['hud-hints', { a: 'cb', x: 0, y: -52, w: 300, h: 14 }]
  ]),
  startScreen('arena-ready', 'Arena', 'Arena'),
  pauseScreen('arena-away', 'Arena', [['Start again', 'do:again']]),
  settingsScreen('arena-settings', 'Arena, settings'),
  graphicsScreen('arena-graphics', 'Arena, graphics'),
  keysScreen('arena-keys', 'Arena, keys'),
  controlsScreen('arena-controls', 'Arena, controls', KEYS),
  overScreen('arena-over', 'Arena, over', '{result}', [['Wave', 'wave'], ['Dummies down', 'kills'], ['Score', 'score'], ['Best score', 'best'], ['Best combo', 'combo'], ['Brass', 'earned']], [CRATES])
];

// menu() = back to the main menu, or to the screen of it that is given, loadout() and crates() = open them and come back, see game/view.js
export function createArenaStage(host, { menu, loadout, crates, music }) {
  const heat = createHeat(), shooter = createShooter({ room: 'arena', fighter: 'player' }), from = new Vector3(), wounds = createWounds(shooter);
  let arena = null, walls = null, enemies = null, body = null, blood = null, wave = null, waiting = 2.5, gap = 0, calm = 0, over = false, best = bestScore();
  const focus = shooter.focus = createFocusing(shooter, { may: () => !over, pays: 0.35 });   // there is always somebody to hit
  const combo = shooter.combo = createComboing(shooter, { may: () => !over });
  const tell = achieve(shooter.sfx), witness = createWitness(shooter, { tell });   // for achievements
  const say = (id, values, at) => {
    const p = from.set(at.x ?? at[0], at.y ?? at[1], at.z ?? at[2]).applyMatrix4(stage.person.camera.matrixWorldInverse), distance = p.length();
    shooter.sfx.play(id, { ...values, distance }, { pan: distance ? 0.8 * p.x / distance : 0 });
  };
  function reset() {
    enemies.clear(); wave = null; waiting = 2.5; over = false; wounds.clear(); blood.clear(); calm = 0;
    Object.assign(stage.data, { hp: PLAYER.health, max_hp: PLAYER.health, wave: 0, left: 0, kills: 0, score: 0, earned: 0, message: '', hint: '' });
    stage.person.position.set(0, 0, 0); stage.person.yaw = stage.person.pitch = 0; stage.person.leaning = 0; stage.person.crouching = false;
    shooter.refill(); walls?.clear(); focus.reset(); combo.reset();
  }
  const pay = n => { stage.data.earned += collection.earn(n); if (n) shooter.sfx.play('brass-earned', { much: Math.min(1, n / 60) }); };
  // one = who did it, null = the player
  function hurt(harm, one = null) {
    if (over) return;
    const { data, person } = stage;
    data.hp = Math.max(0, data.hp - harm); calm = 0;
    wounds.hurt(stage, (one ?? person).position, harm);
    if (data.hp > 0) return;
    over = true;
    const record = data.score > best;
    if (record) { best = data.score; keepBest(best); }
    if (!one) tell('own');
    pay(forArena({ waves: wave ? data.wave - 1 : data.wave, record }));
    data.result = one ? 'They got you' : 'You shot yourself';
    data.combo = combo.best > 1 ? `×${combo.best.toFixed(1)}` : tr('none');
    data.best = record ? tr('{0}, a new one', best) : best;
    shooter.letGo();
    stage.show('arena-over');
    music.end(record);
  }
  // Who comes next and from where: not from a gate the player stands in front of
  function send(dt) {
    const { data, person } = stage;
    if (!wave) {
      waiting -= dt;
      data.hint = data.wave ? tr('Next one in {0}', Math.max(1, Math.ceil(waiting))) : '';
      if (waiting > 0) return;
      wave = waveOf(++data.wave); gap = 0; wave.shown = 2.4; witness.fresh();
      data.message = tr('Wave {0}', data.wave); data.hint = '';
      shooter.sfx.play('wave-start', { force: 1 });
    }
    if ((wave.shown -= dt) < 0) data.message = '';
    gap -= dt;
    if (wave.list.length && gap <= 0 && enemies.live.length < wave.alive) {
      const far = arena.gates.filter(g => Math.hypot(g.at[0] - person.position.x, g.at[1] - person.position.z) > 8), gate = far[Math.floor(Math.random() * far.length)];
      if (gate && enemies.add(wave.list[0], gate)) { wave.list.shift(); gate.alarm(); gap = wave.gap * (0.6 + Math.random() * 0.8); }
    }
    if (!wave.list.length && !enemies.live.length) { wave = null; waiting = REST; pay(forWave(data.wave)); tell('wave', { n: data.wave, shots: witness.shots }); data.message = tr('Clear'); enemies.sweep(); }
  }
  const stage = createStage3d(host, {
    look: LOOK,
    live: ['arena'], guard: true, away: 'arena-away', light: [0, 1.6, 0], person: { x: 0, z: 0 },
    data: { fps: 0, hp: PLAYER.health, max_hp: PLAYER.health, wave: 0, left: 0, kills: 0, score: 0, earned: 0, message: '', hint: '', result: '', best: 0, begun: false, shooter },
    actions: { ...shooter.actions },
    async build(s) {
      const kit = createKit(s);
      arena = buildArena(s, kit); walls = kit.crumble; walls.join();
      [body] = await Promise.all([createOwnBody(s), shooter.arm(s, arena.surround)]);
      witness.join(s.person);
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') heat.add(); }));
      blood = createBlood(s.scene); blood.follow(body);
      shootsSelf(shooter, body, ({ part, id, share, way, place }) => { if (over) return; body.hit(part, way, WEAPONS[id].push, place); hurt(harmOf(id, part, share)); });
      enemies = await createEnemies(s, shooter, {
        say, onHurt: hurt,
        onHit(one, part, dead, strike = null) { wounds.mark(dead); focus.hit(harmOf(strike ?? shooter.kind.id, part), { part, far: Math.hypot(one.position.x - s.person.position.x, one.position.z - s.person.position.z), strike }); },
        onKill(one, part, strike = null) {
          const play = combo.play(), by = finishOf(strike ?? shooter.kind.id, part), points = pointsOf(play.times, { by, base: one.data.kind.points });
          s.data.kills++; s.data.score += points; combo.pays(points, { ...play, by });
          witness.kill({ strike, part, play, far: one.position.distanceTo(s.person.position), hp: s.data.hp / PLAYER.health, foe: Object.keys(KINDS).find(id => KINDS[id] === one.data.kind) });
        }
      });
      shooter.melee = { others: () => enemies.live, onHit: enemies.strike };
      Object.assign(stage, { arena, enemies, body, shooter, reset, send: n => { stage.data.wave = n - 1; wave = null; waiting = 0; } });   // for tests
    },
    frame(dt, s) {
      const real = dt / s.loop.speed, mine = dt * s.pace, { data } = s;
      focus.update(real, mine, s.person); combo.update(real, mine, s.person); witness.update(real, s.person);
      shooter.update(mine, s);
      body.pose(mine, shooter.gun.hands.arms);
      arena.update(dt); walls.update(dt);
      send(dt);
      enemies.update(dt, !over);
      shooter.after(mine, s);
      body.draw(mine);
      blood.update(dt);
      focus.apply(s);
      calm += dt;
      if (calm > PLAYER.wait) data.hp = Math.min(PLAYER.health, data.hp + PLAYER.heal * dt);
      wounds.update(real);
      heat.update(real);
      music.feel(tensionOf({ on: !!wave, health: data.hp / PLAYER.health, heat: heat.now, foes: enemies.live.map(({ position: p, data: { kind } }) => ({ far: Math.hypot(p.x - s.person.position.x, p.z - s.person.position.z), weight: kind.harm / 12 })) }), !wave);
      music.update(real);
      data.left = enemies.live.length + (wave?.list.length ?? 0);
      data.fps = s.loop.fps;
    },
    paint(g, w, h, s) {
      if (s.ui.screen !== 'arena') return;
      slowed(g, w, h, focus.deep);
      wounds.paint(g, w, h, s.data.hp);
    },
    onScreen(id, s) { music.menu(id !== 'arena', s.data.begun && !over); behind(s, id !== 'arena'); if (id === 'arena') s.data.begun = true; else shooter.letGo(); },
    onUse(el, kind, id, s) {
      if (kind !== 'do') return;
      s.uiSounds.use(el);
      if (id === 'continue') s.enter('arena');
      else if (id === 'again') { reset(); s.enter('arena'); }
      else if (id === 'settings' || id === 'controls') s.show('arena-' + id);
      else if (id === 'loadout') loadout();
      else if (id === 'crates') crates();
      else if (id === 'music') music.toggle();
      else if (id === 'play') stage.play();
      else if (id === 'menu') menu();
      else if (id === 'modes') menu('menu-modes');
      else if (id === 'back') s.show(over ? 'arena-over' : 'arena-away');
      else shooter.use(id);
      return false;
    }
  });
  return Object.assign(stage, {
    sound: shooter.sound,
    equip: () => shooter.equip(),
    home: () => over ? 'arena-over' : 'arena-away',
    // What is seen until play() may lock the mouse
    door: () => stage.data.begun && !over ? 'arena-away' : 'arena-ready',
    // From the main menu, right after a click: a new game, or the menu of one that was left in the middle
    play() { if (over) reset(); else if (stage.data.begun) return; stage.enter('arena'); }
  });
}
