// Rain of the Night port: thin drops that light up near lamps, splashes on what lies flat, water that drips from the edges of containers, and wet surfaces with rings in puddles and drops that run down.
// Everything is computed on the graphics card from one number, `time.value` in seconds, so it costs the processor nothing, and in a replay it falls as slowly as the film goes
//   const time = { value: 0 }; soaked(material, 'steel', time) or 'ground' or 'pool', before sheltered() of large/kit.js, which knows what is under a roof
//   createRain(scene, { time, lamps, covers, edges });   covers = [[x0, z0, x1, z1, top], ...] nothing falls under them, edges = [[x, z, x, z, height], ...] where it drips from
import * as THREE from 'three';
import { dice } from '../large/kit.js';

const { PI, floor, hypot, max, min } = Math;

// ---- Wet surfaces ----
// Rings of drops: which way from the middle of the nearest one, how near to it and when it falls. One picture for all of them, so they do not flicker from afar
let rings = null;
function ringMap() {
  if (rings) return rings;
  const n = 256, cells = 7, rnd = dice(77), data = new Uint8Array(n * n * 4), drops = Array.from({ length: cells * cells }, (_, i) => ({ x: (i % cells + rnd.of(0.2, 0.8)) / cells, y: (floor(i / cells) + rnd.of(0.2, 0.8)) / cells, r: rnd.of(0.45, 0.8) / cells, when: rnd() }));
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) {
    let near = 0, dx = 0, dy = 0, when = 0;
    for (const o of drops) { let x = i / n - o.x, y = j / n - o.y; x -= Math.round(x); y -= Math.round(y); const l = hypot(x, y), v = 1 - l / o.r; if (v > near) { near = v; dx = x / max(l, 1e-4); dy = y / max(l, 1e-4); when = o.when; } }
    data[k] = near * 255; data[k + 1] = (dx * 0.5 + 0.5) * 255; data[k + 2] = (dy * 0.5 + 0.5) * 255; data[k + 3] = when * 255;
  }
  rings = new THREE.DataTexture(data, n, n);
  rings.wrapS = rings.wrapT = THREE.RepeatWrapping; rings.magFilter = THREE.LinearFilter; rings.minFilter = THREE.LinearMipmapLinearFilter; rings.generateMipmaps = true; rings.needsUpdate = true;
  return rings;
}
// Spots of three sizes in one picture, 6, 19 and 61 over its side: one look into it is far cheaper than to compute them for every pixel
let spots = null;
function spotMap() {
  if (spots) return spots;
  const n = 512, data = new Uint8Array(n * n * 4).fill(255), rnd = dice(41), sum = new Float32Array(n * n);
  [6, 19, 61].forEach((first, c) => {
    sum.fill(0);
    for (let o = 0, cells = first, k = 0.6; o < 3; o++, cells *= 2, k *= 0.5) {
      const grid = Float32Array.from({ length: cells * cells }, rnd), at = (x, y) => grid[(y % cells) * cells + x % cells], ease = v => v * v * (3 - 2 * v);
      for (let j = 0, i = 0; j < n; j++) { const v = j / n * cells, y = floor(v), b = ease(v - y); for (let l = 0; l < n; l++, i++) { const u = l / n * cells, x = floor(u), a = ease(u - x); sum[i] += k * ((at(x, y) * (1 - a) + at(x + 1, y) * a) * (1 - b) + (at(x, y + 1) * (1 - a) + at(x + 1, y + 1) * a) * b - 0.5); } }
    }
    for (let i = 0; i < n * n; i++) data[i * 4 + c] = max(0, min(255, (0.5 + sum[i]) * 255));
  });
  spots = new THREE.DataTexture(data, n, n);
  spots.wrapS = spots.wrapT = THREE.RepeatWrapping; spots.magFilter = THREE.LinearFilter; spots.minFilter = THREE.LinearMipmapLinearFilter; spots.generateMipmaps = true; spots.anisotropy = 4; spots.needsUpdate = true;
  return spots;
}
const RINGS = `
uniform float wetTime; uniform sampler2D ringMap, spotMap;
float dice3(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
vec2 ring(vec2 p, float t, float lod) { vec4 r = textureLod(ringMap, p, lod); float k = fract(r.a + t); return (r.gb * 2.0 - 1.0) * clamp(1.0 - k, 0.0, 1.0) * r.r * sin(clamp((k - 1.0 + r.r) * 9.0, 0.0, 3.0) * 3.14159); }
vec2 ringsAt(vec2 p, float lod) { return ring(p * 1.15, wetTime * 1.1, lod) + ring(p * 1.63 + 0.37, wetTime * 1.27 + 0.4, lod) + ring(p * 0.83 + 0.71, wetTime * 0.93 + 0.7, lod); }`;
const WET = {
  // Asphalt: puddles in its dips, wet everywhere else. `wide` are the large spots of spotted()
  ground: { rough: `float dip = spot.g * 0.6 + spot.b * 0.4, pool = smoothstep(0.51, 0.59, wide + 0.18 * (dip - 0.5)) * open;
    diffuseColor.rgb *= mix(1.0, 0.54 - 0.24 * pool, open); roughnessFactor = mix(mix(roughnessFactor, 0.24 + 0.22 * dip, 0.85 * open), 0.045, pool);`,
  normal: `vec2 off = vec2(0.0); if (pool * near > 0.01) off = ringsAt(vRoom.xz, lod) * 0.55 * pool * near; normal = normalize(mix(normal, up, max(0.93 * pool, 0.5 * open)) + mat3(viewMatrix) * vec3(off.x, 0.0, off.y));` },
  pool: { rough: 'roughnessFactor = 0.04;', normal: 'vec2 off = vec2(0.0); if (near > 0.01) off = ringsAt(vRoom.xz, lod) * 0.55 * near; normal = normalize(up + mat3(viewMatrix) * vec3(off.x, 0.0, off.y));' },
  // Painted steel: rust from below and from scratches, dirt that ran down, a film of water, drops that run
  steel: { rough: `vec4 more = texture2D(spotMap, q * 0.31 + vRoom.zx * 0.13), down = texture2D(spotMap, vec2(q.x * 0.52, q.y * 0.031));
    float mid = spot.g * 0.5 + spot.b * 0.5, fine = more.b, tall = fract(vRoom.y / 2.59) * 2.59, eaten = more.r * 0.5 + more.g * 0.28 + spot.b * 0.22 + 0.09 * smoothstep(0.35, 0.0, tall) + 0.05 * smoothstep(2.35, 2.55, tall);
    float rust = 0.9 * smoothstep(0.645, 0.70, eaten), edge = smoothstep(0.615, 0.645, eaten) - smoothstep(0.645, 0.66, eaten), ran = wall * smoothstep(0.5, 0.72, down.r * 0.55 + down.g * 0.45);
    diffuseColor.rgb *= (0.76 + 0.44 * spot.r) * mix(vec3(1.0), vec3(0.55, 0.45, 0.38), 0.7 * ran);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.060, 0.030, 0.018), vec3(0.20, 0.092, 0.040), fine), rust) * (1.0 + 0.15 * edge);
    roughnessFactor = mix(roughnessFactor, 0.9, rust); diffuseColor.rgb *= 1.0 - 0.2 * open; roughnessFactor = mix(roughnessFactor, 0.2 + 0.16 * mid + 0.2 * rust, 0.85 * open);
    // Drops: a head that goes down its own way and a wet track behind it. Only on walls nearby
    vec3 wet = vec3(0.0);
    if (wall * near * open > 0.01) {
      vec2 g = vec2(q.x * 13.0, q.y * 0.62); float c = floor(g.x), h = dice3(vec2(c, 3.0 + 7.0 * step(0.5, abs(face.x)))), u = fract(g.x) - 0.5 - 0.16 * sin(q.y * 7.0 + h * 40.0), way = g.y + h * 9.0 + wetTime * (0.10 + 0.22 * h);
      float fall = fract(way), runs = step(0.42, dice3(vec2(c, floor(way)))) * near * open;
      float track = 0.8 * smoothstep(0.17, 0.05, abs(u)) * smoothstep(0.02, 0.05, fall) * smoothstep(0.75, 0.1, fall) * runs, head = smoothstep(0.24, 0.1, length(vec2(u, (fall - 0.045) * 15.0))) * runs;
      vec2 tip = fract(q * 95.0) - 0.5; float bead = smoothstep(0.60, 0.72, dice3(floor(q * 95.0))) * smoothstep(0.42, 0.18, length(tip)) * open * smoothstep(5.0, 2.0, far) * smoothstep(0.42, 0.6, mid);
      float water = max(max(track, head), bead); roughnessFactor = mix(roughnessFactor, 0.06, water); diffuseColor.rgb *= 1.0 - 0.18 * water;
      wet = (abs(face.x) > abs(face.z) ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)) * (u * 3.2 * max(track, head) + tip.x * 1.7 * bead) + vec3(0.0, (0.045 - fall) * 9.0 * head + tip.y * 1.7 * bead, 0.0);
    }`,
  normal: 'normal = normalize(normal + mat3(viewMatrix) * wet);' },
  // Everything else that stands in it
  thing: { rough: `float mid = spot.g * 0.5 + spot.b * 0.5, ran = wall * smoothstep(0.45, 0.75, texture2D(spotMap, vec2(q.x * 1.1, q.y * 0.06)).r), lies = 1.0 - wall; diffuseColor.rgb *= 1.0 - open * (0.26 + 0.24 * ran + 0.12 * lies); roughnessFactor = mix(roughnessFactor, 0.16 + 0.3 * mid, open * (0.45 + 0.3 * lies + 0.2 * ran));`, normal: '' }
};
export function soaked(material, kind, time) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey(), { rough, normal } = WET[kind];
  material.onBeforeCompile = (s, r) => {
    before.call(material, s, r);
    s.uniforms.wetTime = time; s.uniforms.ringMap = { value: ringMap() }; s.uniforms.spotMap = { value: spotMap() };
    // vRoom, the place in the world, and sheltered(), the share of a roof over it, come from sheltered() of large/kit.js
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + RINGS)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float far = length(vViewPosition), near = smoothstep(13.0, 6.0, far), lod = clamp(log2(far * 0.8), 0.0, 5.0), open = 1.0 - smoothstep(0.55, 0.72, sheltered(vRoom)); vec3 face = normalize(cross(dFdx(vRoom), dFdy(vRoom)));
float wall = 1.0 - step(0.8, abs(face.y)); vec2 q = mix(vRoom.xz, vec2(abs(face.x) > abs(face.z) ? vRoom.z : vRoom.x, vRoom.y), wall); vec3 up = normalize(mat3(viewMatrix) * vec3(0.0, 1.0, 0.0)); vec4 spot = texture2D(spotMap, q * 0.135);
${rough}`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal);
  };
  material.customProgramCacheKey = () => key + ' soaked ' + kind;
  return material;
}

// ---- Drops in the air ----
const f = v => v.toFixed(3);
export function createRain(scene, { time, lamps, covers, edges, near = 3800, far = 4200, splashes = 1300, drips = 520 }) {
  const rnd = dice(17), scale = { value: 500 };
  // How a drop shines: a little from the sky, much beside a lamp. Written into the shader, nothing of it ever changes
  const LIGHT = `
