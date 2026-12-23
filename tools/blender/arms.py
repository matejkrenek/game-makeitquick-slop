"""Makes the shooter's right arm: a tactical glove and a sleeve on a skeleton, models/arm.gltf.json with textures. The engine mirrors it for the left arm (3d/arms.js).
python tools/blender/arms.py [texture size]     about 4 minutes, `512` a quick draft
Needs the same packages as glock19.py. The hand under the glove is hand_base.json (MakeHuman, CC0), see hand_base.py. The sleeve is a cloth simulation, see sleeve.py.

Rest position: wrist at zero, fingers to -Z, back of the hand up +Y, thumb to -X, arm along +Z. Bones: upper, fore, twist (the lower half of the forearm, follows the roll of the hand),
hand, thumb1 to little3. In every bone +Y runs along it to its end and +Z is the back of the finger, so a turn about +X bends it to the palm by a negative angle.
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Matrix, Vector

import sleeve
import surface
from save import save
from surface import bake, final, make, unwrap

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 2048
LOOK = 'look' in sys.argv            # stops before baking and leaves the detailed shape in the scene, for a preview
HERE = os.path.dirname(os.path.abspath(__file__))
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)
base = json.load(open(os.path.join(HERE, 'hand_base.json')))
FINGERS = ['thumb', 'index', 'middle', 'ring', 'little']
J = {f: np.array(j) * 1000 for f, j in base['joints'].items()}   # everything here is in millimetres
ELBOW, SHOULDER = 244.0, 520.0
CUFF = 27.0                          # the glove goes under the sleeve here
unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)


def ease(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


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


# --- Fingers: every one has its own directions, the back of the thumb looks aside
BACK = {'thumb': (-0.80, 0.52, 0.10), 'index': (-0.10, 1, 0), 'middle': (0, 1, 0), 'ring': (0.06, 1, 0), 'little': (0.12, 1, 0)}


def frame(finger, k):
    """Axis along the bone, its back and its right side."""
    a, b = J[finger][k], J[finger][k + 1]
    along = unit(b - a)
    back = np.array(BACK[finger], float)
    back = unit(back - along * (back @ along))
    return a, b, along, back, np.cross(along, back)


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
tips = np.zeros(len(points))
for f in FINGERS:
    a, b, along, *_ = frame(f, 2)
    inside = np.zeros(len(points))
    for i, x in groups[f + '3']:
        inside[i] = x
    tips = np.maximum(tips, inside * ease(0.15, 0.5, (points - a) @ along / np.linalg.norm(b - a)))
for _ in range(7):                   # nails melt
    average = np.array([points[list(n)].mean(0) for n in near])
    points += (average - points) * (0.6 * tips[:, None])
hand = add('hand', points, faces, groups)
hand = modified(hand, 'SUBSURF', levels=1, render_levels=1)
v, n, w = arrays(hand)
thick = 1.15 + 0.5 * ease(-70, -20, v[:, 2]) + 1.3 * ease(2, 24, v[:, 2])
for f in FINGERS:
    a, b, along, *_ = frame(f, 2)
    thick += 1.1 * w[f + '3'] * ease(0.3, 1.0, (v - a) @ along / np.linalg.norm(b - a))
move(hand, v + n * thick[:, None])


# --- Details of the glove, computed for any density of points
def places(v, n, w):
    """For every point: how far along its finger, on which side of it."""
    out = {}
    for f in FINGERS:
        share = w[f + '1'] + w[f + '2'] + w[f + '3']
        for k in range(3):
            a, b, along, back, right = frame(f, k)
            d = v - a
            t = d @ along
            r = d - along * t[:, None]
            out[f, k] = (w[f + str(k + 1)], t, np.linalg.norm(b - a), np.degrees(np.arctan2(r @ right, r @ back)), share)
    return out


def noise3(p, seed=0):
    """Smooth noise from sines, 0 to 1."""
    g = np.random.default_rng(seed)
    out = 0
    for _ in range(9):
        out = out + np.sin(p @ g.normal(size=3) + g.uniform(0, 7))
    return 0.5 + out / 11


def plate(d, edge=0.7):
    """1 inside, 0 outside, d = distance from the outline, negative inside."""
    return ease(edge, -edge, d)


def rounded(x, y, w, h, r):
    qx, qy = np.abs(x) - w + r, np.abs(y) - h + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


def groove(d, width):
    return np.exp(-(d / width) ** 2)


def details(v, n, w):
    """Height over the surface in mm and what it is made of."""
    P = places(v, n, w)
    x, y, z = v.T
    finger = {f: P[f, 0][4] for f in FINGERS}
    fingers = np.clip(sum(finger.values()), 0, 1)
    low, fine = np.zeros(len(v)), np.zeros(len(v))
    rubber, seam, strap, pad = (np.zeros(len(v)) for _ in range(4))
    # Palm side: another cloth. On fingers by the angle, on the hand by where the surface looks
    angle = np.zeros(len(v))
    for f in FINGERS:
        total = np.maximum(finger[f], 1e-6)
        a = sum(P[f, k][0] * np.abs(P[f, k][3]) for k in range(3)) / total
        angle += finger[f] * a
    side = (angle - 92) / 9 * fingers + (-n[:, 1] * 3.2 - 0.3) * (1 - fingers)
    thumb_root = ease(-22, -34, x) * ease(-15, -30, z) * ease(-75, -60, z) * (1 - fingers)
    side = side * (1 - thumb_root) + thumb_root * (-(n @ np.array([-0.55, 0.8, 0.1])) * 3.2 + 0.2)
    palm = ease(-0.12, 0.12, side)
    cuff = ease(-7, -4, z)
    # The seam between the two cloths, a pressed line with a stitch beside it
    line = groove(side, 0.10) * (1 - cuff)
    fine -= 0.55 * line
    low += 0.35 * groove(side, 0.45) * (1 - cuff) * (1 - line)
    seam = np.maximum(seam, line)
    # Rubber on the back of the fingers
    for f in FINGERS:
        for k in range(3):
            weight, t, length, phi, _ = P[f, k]
            radius = 9.0 if f != 'little' else 8.0
            across = np.radians(phi) * radius
            u = t / length
            if f == 'thumb' and k == 0 or k == 2:
                continue
            half = length * (0.27 if k == 0 else 0.29)
            mid = length * (0.60 if k == 0 and f != 'thumb' else 0.50)
            d = rounded(across, t - mid, 6.3 if f != 'little' else 5.3, half, 3.0)
            on = plate(d, 0.55) * ease(0.35, 0.65, weight + ease(0.2, 0.5, u) * 0.3)
            low += 1.55 * on
            rubber = np.maximum(rubber, on)
            fine -= 0.75 * on * groove(np.mod(t - mid + 1.9, 3.8) - 1.9, 0.5) * plate(np.abs(across) - 3.9, 0.5)
            fine -= 0.35 * groove(d - 1.0, 0.45) * ease(0.3, 0.6, weight)
    # Knuckle guard: one piece over four knuckles
    dorsal = ease(0.15, 0.45, n[:, 1])
    knots = np.array([J[f][0] for f in FINGERS[1:]])
    line_z = np.interp(x, knots[:, 0], knots[:, 2]) + 3.0
    d = rounded(x - 1.0, z - line_z, 42.5, 10.2, 6.0)
    on = plate(d, 0.7) * dorsal
    bumps = np.max([np.exp(-((x - k[0]) / 7.6) ** 4) for k in knots], axis=0)
    swell = np.sqrt(np.clip(1 - ((z - line_z) / 10.5) ** 2, 0, 1))
    low += on * (1.0 + 2.5 * bumps * swell)
    rubber = np.maximum(rubber, on)
    fine -= 0.8 * on * groove(z - line_z - 5.2, 0.55) * bumps
    fine -= 0.8 * on * groove(z - line_z + 4.8, 0.55) * bumps
    fine -= 0.4 * groove(d - 1.2, 0.5) * dorsal
    # A panel on the back of the hand
    d = rounded(x - 0.5 - (z + 55) * -0.04, z + 55, 27 - (z + 55) * 0.12, 24, 9)
    fine -= 0.45 * groove(d, 0.55) * dorsal * (1 - rubber)
    low += 0.55 * plate(d, 1.6) * dorsal * (1 - rubber)
    seam = np.maximum(seam, groove(d, 0.55) * dorsal * (1 - rubber))
    # Pads in the palm: under the fingers, on the heel, on the root of the thumb
    under = ease(0.25, 0.6, -n[:, 1]) * (1 - fingers)
    for cx, cz, half_w, half_h, r in ((2, -86, 36, 8.5, 6), (22, -34, 13, 24, 9), (-22, -36, 11, 17, 8)):
        d = rounded(x - cx, z - cz, half_w, half_h, r)
        low += 0.9 * plate(d, 2.0) * under
        fine -= 0.45 * groove(d, 0.55) * under
        pad = np.maximum(pad, plate(d, 0.8) * under)
        seam = np.maximum(seam, groove(d, 0.55) * under)
    # Cover of the finger ends
    for f in FINGERS:
        weight, t, length, phi, _ = P[f, 2]
        d = t - length * (0.30 + 0.16 * np.cos(np.radians(phi)))
        fine -= 0.45 * groove(d, 0.5) * ease(0.5, 0.9, weight)
        seam = np.maximum(seam, groove(d, 0.5) * ease(0.5, 0.9, weight))
        low += 0.25 * ease(-0.8, 0.8, d) * weight
    # Folds: deep ones inside the bent joints, fine ones on the back of them, slanted ones at the wrist and the root of the thumb
    for f in FINGERS:
        for k in (0, 1, 2):
            _, t, length, phi, share = P[f, k]
            inner = ease(75, 125, np.abs(phi))
            span = np.exp(-(t / (4.6 if k else 6.0)) ** 2) * share * (0.5 if k == 0 else 1)
            wave = np.sin(t * 2.1 + 0.9 * np.sin(np.radians(phi) * 1.5 + k) + len(f))
            fine += (0.42 * inner + 0.20 * (1 - inner)) * span * wave * (1 - 0.9 * rubber)
    soft = (1 - rubber) * (1 - 0.6 * pad) * (1 - cuff)
    wobble = 1.6 * noise3(v * 0.07, 5)
    fold = np.sin(z * 0.62 + 3.2 * noise3(v * 0.05, 2) * 3 + x * 0.10)
    fine += 0.34 * fold * ease(-26, -10, z) * (1 - cuff) * (1 - rubber)
    web = np.exp(-(((x + 33) / 15) ** 2 + ((z + 68) / 17) ** 2))
    fine += 0.40 * np.sin((x * 0.75 - z * 0.45) + 4 * wobble) * web * soft
    fine += 0.55 * (noise3(v * 0.16, 7) - 0.5) * soft + 0.28 * (noise3(v * 0.42, 9) - 0.5) * soft
    # Wrist: knitted band and a strap with a tab on its back
    band = ease(-7.5, -5.5, z)
    fine -= 0.7 * groove(z + 6.5, 0.7)
    seam = np.maximum(seam, groove(z + 6.5, 0.7))
    turn = np.degrees(np.arctan2(x, y))          # 0 = back of the hand
    ribs = np.sin(np.radians(turn) * 46)
    around = 25 * np.radians(turn)
    d = np.maximum(np.abs(z - 6.5) - 9.0, -100)
    on = plate(d, 0.5) * band
    low += 1.1 * on
    d2 = rounded(around - 6, z - 6.5, 21, 8.0, 3.5)
    tab = plate(d2, 0.45)
    low += 1.3 * tab
    fine -= 0.4 * groove(d2 + 2.0, 0.4)
    seam = np.maximum(seam, groove(d2 + 2.0, 0.4) * 0.9)
    strap = np.maximum(on * 0.6, tab)
    fine += 0.28 * ribs * band * (1 - on) * (1 - tab)
    fine += 0.35 * (noise3(v * 0.13, 11) - 0.5) * strap
    return low, fine, {'rubber': rubber, 'palm': palm * (1 - band) * (1 - rubber), 'seam': np.clip(seam, 0, 1) * (1 - rubber), 'strap': strap, 'cuff': band * (1 - strap), 'pad': pad}


def displaced(o, levels, with_fine):
    out = o.copy()
    out.data = o.data.copy()
    scene.collection.objects.link(out)
    out = modified(out, 'SUBSURF', levels=levels, render_levels=levels)
    v, n, w = arrays(out)
    low, fine, masks = details(v, n, w)
    move(out, v + n * (low + (fine if with_fine else 0))[:, None])
    return out, masks


def attributes(o, masks):
    for name, values in masks.items():
        o.data.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(values, np.float32))


glove, _ = displaced(hand, 1, False)
glove.name = 'glove'
detailed, masks = displaced(hand, 3 if SIZE > 600 or LOOK else 2, True)
detailed.name = 'glove_detailed'
attributes(detailed, masks)
D.remove(hand)
glove = modified(glove, 'DECIMATE', ratio=0.55)
glove.name = 'glove'
say('glove', len(glove.data.polygons), len(detailed.data.polygons))

# --- Sleeve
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
stitch = np.maximum.reduce([groove(along - a, 0.6) for a in (HEM + 17, HEM + 20.5)])
turn = np.arctan2(v[:, 1], v[:, 0])
line = groove((turn + 1.9) * 38, 0.7)
move(sleeve_detailed, v + n * (-0.55 * np.maximum(stitch, line) + 0.7 * ease(HEM + 18, HEM + 16.5, along) * ease(HEM - 2, HEM + 1, along))[:, None])
attributes(sleeve_detailed, {'stitch': np.maximum(stitch, line)})
say('sleeve', len(cloth.data.polygons), len(sleeve_detailed.data.polygons))


# --- Materials
def attr(n, name):
    return n.node('ShaderNodeAttribute', 'Fac', settings={'attribute_name': name})


def weave(n, period, vector=None):
    """Threads crossing each other, 0 to 1, from the position on the surface: three flat patterns mixed by where it looks."""
    x, y, z = (n.node('ShaderNodeSeparateXYZ', i, Vector=n.at) for i in range(3))
    k = 6.2832 / period
    s = lambda v: n.math('SINE', n.math('MULTIPLY', v, k))
    normal = n.node('ShaderNodeNewGeometry', 'Normal')
    nx, ny, nz = (n.math('POWER', n.math('ABSOLUTE', n.node('ShaderNodeSeparateXYZ', i, Vector=normal)), 4.0) for i in range(3))
    total = n.math('ADD', n.math('ADD', nx, ny), nz)
    mix = 0.0
    for a, b, share in ((y, z, nx), (x, z, ny), (x, y, nz)):
        mix = n.math('ADD', mix, n.math('MULTIPLY', n.math('MULTIPLY', s(a), s(b)), n.math('DIVIDE', share, total)))
    return n.math('ADD', n.math('MULTIPLY', mix, 0.5), 0.5)


# Colours of the kit in one place. Dark, because the hands are right under the lamps
KNIT, PALM, RUBBER, STRAP = (0.050, 0.042, 0.029), (0.025, 0.022, 0.018), (0.015, 0.015, 0.016), (0.034, 0.029, 0.021)
JACKET, JACKET_WORN = (0.016, 0.018, 0.0135), (0.031, 0.033, 0.026)


def glove_cloth(n, p):
    rubber, palm, seam, strap, cuff, pad = (attr(n, a) for a in ('rubber', 'palm', 'seam', 'strap', 'cuff', 'pad'))
    knit = weave(n, 1.15)
    suede = n.noise(3.2, 4)
    dirt = n.ramp(n.noise(0.06, 5), 0.42, 0.72)
    colour = n.colour(p['colour'], tuple(c * 0.62 for c in KNIT), n.math('MULTIPLY', n.math('SUBTRACT', 1.0, knit), 0.55))
    leather = n.colour(PALM, tuple(c * 1.5 for c in PALM), suede)
    colour = n.colour(colour, leather, palm)
    colour = n.colour(colour, STRAP, n.math('MAXIMUM', strap, cuff))
    colour = n.colour(colour, RUBBER, rubber)
    colour = n.colour(colour, tuple(c * 0.45 for c in KNIT), n.math('MULTIPLY', seam, 0.75))
    # Dust gathers on the cloth, raised rubber is rubbed
    colour = n.colour(colour, (0.077, 0.066, 0.050), n.math('MULTIPLY', dirt, 0.16))
    colour = n.colour(colour, (0.044, 0.043, 0.041), n.math('MULTIPLY', n.math('MULTIPLY', rubber, p['rub']), 0.8))
    p['colour'] = colour
    rough = n.node('ShaderNodeMix', _0=palm, _2=0.90, _3=n.math('ADD', 0.62, n.math('MULTIPLY', suede, 0.22)))
    rough = n.node('ShaderNodeMix', _0=rubber, _2=rough, _3=n.math('ADD', 0.46, n.math('MULTIPLY', dirt, 0.2)))
    p['rough'] = rough
    cloth_height = n.math('MULTIPLY', knit, n.math('MULTIPLY', n.math('SUBTRACT', 1.0, palm), n.math('SUBTRACT', 1.0, rubber)))
    grain = n.math('MULTIPLY', suede, n.math('MULTIPLY', palm, 0.55))
    dots = n.math('MULTIPLY', n.ramp(weave(n, 3.4), 0.80, 0.92), n.math('MULTIPLY', pad, -0.9))
    bead = n.math('MULTIPLY', n.noise(2.6, 2), n.math('MULTIPLY', rubber, 0.22))
    p['normal'] = n.bump(n.math('ADD', n.math('ADD', cloth_height, grain), n.math('ADD', dots, bead)), 0.17, p['normal'])


def ripstop(n, p):
    stitch = attr(n, 'stitch')
    fine = weave(n, 0.9)
    x, y, z = (n.node('ShaderNodeSeparateXYZ', i, Vector=n.at) for i in range(3))
    along = attr(n, 'along')
    turn = n.math('MULTIPLY', n.math('ARCTAN2', y, x), 42.0)
    far = [n.math('ABSOLUTE', n.math('SUBTRACT', n.math('FRACT', n.math('DIVIDE', v, 6.0)), 0.5)) for v in (along, turn)]
    grid = n.ramp(n.math('MAXIMUM', *far), 0.452, 0.482)
    p['colour'] = n.colour(p['colour'], tuple(c * 0.7 for c in JACKET), n.math('MULTIPLY', n.math('SUBTRACT', 1.0, fine), 0.5))
    p['colour'] = n.colour(p['colour'], tuple(c * 1.25 for c in JACKET), n.math('MULTIPLY', grid, 0.5))
    p['colour'] = n.colour(p['colour'], tuple(c * 0.45 for c in JACKET), n.math('MULTIPLY', stitch, 0.7))
    p['normal'] = n.bump(n.math('ADD', n.math('MULTIPLY', fine, 0.7), grid), 0.16, p['normal'])


glove_material = make('glove', KNIT, KNIT, rough=0.9, wear=0.8, edge=0, smudge=0.02, extra=glove_cloth)
sleeve_material = make('jacket', JACKET, JACKET_WORN, rough=0.86, wear=0.5, edge=0, smudge=0.04, worn_rough=0.9, extra=ripstop)
detailed.data.materials.append(glove_material)
sleeve_detailed.data.materials.append(sleeve_material)
if not LOOK:
    glove.data.materials.append(glove_material)
    cloth.data.materials.append(sleeve_material)
    surface.SAMPLES.update(packed=10, normal=4, colour=4)
    for o, high in ((glove, detailed), (cloth, sleeve_detailed)):
        unwrap([o], 6 / SIZE)
        surface.CAGE = (1.3, 2.6) if o is cloth else (0.7, 1.6)
        images = bake(o.name, [o], SIZE, {o.name: high})
        done = final(o.name, images)
        o.data.materials.clear()
        o.data.materials.append(done)
        say('baked', o.name)
    for o in (detailed, sleeve_detailed):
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
    for o in (glove, cloth):
        o.data.transform(Matrix.Scale(0.001, 4))
        o.parent = skeleton
        o.modifiers.new('arm', 'ARMATURE').object = skeleton
    # Already in the axes of the game, so the exporter must not turn it
    save('arm', export_yup=False, export_image_format='WEBP', export_image_quality=90, export_animations=False, export_tangents=False, export_attributes=False)
    say('saved')
