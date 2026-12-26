"""Makes the shooter's right arm: a tactical glove and a sleeve on a skeleton, models/arm.gltf.json with textures. The engine mirrors it for the left arm (3d/arms.js).
python tools/blender/arms.py [texture size] [skin]     about 4 minutes, `512` a quick draft
With the name of a skin from skins.py it makes only that glove, models/arm-<skin>.gltf.json, to be put on instead of this one. `glove` instead of a name makes only the first glove again, into the pictures and the geometry of arm.gltf.json, the sleeve stays.
A skin with `over` is only another picture of colours for the glove of that name, models/arm-<skin>-colour.webp, and takes about a minute.
Folds of the material are found by physics, see wrinkles.py. Where a glove has holes, the bare hand under it is a second mesh `skin`, see shell.py.
Needs the same packages as glock19.py. The hand under the glove is hand_base.json (MakeHuman, CC0), see hand_base.py. The sleeve is a cloth simulation, see sleeve.py.

Rest position: wrist at zero, fingers to -Z, back of the hand up +Y, thumb to -X, arm along +Z. Bones: upper, fore, twist (the lower half of the forearm, follows the roll of the hand),
hand, thumb1 to little3. In every bone +Y runs along it to its end and +Z is the back of the finger, so a turn about +X bends it to the palm by a negative angle.
"""
import base64
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image
from scipy.spatial import cKDTree

import sleeve
import surface
from hand import FINGERS, base, ease, frame, groove, unit
from lighter import lighter
from save import MODELS, replace_mesh, save
from shell import TONE, UNDER, cut_open, skin_details, skin_material
from shirt import TINT, shirt_material
from skins import SKINS
from surface import bake, final, unwrap
from wrinkles import wrinkle

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 2048
SKIN = next((a for a in sys.argv if a in SKINS and a != 'tactical'), None)
AGAIN = 'glove' in sys.argv          # only the glove of arm.gltf.json
KIND = SKINS[SKIN or 'tactical']
OVER = KIND.get('over')
LOOK = 'look' in sys.argv            # stops before baking and leaves the detailed shape in the scene, for a preview
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)
ELBOW, SHOULDER = 244.0, 520.0
CUFF = 27.0                          # the glove goes under the sleeve here

bpy.ops.wm.read_factory_settings(use_empty=True)
scene, D = bpy.context.scene, bpy.data.objects


