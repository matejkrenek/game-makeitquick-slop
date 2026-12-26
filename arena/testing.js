// Testing of the zombie mode: no waves come and nobody attacks until it is switched on, any kind of zombie comes when it is called, and levels, upgrades and weapons are given away. What was tested counts nowhere: no brass, records or achievements.
// Players never get it, testing.players.js is in their page instead of this file, and it works only with the editors (developer mode of the engine).
//   The debug menu (game/debug.js) sets `tests` and calls what createTesting() gives, N in the game calls the last kind again. A new kind of KINDS or BOSSES and a new upgrade are there by themselves
import { dev } from 'engine';
import { createAct } from './acting.js';
import { WARM, keycap, measure, write } from '../ui/draw.js';
import { BOSSES, KINDS, STAGE, waveOf } from './waves.js';

// on = testing at all, waves = they come as in a game, attacks = zombies hurt the player, walks = they come to the player, false = they only stand, immortal = hurt, but never dead, endless = rounds never run out, wave = those who are called are as tough as in this one
export const tests = { on: false, waves: false, attacks: false, walks: true, immortal: false, endless: true, wave: 1, last: 'walker' };
export const CALLS = { ...KINDS, ...BOSSES };   // who can be called
const NEAR = 4, FAR = 8, APART = 1, TRIES = 60, PATIENCE = 3;   // m from the player where they appear and m from each other, how many places are tried, s one waits for room before it is given up

