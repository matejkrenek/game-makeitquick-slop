// The laser and the light under a barrel or beside it, as options for `rails` in range/weapons.js and for `attachments` in project.js. How they shine is in 3d/beams.js of the engine.
// Both are in one file by tools/blender/rail.py, one group for each. Zero is the middle of the top of the clamp, muzzle to -Z, up +Y, so on a pistol they hang from the frame. Beside a barrel they lie on their side, turned by `roll`
import { Group, Mesh, MeshStandardMaterial, Shape, Path, ExtrudeGeometry } from 'three';
import { loadModel } from 'engine';
import { STATS } from '../stats.js';
import { BEAMS } from './beams.js';

const MODEL = new URL('../../models/rail.gltf.json', import.meta.url).href;

// A weapon without a place for them has a ring around its barrel and a foot on it. high = m from the clamp up to the middle of the barrel, r = its radius
function ring({ high, r }) {
  const out = r + 0.0032, wide = 0.0091, long = 0.016, edge = 0.0004, a = Math.asin(wide / Math.max(out, wide * 1.05)), shape = new Shape();
  shape.moveTo(-wide, 0); shape.lineTo(wide, 0); shape.lineTo(wide, high - out * Math.cos(a));
  shape.absarc(0, high, out, -Math.PI / 2 + a, 1.5 * Math.PI - a, false);
  shape.lineTo(-wide, 0);
  shape.holes.push(new Path().absarc(0, high, r, 0, 2 * Math.PI, true));
  const geometry = new ExtrudeGeometry(shape, { depth: long - 2 * edge, curveSegments: 32, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 2 }).translate(0, 0, edge - long / 2);
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ color: '#2b2d30', metalness: 0.35, roughness: 0.5 }));
  mesh.name = 'rail_ring'; mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
// parent, at = where the clamp is from the zero of that part, m. roll = how it is turned around the barrel: 0 = it hangs, 1.57 = on the right side, -1.57 = on the left one. barrel = { high, r }: it needs a ring
export const railsOf = ({ parent = 'frame', at, roll = 0, barrel = null }) => Object.keys(BEAMS).map(id => ({
  id, name: BEAMS[id].name, parent, at, beam: BEAMS[id], stats: STATS[id], files: [MODEL],
  async build() {
    const file = await loadModel(MODEL), root = new Group(), body = new Group();
    body.add(file.part(id));
    if (barrel) body.add(ring(barrel));
    body.rotation.z = roll;
    root.add(body);
    return root;
  }
}));

const LEFT = -Math.PI / 2;
export const RAILS = {
  'glock-19': railsOf({ at: [0, -0.026, -0.07] }),
  'cz-p10c': railsOf({ at: [0, -0.0286, -0.07] }),
  'walther-pdp': railsOf({ at: [0, -0.0262, -0.074] }),
  'colt-1911': railsOf({ at: [0, -0.0264, -0.06] }),
  'desert-eagle': railsOf({ at: [0, -0.026, -0.092] }),
  'r8-revolver': railsOf({ parent: 'barrel', at: [0, -0.0288, -0.115] }),
  'mac-10': railsOf({ parent: 'lower_receiver', at: [0, -0.031, -0.082] }),
  'mp5': railsOf({ parent: 'receiver', at: [-0.018, 0.028, -0.146], roll: LEFT, barrel: { high: 0.018, r: 0.0083 } }),
  'ak-47': railsOf({ parent: 'barrel', at: [-0.018, 0, -0.234], roll: LEFT, barrel: { high: 0.018, r: 0.0074 } }),
  'pump-shotgun': railsOf({ parent: 'magazine', at: [-0.018, 0, -0.33], roll: LEFT, barrel: { high: 0.018, r: 0.0123 } }),
  'saiga-12': railsOf({ parent: 'barrel', at: [-0.0205, 0, -0.232], roll: LEFT, barrel: { high: 0.0205, r: 0.0118 } }),
  'ssg10': railsOf({ parent: 'barrel', at: [-0.021, 0, -0.225], roll: LEFT, barrel: { high: 0.021, r: 0.0155 } }),
  'svd': railsOf({ parent: 'barrel', at: [-0.018, 0, -0.4], roll: LEFT, barrel: { high: 0.018, r: 0.0068 } }),
  'm4': railsOf({ parent: 'handguard_lower', at: [-0.0276, 0.0008, -0.166], roll: LEFT }),   // it has rails of its own
  'm79': railsOf({ parent: 'barrel', at: [-0.0275, 0, -0.262], roll: LEFT, barrel: { high: 0.0275, r: 0.0238 } })
};

// The Objects view
const part = (id, name, note, away, more) => ({ id, name, note, away, group: 'parts', ...more });
const alone = (id, parts) => ({ id: 'rail-' + id, name: BEAMS[id].name, row: { table: 'attachments', id: 'rail-' + id }, model: MODEL, only: id, width: 0.0145, side: 'Left', groups: { parts: 'Parts' }, parts });
export const railObjects = [
  alone('laser', [
    part('laser_body', 'Body', 'Holds the battery and the lamp. Low, so that it does not catch on anything.'),
    part('laser_clamp', 'Clamp', 'Two jaws and one bolt hold it on the weapon.', [0, 0.025, 0]),
    part('laser_nose', 'Nose', 'Two small screws in it move the beam, so that the dot lies where the shot goes.', [0, 0, -0.025]),
    part('laser_lens', 'Lens', 'Green, because the eye sees it best in daylight.', [0, 0, -0.04]),
    part('laser_buttons', 'Buttons', 'One for each thumb.', [0, 0, 0.02]),
    part('markings_laser', 'Writing', '', undefined, { layer: 'markings' })
  ]),
  alone('light', [
    part('light_body', 'Body', 'Holds the battery.'),
    part('light_clamp', 'Clamp', 'Two jaws and one bolt hold it on the weapon.', [0, 0.025, 0]),
    part('light_head', 'Head', 'Its ribs give the heat of the lamp away.', [0, 0, -0.02]),
    part('light_mirror', 'Mirror', 'Puts the light together into one cone.', [0, 0, -0.045]),
    part('light_lens', 'Glass', 'Who looks into it sees nothing else.', [0, 0, -0.065]),
    part('light_buttons', 'Buttons', 'One for each thumb.', [0, 0, 0.02]),
    part('markings_light', 'Writing', '', undefined, { layer: 'markings' })
  ])
];
