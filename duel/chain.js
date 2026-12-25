// What a fighter does one thing after another, for watch.js. Runs in Node.
//   const chain = createChain(); chain.feed(dt, { name: doing(person), rows: { run: 0.4, aim: 1 }, mark: 'shot' }); chain.steps, chain.samples
import { STRIKES } from '../arena/strikes.js';

export const WINDOW = 6;   // s of the game that are kept
const LAID = { belly: 'On the belly', right: 'On the right side', left: 'On the left side', back: 'On the back' };
const EVERY = 1 / 60, BLINK = 0.05, MOST = 7;   // s between two samples, s: what is shorter is no step of its own, how many steps are kept

// The one word for what a person of the engine does now
export function doing(person) {
  const { striking, tumble, vault, dodging, sliding, airborne, crouch, speed } = person;
  if (striking) return STRIKES[striking.kind.id]?.name ?? 'Strike';
  if (tumble) return 'On the ground';
  if (person.thrown) return 'Thrown';
  if (vault) return vault.plan?.climb ? 'Climb' : 'Vault';
  if (person.lying) return person.lying.spinning ? 'Roll over' : LAID[person.lying.side];
  if (dodging) return 'Dodge';
  if (sliding) return 'Slide';
  if (airborne) return 'Jump';
  if (crouch > 0.5) return speed > 0.4 ? 'Walk low' : 'Crouch';
  return speed > 3.5 ? 'Run' : speed > 0.4 ? 'Walk' : 'Stand';
}

export function createChain() {
  const chain = {
    time: 0,
    steps: [],     // [{ name, time: s it takes }], the last one goes on
    samples: [],   // [{ t, rows, marks: [] }], the oldest first
    clear() { chain.time = 0; chain.steps = []; chain.samples = []; },
    // rows = numbers by names, mark = something that happened right now, null = nothing. dt is the time of the game, so slow motion does not stretch it
    feed(dt, { name, rows = {}, mark = null }) {
      const { steps, samples } = chain;
      chain.time += dt;
      let last = steps.at(-1);
      if (last) last.time += dt;
      if (last?.name !== name) {
        if (last && last.time < BLINK) { steps.pop(); last = steps.at(-1); }
        if (last?.name !== name) steps.push({ name, time: 0 });
        if (steps.length > MOST) steps.shift();
      }
      let now = samples.at(-1);
      if (!now || chain.time - now.t >= EVERY - 1e-6) samples.push(now = { t: chain.time, rows: { ...rows }, marks: [] });
      if (mark) now.marks.push(mark);
      while (samples[0].t < chain.time - WINDOW) samples.shift();
    },
    // Names of the rows of which there was something in the window, in the order they came with
    rows(least = 0.04) { const seen = new Set(); for (const { rows } of chain.samples) for (const n in rows) if (rows[n] > least) seen.add(n); return Object.keys(chain.samples.at(-1)?.rows ?? {}).filter(n => seen.has(n)); }
  };
  return chain;
}
