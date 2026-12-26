// Sees how the player fights in one place and says the facts of every kill, for the achievements in list.js. Runs in Node.
//   const witness = createWitness(shooter, { tell }); witness.join(person) once there are weapons; witness.update(real, person) once a picture; witness.fresh() before a round or a wave
//   witness.kill({ strike, part, far, hp, play, human, foe, ... })   strike = id of the one from near or null, part = where it hit, far = m, hp = health of the player 0 to 1, play = the combo it came from, human = it was a player, foe = kind of a zombie, whatever else is said about it goes through
// A bullet needs a moment to get there, so how the player stood is remembered when it is fired
const ROW = [2, 4], CALM = 0.2, SLOW = 1.5;   // s for two and for three kills in a row, s without turning after which a turn is over, rad/s that still count as turning
const { abs, PI, round } = Math, turnOf = d => d - round(d / (2 * PI)) * 2 * PI;

export function createWitness(shooter, { tell }) {
  let time = 0, yaw = null, turned = 0, still = 0, slowed = 0, shots = 0, person = null, shot = {}, kills = [], used = new Set(), fired = 0, killer = -1, same = 0;   // turned = rad in one way without a stop, slowed = kills in this Focus, fired = shots ever, killer = the shot of the last kill, same = how many it killed
  const stands = () => ({ scoped: person.scoped > 0, air: !!person.airborne, sliding: !!person.sliding, flipping: person.stunting?.kind.of === 'flip', lying: !!person.lying?.on, spin: abs(turned) * 180 / PI });
  return {
    get shots() { return shots; },   // since fresh()
    get used() { return [...used]; },   // weapons fired since then
    join(who) {
      person = who;
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') { shots++; fired++; used.add(shooter.kind.id); shot = stands(); } }));
      const { onFall } = person;
      person.onFall = name => { onFall?.(name); if (name === 'crash') tell('crash'); };
    },
    fresh() { shots = turned = 0; used.clear(); yaw = null; kills = []; },
    update(real, { yaw: now }) {
      time += real;
      if (shooter.focus?.who !== 'me') slowed = 0;
      const d = yaw === null ? 0 : turnOf(now - yaw);
      yaw = now;
      if (abs(d) > SLOW * real) { turned = d * turned < 0 ? d : turned + d; still = 0; } else if ((still += real) > CALM) turned = 0;
    },
    kill({ strike = null, part, far = 0, hp = 1, play, human = false, foe = '', ...more }) {
      const { kind, focus } = shooter, within = (n, s) => kills.length >= n && time - kills.at(-n) <= s;
      kills = [...kills, time].slice(-3);
      if (focus?.who === 'me') slowed++;
      if (!strike) { same = killer === fired ? same + 1 : 1; killer = fired; }
      tell('kill', {
        ...more, strike, part, far, hp, human, foe, times: play.times, moves: play.moves, ...strike ? {} : shot,
        weapon: strike ? null : kind.id, scope: !strike && !!kind.data.shooting.pose.scope, last: !strike && !shooter.rounds, same: strike ? 1 : same,
        row: within(2, ROW[0]) ? 2 : 1, row3: within(3, ROW[1]), focus: focus?.who === 'me' ? slowed : 0
      });
    }
  };
}
