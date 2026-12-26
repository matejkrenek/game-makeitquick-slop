// What years outside do to the Rooftop and what is sprayed on it
//   weathered(material, 'wall')    dirt from the ground up, rain that ran down, stains: by the place in the world, so no two walls look the same. Also 'plaster', 'brick', 'metal' (paint that rusts through), 'zinc', 'wood', 'tool' (less rust than 'metal') and 'iron' (zinc that rusts)
//   const paints = createPaints({ brick, wall: plaster });  await paints.ready;  paints.materials are for the kit, sprayed(kit, 'stunt', 1.8, [x, y, z], turn, 'brick') puts one there
import * as THREE from 'three';
import { NOISE } from '../large/kit.js';
import { SIZE, SPRAYS } from './sprays.js';

const PLACE = 'vec3 at = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz; vec3 face = cross( dFdx( at ), dFdy( at ) ); float wall = 1.0 - step( 0.8 * length( face ), abs( face.y ) ); vec2 q = mix( at.xz, vec2( at.x + at.z, at.y ), wall );';
const WEAR = {
  wall: `float ran = wall * smoothstep( 0.52, 0.8, cloud2( vec2( q.x * 5.3, q.y * 0.35 ) ) * 0.65 + cloud2( vec2( q.x * 17.0, q.y * 0.9 ) ) * 0.35 ), low = wall * smoothstep( 0.5, 0.0, at.y + ( mid - 0.5 ) * 0.5 );
  tone *= mix( vec3( 1.0 ), vec3( 0.50, 0.46, 0.40 ), 0.8 * ran * ( 0.45 + 0.55 * wide ) ); tone *= mix( vec3( 1.0 ), vec3( 0.42, 0.41, 0.34 ), 0.85 * low );
  tone *= 0.8 + 0.4 * smoothstep( 0.3, 0.7, wide );`,
  brick: `float ran = wall * smoothstep( 0.55, 0.85, cloud2( vec2( q.x * 4.1, q.y * 0.4 ) ) ), low = wall * smoothstep( 0.45, 0.0, at.y + ( mid - 0.5 ) * 0.5 ), salt = smoothstep( 0.60, 0.78, cloud2( q * 1.3 + 9.0 ) * 0.6 + fine * 0.4 );
  tone *= mix( vec3( 1.0 ), vec3( 0.42, 0.38, 0.36 ), max( 0.75 * ran, 0.85 * low ) ); tone *= 0.78 + 0.44 * wide; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.50, 0.47, 0.43 ), 0.35 * salt );`,
  metal: `float eaten = cloud2( q * 1.7 + at.zx * 0.6 ) * 0.5 + mid * 0.28 + fine * 0.22, low = wall * smoothstep( 0.5, 0.0, at.y ), rust = smoothstep( 0.635, 0.68, eaten + 0.07 * low ), edge = smoothstep( 0.59, 0.635, eaten + 0.07 * low ) - rust;
  float ran = wall * smoothstep( 0.6, 0.9, cloud2( vec2( q.x * 11.0, q.y * 0.6 ) ) );
  tone *= 0.82 + 0.36 * wide; tone *= mix( vec3( 1.0 ), vec3( 0.62, 0.45, 0.34 ), 0.6 * ran );
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.085, 0.030, 0.014 ), vec3( 0.26, 0.095, 0.032 ), fine ), rust ); diffuseColor.rgb *= 1.0 + 0.3 * edge; roughnessFactor = mix( roughnessFactor, 0.93, rust );`,
  zinc: `float ran = wall * smoothstep( 0.5, 0.85, cloud2( vec2( q.x * 9.0, q.y * 0.5 ) ) ); tone *= mix( vec3( 1.0 ), vec3( 0.58, 0.55, 0.5 ), 0.7 * ran ); tone *= 0.8 + 0.36 * wide; roughnessFactor = clamp( roughnessFactor + 0.3 * ( mid - 0.4 ) + 0.2 * ran, 0.1, 1.0 );`
};
// Boards that stood outside for years: green from the wet ground up, black where rain runs down, silver where the sun gets to them
WEAR.wood = `float ran = wall * smoothstep( 0.5, 0.82, cloud2( vec2( q.x * 7.3, q.y * 0.45 ) ) ), low = wall * smoothstep( 0.9, 0.0, at.y + ( mid - 0.5 ) * 0.9 );
  tone *= mix( vec3( 1.0 ), vec3( 0.42, 0.40, 0.38 ), 0.7 * ran * ( 0.4 + 0.6 * wide ) ); tone *= mix( vec3( 1.0 ), vec3( 0.50, 0.56, 0.36 ), 0.8 * low ); tone *= 0.76 + 0.48 * wide;
  float grey = dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( grey ) * vec3( 1.02, 1.0, 0.97 ), 0.55 * smoothstep( 0.35, 0.7, mid * 0.5 + wide * 0.5 ) );`;