vec3 lit(vec3 p) { vec3 c = vec3(0.045, 0.058, 0.082), d; float q;
${lamps.map(l => { const k = l.intensity * 0.05, { x, y, z } = l.position, r = l.distance; return `d = vec3(${f(x)}, ${f(y)}, ${f(z)}) - p; q = dot(d, d); c += vec3(${f(l.color.r * k)}, ${f(l.color.g * k)}, ${f(l.color.b * k)}) * max(0.0, 1.0 - q / ${f(r * r)}) / (0.9 + q);`; }).join('\n')}
return c; }
float topAt(vec2 p) { float top = 0.0; vec2 a, b;
${covers.map(([a, b, c, d, top]) => `if (p.x > ${f(a)} && p.x < ${f(c)} && p.y > ${f(b)} && p.y < ${f(d)}) top = max(top, ${f(top)});`).join('\n')}
return top; }`;
  const add = (attributes, count, vertexShader, fragmentShader) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = count;
    for (const [name, size, of] of attributes) { const a = new Float32Array(count * size); for (let i = 0; i < count; i++) a.set(of(i), i * size); g.setAttribute(name, new THREE.InstancedBufferAttribute(a, size)); }
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time, scale }, vertexShader: 'uniform float time, scale; varying vec3 vLight; varying vec2 vAt;\n' + LIGHT + vertexShader, fragmentShader: 'varying vec3 vLight; varying vec2 vAt;\n' + fragmentShader }));
    o.frustumCulled = false; o.raycast = () => {}; o.matrixAutoUpdate = false; o.name = 'rain'; o.renderOrder = 8;
    const target = new THREE.Vector2();
    o.onBeforeRender = (renderer, _, camera) => { const to = renderer.getRenderTarget(); scale.value = (to ? to.height : renderer.getDrawingBufferSize(target).y) / 2 * camera.projectionMatrix.elements[5]; o.material.uniformsNeedUpdate = true; };
    scene.add(o);
    return o;
  };
  // A line `wide` m thick from low to high that is never thinner than a pixel, it gets fainter instead
  const LINE = `
