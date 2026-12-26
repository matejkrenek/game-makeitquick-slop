// How a player or a fighter is seen from another game, as friend.js and arena/party.js send it: { person, input } = a stage, vy = m/s up, beam = whether the laser or light is on
export function seenAs({ person, input }, vy, beam = true) {
  const { position: { x, y, z }, gait, lying, tumble } = person;
  return { x, y, z, yaw: person.yaw, pitch: person.pitch, vx: gait.vx, vy, vz: gait.vz, leaning: person.leaning, crouching: person.crouching, sliding: person.sliding, dodging: !!person.dodging, air: person.airborne, aim: input.down('aim'), beam: beam !== false, run: input.down('run') && person.speed > 0.5, ready: person.ready, vaulting: !!person.vault, walling: !!person.wallrun, thrown: person.thrown, falls: !!tumble, onBack: !!tumble && tumble.name !== 'front', lying: !!lying?.on, axis: lying?.axis ?? 0, spin: lying?.spin ?? 0, zoom: person.magnified, climb: person.climbing?.plan.seed ?? '' };
}
