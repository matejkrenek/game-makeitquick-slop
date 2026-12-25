// Measures again how much of the inside of every weapon can be seen and writes weapons/inside.js: node tools/inside.mjs [id …]. Run it after a model or its mechanics changed, about a minute for one weapon
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { within } from '../engine/tools/within.mjs';
import * as machines from '../engine/weapon/index.js';

// Weapons take from the engine more than their mechanics, but nothing of that is needed here
const root = new URL('../', import.meta.url), names = new Set();
for (const file of readdirSync(root, { recursive: true })) if (/^(weapons|range|duel|game)\/.*\.js$/.test(file)) for (const [, list] of readFileSync(new URL(file, root), 'utf8').matchAll(/import \{([^}]*)\} from 'engine'/g)) for (const n of list.split(',')) names.add(n.trim().split(' as ')[0]);
const engine = `export * from '${new URL('engine/weapon/index.js', root)}';` + [...names].filter(n => n && !(n in machines)).map(n => `export const ${n} = null;`).join('');
registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: 'data:text/javascript,' + encodeURIComponent(engine), shortCircuit: true } : next(name, context) });

const { arsenal } = await import('../range/weapons.js'), file = new URL('weapons/inside.js', root), only = process.argv.slice(2), read = url => JSON.parse(readFileSync(new URL(url)));
const all = await import(file).then(m => ({ ...m.inside }), () => ({}));
for (const { id, data } of arsenal) if (!only.length || only.includes(id)) {
  all[id] = within({ gltf: read(data.model), round: read(data.round), mechanics: data.mechanics, off: ['front_sight', 'rear_sight'], glass: ['lens'] });
  console.log(id, Object.keys(all[id]).length);
}
const lines = arsenal.map(({ id }) => `  '${id}': { ${Object.entries(all[id]).map(([part, list]) => `${part}: [${list.join(', ')}]`).join(', ')} },`);
writeFileSync(file, `// How much of parts inside of a weapon can be seen from anywhere, mm²: while it is closed and while its slide moves. Made by tools/inside.mjs, used by engine/3d/within.js\nexport const inside = {\n${lines.join('\n')}\n};\n`);