// Zinc that is rusting through, along the sheets
WEAR.iron = `float eaten = cloud2( vec2( q.x * 2.3, q.y * 0.5 ) ) * 0.45 + mid * 0.3 + fine * 0.25, rust = smoothstep( 0.46, 0.62, eaten );
  tone *= 0.76 + 0.44 * wide; diffuseColor.rgb = mix( diffuseColor.rgb, vColor.rgb * mix( vec3( 0.07, 0.034, 0.022 ), vec3( 0.23, 0.115, 0.062 ), fine ), 0.92 * rust ); roughnessFactor = mix( roughnessFactor, 0.92, rust );`;
// Machines that are used and painted again: less of it, and darker
WEAR.tool = WEAR.metal.replace('0.635, 0.68', '0.67, 0.715').replace('0.59, 0.635', '0.625, 0.67').replace('0.26, 0.095, 0.032', '0.17, 0.078, 0.036');
// Whole in many places, so that the holes of the picture do not come back every few metres
WEAR.plaster = `diffuseColor.rgb = mix( vColor.rgb * vec3( 0.674, 0.604, 0.507 ) * ( 0.92 + 0.16 * fine ), diffuseColor.rgb, 0.2 + 0.8 * smoothstep( 0.46, 0.58, cloud2( q * 0.47 + 11.0 ) * 0.7 + mid * 0.3 ) );\n  ${WEAR.wall}`;
export function weathered(material, kind) {
  material.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{ ${PLACE} vec3 tone = vec3( 1.0 ); float wide = cloud2( q * 0.55 + at.zx * 0.2 ), mid = cloud2( q * 3.1 ) * 0.6 + cloud2( q * 7.7 ) * 0.4, fine = cloud2( q * 19.0 ) * 0.55 + cloud2( q * 53.0 ) * 0.45;
  ${WEAR[kind]}
  diffuseColor.rgb *= tone; }`);
  };
  material.customProgramCacheKey = () => 'weathered ' + kind;
  return material;
}

let sheet = null;   // the picture is there once for the page
// under = { name: { material, metres, bright } }: what it is sprayed on. Its bumps and its light and dark are seen through the paint, so it lies in the wall and not before it. bright = how light its picture is on average
export function createPaints(under) {
  sheet ??= new THREE.TextureLoader().loadAsync(new URL('./sprays.webp', import.meta.url).href).then(t => t.image, e => { console.error('Sprays have not come', e); sheet = null; return null; });
  const map = new THREE.Texture(), materials = {};
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  for (const [name, { material: { map: wall, normalMap }, metres, bright }] of Object.entries(under)) {
    const o = materials['spray ' + name] = new THREE.MeshStandardMaterial({ map, normalMap, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.62 });
    o.onBeforeCompile = s => {
      s.uniforms.under = { value: wall };
      // Everything in the kit is moved already, so `position` is the place in the world
      s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvNormalMapUv = ( abs( normal.x ) > abs( normal.z ) ? position.zy : position.xy ) * ${(1 / metres).toFixed(5)};`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D under;\n' + NOISE).replace('#include <map_fragment>', `#include <map_fragment>
{ ${PLACE} float light = dot( texture2D( under, vNormalMapUv ).rgb, vec3( 0.3333 ) ) / ${bright.toFixed(3)}, worn = cloud2( q * 2.1 + 5.0 ) * 0.45 + cloud2( q * 9.0 ) * 0.3 + cloud2( q * 37.0 ) * 0.25;
  diffuseColor.rgb *= mix( 1.0, clamp( light, 0.35, 1.6 ), 0.6 ) * ( 0.84 + 0.2 * worn ); diffuseColor.a *= 0.97 - 0.6 * smoothstep( 0.66, 0.8, worn ); }`);
    };
    o.customProgramCacheKey = () => ['sprayed', metres, bright].join();
  }
  return { materials, ready: sheet.then(image => { if (image) { map.image = image; map.needsUpdate = true; } else for (const o of Object.values(materials)) o.visible = false; }) };
}
// The part of the picture that is this spray
function cut(geo, name) {
  const [x, y, w, h] = SPRAYS[name], uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / SIZE, 1 - (y + (1 - uv.getY(i)) * h) / SIZE);
  return geo;
}
// at = its middle on the wall, wide = m. Bullets tear it off with the wall, so it is made of small pieces
export function sprayed(kit, name, wide, [x, y, z], turn, on) {
  const [, , w, h] = SPRAYS[name], high = wide * h / w, n = v => Math.max(2, Math.round(v / 0.09));
  kit.put('spray ' + on, cut(new THREE.PlaneGeometry(wide, high, n(wide), n(high)), name), [x + Math.sin(turn) * 0.004, y, z + Math.cos(turn) * 0.004], { turn, uv: 'own', breaks: { shred: true } });
}
// The same around something round, r = its radius
export function sprayedAround(kit, name, wide, r, [x, y, z], turn, on) {
  const [, , w, h] = SPRAYS[name], angle = wide / r;
  kit.put('spray ' + on, cut(new THREE.CylinderGeometry(r, r, wide * h / w, 24, 1, true, turn - angle / 2, angle), name), [x, y, z], { uv: 'own' });
}
