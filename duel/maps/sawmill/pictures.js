// Photographed leaves, needles, grass and ends of logs of the Sawmill. Made by tools/sawmill/leaves.py, here is where everything is in them: [u0, v0, u1, v1] from the lower left corner
import * as THREE from 'three';

const part = (x, y, w, h) => [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048];
export const SPRUCE = part(0, 0, 1024, 1024), BEECH = part(1024, 0, 1024, 1024), MAPLE = part(0, 1024, 1024, 1024), GRASS = part(1030, 1024, 1012, 511);
export const LEAVES = Array.from({ length: 8 }, (_, i) => part(1024 + i % 4 * 256, 1536 + (i >> 2) * 256, 256, 256));
export const ENDS = Array.from({ length: 4 }, (_, i) => [i % 2 / 2, (1 - (i >> 1)) / 2, i % 2 / 2 + 0.5, (1 - (i >> 1)) / 2 + 0.5]);

export const BEHIND = [72, 18, 4096, 1024];   // the row of trees in sawmill-behind.webp (tools/sawmill/wood.mjs): metres and pixels

// Moves the uv of a shape, 0 to 1, onto a part of a picture
export function onto(g, [u0, v0, u1, v1]) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i)); return g; }

const known = {};
// The picture `name` once for the page. It is there when `loaded()` is
export const picture = name => known[name] ??= (() => {
  const t = new THREE.Texture();
  Object.assign(t, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });
  t.userData.ready = new THREE.ImageLoader().loadAsync(new URL(`../surfaces/sawmill-${name}.webp`, import.meta.url).href).then(image => { t.image = image; t.needsUpdate = true; }, e => { console.error('A picture of the Sawmill has not come', e); delete known[name]; });
  return t;
})();
export const loaded = () => Promise.all(Object.values(known).map(t => t.userData.ready));

// Leaves on cards. They look the same from behind, let the sun through when one looks against it, and small copies of the picture do not get thinner with distance. size = pixels of the picture, glow = how much light comes through
export function foliage(map, { size = [2048, 2048], glow = 0.5, ...more } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.8, ...more });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <map_fragment>', `#include <map_fragment>\n{ vec2 w = fwidth(vMapUv) * vec2(${size.map(v => v.toFixed(1)).join()}); diffuseColor.a *= 1.0 + 0.13 * max(0.0, log2(max(w.x, w.y))); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float through = max(0.0, dot(-geometryViewDir, directionalLights[0].direction)); reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * ${(glow / Math.PI).toFixed(4)} * (0.12 + 0.88 * through * through * through); }
#endif`);
  };
  m.customProgramCacheKey = () => ['foliage', size, glow].join();
  return m;
}
