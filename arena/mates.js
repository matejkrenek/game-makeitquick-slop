// The other players of a zombie game as this one sees them: figures with weapons that do what comes from party.js, who fell and whom somebody gets up again
//   const mates = createMates(stage, { shooter, party, blood, walls: () => boxes, zombies: () => those who are there });   mates.tend() after somebody came or left, mates.move(place, flow) on another map or floor
//   in every picture: mates.see(on, seed); mates.apart(yes); mates.update(dt, me);   mates.list = those who are in the game here now: { seat, foe, down };  mates.people() = persons of those who stand
import { Vector3 } from 'three';
import { createOpponent } from '../duel/opponent.js';
import { createHelp, whomHelps } from './help.js';
import { RISES } from './waves.js';

const { hypot, abs, random } = Math, ROOM = 0.62;   // m between the middles of two players
const NOWHERE = { free: () => true, aim() {}, way: () => [0, 0], distance: () => Infinity };

// onDown(seat), onUp(seat) = one of them fell, stands again or is gone
export function createMates(stage, { shooter, party, blood, walls, zombies = () => [], onDown = () => {}, onUp = () => {} }) {
  const all = new Map(), owners = new Set(), v = new Vector3();   // all: by seats { seat, foe: null until it is made, seen, down, hp, worn }
  const help = createHelp(stage, shooter);
  let place = null, making = null, loud = true, on = false, floor = 0;
  // Nobody here thinks for them, so the map does not have to be known
  const ground = () => ({ flow: NOWHERE, sight: walls(), spots: [], lines: [] });
  const hide = m => { if (m.down) onUp(m.seat); m.seen = m.down = false; m.foe?.leave(); };
  async function make(m) {
    const { surround, room, ground: under, floors } = place, foe = await createOpponent(stage, { player: shooter, surround, ground: ground(), room, under, floors });
    foe.side = 'me'; foe.shooter.faces = zombies;   // whom a hand or a foot goes to
    foe.shooter.each(gun => owners.add(gun)); owners.add(foe.person);
    foe.follow({ led: true, human: true, at: () => party.at(m.seat), due: () => party.due(m.seat), counts: () => false, claim() {} });
    foe.leave(); blood.follow(foe.figure);
    foe.shooter.sound(loud);
    await stage.settle();
    foe.move({ ...place, old: [] }, ground());   // it may be another one by now
    foe.leave();
    m.foe = foe; m.worn = null;
  }
  // One after another, those who left stay for whoever comes next
  async function build() {
    for (let m; m = [...all.values()].find(m => !m.foe && party.others.includes(m.seat));) await make(m);
  }
  // wakes = somebody got them up from the ground
  function stand(m, wakes = false) {
    const { foe, seat } = m, { x, y, z, yaw } = party.at(seat) ?? party.of(seat);
    foe.start({ x, y, z, yaw, wakes: wakes ? RISES.blends : 0 });
    for (const mesh of foe.figure.targets) mesh.layers.disableAll();   // bullets of friends fly past
    if (m.down) onUp(seat);
    m.seen = true; m.down = false; m.hp = party.of(seat).hp;
    foe.figure.show(true);
  }
  const mates = {
    all,
    get list() { return [...all.values()].filter(m => m.seen); },
    people: () => mates.list.filter(m => !m.down).map(m => m.foe.person),
    owns: who => owners.has(who),   // a weapon or a person of somebody else, what they break comes as a message
    of: seat => all.get(seat) ?? null,
    tend() {
      for (const seat of party.others) if (!all.has(seat)) all.set(seat, { seat, foe: null, seen: false, down: false, hp: 0, worn: null });
      for (const m of all.values()) if (m.seen && !party.others.includes(m.seat)) hide(m);
      if (place) making ??= build().catch(console.error).finally(() => { making = null; });
    },
    get ready() { return making ?? Promise.resolve(); },
    move(next) { place = next; for (const m of all.values()) if (m.foe) { m.foe.move({ ...place, old: next.old }, ground()); hide(m); } },
    sound(yes) { loud = yes; for (const m of all.values()) m.foe?.shooter.sound(yes); },
    // Who is here: in the game and on the same floor, which is made from `seed`
    see(yes, seed) {
      on = yes; floor = seed;
      for (const m of all.values()) {
        const s = party.of(m.seat), here = on && !!m.foe && !!s?.present && s.seed === floor && party.others.includes(m.seat);
        if (!here) { if (m.seen) hide(m); continue; }
        const kit = party.kitOf(m.seat);
        if (kit && kit !== m.worn) { m.worn = kit; m.foe.dress(kit).catch(console.error); }
        if (!m.seen) stand(m);
        if (s.down && !m.down) { m.down = true; const a = m.foe.person.yaw + (random() - 0.5) * 0.7; m.foe.die('chest', v.set(Math.sin(a), 0, Math.cos(a)).clone(), 1); onDown(m.seat); }
        else if (!s.down && m.down) stand(m, s.falls);
        else if (s.hp < m.hp - 1 && !m.down) m.foe.figure.hit('chest', v.set(Math.sin(m.foe.person.yaw), 0, Math.cos(m.foe.person.yaw)).clone(), 0.7);
        m.hp = s.hp;
      }
    },
    // Two bodies cannot be at one place, the others are where they say
    apart() {
      const a = stage.person.position;
      for (const { position: b } of mates.people()) {
        const dx = a.x - b.x, dz = a.z - b.z, d = hypot(dx, dz), k = ROOM - d;
        if (k > 0 && d > 1e-4 && abs(a.y - b.y) < 1.5) { a.x += dx / d * k * 0.5; a.z += dz / d * k * 0.5; }   // each of the two games does a half
      }
    },
    // pace(seat) = how fast their time runs
    update(dt, me, pace = () => 1) { for (const { foe, seat } of mates.list) { foe.actor.pace = pace(seat); foe.update(dt * foe.actor.pace, me, true); } },
    // Hands and knees of all who help somebody up, before they move. body = the own one, down = whether this player lies there
    helping(dt, { body, down }) {
      const all = mates.list.map(m => ({ person: m.foe.person, one: m.foe.figure.one, shooter: m.foe.shooter, down: m.down }));
      help.update(dt, { person: stage.person, one: body.one, shooter, down }, on ? all : []);
    },
    // Who stands near enough to get up who lies at p, null = nobody
    helps: p => mates.list.find(({ down, foe: { person: { position: o } } }) => !down && hypot(o.x - p.x, o.z - p.z) < RISES.near && abs(o.y - p.y) < 1.5) ?? null,
    // Whom somebody who stands at p gets up, null = nobody
    helped: p => whomHelps(p, mates.list.map(m => ({ m, person: m.foe.person, down: m.down })))?.m ?? null,
    // What their weapons left on the ground here
    tidy() { for (const m of all.values()) m.foe?.shooter.tidy(); },
    letGo() { for (const m of all.values()) m.foe?.shooter.letGo(); }
  };
  return mates;
}