def add(name, points, faces, groups=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(np.asarray(points).tolist(), [], faces)
    o = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(o)
    mesh.shade_smooth()
    if groups is not None:
        for bone, list_ in groups.items():
            g = o.vertex_groups.new(name=bone)
            for i, x in list_:
                g.add([i], x, 'REPLACE')
    return o


def modified(o, kind, **settings):
    m = o.modifiers.new('m', kind)
    for k, v in settings.items():
        setattr(m, k, v)
    mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear()
    o.data = mesh
    return o


def arrays(o):
    mesh = o.data
    v, n = np.empty(len(mesh.vertices) * 3), np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', v)
    mesh.vertex_normals.foreach_get('vector', n)
    names = [g.name for g in o.vertex_groups]
    w = np.zeros((len(mesh.vertices), len(names)))
    for i, p in enumerate(mesh.vertices):
        for g in p.groups:
            w[i, g.group] = g.weight
    return v.reshape(-1, 3), n.reshape(-1, 3), {k: w[:, i] for i, k in enumerate(names)}


def move(o, points):
    o.data.vertices.foreach_set('co', np.asarray(points).ravel())
    o.data.update()


# --- The hand becomes a glove: thicker, without nails, cut behind the wrist
points = np.array(base['points']) * 1000
faces = [q for q in base['faces'] if all(points[i][2] < CUFF + 14 for i in q)]
used = sorted({i for q in faces for i in q})
new = {a: b for b, a in enumerate(used)}
faces = [[new[i] for i in q] for q in faces]
points = points[used]
groups = {}
for a, b in new.items():
    for bone, x in base['weights'][a].items():
        groups.setdefault('twist' if bone == 'fore' else bone, []).append((b, x))
near = [set() for _ in points]
for q in faces:
    for a, b in zip(q, q[1:] + q[:1]):
        near[a].add(b)
        near[b].add(a)
bare = points.copy()
tips = np.zeros(len(points))
for f in FINGERS:
    a, b, along, *_ = frame(f, 2)
    inside = np.zeros(len(points))
    for i, x in groups[f + '3']:
        inside[i] = x
    tips = np.maximum(tips, inside * ease(0.15, 0.5, (points - a) @ along / np.linalg.norm(b - a)))
for _ in range(KIND['melt']):   # nails melt
    average = np.array([points[list(n)].mean(0) for n in near])
    points += (average - points) * (0.6 * tips[:, None])
hand = add('hand', points, faces, groups)
hand = modified(hand, 'SUBSURF', levels=1, render_levels=1)
v, n, w = arrays(hand)
thick = 1.15 + 0.5 * ease(-70, -20, v[:, 2]) + 1.3 * ease(2, 24, v[:, 2])
for f in FINGERS:
    a, b, along, *_ = frame(f, 2)
    thick += 1.1 * w[f + '3'] * ease(0.3, 1.0, (v - a) @ along / np.linalg.norm(b - a))
thick *= KIND['thick']
move(hand, v + n * thick[:, None])


def faces_of(o):
    q = np.empty(len(o.data.polygons) * 4, int)
    o.data.loops.foreach_get('vertex_index', q)
    return q.reshape(-1, 4)


def copied(o, name, points=None):
    out = o.copy()
    out.data = o.data.copy()
    out.name = name
    scene.collection.objects.link(out)
    if points is not None:
        move(out, points)
    return out


def edges_of(o):
    pairs = np.empty(len(o.data.edges) * 2, int)
    o.data.edges.foreach_get('vertices', pairs)
    return pairs.reshape(-1, 2)


def smoothed(p, pairs, rounds, much=0.6):
    a, b = pairs.T
    count = np.maximum(np.bincount(np.r_[a, b], minlength=len(p)), 1)[:, None]
    for _ in range(rounds):
        p = p * (1 - much) + much * np.stack([np.bincount(a, p[b, i], len(p)) + np.bincount(b, p[a, i], len(p)) for i in range(3)], 1) / count
    return p


def unwrapped(parts):
    """Flat map of the parts. It is made while the folds of the glove are taken out, otherwise every fold would be a piece of its own with seams around it."""
    kept = arrays(glove)[0]
    far, i = cKDTree(LIES).query(kept, k=4)
    share = 1 / (far + 0.05)
    move(glove, kept + ((SMOOTH - LIES)[i] * (share / share.sum(1, keepdims=True))[..., None]).sum(1))
    unwrap(parts, 6 / SIZE)
    move(glove, kept)


# The glove twice: smooth, on which everything is measured, and with the folds of its material, on which it lies
hand = modified(hand, 'SUBSURF', levels=1, render_levels=1)
v, n, w = arrays(hand)
folded = copied(hand, 'folded')
move(folded, v + smoothed(wrinkle(v, n, w, faces_of(hand), *KIND['folds'][:3], bend=KIND['folds'][3]) - v, edges_of(hand), 2, 0.5))
say('folds')


def hollows(v, n, pairs):
    """How deep in a hollow every point lies and how much it stands out, 0 to 1, looking about 1.5 mm around."""
    p = smoothed(v, pairs, 12, 0.7)
    d = ((p - v) * n).sum(1)
    return ease(0.06, 0.40, d), ease(0.05, 0.30, -d)


def attributes(o, masks):
    for name, values in masks.items():
        values = np.asarray(values, np.float32)
        if values.ndim == 2:             # a colour for every point
            o.data.attributes.new(name, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[values, np.ones(len(values), np.float32)].ravel())
        else:
            o.data.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', values)


def displaced(name, levels, with_fine, details, smooth, over=None):
    """A finer copy of `smooth` with details on it, over = the same mesh with folds. Returns it with masks as attributes."""
    out, lie = copied(smooth, name), over and copied(over, 'lie')
    if levels:
        out, lie = (o and modified(o, 'SUBSURF', levels=levels, render_levels=levels) for o in (out, lie))
    v, n, w = arrays(out)
    low, fine, masks = details(v, n, w)
    if lie:
        p, m, _ = arrays(lie)
        bpy.data.objects.remove(lie)
        soft = 1 - np.asarray(masks.pop('stiff', 0 * low))[:, None]
        v, n = v + (p - v) * soft, unit(n + (m - n) * soft)
    move(out, v + n * (low + (fine if with_fine else 0))[:, None])
    if with_fine:
        points, normals, _ = arrays(out)
        masks['hollow'], masks['ridge'] = hollows(points, normals, edges_of(out))
        attributes(out, masks)
    elif 'open' in masks:
        attributes(out, {'open': masks['open']})
    return out, masks


def made_before(name):
    """The glove of a model that is in the game, in millimetres."""
    with open(os.path.join(MODELS, name + '.gltf.json')) as f:
        gltf = json.load(f)
    data = base64.b64decode(gltf['buffers'][0]['uri'].split(',')[1])
    part = gltf['meshes'][next(n for n in gltf['nodes'] if n['name'] == 'glove')['mesh']]['primitives'][0]
    def numbers(i):
        a, wide = gltf['accessors'][i], {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[gltf['accessors'][i]['type']]
        kind = {5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]
        return np.frombuffer(data, kind, a['count'] * wide, gltf['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, wide)
    at, way, flat = (numbers(part['attributes'][k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0'))
    corners = numbers(part['indices']).reshape(-1, 3)
    o = add('glove', at * 1000.0, corners.tolist())
    uv = o.data.uv_layers.new(name='UVMap')
    order = np.empty(len(o.data.loops), int)
    o.data.loops.foreach_get('vertex_index', order)
    uv.data.foreach_set('uv', np.c_[flat[order, 0], 1 - flat[order, 1]].ravel())
    o.data.normals_split_custom_set_from_vertices(way.tolist())
    return o


FINE = 2 if SIZE > 600 or LOOK else 1
glove, masks = displaced('glove', 0, False, KIND['details'], hand, folded)
LIES, SMOOTH = arrays(glove)[0], arrays(hand)[0]
detailed, _ = displaced('glove_detailed', FINE, True, KIND['details'], hand, folded)
bare_hand = None
if 'open' in masks:
    cut_open(glove)
    cut_open(detailed)
    # The hand under it. Ends of the fingers are a little thicker than they would be, so that they reach what the gloved ones hold
    bare_hand = add('bare', bare, faces, groups)
    bare_hand = modified(bare_hand, 'SUBSURF', levels=2, render_levels=2)

    def bare_details(v, n, w):
        low, fine, m = skin_details(v, n, w)
        open_ = KIND['details'](v, n, w)[2]['open']
        ends = np.clip(sum(w[f + '2'] + w[f + '3'] for f in FINGERS), 0, 1)
        # Under the glove it is flat, so that no tendon comes through
        return low * ease(1.4, 0.0, open_) + 0.55 * ends - 0.5 * ease(0.0, 1.4, open_), fine * ease(1.4, 0.0, open_), {**m, 'open': open_, 'shade': 0.12 + 0.88 * ease(0.6, -3.2, open_)}

    skin_low, _ = displaced('skin', 0, False, bare_details, bare_hand)
    skin_detailed, _ = displaced('skin_detailed', FINE, True, bare_details, bare_hand)
    bpy.data.objects.remove(bare_hand)
    for o in (skin_low, skin_detailed):
        d = np.empty(len(o.data.vertices), np.float32)
        o.data.attributes['open'].data.foreach_get('value', d)
        mask = o.vertex_groups.new(name='seen')
        mask.add(np.flatnonzero(d < UNDER + (o is skin_detailed) * 1.0).tolist(), 1, 'REPLACE')
        done = modified(o, 'MASK', vertex_group='seen', threshold=0.5)
        done.vertex_groups.remove(done.vertex_groups['seen'])
    skin_low = modified(skin_low, 'DECIMATE', ratio=0.5)
    skin_low.name = 'skin'
bpy.data.objects.remove(folded)
bpy.data.objects.remove(hand)
if OVER:
    # Its shape is the one that is in the game, with the same places in the pictures
    for o in [o for o in (glove, skin_low if 'open' in masks else None, skin_detailed if 'open' in masks else None) if o]:
        bpy.data.objects.remove(o)
    glove = made_before('arm' if OVER == 'tactical' else 'arm-' + OVER)
    detailed.data.materials.append(KIND['material']('glove'))
    glove.data.materials.append(detailed.data.materials[0])
    surface.SAMPLES.update(colour=6)
    surface.CAGE = KIND['cage']
    image = bake('glove', [glove], SIZE, {'glove': detailed}, kind=True, only=('colour', 'kind'))['colour']
    pixels = np.empty(SIZE * SIZE * 4, np.float32)
    image.pixels.foreach_get(pixels)
    Image.fromarray((np.clip(pixels.reshape(SIZE, SIZE, 4)[::-1], 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(MODELS, f'arm-{SKIN}-colour.webp'), 'WEBP', quality=86, method=6, exact=True)
    say('saved')
    sys.exit()
glove = modified(glove, 'DECIMATE', ratio=0.55 if len(glove.data.polygons) < 40000 else 0.4)
glove.name = 'glove'
for o in (glove, *([skin_low] if 'open' in masks else [])):
    for a in [a.name for a in o.data.attributes if a.name == 'open']:
        o.data.attributes.remove(o.data.attributes[a])
say('glove', len(glove.data.polygons), len(detailed.data.polygons))

# --- Sleeve
ONLY = SKIN or AGAIN                     # the sleeve is baked with its arm only
if not ONLY:
    rings = sleeve.simulate(CUFF / 1000 - 0.004, SHOULDER / 1000) * 1000
    count, around = rings.shape[:2]
    axis = np.zeros_like(rings)
    axis[:, :, 2] = rings[:, :, 2]
    # A hem folded inside at the end, so that the edge has a thickness
    out = unit(rings - axis)
    hem = [rings[0] - out[0] * inside + np.array([0, 0, deep]) for inside, deep in ((4.0, 30.0), (3.0, 14.0), (1.8, 2.0), (0.8, -0.4))]
    rings = np.concatenate([np.array(hem), rings])
    count += 4
    points = rings.reshape(-1, 3)
    faces = [(i * around + k, i * around + (k + 1) % around, (i + 1) * around + (k + 1) % around, (i + 1) * around + k) for i in range(count - 1) for k in range(around)]
    z = points[:, 2]
    upper = ease(ELBOW - 34, ELBOW + 34, z)
    twist = ease(ELBOW * 0.72, 45, z) * (1 - upper)
    groups = {b: [(i, float(x)) for i, x in enumerate(a) if x > 0.004] for b, a in (('upper', upper), ('fore', 1 - upper - twist), ('twist', twist))}
    cloth = add('sleeve', points, faces, groups)
    HEM = 30.4                           # length of the folded part
    way = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(rings, axis=0), axis=2).mean(1))])
    attributes(cloth, {'along': np.repeat(way, around)})
    sleeve_detailed = cloth.copy()
    sleeve_detailed.data = cloth.data.copy()
    scene.collection.objects.link(sleeve_detailed)
    sleeve_detailed = modified(sleeve_detailed, 'SUBSURF', levels=3, render_levels=3)
    sleeve_detailed.name = 'sleeve_detailed'
    cloth = modified(cloth, 'SUBSURF', levels=1, render_levels=1)
    cloth = modified(cloth, 'DECIMATE', ratio=0.36)
    cloth.name = 'sleeve'
    v, n, _ = arrays(sleeve_detailed)
    along = np.empty(len(v), np.float32)
    sleeve_detailed.data.attributes['along'].data.foreach_get('value', along)
    CUFFED = 46                          # length of the ribbed cuff
    turn = np.arctan2(v[:, 1], v[:, 0])
    seam = np.maximum.reduce([groove(along - HEM - CUFFED, 0.9), 0.5 * groove(along - HEM - CUFFED - 5, 0.6), groove((turn + 1.9) * 38, 0.7)])
    cuff = ease(HEM + CUFFED, HEM + CUFFED - 1.5, along) * ease(HEM - 2, HEM + 1, along)
    move(sleeve_detailed, v + n * (-0.7 * seam + (0.7 + 0.4 * np.sin(turn * 66)) * cuff)[:, None])
    attributes(sleeve_detailed, {'seam': np.clip(seam, 0, 1), 'ribs': cuff})
    say('sleeve', len(cloth.data.polygons), len(sleeve_detailed.data.polygons))


# --- Materials
detailed.data.materials.append(KIND['material']('glove'))
if not ONLY:
    sleeve_detailed.data.materials.append(shirt_material())
if not LOOK:
    surface.SAMPLES.update(packed=10, normal=4, colour=4)
    gloves, details = [glove], {'glove': detailed}
    if 'open' in masks:
        skin_detailed.data.materials.append(skin_material())
        gloves.append(skin_low)
        details['skin'] = skin_detailed
    made = [('glove', gloves, details)] + ([] if ONLY else [('sleeve', [cloth], {'sleeve': sleeve_detailed})])
    for name, parts, high in made:
        unwrapped(parts) if name == 'glove' else unwrap(parts, 6 / SIZE)
        surface.CAGE = (1.3, 2.6) if name == 'sleeve' else KIND['cage']
        for o in parts:                  # what bakes needs a material, any of its own
            o.data.materials.clear()
            o.data.materials.append(high[o.name].data.materials[0])
        images = bake(name, parts, SIZE, high, kind=name == 'glove')
        for o in parts:
            o.data.materials.clear()
            o.data.materials.append(final(o.name, images))
        say('baked', name)
    for o in [o for _, _, high in made for o in high.values()]:
        bpy.data.objects.remove(o)

    # --- Skeleton
    skeleton = bpy.data.objects.new('arm', bpy.data.armatures.new('arm'))
    scene.collection.objects.link(skeleton)
    bpy.context.view_layer.objects.active = skeleton
    bpy.ops.object.mode_set(mode='EDIT')
    def bone(name, a, b, back, parent=None):
        e = skeleton.data.edit_bones.new(name)
        e.head, e.tail = Vector(a) * 0.001, Vector(b) * 0.001
        e.align_roll(Vector(back))
        e.parent = skeleton.data.edit_bones.get(parent) if parent else None
    up = (0, 1, 0)
    bone('upper', (0, 0, SHOULDER), (0, 0, ELBOW), up)
    bone('fore', (0, 0, ELBOW), (0, 0, ELBOW / 2), up, 'upper')
    bone('twist', (0, 0, ELBOW / 2), (0, 0, 0), up, 'fore')
    bone('hand', (0, 0, 0), (0, 0, -90), up, 'twist')
    for f in FINGERS:
        for k in range(3):
            a, b, along, back, _ = frame(f, k)
            bone(f'{f}{k + 1}', a, b, back, f'{f}{k}' if k else 'hand')
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in [o for _, parts, _ in made for o in parts]:
        o.data.transform(Matrix.Scale(0.001, 4))
        o.parent = skeleton
        o.modifiers.new('arm', 'ARMATURE').object = skeleton
    # Already in the axes of the game, so the exporter must not turn it
    save('arm-' + SKIN if SKIN else 'arm-tactical' if AGAIN else 'arm', {'sleeve': TINT, 'skin': TONE}, export_yup=False, export_image_format='WEBP', export_image_quality=90, export_animations=False, export_tangents=False, export_attributes=False)
    if AGAIN:
        replace_mesh('arm', 'arm-tactical', 'glove')
    if SIZE > 1024:
        lighter(SKIN)
    say('saved')
