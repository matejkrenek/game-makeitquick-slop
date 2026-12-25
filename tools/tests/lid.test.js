// Holes of clothes are closed (3d/lid.js of the engine), so the player never looks into the own body
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const engine = name => readFileSync(new URL(`../../engine/3d/${name}`, import.meta.url), 'utf8');

test('every piece the player sees on the own body is closed, also one put on later, and so is the sleeve', () => {
  const figure = engine('figure.js'), arms = engine('arms.js');
  assert.equal(figure.match(/new THREE.SkinnedMesh\(/g).length + figure.match(/geometry = ofOwn\(/g).length, figure.match(/closeRims\(/g).length, 'a mesh without its arms and head has a lid');
  assert.match(arms, /closeRims\(o, SHOULDER\)/);
});
