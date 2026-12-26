// The one that comes along the ceiling: on the floor it runs on all fours, where there is a ceiling it leaps up to it, crawls there with its feet first, hangs down over the player, lets go and catches them.
// Whoever shoots it down, or throws or kicks it, sees it fall on its back. Numbers are ABOVE in waves.js, how it moves is the gait 'spider' of 3d/moves/undead.js in the engine. Runs in Node
//   const above = createAbove({ createFlow, walls: () => person.walls, heights, blow, drop, crack });  above.enter(area);  then for each of them above.step(one, dt, to, chase, others) = true: it is up there or in the air and nothing else moves it
// one.data.roof = { state: 'floor' | 'up' | 'ceiling' | 'hangs' | 'falls', t: s in it, again: s until it goes up again, speed: m/s up }. The host alone does this, other games only get `over`, `leaps` and the blows
import { ABOVE, OVER } from './waves.js';

const { min, max, exp, hypot, atan2, sin, cos, sqrt, random, PI } = Math, G = 9.8;
const turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * PI)) * 2 * PI; }, some = ([a, b]) => a + random() * (b - a);
const LEGS = ['thigh', 'shin', 'foot'], ARMS = ['arm', 'fore'], lost = (one, names) => names.some(n => one.gone.has(n + '_L') || one.gone.has(n + '_R'));