export function createTesting() {
  const heard = new Set(), queue = [];   // queue = ids of kinds that wait for the next picture of the running game
  let its = null, spoiled = false, waited = 0, act = null;   // act = the game plays its own end
  const on = () => dev.on && (tests.on || !!act), { hypot, sin, cos, random } = Math;

  // A free place the player sees when possible: before the eyes, and the way there on foot is not much longer than the straight one
  function placeOf(near = NEAR, far = FAR) {
    const { stage: { person }, enemies: { flow, live } } = its, { x, z } = person.position;
    if (flow.free(x, z)) flow.aim(x, z);   // those who only stand do not look for the way
    let spare = null;
    for (let i = 0; i < TRIES; i++) {
      const a = person.yaw + (random() - 0.5) * (i < TRIES / 2 ? 1.2 : 6.28), d = near + random() * (far - near), at = [x - sin(a) * d, z - cos(a) * d];
      if (!flow.free(...at) || live.some(o => hypot(o.position.x - at[0], o.position.z - at[1]) < APART)) continue;
      const way = flow.distance(...at), place = { at, way: [sin(a), cos(a)], wide: 0 };
      if (way < d * 1.25 + 0.5) return place;
      if (way < Infinity) spare ??= place;
    }
    return spare;
  }
  const testing = {
    actions: { testAgain: ['KeyN'] },
    get on() { return on(); },
    get holds() { return on() && (!tests.waves || !!act); },     // no wave comes
    get peace() { return on() && !tests.attacks && !act; },   // nobody attacks
    get stands() { return on() && !tests.walks && !act; },
    get immortal() { return on() && tests.immortal && !act; },
    get counts() { return !spoiled && !on(); },       // whether this game may pay and be remembered
    get waiting() { return queue.length; },
    // Once everything is there: { stage, enemies, upgrades, powers, levels, shooter, journey, shop }
    join(parts) { its = parts; },
    reset() { spoiled = queue.length > 0; act = null; },   // another game. Who was called before it begins comes into it
    watch(f) { heard.add(f); },     // f(id) = another screen of the zombie mode is open
    screen(id) { for (const f of heard) f(id); },

    // --- What the debug menu does
    call(id, n = 1) { tests.last = id; spoiled = true; for (let i = 0; i < n; i++) queue.push(id); },
    clear() { queue.length = 0; its.enemies.clear(); },
    start(n) { spoiled = tests.waves = true; its.stage.send(n); },
    // The boss that comes after wave n, or after the next one that has any
    boss(n) { spoiled = tests.waves = true; its.stage.boss(Math.ceil(n / STAGE) * STAGE); },
    climb() { spoiled = true; its.journey.call(); },   // the lift to the next floor
    alarm() { spoiled = true; its.alarm.set(!its.alarm.on); },   // the power goes out, or comes back
    // The film at the end at once: a game that goes on ends with what was in it, when nobody was killed in it yet or there is none the game plays one by itself
    film() {
      const { stage, enemies } = its, goes = stage.runs();
      if (goes && (stage.data.kills || stage.party.live)) { spoiled = true; stage.enter('arena'); act = () => stage.hurt(1e4, enemies.live[0] ?? null); return; }
      if (stage.party.live) return;   // friends would see the player play alone
      if (!goes) stage.play(); else stage.enter('arena');
      queue.length = 0; spoiled = true;
      act = createAct({ stage, enemies, call: (id, near, far) => { const at = placeOf(near, far); return !!at && !!enemies.add(id, at); } });
    },
    heal() { spoiled = true; its.stage.data.hp = its.stage.data.max_hp; },
    level(n) { spoiled = true; its.levels.raise(n); },
    prize() { spoiled = true; its.levels.prize(); },
    cash(n) { spoiled = true; its.shop.gift(n); },
    get shop() { return its.shop; },
    free(what, id) { spoiled = true; its.shop.free(what, id); },   // from the merchant, and nothing is paid
    get upgrades() { return its.upgrades.all; },
    give(id) {
      spoiled = true;
      if (!its.upgrades.take(id)) return;
      if (tests.on) its.powers.wave();   // a vest is whole at once, there may be no wave to wait for
    },
    drop(id) { spoiled = true; its.upgrades.drop(id); if (tests.on) its.powers.wave(); },

    // Once a picture of the running game, over = the player is dead
    frame(dt, over) {
      const { stage, enemies, shooter, journey } = its;
      if (on()) spoiled = true;
      if (dev.on && shooter.pressed(stage, 'testAgain') && (on() || spoiled)) testing.call(tests.last);
      enemies.tame = testing.peace;
      if (over) return;
      if (on() && tests.endless && shooter.supply.left(shooter.kind) < shooter.kind.full) shooter.restock();
      if (testing.holds) {
        enemies.wave = waveOf(tests.wave); enemies.last = false;
        const big = enemies.live.find(o => o.data.kind.boss), { data } = stage;
        data.boss = big ? { name: big.data.kind.name, hp: big.data.health, whole: big.data.kind.health * big.data.grown.health } : null;
      }
      if (journey.riding) return;   // nobody sees them from the lift
      if (act) { act(dt); return; }
      if (!queue.length) { waited = 0; return; }
      const place = placeOf();
      if (place && enemies.add(queue[0], place)) { queue.shift(); waited = 0; } else if ((waited += dt) > PATIENCE) queue.length = waited = 0;   // so many of them cannot be there at once
    },
    // One that found no way is gone, another one comes instead
    lost(id) { if (on()) queue.push(id); },
    // A boss calls others
    helped(n) { if (testing.holds) for (let i = 0; i < n; i++) queue.push('walker'); },
    paint(g, w) {
      if (!on()) return;
      if (act) { write(g, 'Testing: the end plays by itself', w - 10, 12, { color: WARM, align: 1, raw: true }); return; }
      const x = w - 10, words = [tests.waves ? 'waves' : 'no waves', tests.attacks ? 'they attack' : 'they do not attack'].join(', ');
      write(g, `Testing: ${words}`, x, 12, { color: WARM, align: 1, raw: true });
      const again = `${CALLS[tests.last].name} again`;
      write(g, again, x, 26, { align: 1, raw: true });
      keycap(g, 'N', x - measure(again, 'small') - 14, 26);
    }
  };
  return testing;
}
