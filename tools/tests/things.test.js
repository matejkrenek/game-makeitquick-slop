// Single things made with the kit of the large maps, which has no scene then: boxes with ammo and medicine, the cart of the defibrillator
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

// Only the parts of the engine these need, the whole of it wants a browser
const at = file => new URL('../../engine/3d/' + file, import.meta.url).href;
const engine = `export * from '${at('surfaces.js')}'; export { box, turned } from '${at('shapes.js')}'; export { createCrumble } from '${at('crumble.js')}'; export { createPanes } from '${at('panes.js')}';`;
registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: 'data:text/javascript,' + encodeURIComponent(engine), shortCircuit: true } : next(name, context) });
const { modelOf: cartOf } = await import('../../arena/defib-model.js'), { modelOf: boxOf } = await import('../../arena/box-models.js');

const whole = (make, names) => { for (const what of names) for (const [name, geometry] of make(what)) assert.ok(geometry?.attributes.position.count > 0, `${what}: ${name}`); };

test('boxes with ammo and medicine are made without a scene', () => whole(boxOf, ['ammo', 'aid']));
test('the defibrillator is made without a scene', () => whole(cartOf, ['cart', 'paddle', 'pads']));