void line(vec3 low, vec3 high, float wide, float power) {
  vec4 a = viewMatrix * vec4(low, 1.0), b = viewMatrix * vec4(high, 1.0); float away = -a.z, px = wide * scale / max(away, 0.05), w = max(px, 0.75);
  if (away < 0.35 || -b.z < 0.35 || power <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 way = normalize(b.xy * a.z / b.z - a.xy + vec2(0.0, 1e-5)); vec4 v = mix(a, b, position.y); v.xy += vec2(way.y, -way.x) * position.x * w * -v.z / scale;
  vLight = lit(low) * power * min(1.0, px / w); vAt = position.xy; gl_Position = projectionMatrix * v;
}`;
  const SOFT = 'void main() { float k = (1.0 - vAt.x * vAt.x) * smoothstep(0.0, 0.25, vAt.y) * smoothstep(1.0, 0.35, vAt.y); gl_FragColor = vec4(vLight * k, 1.0); }';
  // Near ones are drops, far ones are what makes the air look full of rain
  add([['seed', 4, () => [rnd(), rnd(), rnd(), rnd()]], ['far', 1, i => [i < near ? 0 : 1]]], near + far, LINE + `attribute vec4 seed; attribute float far;
void main() {
  vec3 box = mix(vec3(15.0, 9.0, 15.0), vec3(46.0, 15.0, 46.0), far), wind = vec3(1.1, -8.4 - 1.8 * seed.w, 0.45), p = seed.xyz * box + wind * time;
  p = mod(p - cameraPosition + 0.5 * box, box) - 0.5 * box; float edge = smoothstep(0.5, 0.38, max(abs(p.x) / box.x, abs(p.z) / box.z)), away = length(p); p += cameraPosition;
  float power = edge * mix(smoothstep(0.5, 1.6, away) * 2.2, smoothstep(6.0, 9.0, away) * 3.4, far) * step(topAt(p.xz), p.y) * step(0.0, p.y);
  line(p, p - wind * mix(0.024, 0.04, far), mix(0.0011, 0.0032, far) * (0.7 + 0.6 * seed.w), power);
}`, SOFT);
  // Water that gathers on an edge and falls. Many drops from the same few places, as it is
  const long = edges.map(([a, b, c, d]) => hypot(c - a, d - b)), all = long.reduce((a, b) => a + b, 0);
  const places = Array.from({ length: floor(drips / 4) }, () => { let k = rnd() * all, i = 0; while (k > long[i] && i < long.length - 1) k -= long[i++]; const [a, b, c, d, y] = edges[i], t = k / long[i]; return [a + (c - a) * t, y, b + (d - b) * t, rnd()]; });
  add([['spot', 4, i => places[i % places.length]], ['late', 1, () => [rnd()]]], drips, LINE + `attribute vec4 spot; attribute float late;
void main() { float lasts = 1.1 + 1.6 * spot.w, t = fract(time / lasts + late) * lasts, y = spot.y - 4.9 * t * t, away = distance(cameraPosition, spot.xyz); vec3 p = vec3(spot.x, max(y, 0.0), spot.z);
  line(p, p + vec3(0.0, 0.03 + 0.2 * t, 0.0), 0.0022, step(0.0, y) * smoothstep(0.0, 0.08, t) * smoothstep(20.0, 12.0, away) * 2.6); }`, SOFT);
  // Splashes: a few drops thrown up from where one fell
  add([['seed', 4, () => [rnd(), rnd(), rnd(), rnd()]]], splashes, `attribute vec4 seed; varying float vTime; varying float vKind;
float some(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  float beat = time * (3.2 + 1.4 * seed.w) + seed.z * 7.0, n = floor(beat); vTime = beat - n; vKind = some(n * 0.71 + seed.x * 13.3); float box = 18.0;
  vec2 at = vec2(some(n * 1.37 + seed.x * 91.7), some(n * 2.11 + seed.y * 57.3)) * box; at = mod(at - cameraPosition.xz + 0.5 * box, box) - 0.5 * box; float away = length(at); at += cameraPosition.xz;
  vec3 p = vec3(at.x, topAt(at) + 0.004, at.y); vec4 v = viewMatrix * vec4(p, 1.0); float size = (0.026 + 0.03 * seed.w), px = size * scale / max(-v.z, 0.05);
  vLight = lit(p + vec3(0.0, 0.2, 0.0)) * 2.4 * smoothstep(9.0, 5.0, away) * smoothstep(0.4, 1.0, away) * min(1.0, px / 5.0); size *= max(1.0, 2.0 / px); vAt = position.xy;
  v.x += position.x * size; v.y += position.y * size * 1.5; gl_Position = v.z > -0.3 || abs(at.x) > 32.0 || abs(at.y) > 20.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * v;
}`, `varying float vTime; varying float vKind;
void main() { float t = vTime, k = 0.0;
  for (int i = 0; i < 5; i++) { float n = float(i), a = fract(vKind * (7.0 + n * 3.7) + n * 0.37) * 1.7 - 0.85, h = 0.35 + 0.6 * fract(vKind * (11.0 + n * 5.3)); vec2 p = vec2(a * (0.15 + 0.85 * t), h * 4.0 * t * (1.0 - t)); k += smoothstep(0.10, 0.02, length((vAt - p) * vec2(1.0, 1.5))); }
  k += 0.7 * smoothstep(0.10, 0.0, vAt.y) * smoothstep(1.0, 0.0, abs(vAt.x) / max(1.4 * t, 0.1)) * (1.0 - t); gl_FragColor = vec4(vLight * min(k, 1.0) * (1.0 - t * t), 1.0); }`);
}
