import * as THREE from 'three';
import { NOISE } from '../../duel/maps/large/kit.js';

// What years do to a place, by where in it a pixel is: `wall` = dirt creeps up from the floor and damp comes down from the ceiling, `floor` = worn paths and dust that takes the shine, `ceiling` = brown rings of water, `thing` = a little of everything.
// It never repeats, so nobody sees that the photographs under it do. power = how much of it
const AGES = {
  wall: `float low = 1.0 - smoothstep( 0.0, 0.34, at.y - 0.42 * wide * mid ), high = smoothstep( 2.05, 3.15, at.y + 0.9 * ( wide - 0.45 ) );
    dirt = 0.75 * low * ( 0.45 + 0.55 * fine ) + 0.5 * high * mid + 0.3 * smoothstep( 0.5, 0.8, wide * 0.6 + mid * 0.4 ); stain = vec3( 0.30, 0.25, 0.17 );`,
  floor: `dirt = smoothstep( 0.42, 0.78, wide * 0.55 + mid * 0.3 + fine * 0.15 ) * 0.8 + 0.12 * fine; stain = vec3( 0.30, 0.27, 0.21 );`,
  ceiling: `vec2 g = at.xz / 0.6, one = floor( g ), h = fract( g ) - 0.5; float luck = dice2( one + 7.3 ), bar = smoothstep( 0.479, 0.483, max( abs( h.x ), abs( h.y ) ) ), gap = smoothstep( 0.455, 0.479, max( abs( h.x ), abs( h.y ) ) ) * ( 1.0 - bar );
    float ring = length( h - 0.5 * vec2( dice2( one ), dice2( one + 3.1 ) ) + 0.25 ) + 0.42 * ( mid - 0.5 ) + 0.16 * ( fine - 0.5 ), wet = step( 0.88, luck + 0.5 * ( wide - 0.45 ) ), pool = 1.0 - smoothstep( 0.30, 0.325, ring );
    dirt = ( wet * pool * ( 0.18 + 0.6 * smoothstep( 0.12, 0.31, ring ) ) + 0.2 * wide * fine ) * ( 1.0 - 0.6 * bar ); stain = vec3( 0.50, 0.36, 0.20 );
    diffuseColor.rgb *= ( 0.88 + 0.16 * dice2( one + 1.9 ) ) * ( 1.0 - 0.45 * gap ) * ( 1.0 - 0.28 * bar );`,
  thing: `dirt = 0.5 * smoothstep( 0.45, 0.8, mid * 0.6 + fine * 0.4 ) + 0.3 * ( 1.0 - smoothstep( 0.0, 0.3, at.y ) ); stain = vec3( 0.33, 0.29, 0.22 );`
};
// whole = the colour of what is photographed where nothing has come off it: then it comes off only here and there, not in every repetition
export function aged(material, kind, power = 1, whole = null) {
  material.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{
  vec3 at = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, stain;
  vec2 q = ${kind === 'wall' || kind === 'thing' ? 'vec2( at.x + at.z + 0.31 * at.y, at.y * 0.8 + 0.17 * ( at.x - at.z ) )' : 'at.xz'};
  float wide = cloud2( q * 0.42 + 3.7 ), mid = cloud2( q * 1.9 ) * 0.6 + cloud2( q * 4.7 ) * 0.4, fine = cloud2( q * 13.0 ) * 0.55 + cloud2( q * 41.0 ) * 0.45, dirt;
  ${whole ? `diffuseColor.rgb = mix( vColor.rgb * vec3( ${new THREE.Color().setRGB(...whole, THREE.SRGBColorSpace).toArray().map(v => v.toFixed(4))} ) * ( 0.94 + 0.12 * fine ), diffuseColor.rgb, 0.22 + 0.78 * smoothstep( 0.50, 0.60, cloud2( q * 0.61 + 11.0 ) * 0.7 + mid * 0.3 ) );` : ''}
  ${AGES[kind]}
  dirt = clamp( dirt * ${power.toFixed(2)}, 0.0, 1.0 );
  diffuseColor.rgb *= mix( vec3( 1.0 ), stain, dirt ) * ( 0.9 + 0.2 * wide );
  roughnessFactor = clamp( mix( roughnessFactor * ( 0.8 + 0.4 * mid ), 0.86, dirt * 0.85 ), 0.05, 1.0 );
}`);
  };
  material.customProgramCacheKey = () => ['aged', kind, power, whole].join();
  return material;
}
