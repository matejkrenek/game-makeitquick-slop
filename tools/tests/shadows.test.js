// Shadow maps of what moves: rougher shapes are only lent to them, see 3d/shadows.js of the engine. No graphics card here, the renderer only remembers what it was asked to draw
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createShadows } from '../../engine/3d/shadows.js';

function stageOf() {
  const drawn = [], state = { setScissorTest() {}, scissor() {}, viewport() {} };
  const renderer = {
    state, shadowMap: { enabled: true, autoUpdate: false, needsUpdate: false, render: (lights, root) => { lights[0].shadow.map ??= { texture: null }; root.children.forEach(o => drawn.push([o.name, o.geometry.name])); renderer.clear(); } },
    clear() {}, render() {}, renderBufferDirect() {}, getRenderTarget: () => null, setRenderTarget() {}
  };
  const scene = new THREE.Scene(), light = new THREE.DirectionalLight(), shadows = createShadows(renderer);
  light.position.set(0, 10, 0); light.castShadow = true; light.shadow.camera.far = 30; scene.add(light, light.target);
  const thing = (name, x) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 8), new THREE.MeshStandardMaterial());
    o.geometry.name = 'whole'; o.name = name; o.castShadow = true; o.customDepthMaterial = new THREE.MeshDepthMaterial(); o.position.x = x;
    o.userData.shade = new THREE.SphereGeometry(1, 4, 4); o.userData.shade.name = 'rough'; scene.add(o);
    return o;
  };
  const frame = () => {
    drawn.length = 0; scene.updateMatrixWorld();
    shadows.world(scene, 1); renderer.shadowMap.render([light], scene, new THREE.PerspectiveCamera()); shadows.done();
    return drawn;
  };
  return { thing, frame };
}

test('a thing gets its own shape back after its shadow is drawn', () => {
  const { thing, frame } = stageOf(), o = thing('one', 0);
  for (let i = 0; i < 3; i++) { o.position.x = i * 0.1; assert.deepEqual(frame(), [['one', 'rough']]); assert.equal(o.geometry.name, 'whole'); }
});

test('something that is nowhere for one picture does not leave the others in their rough shapes', () => {
  const { thing, frame } = stageOf(), all = [thing('one', 0), thing('two', 2)], lost = thing('lost', 4);
  for (let i = 0; i < 6; i++) {
    all.forEach(o => { o.position.z = i * 0.1; }); lost.position.x = i === 2 ? NaN : 4 + i * 0.1;
    assert.deepEqual(frame().map(d => d[0]), i === 2 ? ['one', 'two'] : ['one', 'two', 'lost']);
    for (const o of [...all, lost]) { assert.equal(o.geometry.name, 'whole'); assert.equal(o.layers.mask, 1); }
  }
});