// blow(one, 'dangle' or 'pounce') = it does that, drop(one, dt) = down where nothing is under it, crack(one, force) = its joints are heard
export function createAbove({ createFlow, walls, heights, blow, drop, crack = () => {} }) {
  let area = null, flow = null;
  // How high the ceiling is over a place, Infinity = there is none. What hangs lower counts too, such as the wall over a door
  function ceiling(x, z) { let y = Infinity; for (const b of walls()) if (b.min.y >= ABOVE.low && b.min.y < y && x > b.min.x - 0.1 && x < b.max.x + 0.1 && z > b.min.z - 0.1 && z < b.max.z + 0.1) y = b.min.y; return y; }
  // Up there only walls are in the way and what is nearly as high as they are
  const way = () => flow ??= createFlow({ ...area, solids: walls(), radius: 0.36, step: ABOVE.under, head: ABOVE.low });
  const go = (d, state) => { d.roof.state = state; d.roof.t = 0; };
  // Where it goes on along the floor: the nearest place there it fits
  function settle(one, ground) {
    const { position: at, data: d } = one;
    d.roof.again = some(ABOVE.again); one.over = one.leaps = 0; d.shaken = 0; go(d, 'floor');
    for (let r = 0; r < 2.4; r += 0.2) for (let i = 0; i < (r ? 12 : 1); i++) { const x = at.x + cos(i * PI / 6) * r, z = at.z + sin(i * PI / 6) * r; if (ground.free(x, z)) { d.fx = x; d.fz = z; return; } }
  }
  return {
    ceiling,
    enter(next) { area = next; flow = null; },
    start(one) { one.data.roof = { state: 'floor', t: 0, again: some(ABOVE.first), speed: 0, x: 0, z: 0, stays: 0 }; },
    // ground = the flow along the floor, others = all who live
    step(one, dt, to, chase, others, ground) {
      const { position: at, data: d } = one, r = d.roof, p = to.position, dx = p.x - at.x, dz = p.z - at.z, far = hypot(dx, dz) || 1e-6, face = a => { one.yaw += turnTo(one.yaw, a) * (1 - exp(-dt * 9)); };
      r.t += dt; r.again -= dt;
      if (r.state !== 'floor' && (one.down || d.crawls)) settle(one, ground);   // it was shot down, the floor is where it falls to now
      if (r.state === 'floor') {
        if (!chase || d.calm || r.again > 0 || far < ABOVE.from || one.down || one.striking || d.thrown > 0 || d.crawls || at.y > 0.05 || lost(one, LEGS) || lost(one, ARMS)) return false;
        const high = ceiling(at.x, at.z);
        if (high > ABOVE.high || high < ABOVE.low + 0.4 || !way().free(at.x, at.z)) { r.again = 0.3; return false; }
        r.speed = sqrt(2 * G * (high - OVER * one.scale)) + 0.5; one.over = one.leaps = 1; go(d, 'up'); crack(one, 1);
      }
      if (r.state === 'falls') {   // it stretches out for whom it falls on, the blow itself lands by its own time
        const slower = at.y > 0.02 ? 1 : exp(-dt * 7);
        const fits = (x, z) => !heights.blocked(x, z, at.y);
        one.move(fits(at.x + one.vx * dt, at.z) ? one.vx * slower : 0, fits(at.x, at.z + one.vz * dt) ? one.vz * slower : 0, dt);
        drop(one, dt);
        if (at.y > 0.4) face(atan2(-dx, -dz)); else one.leaps = 0;
        if (!one.striking) settle(one, ground);
        return true;
      }
      // Up there
      const f = way(), k = 1 - exp(-dt * 8), y = one.position.y;
      let wx = 0, wz = 0, speed = 0;
      if (chase) { f.aim(p.x, p.z); [wx, wz] = f.way(at.x, at.z); }
      if (r.state === 'up') {
        r.speed -= G * dt; at.y += r.speed * dt; speed = 2.2;
        if (at.y >= ceiling(at.x, at.z) - OVER * one.scale || r.speed <= 0) { one.leaps = 0; go(d, 'ceiling'); crack(one, 1); }
      } else if (r.state === 'ceiling') {
        // It stops now and then to listen, and goes on at once
        speed = ABOVE.speed * d.pace * (1 - d.slow) * ((d.wander + d.net * 0.7) % 2.6 < 0.28 ? 0.1 : 1);
        let high = Infinity;
        for (const ahead of [0, 0.4, 0.8]) high = min(high, ceiling(at.x + wx * ahead, at.z + wz * ahead));
        if (high === Infinity) { settle(one, ground); return true; }
        const goal = high - OVER * one.scale; at.y += max(-4.8 * dt, min(3.5 * dt, goal - at.y));   // under the wall over a door and up again
        if (hypot(at.x - r.x, at.z - r.z) > 0.6) { r.x = at.x; r.z = at.z; r.stays = 0; } else if ((r.stays += dt) > ABOVE.stays && chase) { settle(one, ground); return true; }
        if (chase && !d.calm && far < ABOVE.near && ceiling(at.x, at.z) > ABOVE.low + 0.4 && at.y > p.y + 0.8 && heights.sight(at.x, at.y + 0.1, at.z, p.x, p.y + to.height * 0.7, p.z)) { go(d, 'hangs'); blow(one, 'dangle'); }
      } else if (r.state === 'hangs') {
        speed = far > 0.3 ? 0.7 : 0;
        if (!one.striking) {   // it guesses a little where the player will be
          const { vx = 0, vz = 0 } = to.gait ?? {}, tx = dx + vx * 0.2, tz = dz + vz * 0.2, off = hypot(tx, tz) || 1e-6, m = min(ABOVE.leap, max(0, off - 0.45) / ABOVE.takes);
          one.over = 0; one.leaps = 1; one.vx = tx / off * m; one.vz = tz / off * m; d.falls = ABOVE.push;
          go(d, 'falls'); blow(one, 'pounce');
          return true;
        }
      }
      if (far < 0.3 || !chase) speed = 0;
      let vx = one.vx + (wx * speed - one.vx) * k, vz = one.vz + (wz * speed - one.vz) * k;
      for (const o of others) {   // not through another one up there
        if (o === one || !(o.over > 0.5)) continue;
        const ex = at.x - o.position.x, ez = at.z - o.position.z, e = hypot(ex, ez);
        if (e < 0.9 && e > 1e-4) { vx += ex / e * (0.9 - e) * 2; vz += ez / e * (0.9 - e) * 2; }
      }
      if (!f.free(at.x + vx * dt, at.z) && f.free(at.x, at.z)) vx = 0;
      if (!f.free(at.x + vx * dt, at.z + vz * dt) && f.free(at.x, at.z)) vz = 0;
      one.move(vx, vz, dt);
      face(far < 3 || !chase ? atan2(-dx, -dz) : hypot(vx, vz) > 0.2 ? atan2(-vx, -vz) : one.yaw);
      one.reach = r.state === 'hangs' ? 1 : 0;
      if (r.state !== 'up' && random() < dt * (r.state === 'hangs' ? 6 : 0.9)) crack(one, y > 0 ? 0.8 : 0.5);
      return true;
    }
  };
}
