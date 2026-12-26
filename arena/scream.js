// The siren: she stays behind the others, breathes in, and whoever hears her scream runs mad for a while. Alone she comes closer and strikes like anybody else.
// Only decides: how she is moved is in enemies.js, how she looks are the blows 'shriek' and 'choke' of 3d/moves/undead.js in the engine. Numbers are SCREAM in waves.js. No three.js here, runs in Node too
//   const screams = createScreams({ flow: () => flow, blow });  screams.start(one);  in every frame screams.step(one, dt, way, live, last) = true: she stands where she is
// one.data.cry = { again: s until she screams, times: how often she did, stands, looks: s until she counts again, near: how many would hear her }. The host alone does this
import { SCREAM } from './waves.js';

const { hypot, random } = Math, some = ([a, b]) => a + random() * (b - a);

// Whom a scream drives mad. Bosses do not listen, sirens are used to it
export const listens = one => { const { kind, digs, up, cry } = one.data; return !kind.boss && !cry && !digs && !up; };

// flow() = the way along the ground, or null, blow(one) = she begins
export function createScreams({ flow, blow }) {
  // It goes around corners and through doors, so what counts is the way to them and not whether they are seen
  function heard(one, live) {
    const { x, z } = one.position, f = flow();
    f?.aim(x, z);
    return live.filter(o => o !== one && listens(o) && (hypot(o.position.x - x, o.position.z - z) < SCREAM.close || f && f.distance(o.position.x, o.position.z) < SCREAM.reach));
  }
  return {
    heard,
    start(one) { one.data.cry = { again: some(SCREAM.first), times: 0, stands: false, looks: 0, near: 0 }; },
    // way = m she would walk to the player, last = nobody else will come in this wave
    step(one, dt, way, live, last = false) {
      const c = one.data.cry;
      c.again -= dt;
      if (one.striking) return c.stands;
      if ((c.looks -= dt) < 0) { c.looks = 0.4; c.near = way < SCREAM.from + 4 ? heard(one, live).length : 0; }
      if (last && !c.near || c.times >= SCREAM.most) return c.stands = false;   // nobody has to look for her
      c.stands = way < SCREAM.keeps + (c.stands ? 2 : 0);
      if (c.again <= 0 && way < SCREAM.from && c.near >= SCREAM.least) { c.again = some(SCREAM.again); c.times++; c.stands = true; blow(one); }
      return c.stands;
    }
  };
}
