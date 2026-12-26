// The game plays its own end, so that the film after it (film.js) can be seen at once: from an open place it shoots a few zombies, then others get the player. Only for testing.js, players do not have it. Runs in Node
//   const act = createAct({ stage, enemies, call(kind, near, far) = one appears before the player, false = there is no room });  act(dt) in every picture until the game is over
const { atan2, hypot, abs, min, max, sign, PI } = Math, turned = a => ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
const FOES = ['walker', 'walker', 'runner', 'walker', 'walker'], KILLS = 3, LONGEST = 12, REST = 3.2;   // who comes to be shot, how many are, s it tries to, s until the rest comes: a moment is over by then and not a part of the fall
const LAST = ['walker', 'runner', 'walker', 'walker', 'runner', 'walker'], GETS = 6;                    // who gets the player, s after which it is over in any case
const TURN = 7, EVERY = 0.32, HELD = 0.08, STRAIGHT = 0.03, OPEN = 24;                                  // rad/s of aiming, s between two shots, s the trigger is held, rad off the head at which it shoots, m to the sides in which a place is looked for

// The middle of the largest free room near the player that has a way there, seen by how far it is open to all sides. It looks to where the longest one goes
export function openPlace(flow, x, z) {
  let best = { room: -1, x, z, yaw: 0 };
  if (flow.free(x, z)) flow.aim(x, z);
  for (let i = -OPEN; i <= OPEN; i += 1) for (let j = -OPEN; j <= OPEN; j += 1) {
    const a = x + i, b = z + j;
    if (!flow.free(a, b) || flow.distance(a, b) === Infinity) continue;
    let room = 0, long = 0, yaw = 0;
    for (let k = 0; k < 8; k++) {
      const way = k * PI / 4, dx = -Math.sin(way), dz = -Math.cos(way);
      let far = 0;
      while (far < 9 && flow.free(a + dx * (far + 0.5), b + dz * (far + 0.5))) far += 0.5;
      room += min(far, 4); if (far > long) { long = far; yaw = way; }
    }
    if (room + long > best.room) best = { room: room + long, x: a, z: b, yaw };
  }
  return best;
}

export function createAct({ stage, enemies, call }) {
  const { person, input, data } = stage, fire = input.actions.fire[0];
  let t = 0, began = false, last = 0, since = 0, waits = [...FOES], ends = false;
  const come = (near, far) => { if (waits.length && call(waits[0], near, far)) waits.shift(); };
  function shoot(dt) {
    since += dt;
    if (since > HELD) input.release(fire);
    const eye = person.camera.position, [one] = enemies.live.filter(o => !o.data.digs).sort((a, b) => a.position.distanceTo(person.position) - b.position.distanceTo(person.position));
    if (!one) return;
    const m = one.frames.head.elements, x = eye.x - m[12], z = eye.z - m[14], yaw = turned(atan2(x, z) - person.yaw), pitch = atan2(m[13] + 0.06 - eye.y, hypot(x, z)) - person.pitch, step = v => sign(v) * min(abs(v), max(abs(v) * 9, 0.4) * dt, TURN * dt);
    person.yaw += step(yaw); person.pitch += step(pitch);
    if (since > EVERY && hypot(yaw, pitch) < STRAIGHT) { input.press(fire); since = 0; }
  }
  return dt => {
    if (!began) {
      began = true; enemies.clear();
      const { x, z, yaw } = openPlace(enemies.flow, person.position.x, person.position.z);
      person.position.x = x; person.position.z = z; person.yaw = yaw; person.pitch = 0;
    }
    t += dt;
    if (!ends) {
      come(4, 8);
      if (data.kills < KILLS && t < LONGEST) { data.hp = data.max_hp; shoot(dt); last = t; return; }   // nobody falls before it
      input.release(fire); data.hp = data.max_hp;
      if (t - last < REST) return;
      ends = true; t = 0; waits = [...LAST];
      return;
    }
    come(2.5, 5); data.hp = min(data.hp, 15);
    if (t > GETS) stage.hurt(1e4, enemies.live[0] ?? null);
  };
}
