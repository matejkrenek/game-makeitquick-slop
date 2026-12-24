"""Makes the man who is seen from the outside, models/fighter.gltf.json with textures: a long sleeve shirt, army trousers with a belt, army boots, a ski mask and a cap on a standard skeleton. No armour.
python tools/blender/fighter.py <folder data of makehuman-data 1.1.1 from Ubuntu> <targets.npz of the package makehuman 1.3.2 from PyPI> [texture size]     `512` a quick draft
`look` instead of the size only takes pictures to /tmp, `look boots cap` only of some pieces: shirt, trousers, boots, mask, cap, face
The body is the base mesh of MakeHuman (CC0, see hand_base.py), the same as in dummy.py, only stronger, so the parts of the dummy lie inside of him and bullets are tested against them.
Shirt and trousers are cloth larger than the body, laid on it by simulation, so the folds are real. Boots, mask, cap and belt are distance fields.

Every piece is a mesh of its own: shirt, trousers, boots, mask, cap, face, eyes. Hands are the gloves of the model `arm`, so every skin of them fits (3d/figure.js of the engine puts them together).
The skeleton has the names and the tree of HumanIK and Mixamo: Hips > Spine > Spine1 > Spine2 > Neck > Head; Spine2 > RightShoulder > RightArm > RightForeArm > RightForeArmRoll > RightHand;
Hips > RightUpLeg > RightLeg > RightFoot > RightToeBase, and the same with Left. +Y of a bone runs to its end. Bones of the arms have the axes of those in `arm`. Millimetres here, metres in the file.
The face has eight bones more, children of Head, moved by 3d/eyes.js of the engine: RightEye, RightEyelidUpper, RightEyelidLower (all three turn around the middle of the eyeball), RightBrow, and the same with Left. An eye is shut when the bones of its lids have turned by LID degrees to each other.
Materials: `cloth` for the shirt, trousers and belt, `gear` for boots and cap, `face` for the skin and eyes, `mask`. All but the eyes are light and grey, the game gives them their colours. `models/fighter-spots.webp` is camouflage for the shirt and trousers, with the places of `cloth`.
"""
import json
import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Matrix, Vector
from scipy import ndimage
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

import surface
from save import save
from sdf import blend
from shirt import shirt_material
from surface import attr, bake, final, make, unwrap, weave

DATA, TARGETS = sys.argv[1:3]
SIZE = next((int(a) for a in sys.argv[3:] if a.isdigit()), 2048)
LOOK = 'look' in sys.argv
PIECES = ('shirt', 'trousers', 'boots', 'mask', 'cap', 'face')
WANTED = [a for a in sys.argv if a in PIECES] or list(PIECES)
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)
unit = lambda v: v / np.linalg.norm(v)
ease = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
within = lambda x, a, b, soft=6: ease(a - soft, a, x) * ease(b + soft, b, x)
groove = lambda d, wide=1.6, deep=1.5: deep * np.exp(-(d / wide) ** 2)
MM = 101.0                                   # the same size as the dummy, 1.77 m
FINE = 2.0 if SIZE > 600 else 3.0            # mm, of the fields

# --- The body, in the axes of the game: right, up, back
base = np.load(os.path.join(DATA, '3dobjs', 'base.npz'))
targets = np.load(TARGETS)
v = base['coord'].astype(float)
for name, share in (('caucasian-male-young', 1), ('universal-male-young-averagemuscle-averageweight', 0.5), ('universal-male-young-maxmuscle-averageweight', 0.5)):
    p = 'targets/macrodetails/' + name
    v[targets[p + '.index']] += targets[p + '.vector'].astype(float) * 1e-3 * share
rig = json.load(open(os.path.join(DATA, 'rigs', 'default.mhskel')))
BODY = 13380
v = (v - [0, v[:BODY, 1].min(), 0]) * np.array([-1.0, 1.0, -1.0]) * MM
at = lambda bone, end='head': v[rig['joints'][rig['bones'][bone][end]]].mean(0)
quads = np.array([q for q in base['fvert'] if q.max() < BODY])
body = v[:BODY]

# --- The skeleton: (name, parent, joint, way of the bone, its back)
middle = lambda p: p * [0, 1, 1]
S, E, W = at('upperarm01.R'), at('lowerarm01.R'), at('wrist.R')
HIP, KNEE, ANKLE, BALL = at('upperleg01.R'), at('lowerleg01.R'), at('foot.R'), at('toe1-1.R')
BALL = np.array([ANKLE[0] + 6, 26, BALL[2] + 8])
NECK, HEAD = middle(at('neck01') + at('neck02')) / 2, middle(at('head'))
UP, BACK = np.array([0, 1.0, 0]), np.array([0, 0, 1.0])
# The eyeball: the helper of MakeHuman, a rough ball
helper = np.unique([q for q, g in zip(base['fvert'], base['group']) if q.min() >= BODY and g == 129])
eye = v[helper].mean(0) * [1, 1, 1]
eye[0] = abs(eye[0])
ball_r = np.linalg.norm(v[helper] - v[helper].mean(0), axis=1).max()
BROW = eye + [2, 14, -20]


def turned(vector, axis, angle):
    return vector * math.cos(angle) + np.cross(axis, vector) * math.sin(angle) + axis * (axis @ vector) * (1 - math.cos(angle))


# The arm turns as in 3d/arms.js: the upper arm takes a half of the turn of the hand, the forearm three quarters, its lower half all
upper, fore = unit(E - S), unit(W - E)
inner = -(E - S - (E - S) @ unit(W - S) * unit(W - S))
across = lambda a, axis: unit(a - axis * (a @ axis))
knuckles = {i: at(f'finger{i}-1.R') for i in (2, 3, 4, 5)}
wrist_back = unit(W - (knuckles[3] + knuckles[4] * 0.4) / 1.4)
dorsal = np.cross(wrist_back, across(knuckles[5] - knuckles[2], wrist_back))
flat, over = across(inner, fore), across(dorsal, fore)
roll = math.atan2(np.cross(flat, over) @ fore, flat @ over)
if roll < -0.75 * math.pi:
    roll += 2 * math.pi
RIGHT = [('Shoulder', 'Spine2', at('clavicle.R'), unit(S - at('clavicle.R')), BACK), ('Arm', 'Shoulder', S, upper, turned(across(inner, upper), upper, roll * 0.5)),
         ('ForeArm', 'Arm', E, fore, turned(flat, fore, roll * 0.75)), ('ForeArmRoll', 'ForeArm', (E + W) / 2, fore, over), ('Hand', 'ForeArmRoll', W, -wrist_back, dorsal),
         ('UpLeg', 'Hips', HIP, unit(KNEE - HIP), BACK), ('Leg', 'UpLeg', KNEE, unit(ANKLE - KNEE), BACK), ('Foot', 'Leg', ANKLE, unit(BALL - ANKLE), UP), ('ToeBase', 'Foot', BALL, -BACK, UP),
         *((n, 'Head', eye, -BACK, UP) for n in ('Eye', 'EyelidUpper', 'EyelidLower')), ('Brow', 'Head', BROW, -BACK, UP)]
SKELETON = [('Hips', None, middle((HIP + KNEE * 0) * 1.0), UP, BACK), ('Spine', 'Hips', middle(at('spine04')) * [0, 1, 0.5], UP, BACK), ('Spine1', 'Spine', middle(at('spine03')), UP, BACK), ('Spine2', 'Spine1', middle(at('spine02') * 0.4 + at('spine01') * 0.6), UP, BACK),
            ('Neck', 'Spine2', NECK, UP, BACK), ('Head', 'Neck', HEAD, UP, BACK)]
CENTRE = {n for n, *_ in SKELETON}
for side, mirror in (('Right', np.array([1, 1, 1])), ('Left', np.array([-1, 1, 1]))):
    SKELETON += [(side + n, p if p in CENTRE else side + p, joint * mirror, way * mirror, back * mirror) for n, p, joint, way, back in RIGHT]
BONES = [b[0] for b in SKELETON]

# --- Which bone moves what, from the weights of MakeHuman
def bone_of(name):
    kind, side = name.split('.')[0], {'R': 'Right', 'L': 'Left'}.get(name[-1]) if name[-2:-1] == '.' else ''
    whole = kind.rstrip('0123456789').split('-')[0].rstrip('0123456789')
    if name in ('root', 'spine05') or whole == 'pelvis':
        return {'Hips': 1}
    if whole == 'spine':
        return {{'spine04': 'Spine', 'spine03': 'Spine1'}.get(kind, 'Spine2'): 1}
    if whole == 'breast':
        return {'Spine2': 1}
    if whole == 'neck':
        return {'Neck': 1} if kind != 'neck03' else {'Neck': 0.5, 'Head': 0.5}
    if whole == 'shoulder':
        return {side + 'Shoulder': 0.6, side + 'Arm': 0.4}
    if kind == 'lowerarm02':
        return {side + 'ForeArmRoll': 1}
    part = {'clavicle': 'Shoulder', 'upperarm': 'Arm', 'lowerarm': 'ForeArm', 'wrist': 'Hand', 'metacarpal': 'Hand', 'finger': 'Hand', 'upperleg': 'UpLeg', 'lowerleg': 'Leg', 'foot': 'Foot', 'toe': 'ToeBase'}.get(whole)
    return {side + part: 1} if part else {'Head': 1}


weight = np.zeros((BODY, len(BONES)))
for name, list_ in json.load(open(os.path.join(DATA, 'rigs', 'default_weights.mhw')))['weights'].items():
    for i, w in list_:
        if i < BODY:
            for b, share in bone_of(name).items():
                weight[i, BONES.index(b)] += w * share
weight /= weight.sum(1, keepdims=True)

# --- Blender
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def add(name, points, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(np.asarray(points, float).tolist(), [], [list(map(int, f)) for f in faces])
    mesh.shade_smooth()
    o = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(o)
    return o


def modified(o, kind, **settings):
    m = o.modifiers.new('m', kind)
    for k, x in settings.items():
        setattr(m, k, x)
    return evaluated(o)


def evaluated(o):
    mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear()
    o.data = mesh
    return o


def arrays(o):
    p, n = np.empty(len(o.data.vertices) * 3), np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get('co', p); o.data.vertex_normals.foreach_get('vector', n)
    return p.reshape(-1, 3), n.reshape(-1, 3)


def move(o, points):
    o.data.vertices.foreach_set('co', np.asarray(points, float).ravel())
    o.data.update()


def attributes(o, masks):
    for name, values in masks.items():
        o.data.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(values, np.float32))


def polygons(o):
    return np.array([p.vertices[:] for p in o.data.polygons])


def cut(keep, faces=quads):
    """Faces whose points are all kept, numbered anew, and the numbers of their points."""
    faces = faces[keep[faces].all(1)]
    used = np.unique(faces)
    new = np.full(len(keep), -1); new[used] = np.arange(len(used))
    return new[faces], used


def edge_of(faces):
    """Edges with one face only, in the direction of that face."""
    pairs = np.concatenate([faces[:, [i, (i + 1) % faces.shape[1]]] for i in range(faces.shape[1])])
    _, back, count = np.unique(np.sort(pairs, 1), axis=0, return_inverse=True, return_counts=True)
    return pairs[count[back.ravel()] == 1]


def smoothed(values, faces, rounds, hold=None):
    k = faces.shape[1]
    a = np.unique(np.sort(np.concatenate([faces[:, [i, (i + 1) % k]] for i in range(k)]), 1), axis=0)
    count = np.maximum(np.bincount(a.ravel(), minlength=len(values)), 1)[:, None]
    for _ in range(rounds):
        total = np.zeros_like(values)
        np.add.at(total, a[:, 0], values[a[:, 1]]); np.add.at(total, a[:, 1], values[a[:, 0]])
        values = values + (total / count - values) * (0.5 if hold is None else 0.5 * (1 - hold[:, None]))
    return values


# --- The body as a distance field
STEP = 3.0
low = body.min(0) - 60
shape = np.ceil((body.max(0) + 60 - low) / STEP).astype(int)
wall = np.zeros(shape, bool)
corners = body[quads]
steps = (np.maximum(np.linalg.norm(corners[:, 0] - corners[:, 2], axis=1), np.linalg.norm(corners[:, 1] - corners[:, 3], axis=1)) / STEP * 1.6).astype(int) + 2
for n in np.unique(steps):                   # large faces need more points than small ones
    a, b, c, d = corners[steps == n].transpose(1, 0, 2)
    for i in np.linspace(0, 1, n):
        for j in np.linspace(0, 1, n):
            wall[tuple((((a * (1 - i) + b * i) * (1 - j) + (d * (1 - i) + c * i) * j - low) / STEP).astype(int).T)] = True
outside = ndimage.label(~ndimage.binary_dilation(wall))[0]
inside = ndimage.binary_erosion(outside != outside[0, 0, 0])
field = (ndimage.distance_transform_edt(~inside) - ndimage.distance_transform_edt(inside)).astype(np.float32) * STEP
melted = {}


def distance(p, melt):
    """mm from the skin, whose hollows are filled the more the larger `melt` is"""
    if melt not in melted:
        melted[melt] = ndimage.gaussian_filter(field, melt / STEP)
    return ndimage.map_coordinates(melted[melt], np.moveaxis((np.asarray(p) - low) / STEP - 0.5, -1, 0), order=1, mode='nearest')


def outwards(p, melt):
    slope = np.stack([distance(p + np.eye(3)[i] * 4, melt) - distance(p - np.eye(3)[i] * 4, melt) for i in range(3)], 1)
    return slope / (np.linalg.norm(slope, axis=1, keepdims=True) + 1e-6)


class Field:
    def __init__(self, x, y, z, melt=5, fine=FINE):
        self.low, self.fine = np.array([x[0], y[0], z[0]], float), fine
        self.x, self.y, self.z = np.meshgrid(*[np.arange(a, b + fine, fine) for a, b in (x, y, z)], indexing='ij')
        self.body = self.skin(melt)

    def skin(self, melt):
        return distance(np.stack([self.x, self.y, self.z], -1), melt)

    def stick(self, a, b, r):
        a, b = np.array(a, float), np.array(b, float)
        w = b - a
        k = np.clip(((self.x - a[0]) * w[0] + (self.y - a[1]) * w[1] + (self.z - a[2]) * w[2]) / (w @ w), 0, 1)
        return np.sqrt((self.x - a[0] - k * w[0]) ** 2 + (self.y - a[1] - k * w[1]) ** 2 + (self.z - a[2] - k * w[2]) ** 2) - r

    def mesh(self, name, d):
        points, faces, _, _ = marching_cubes(np.pad(d, 1, constant_values=50).astype(np.float32), 0.0, spacing=(self.fine,) * 3)
        return add(name, points + self.low - self.fine, faces)


def both(*fields, k=5.0):
    out = fields[0]
    for f in fields[1:]:
        out = -blend(-out, -f, k)
    return out


def either(*fields, k=5.0):
    out = fields[0]
    for f in fields[1:]:
        out = blend(out, f, k)
    return out


simple, detailed = {}, {}                    # what the game gets, and what is drawn on it


def finished(name, o, count, **masks):
    """A piece made of a field: the detailed shape and a simple one from it."""
    p, n = arrays(o)
    attributes(o, {k: f(p, n) for k, f in masks.items()})
    o.name = name + '_detailed'
    s = o.copy(); s.data = o.data.copy(); scene.collection.objects.link(s)
    s = modified(s, 'DECIMATE', ratio=min(1, count / len(s.data.polygons)), use_collapse_triangulate=True)
    s.name = name
    simple[name], detailed[name] = s, o
    say(name, len(s.data.polygons), 'of', len(o.data.polygons))


# --- Clothes: a part of the body a little away from it, whose cloth grows and falls into folds
SCALE = 0.01                                 # the simulation is steadier with larger things
solid = add('solid', body + outwards(body, 6) * (3 - distance(body, 6))[:, None] * 0.6, quads)
solid = modified(solid, 'SUBSURF', levels=1, render_levels=1)
move(solid, arrays(solid)[0] * SCALE)
solid.modifiers.new('c', 'COLLISION')
solid.collision.thickness_outer, solid.collision.cloth_friction = 0.02, 12


def cloth(name, count, keep, away, melt, grow, pinned, straight, details, frames=46, stiff=1.2, gravity=1.0, rim=3.0, after=None):
    """away = mm from the skin and pinned = 0 to 1, both functions of points, straight(p) = points of an edge moved to where it should be, grow = how much longer the cloth is than what it covers, count = triangles for the game,
    details(p, n) = height of seams and the like, and masks for the material"""
    faces, used = cut(keep)
    points = body[used]
    pairs = edge_of(faces)
    edge = np.zeros(len(used)); edge[np.unique(pairs)] = 1
    for _ in range(6):                       # an even distance from the filled body, points spread evenly
        points = smoothed(points, faces, 3, edge)
        points = points + outwards(points, melt) * (away(points) - distance(points, melt))[:, None]
        on = edge > 0
        for _ in range(8):                   # the net ends in teeth, the cloth does not
            points[on] = straight(points[on])
            beside = np.zeros_like(points)
            np.add.at(beside, pairs[:, 0], points[pairs[:, 1]]); np.add.at(beside, pairs[:, 1], points[pairs[:, 0]])
            points[on] = (points[on] + beside[on] / 2) / 2
        points[on] = straight(points[on])
    o = add(name, points, faces)
    o = modified(o, 'SUBSURF', levels=1, render_levels=1)
    coarse = polygons(o)
    p, _ = arrays(o)
    noise = np.random.default_rng(5).normal(size=p.shape)
    move(o, (p + noise * 0.4) * SCALE)
    g = o.vertex_groups.new(name='pin')
    for i, x in enumerate(pinned(p)):
        if x > 0.01:
            g.add([i], float(x), 'REPLACE')
    m = o.modifiers.new('cloth', 'CLOTH')
    s = m.settings
    s.vertex_group_mass, s.quality, s.mass = 'pin', 7, 0.3
    s.shrink_min = -grow
    s.tension_stiffness = s.compression_stiffness = 22
    s.shear_stiffness, s.bending_stiffness = 6, stiff
    s.effector_weights.gravity = gravity
    scene.gravity = (0, -9.81, 0)
    m.collision_settings.use_self_collision = True
    m.collision_settings.self_distance_min = m.collision_settings.distance_min = 0.02
    m.point_cache.frame_end = scene.frame_end = frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
    o = evaluated(o)
    scene.frame_set(1)
    o.vertex_groups.clear()
    p = arrays(o)[0] / SCALE
    p = smoothed(p, coarse, 2)
    if after:
        p = after(p, coarse)
    bpy.data.objects.remove(o)
    say(name, 'fell', len(p))

    def hemmed(points, faces):
        """Edges turn inside, so that the cloth has a thickness."""
        o = add('hem', points, faces)
        _, n = arrays(o)
        bpy.data.objects.remove(o)
        pairs = edge_of(faces)
        ends = np.unique(pairs)
        middle_ = smoothed(points, faces, 4)
        into = unit_rows((middle_ - points)[ends] - n[ends] * ((middle_ - points)[ends] * n[ends]).sum(1)[:, None])
        rows, new = [points], np.full(len(points), -1)
        out = [faces]
        previous = np.arange(len(points))
        total = len(points)
        for deep, along in ((rim * 0.75, -0.5), (rim, 1.5), (rim, 16.0)):
            rows.append(points[ends] - n[ends] * deep + into * along)
            new = np.full(len(points), -1); new[ends] = np.arange(len(ends)) + total
            total += len(ends)
            out.append(np.stack([previous[pairs[:, 1]], previous[pairs[:, 0]], new[pairs[:, 0]], new[pairs[:, 1]]], 1))
            previous = new
        return np.concatenate(rows), np.concatenate(out)

    s = add(name, *hemmed(p, coarse))
    o = add(name + '_detailed', *hemmed(p, coarse))
    o = modified(o, 'SUBSURF', levels=3 if SIZE > 600 else 2, render_levels=3)
    p, n = arrays(o)
    height, masks = details(p, n)
    move(o, p + n * height[:, None])
    attributes(o, masks)
    # The simple shape gets what is large in the detailed one
    q, m_ = arrays(s)
    height, _ = details(q, m_)
    move(s, q + m_ * np.clip(height, 0, 4)[:, None])
    s = modified(s, 'TRIANGULATE')
    s = modified(s, 'DECIMATE', ratio=min(1, count / len(s.data.polygons)), use_collapse_triangulate=True)
    s.name = name
    simple[name], detailed[name] = s, o
    say(name, len(s.data.polygons), 'of', len(o.data.polygons) * 2)


unit_rows = lambda a: a / (np.linalg.norm(a, axis=1, keepdims=True) + 1e-9)
sided = lambda p: np.abs(p) if p.ndim == 1 else p * [1, 1, 1]
half = lambda p: np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1)     # both sides on the right one

# --- Places on him
LOWER, UPPER = np.linalg.norm(W - E), np.linalg.norm(E - S)
CUFF = UPPER + LOWER - 16                    # mm from the shoulder down the arm, where the sleeve ends, over the glove
BELT, HEM = 1000, 186                        # the middle of the belt, the end of the trousers in the boots
arm_bones = [BONES.index(s + b) for s in ('Right', 'Left') for b in ('Arm', 'ForeArm', 'ForeArmRoll', 'Hand')]
on_arm = weight[:, arm_bones].sum(1)


def sleeve(p):
    """Points of either arm: mm down the arm from the shoulder, mm around it from the thumb side"""
    p = half(p)
    low_ = (p - E) @ unit(upper + fore) > 0
    down = np.where(low_, UPPER + (p - E) @ fore, (p - S) @ upper)
    around = np.where(low_, np.arctan2((p - E) @ np.cross(over, fore), (p - E) @ over), np.arctan2((p - S) @ np.cross(inner_up, upper), (p - S) @ inner_up))
    return down, around


inner_up = across(inner, upper)
collar = lambda p: p[:, 1] - 0.55 * (p[:, 2] - NECK[2])        # the neckline is lower in front
LINE = 1511
WAY = np.array([0, 1, -0.55]) / math.hypot(1, 0.55)
arm_of = lambda p: ease(195, 235, np.abs(p[:, 0])) * ease(-20, 30, sleeve(p)[0])


def shirt():
    ring = []                                # points of the neckline
    down, _ = sleeve(body)
    armed = on_arm > 0.5
    keep = (body[:, 1] > BELT - 34) & (collar(body) < LINE + 6) & np.where(armed, down < CUFF + 8, True) & (weight[:, [BONES.index('Head')]].sum(1) < 0.5)
    keep &= ~((np.abs(body[:, 0]) > 230) & (down > CUFF + 8))

    def straight(p):
        p = p.copy()
        down, _ = sleeve(p)
        ends, waist = (down > CUFF - 60) & (np.abs(p[:, 0]) > 300), p[:, 1] < BELT + 30
        waist &= ~ends
        p[ends] += (CUFF - down[ends])[:, None] * fore * np.stack([np.sign(p[ends, 0]), np.ones(ends.sum()), np.ones(ends.sum())], 1)
        p[waist, 1] = BELT - 30
        neck = ~ends & ~waist
        p[neck] += np.outer((LINE - collar(p[neck])) / math.hypot(1, 0.55), WAY)
        ring[:] = [p[neck]]
        return p

    def away(p):
        down, _ = sleeve(p)
        a = arm_of(p)
        trunk = 9 + 4 * ease(1250, 1060, p[:, 1]) - 11 * ease(BELT + 34, BELT + 8, p[:, 1]) - 3 * ease(LINE - 50, LINE - 14, collar(p))
        return trunk * (1 - a) + a * (11 - 5.5 * ease(CUFF - 75, CUFF - 40, down))

    def pinned(p):
        down, _ = sleeve(p)
        return np.maximum.reduce([ease(LINE - 26, LINE - 16, collar(p)), ease(BELT + 24, BELT + 10, p[:, 1]), 0.9 * ease(CUFF - 52, CUFF - 40, down) * (np.abs(p[:, 0]) > 300)])

    def details(p, n):
        down, around = sleeve(p)
        far = np.abs(p[:, 0]) > 260
        line = ring[0][np.argsort(np.arctan2(ring[0][:, 0], ring[0][:, 2] - NECK[2]))]
        line = np.concatenate([line + (np.roll(line, -1, 0) - line) * t for t in np.linspace(0, 1, 12, endpoint=False)])
        level = LINE - cKDTree(line).query(p)[0]
        band = ease(LINE - 23, LINE - 21.5, level)
        cuff = ease(CUFF - 47, CUFF - 45.5, down) * far
        turn = np.arctan2(p[:, 0], -(p[:, 2] - NECK[2] + 5))
        ribs = 0.45 * np.sin(turn * 118) * band + 0.45 * np.sin(around * 66) * cuff
        # The seam where the sleeve is sewn on, those of the shoulders, down the sides and under the sleeves
        hole = np.where(p[:, 1] > S[1] - 150, np.abs(p[:, 0]) - 178 + 0.10 * (p[:, 1] - S[1]), 50)
        top = np.where((level < LINE - 24) & (np.abs(p[:, 0]) < 176) & (p[:, 1] > S[1] - 10), p[:, 2] + 6, 50)
        sides = np.where((p[:, 1] < S[1] - 100) & (np.abs(p[:, 0]) < 220) & (n[:, 0] ** 2 > 0.4), p[:, 2] + 2, 50)
        seams = [groove(x, 1.2, 1.3) for x in (hole, top, sides, np.where(p[:, 1] > 1400, level - LINE + 24, 50), np.where(far, down - CUFF + 48, 50))]
        stitches = [groove(x, 0.8, 0.5) for x in (hole - 6, np.where(np.abs(top) < 40, top - 6, 50), np.where(p[:, 1] > 1400, level - LINE + 29, 50), np.where(far, down - CUFF + 53, 50))]
        seam = np.maximum.reduce(seams + stitches)
        return 1.3 * band + 1.0 * cuff + ribs - seam, {'seam': np.clip(seam, 0, 1), 'ribs': np.maximum(band, cuff)}
    # The net of the body is very fine in two places on the chest, where it would crumple
    chest = quads[(body[quads][:, :, 2] < -60).all(1) & (np.abs(body[quads][:, :, 1] - 1290) < 110).all(1)]
    tiny = body[chest[np.argmin(np.linalg.norm(body[chest[:, 0]] - body[chest[:, 2]], axis=1))][0]]
    say('chest', tiny.round())
    calm = lambda p: ease(48, 26, np.hypot(np.abs(p[:, 0]) - abs(tiny[0]), p[:, 1] - tiny[1])) * (p[:, 2] < 0)
    # Under the arm it would be crushed into a fold that goes through itself
    parts = body[(on_arm > 0.3) & (on_arm < 0.7) & (body[:, 0] > 0)]
    pit = parts[np.argmin(parts[:, 1])]
    say('under the arm', pit.round())
    loose = lambda p: ease(85, 40, np.linalg.norm(half(p) - pit, axis=1))
    cloth('shirt', 13000, keep, away, 12, 0.10, pinned, straight, details, stiff=0.7, rim=2.4, after=lambda p, f: smoothed(p, f, 60, 1 - np.maximum(calm(p), loose(p))))


SHAFT = np.array([ANKLE[0] - 1, 0, ANKLE[2] + 8])                # the middle of the boot, seen from above
leg_x = lambda y: np.interp(y, [ANKLE[1], KNEE[1], HIP[1]], [ANKLE[0], KNEE[0], HIP[0] + 12])
leg_z = lambda y: np.interp(y, [ANKLE[1], KNEE[1], HIP[1]], [ANKLE[2] + 8, KNEE[2] + 4, HIP[2]])
CROTCH = 852


def trousers():
    keep = (body[:, 1] < BELT + 26) & (body[:, 1] > HEM - 14) & (on_arm < 0.2) & (np.abs(body[:, 0]) < 300)

    def straight(p):
        p = p.copy()
        low_ = p[:, 1] < 600
        p[~low_, 1] = BELT + 21
        r = p[low_] * [1, 0, 1] - SHAFT * np.stack([np.sign(p[low_, 0]), np.ones(low_.sum()), np.ones(low_.sum())], 1)
        long_ = np.linalg.norm(r / [51, 1, 60], axis=1, keepdims=True)
        p[low_] += r / long_ - r                                 # lies around the shaft of the boot
        p[low_, 1] = HEM
        return p

    def away(p):
        y = p[:, 1]
        return 7 + 11 * ease(930, 780, y) - 3 * ease(640, 540, y) + 3 * ease(330, 250, y) - 10 * ease(236, 198, y)

    def details(p, n):
        q = half(p)
        x, y, z = q.T
        out, front = n[:, 0] * np.sign(p[:, 0]), -n[:, 2]
        lz = z - leg_z(y)
        leg = y < CROTCH + 20
        side = np.where((out > 0.3), lz, 50)
        inside_ = np.where(leg & (out < -0.3), lz, 50)
        seat = np.where(y > CROTCH - 30, x, 50)
        # Pockets on the thighs with a flap and a button
        box = np.maximum(np.abs(y - 662) - 92, np.abs(lz) - 70) + 0
        round_ = np.hypot(np.maximum(np.abs(y - 662) - 82, 0), np.maximum(np.abs(lz) - 60, 0)) - 10
        box = np.where((out > 0.05), np.where(np.maximum(np.abs(y - 662) - 82, np.abs(lz) - 60) > 0, round_, box), 50)
        pocket = ease(1.5, -2.5, box)
        flap = pocket * ease(717, 719, y + 0.10 * np.abs(lz))
        folds = pocket * (groove(np.abs(lz) - 22, 2.0, 1.6)) * (1 - flap)
        # Pockets behind, slanted ones in front, the fly
        behind = np.where((front < -0.2), np.maximum(np.abs(y - 905) - 62, np.abs(x - 84) - 52), 50)
        back_pocket = ease(1.2, -2.0, behind)
        back_flap = back_pocket * ease(927, 929, y + 0.12 * np.abs(x - 84))
        slanted = np.where((front > -0.2) & (y > 840) & (y < BELT - 22), (x - 158 + 0.0) * 0.94 + (y - 900) * 0.34 - 0.25 * np.maximum(-z, 0) + 18, 50)
        fly = np.where((front > 0.2) & (y > 850) & (p[:, 0] < 60), np.hypot(np.maximum(p[:, 0] + 0, 0) * 1.0, np.maximum(880 - y, 0)) - 30, 50)
        # A second layer on the knees
        knee = np.where(front > -0.15, np.abs(y - KNEE[1] + 8) - 118, 50)
        patch = ease(0.8, -0.8, knee) * ease(-0.15, 0.05, front)
        seams = [groove(d, 1.3, 1.5) for d in (side, inside_, seat, slanted, fly)] + [groove(d, 1.2, 1.0) for d in (box - 1, behind - 1, knee - 1)]
        stitches = [groove(d, 0.8, 0.55) for d in (side - 6, side + 6, seat - 5, slanted - 7, fly + 5, np.where(np.abs(box) < 12, box + 6, 50), np.where(np.abs(behind) < 12, behind + 6, 50), np.where(np.abs(knee) < 12, knee + 6, 50), y - HEM - 13)]
        seam = np.maximum.reduce(seams + stitches)
        waist = ease(BELT - 27, BELT - 25, y)
        up = 5.0 * pocket + 2.0 * flap - folds + 1.4 * back_pocket + 1.6 * back_flap + 0.9 * patch + 1.0 * waist
        for d in (np.hypot(y - 703, lz), np.hypot(y - 913, x - 84)):
            button = np.where((np.abs(out) > 0.05), d, 50)
            up = up + ease(8, 7, button) * 1.8 - groove(button - 4.5, 0.9, 0.7)
        return up - seam, {'seam': np.clip(seam, 0, 1), 'button': ease(8.2, 7.4, np.where(out > 0.05, np.hypot(y - 703, lz), 50)) + ease(8.2, 7.4, np.where(front < 0, np.hypot(y - 913, x - 84), 50))}

    def held(p, faces):
        """The belt holds the waist down, and the shirt is under it."""
        d = distance(p, 14)
        hold_ = ease(BELT - 40, BELT - 20, p[:, 1])
        return p + outwards(p, 14) * ((np.clip(d, 7, 8.5) - d) * hold_)[:, None]
    cloth('trousers', 9500, keep, away, 14, 0.10, lambda p: np.maximum(ease(BELT - 34, BELT - 20, p[:, 1]), ease(HEM + 16, HEM + 6, p[:, 1])), straight, details, stiff=2.0, after=held)

    # The belt, webbing with a flat buckle, and loops of the trousers around it
    q = Field((-215, 215), (BELT - 40, BELT + 40), (-190, 190), 14, 1.6 if SIZE > 600 else 3)
    skin = q.body - 10.5
    high = q.y - BELT
    belt = both(np.abs(skin - 2) - 2.4, np.abs(high) - 20, k=2) + groove(np.abs(high) - 16, 1.2, 0.6)
    buckle = both(np.abs(skin - 5) - 4.6, np.abs(q.x) - 27, np.abs(high) - 23, q.z + 20, k=5) + groove(np.maximum(np.abs(q.x) - 18, np.abs(high) - 14), 1.3, 1.2)
    turn = np.arctan2(q.x, -q.z)
    loops = np.minimum.reduce([both(np.abs(skin - 5.2) - 2.0, np.abs((np.abs(turn) - a) * 150) - 7, np.abs(high) - 27, k=2) for a in (0.62, 1.55, 2.45, math.pi)])
    finished('belt', q.mesh('belt', np.minimum.reduce([belt, buckle, loops])), 2600, metal=lambda p, n: (np.abs(p[:, 0]) < 28) * (p[:, 2] < 0) * (np.abs(p[:, 1] - BELT) < 24),
             cotton=lambda p, n: ease(13.4, 14.4, distance(p, 14)) * (np.abs(p[:, 0]) > 29))


def boots():
    """Only the right one, the left is its mirror."""
    foot = body[(body[:, 0] > 0) & (body[:, 1] < 70)]
    toe, heel = foot[:, 2].min() - 15, foot[:, 2].max() + 13
    q = Field((110, 300), (-22, 262), (toe - 14, heel + 22), 9, 1.6 if SIZE > 600 else 2.6)
    k = (q.z - toe) / (heel - toe)                               # 0 at the toe, 1 at the heel
    curve = lambda *ys: np.interp(k, [0, 0.06, 0.15, 0.30, 0.45, 0.62, 0.80, 0.93, 1.0], ys)
    outer = curve(214, 234, 248, 256, 253, 243, 238, 235, 226)   # sides of the foot, seen from above
    inner_ = curve(188, 170, 160, 157, 163, 171, 170, 173, 184)
    middle_, wide = (outer + inner_) / 2, (outer - inner_) / 2
    top = curve(38, 52, 60, 74, 100, 132, 150, 150, 140)
    ends = np.maximum(toe - q.z, q.z - heel)
    side = np.abs(q.x - middle_) / wide
    height = np.maximum(q.y, 0) / top
    body_ = ((side ** 2.5 + height ** 2.5) ** 0.4 - 1) * np.minimum(wide, top) * 0.8
    body_ = both(body_, ends, k=16)
    # The shaft leans a little and is wider above
    sz = np.interp(q.y, [60, 110, 160, 215, 262], [ANKLE[2] + 6, ANKLE[2] + 4, ANKLE[2] + 6, ANKLE[2] + 8, ANKLE[2] + 8])
    rz = np.interp(q.y, [40, 90, 130, 170, 215, 262], [64, 57, 51, 51, 54, 55])
    rx = np.interp(q.y, [40, 90, 130, 170, 215, 262], [34, 37, 39, 42, 46, 47])
    cx = np.interp(q.y, [40, 120, 262], [204, 200, 199])
    shaft = (np.sqrt(((q.x - cx) / rx) ** 2 + ((q.z - sz) / rz) ** 2) - 1) * 42
    opening = 226 + 0.10 * (q.z - sz)
    whole = either(both(body_, 4 - q.y, k=2), both(shaft, 40 - q.y, k=2), k=26)
    upper_ = both(whole, q.y - opening, k=4)
    # Panels of leather: a cap of the toe, a counter of the heel, a collar, the facing of the laces
    front = q.z - np.interp(q.y, [30, 70, 110, 150, 230], [toe + 74, toe + 104, ANKLE[2] - 26, ANKLE[2] - 34, ANKLE[2] - 34])
    lines = [q.z - toe - 62 + 0.0016 * (q.x - 208) ** 2 * 6, np.where(q.y < 140, q.z - heel + 58 + 0.35 * (q.y - 40), 50), np.where(front > -200, q.y - opening + 24 - 0.04 * np.abs(q.z - sz), 50)]
    width = np.interp(q.y, [50, 90, 230], [15, 19, 22])
    gap = np.abs(q.x - np.interp(q.y, [50, 90, 230], [210, 204, 199])) - width
    facing = np.where((front < 12) & (q.y > 62) & (q.z > toe + 66), gap, 50)
    upper_ = upper_ + sum(groove(d, 1.3, 1.3) for d in lines + [np.where(np.abs(facing) < 40, facing - 13, 50)]) + sum(groove(d - 4, 0.8, 0.5) for d in lines)
    raised = ease(2, -1, lines[0]) + ease(-2, 1, lines[1]) * (np.abs(lines[1]) < 49)
    upper_ = upper_ - 1.1 * raised - 1.2 * ease(1, -1, np.where(np.abs(facing) < 60, np.abs(facing - 6.5) - 6.5, 50)) + 2.4 * ease(0.5, -2, facing) - 2.0 * within(q.y, 206, 219, 5)
    # The sole: a welt, an edge and a deep tread
    plan = np.maximum(np.abs(q.x - middle_) - wide, 0)
    seen = both((side ** 2 + np.maximum(np.abs(k - 0.5) * 2 - 0.62, 0) ** 2 * 6.6) ** 0.5 * 46 - 46 - 3, ends - 5, k=12)
    spring = 7 * ease(toe + 62, toe - 6, q.z)                    # the toe is a little up
    floor = -14 + spring
    waist = 7 * np.exp(-((q.z - (toe + 0.60 * (heel - toe))) / 17) ** 2)
    sole = both(seen, q.y - 15 - spring * 0.4, floor + waist - q.y, k=2.5) + groove(q.y - 8 - spring * 0.4, 1.1, 1.4) - 0.9 * within(q.y - spring * 0.4, 10, 15, 1)
    lug = np.abs(((q.z - 0.45 * np.abs(q.x - middle_)) / 19) % 1 - 0.5) * 19 - 2.4
    sole = both(sole, -np.maximum(np.minimum(lug, np.abs(q.x - middle_) - 1.6), q.y - floor - 5.5), k=1)
    # Laces go across through eyelets, the ends are tucked in
    laces, eyes = [], []
    rows = [(x, y) for y in np.linspace(76, 208, 8) for x in [np.interp(y, [50, 90, 230], [210, 204, 199])]]
    surface_ = lambda x, y: (lambda column, zs: zs[np.argmax(column < 0)] if (column < 0).any() else None)(upper_[int((x - q.low[0]) / q.fine), int((y - q.low[1]) / q.fine)], q.z[0, 0])
    points = []
    for x, y in rows:
        w = np.interp(y, [50, 90, 230], [15, 19, 22]) + 6
        points.append([np.array([x + s * w, y, surface_(x + s * w, y) - 1.0]) for s in (-1, 1)])
    for i, (a_, b_) in enumerate(points):
        for e_ in (a_, b_):
            eyes.append(np.sqrt((q.x - e_[0]) ** 2 + (q.y - e_[1]) ** 2 + (q.z - e_[2] - 1) ** 2) - 4.2)
        c_ = (a_ + b_) / 2; c_[2] = min(surface_(c_[0], c_[1]), c_[2]) - 1.5
        laces += [q.stick(a_, c_, 2.1), q.stick(c_, b_, 2.1)]
        if i + 1 < len(points):
            for s in (0, 1):
                m_ = (points[i][s] + points[i + 1][1 - s]) / 2; m_[2] = min(m_[2], surface_(m_[0], m_[1])) - 2.6
                laces += [q.stick(points[i][s], m_, 2.1), q.stick(m_, points[i + 1][1 - s], 2.1)]
    pull = both(np.abs(q.x - 199) - 8, np.abs(q.y - 230) - 13, np.abs(np.abs(q.z - sz - rz + 1) - 3) - 1.3, k=1.5)
    lace, eye = np.minimum.reduce(laces), np.minimum.reduce(eyes)
    boot = np.minimum.reduce([either(upper_, sole, k=1.5), lace, eye, pull])
    from scipy.interpolate import RegularGridInterpolator
    axes_ = (q.x[:, 0, 0], q.y[0, :, 0], q.z[0, 0])
    near = lambda f: (lambda p, n, g=RegularGridInterpolator(axes_, f.astype(np.float32), bounds_error=False, fill_value=50): g(p))
    finished('boot', q.mesh('boot', boot), 5000, rubber=lambda p, n: ease(0.8, 0.2, near(sole)(p, n)), lace=lambda p, n: np.maximum(ease(0.7, 0.2, near(np.minimum(lace, pull))(p, n)), ease(0.5, 0.8, n[:, 1]) * ease(212, 216, p[:, 1])), metal=lambda p, n: ease(0.7, 0.2, near(eye)(p, n)))


EYES = middle(at('eye.R') + at('eye.L')) / 2                     # all of the face is measured from them


def opening_of(x, rise):
    """mm outside of the hole for the eyes"""
    return (np.sqrt((np.abs(x) / 54) ** 2.6 + (np.abs(rise - 1.5 + 0.0016 * x ** 2) / 16.5) ** 2.6 + 1e-9) ** (2 / 2.6) - 1) * 16.5


def mask():
    q = Field((-125, 125), (1420, 1790), (-190, 130), 5)
    rise, front = q.y - EYES[1], -(q.z - EYES[2])
    snug = q.skin(9)
    skin = q.body + (snug - q.body) * 0.7 * np.maximum(ease(-15, -50, rise), ease(-25, -65, front))
    folds = 1.5 * np.sin(rise * 0.20 + 0.9 * np.sin(q.x * 0.035) + 0.6 * np.sin(q.z * 0.05)) * ease(-88, -140, rise)
    under = ease(LINE + 14, LINE - 6, q.y - 0.55 * (q.z - NECK[2]))        # in the shirt it lies on the skin
    hood = both(skin - 4.6 + 3.8 * under + folds * (1 - under), LINE - 22 + 0.55 * (q.z - NECK[2]) - q.y, k=3)
    hole = opening_of(q.x, rise)
    hem = within(hole, 1, 11, 1.2) * (front > -30)
    hood = hood - 1.5 * hem + groove(hole - 12.5, 1.0, 0.9) * (front > -30)
    seam = groove(q.x, 1.2, 1.0) * ((rise > 40) | (front < -60))
    hood = both(hood + seam, -np.maximum(hole, -front - 30), k=2.5)
    # Inside it is empty, so that one looks at the face through the hole
    hood = np.maximum(hood, -np.maximum(skin + 3.5 * under - 0.8, np.maximum(hole - 26, -front - 34)))
    finished('mask', q.mesh('mask', hood), 4000, hem=lambda p, n: within(opening_of(p[:, 0], p[:, 1] - EYES[1]), 1, 11, 1) * (p[:, 2] < EYES[2] + 30))


def cap():
    q = Field((-135, 135), (1640, 1800), (-255, 125), 9, 1.5 if SIZE > 600 else 2.5)
    crown_top = body[:, 1].max() + 17
    skull = body[body[:, 1] > EYES[1] + 45]
    zf, zb = skull[:, 2].min() - 11, skull[:, 2].max() + 10
    wide = np.abs(skull[:, 0]).max() + 10
    zc, long_ = (zf + zb) / 2, (zb - zf) / 2
    line = EYES[1] + 33 - 0.10 * (q.z - zf)                       # the lower edge, a little down behind
    tall = crown_top - EYES[1] - 33
    x, y, z = q.x / wide, np.maximum(q.y - EYES[1] - 33, 0) / tall, (q.z - zc) / long_
    flat_ = np.sqrt(x ** 2 + z ** 2)
    ball = ((flat_ ** 2.5 + y ** 2.5 + 1e-9) ** 0.4 - 1) * 70
    ball = np.minimum(ball, q.body - 7.5) * 0.65 + either(ball, q.body - 7.5, k=8) * 0.35
    turn = np.arctan2(q.x, -(q.z - zc))
    six = np.abs(((turn / (math.pi / 3)) + 0.5) % 1 - 0.5) * math.pi / 3 * np.maximum(flat_, 0.02) * 88      # mm from the nearest seam of the panels; one goes down the middle of the front
    seams = groove(six, 1.2, 1.2) + groove(six - 5, 0.8, 0.45) + groove(q.y - line - 21, 0.8, 0.45) * (np.abs(turn) > 0.75)
    eyelet = np.sqrt((np.abs(((turn / (math.pi / 3)) % 1) - 0.5) * math.pi / 3 * flat_ * 88) ** 2 + (q.y - crown_top + 24) ** 2)
    outside_ = ball + seams + groove(eyelet - 3.6, 1.0, -0.9) + 2.0 * ease(2.6, 1.6, eyelet)
    patch = np.maximum(np.abs(q.x) - 37, np.abs(q.y - line - 34) - 20)
    patch = np.where(q.z < zc, patch, 50)
    outside_ = outside_ * 1.0 - 1.6 * ease(0.8, -0.8, patch) + groove(patch - 1.2, 1.0, 0.6)
    button = np.sqrt(q.x ** 2 + (q.z - zc) ** 2 + ((q.y - crown_top + 1) * 1.8) ** 2) - 8
    shell = both(outside_, -(ball + 3.6), line - q.y, k=1.5)
    # An arch behind with a strap through it
    behind = np.where(q.z > zc, np.sqrt((q.x / 1.25) ** 2 + (np.maximum(q.y - line - 16, 0)) ** 2) - 27, 50)
    shell = both(shell, -np.maximum(behind, line + 16 - q.y), k=1.5) - 0.7 * within(behind, 1, 9, 1) * (q.y > line + 16)
    strap = both(np.abs(ball + 1.0) - 1.6, np.abs(q.y - line - 8) - 8.5, zc + 50 - q.z, k=1.5) - 1.1 * ease(0.6, -0.6, np.abs(q.x - 17) - 8)
    # The peak: bent down to the sides, with rows of stitches
    dome = line + 3 - 0.0038 * q.x ** 2 * ease(-4, 40, ball) - 0.10 * np.maximum(zf - q.z + 10, 0) - 0.0009 * np.maximum(zf - q.z, 0) ** 2
    plan = ((np.abs(q.x) / 82) ** 2.7 + (np.abs(q.z - zf - 28) / 101) ** 2.7 + 1e-9) ** (1 / 2.7)
    plan = (plan - 1) * 84
    peak = both((np.abs(q.y - dome) - 2.6) * 0.85, plan, q.z - zf - 48, -(ball + 2.0), k=1.6)
    peak = peak + sum(groove(plan + 5 + 7.5 * i, 0.8, 0.45) for i in range(6)) + groove(plan + 1.5, 0.8, 0.5)
    finished('cap', q.mesh('cap', np.minimum.reduce([shell, strap, peak, button])), 5200,
             patch=lambda p, n: ease(1, 0, np.maximum(np.abs(p[:, 0]) - 36, np.abs(p[:, 1] - (EYES[1] + 33 - 0.10 * (p[:, 2] - zf)) - 34) - 19)) * (n[:, 2] < 0) * (p[:, 2] < zc) * (p[:, 1] > EYES[1] + 44))


LID = 30                                     # degrees
gaps = {}


def turned_up(p):
    """Points around either eye: mm to the side from its middle, degrees up around it, 0 is ahead"""
    return np.abs(p[:, 0]) - eye[0], np.degrees(np.arctan2(p[:, 1] - eye[1], -(p[:, 2] - eye[2])))


def lids(o):
    """Between which angles the right eye is open, for each mm to the side: there a ray from its inside does not meet the skin"""
    from mathutils.bvhtree import BVHTree
    p, _ = arrays(o)
    tree_ = BVHTree.FromPolygons([tuple(x) for x in p], [tuple(f.vertices) for f in o.data.polygons])
    side, angles = np.arange(-20, 20.5, 0.5), np.arange(-50, 50.5, 0.5)
    low_, high_ = [], []
    for x in side:
        free = [tree_.ray_cast(Vector(eye + [x, 0, 0]), Vector((0, math.sin(a), -math.cos(a))), 40)[0] is None for a in np.radians(angles)]
        label, count = ndimage.label(free)
        best = max(range(1, count + 1), key=lambda i: (label == i).sum(), default=0) if count and abs(x) < ball_r else 0
        on = angles[label == best] if best else np.array([0.0])
        low_.append(on.min()); high_.append(on.max())
    low_, high_ = np.array(low_), np.array(high_)
    wide = high_ - low_
    say('eyes open', wide.max(), 'degrees,', side[wide > 2].min(), side[wide > 2].max(), 'mm')
    bare = wide < 1                          # beyond the corners the line goes on from them
    for a in (low_, high_):
        a[bare] = np.interp(side[bare], side[~bare], (low_ + high_)[~bare] / 2)
        a[:] = ndimage.gaussian_filter1d(a, 1.2)
    gaps.update(side=side, low=low_, high=high_)


def lid_weights(p):
    """How much of a turn by LID degrees points of the face take with the upper and with the lower lid, so that they meet all along the eye"""
    x, up = turned_up(p)
    low_, high_ = (np.interp(x, gaps['side'], gaps[k]) for k in ('low', 'high'))
    meet = low_ + 0.2 * (high_ - low_)
    near = ease(ball_r + 13, ball_r + 5, np.linalg.norm(half(p) - eye, axis=1)) * (p[:, 2] < eye[2] - 2)
    upper_ = np.where(up > meet, (high_ - meet + 1.5 * ease(1, 6, high_ - low_)) / LID * ease(high_ + 34, high_ + 7, up), 0) * near
    lower_ = np.where(up <= meet, (meet - low_) / LID * ease(low_ - 30, low_ - 5, up), 0) * near
    return np.clip(upper_, 0, 1), np.clip(lower_, 0, 1)


def face():
    """What is seen through the hole of the mask."""
    rise = body[:, 1] - EYES[1]
    keep = (body[:, 2] < EYES[2] + 42) & (opening_of(body[:, 0], rise) < 22) & (weight[:, BONES.index('Head')] > 0.9)
    faces, used = cut(keep)
    # Only the skin, not the inside of the head
    o = add('face', body[used], faces)
    p, _ = arrays(o)
    r = np.sqrt((np.abs(p[:, 0]) - eye[0]) ** 2 + (p[:, 1] - eye[1]) ** 2)
    p[:, 1] += np.where(p[:, 1] > eye[1], -1.1, 0.4) * ease(17, 9, r) * ease(0.4, 2.0, np.abs(p[:, 1] - eye[1]))      # narrowed eyes
    p[:, 2] -= 0.7 * ease(15, 9, r)
    # Lids lie on the eyeball and stay out of it when they move
    middle_ = eye * np.stack([np.sign(p[:, 0]), np.ones(len(p)), np.ones(len(p))], 1)
    way = p - middle_
    far = np.linalg.norm(way, axis=1)
    outer = (way[:, 2] < 0) & ((_ * way).sum(1) > 0.3 * far)
    p += way / far[:, None] * (np.maximum(ball_r + 0.9 - far, 0) * outer)[:, None]
    p -= _ * (2.4 * ease(1, 8, opening_of(p[:, 0], p[:, 1] - EYES[1])))[:, None]        # under the mask it stays away from it
    move(o, p)
    fine = o.copy(); fine.data = o.data.copy(); scene.collection.objects.link(fine)
    fine = modified(fine, 'SUBSURF', levels=3, render_levels=3)
    fine.name, o.name = 'face_detailed', 'face'
    lids(fine)
    p, n = arrays(fine)
    x, rise, z = np.abs(p[:, 0]), p[:, 1] - EYES[1], p[:, 2]
    line = 11.5 + 5.0 * np.sin(np.clip((x - 10) / 48, 0, 1) * 2.3)       # the brows
    strands = np.sin((x * 0.8 + rise * 1.5) * 3.1) * 0.5 + np.sin((x * 0.6 + rise * 2.3) * 5.7) * 0.5
    brow = ease(6.2, 2.2, np.abs(rise - line)) * within(x, 13, 53, 7) * (0.75 + 0.25 * strands)
    lid = np.sqrt(((x - eye[0]) ** 2 + (rise + EYES[1] - eye[1]) ** 2 + (z - eye[2]) ** 2)) - ball_r
    move(fine, p + n * (0.5 * brow)[:, None])
    attributes(fine, {'brow': brow, 'lash': ease(1.9, 0.6, lid) * (np.abs(rise) < 12), 'socket': np.exp(-((x - 31) / 19) ** 2 - ((rise + 2) / 13) ** 2)})
    simple['face'], detailed['face'] = o, fine
    # Eyes
    rows, around = 10, 18
    for name, mirror in (('eye_R', 1), ('eye_L', -1)):
        t, u = np.meshgrid(np.linspace(0.0, 1.9, rows), np.arange(around) / around * 2 * math.pi, indexing='ij')
        bulge = 1 + 0.035 * np.exp(-(t / 0.36) ** 4)
        pts = np.stack([np.sin(t) * np.cos(u), np.sin(t) * np.sin(u), -np.cos(t) * bulge], -1).reshape(-1, 3) * (ball_r - 0.3) + eye * [mirror, 1, 1]
        f = [(i * around + j, i * around + (j + 1) % around, (i + 1) * around + (j + 1) % around, (i + 1) * around + j) for i in range(rows - 1) for j in range(around)]
        s = add(name, pts, [q_[::-1] for q_ in f])
        h = s.copy(); h.data = s.data.copy(); scene.collection.objects.link(h)
        h = modified(h, 'SUBSURF', levels=3, render_levels=3)
        h.name = name + '_detailed'
        hp, _ = arrays(h)
        r = np.hypot(hp[:, 0] - eye[0] * mirror, hp[:, 1] - eye[1])
        a_ = np.arctan2(hp[:, 1] - eye[1], hp[:, 0] - eye[0] * mirror)
        attributes(h, {'iris': ease(5.9, 5.4, r), 'pupil': ease(2.3, 1.9, r), 'rays': 0.5 + 0.5 * np.sin(a_ * 34) * np.sin(a_ * 13 + 1), 'rim': np.exp(-((r - 5.4) / 0.7) ** 2), 'under': ease(1.5, 7.5, hp[:, 1] - eye[1]) + 0.6 * ease(8, 14, np.abs(hp[:, 0] - eye[0] * mirror))})
        simple[name], detailed[name] = s, h
    say('face', len(o.data.polygons) * 2)


say('eye', eye.round(1), round(ball_r, 1), 'arm', round(UPPER), round(LOWER))

for piece in WANTED:
    globals()[piece]()

# --- Materials
# Clothes and skin are light and have no colour of their own: the game multiplies them by one. CLOTH is what comes out exactly as that colour, darker things are parts of it
CLOTH = 0.60
grey = lambda k: (CLOTH * k,) * 3


def threads(n, p, period, deep, share=0.5):
    fine = weave(n, period)
    p['colour'] = n.colour(p['colour'], grey(0.6), n.math('MULTIPLY', n.math('SUBTRACT', 1.0, fine), share))
    p['normal'] = n.bump(fine, deep, p['normal'])


def dusty(n, p, much):
    dirt = n.ramp(n.noise(0.011, 5), 0.45, 0.75)
    p['colour'] = n.colour(p['colour'], grey(1.35), n.math('MULTIPLY', dirt, much))


def spots(n):
    """Camouflage, our own drawing: large spots lying across, one colour over another. Red, green and blue of its picture say where the second, the third and the fourth colour are, black is the first"""
    wavy = n.node('ShaderNodeVectorMath', settings={'operation': 'ADD'}, _0=n.at, _1=n.node('ShaderNodeVectorMath', settings={'operation': 'SCALE'}, _0=n.node('ShaderNodeTexNoise', 'Color', Vector=n.at, Scale=0.035, Detail=3.0), Scale=34.0))
    def one(scale, from_, shift):
        place = n.node('ShaderNodeMapping', Vector=wavy, Scale=(0.75, 1.25, 0.75), Location=(shift, shift * 0.7, -shift))
        return n.ramp(n.noise(scale, 1.6, place), from_, from_ + 0.018)
    return n.node('ShaderNodeCombineColor', _0=one(0.0125, 0.47, 0), _1=one(0.0135, 0.545, 311), _2=one(0.0165, 0.60, 733))


def twill(n, p):
    p['colour'] = n.colour(p['colour'], grey(1.3), n.math('MULTIPLY', p['rub'], 0.35))
    threads(n, p, 1.9, 0.14, 0.40)
    p['colour'] = n.colour(p['colour'], grey(0.35), n.math('MULTIPLY', attr(n, 'seam'), 0.6))
    p['colour'] = n.colour(p['colour'], grey(0.40), n.math('MINIMUM', attr(n, 'button'), 1.0))
    p['rough'] = n.node('ShaderNodeMix', _0=n.math('MINIMUM', attr(n, 'button'), 1.0), _2=p['rough'], _3=0.45)
    dusty(n, p, 0.12)


def webbing(n, p):
    threads(n, p, 2.4, 0.3)
    p['colour'] = n.colour(p['colour'], grey(0.14), attr(n, 'metal'))
    p['rough'] = n.node('ShaderNodeMix', _0=attr(n, 'metal'), _2=p['rough'], _3=0.38)


def leather(n, p):
    # what is on top of the shaft is dark as the inside, seen only without the trousers: it goes with the laces
    rubber, lace, metal = attr(n, 'rubber'), attr(n, 'lace'), attr(n, 'metal')
    dirt = n.ramp(n.noise(0.05, 5), 0.40, 0.75)
    p['colour'] = n.colour(p['colour'], grey(0.45), rubber)
    p['colour'] = n.colour(p['colour'], grey(1.5), n.math('MULTIPLY', n.math('ADD', n.math('MULTIPLY', rubber, 0.25), 0.12), dirt))
    p['colour'] = n.colour(p['colour'], grey(0.40), lace)
    p['colour'] = n.colour(p['colour'], grey(1.5), metal)
    rough = n.node('ShaderNodeMix', _0=n.math('MAXIMUM', rubber, lace), _2=p['rough'], _3=0.85)
    p['rough'] = n.node('ShaderNodeMix', _0=metal, _2=rough, _3=0.35)
    creases = n.noise(0.16, 4, n.node('ShaderNodeMapping', Vector=n.at, Scale=(0.5, 1.6, 1.6)))
    p['normal'] = n.bump(n.math('MULTIPLY', creases, n.math('SUBTRACT', 1.0, n.math('MAXIMUM', rubber, lace))), 1.1, p['normal'])


def ripstop(n, p):
    threads(n, p, 1.7, 0.18)
    loops = n.noise(0.9, 3)
    patch = attr(n, 'patch')
    p['colour'] = n.colour(p['colour'], n.colour(grey(0.40), grey(0.85), loops), patch)
    p['normal'] = n.bump(n.math('MULTIPLY', loops, patch), 0.9, p['normal'])
    dusty(n, p, 0.10)


def knitted(n, p):
    rows = weave(n, 3.0)
    fuzz = n.noise(0.9, 3)
    p['colour'] = n.colour(p['colour'], (0.30, 0.30, 0.30), n.math('MULTIPLY', n.math('SUBTRACT', 1.0, rows), 0.55))
    p['colour'] = n.colour(p['colour'], (0.40, 0.40, 0.40), n.math('MULTIPLY', attr(n, 'hem'), 0.35))
    p['normal'] = n.bump(n.math('ADD', rows, n.math('MULTIPLY', fuzz, 0.4)), 0.6, p['normal'])


def skin(n, p):
    """The game gives it the colour of the skin. Here it is only where it is redder, darker or has hair."""
    red = n.ramp(n.noise(0.06, 4), 0.35, 0.7)
    p['colour'] = n.colour(p['colour'], (CLOTH, CLOTH * 0.80, CLOTH * 0.76), n.math('MULTIPLY', red, 0.45))
    p['colour'] = n.colour(p['colour'], (CLOTH * 0.52, CLOTH * 0.36, CLOTH * 0.36), n.math('MULTIPLY', attr(n, 'socket'), 0.6))
    p['colour'] = n.colour(p['colour'], (CLOTH * 0.09, CLOTH * 0.10, CLOTH * 0.11), attr(n, 'brow'))
    p['colour'] = n.colour(p['colour'], (CLOTH * 0.07, CLOTH * 0.08, CLOTH * 0.10), n.math('MULTIPLY', attr(n, 'lash'), 0.9))
    p['normal'] = n.bump(n.noise(1.1, 3), 0.12, p['normal'])


def eyeball(n, p):
    iris = n.colour((0.040, 0.030, 0.016), (0.15, 0.105, 0.055), attr(n, 'rays'))
    p['colour'] = n.colour(p['colour'], iris, attr(n, 'iris'))
    p['colour'] = n.colour(p['colour'], (0.010, 0.012, 0.014), n.math('MULTIPLY', attr(n, 'rim'), 0.85))
    p['colour'] = n.colour(p['colour'], (0.001, 0.001, 0.001), attr(n, 'pupil'))
    p['colour'] = n.colour(p['colour'], (0.05, 0.03, 0.025), n.math('MULTIPLY', attr(n, 'under'), 0.75))      # the shade of the lid


cloths = {
    'shirt': shirt_material(),
    'trousers': make('trousers', grey(1), grey(1), rough=0.86, wear=0.5, edge=0, smudge=0.04, worn_rough=0.9, extra=twill),
    'belt': make('webbing', grey(0.65), grey(1), rough=0.82, wear=0.4, edge=0, smudge=0.05, worn_rough=0.85, extra=webbing),
    'boot': make('leather', grey(1), grey(1.45), rough=0.50, wear=0.4, edge=0, grain=(0.10, 0.5), smudge=0.10, worn_rough=0.62, extra=leather),
    'cap': make('ripstop', grey(1), grey(1.4), rough=0.88, wear=0.45, edge=0, smudge=0.03, worn_rough=0.9, extra=ripstop),
    'mask': make('knit', (0.62, 0.62, 0.62), rough=0.93, wear=0.0, edge=0, smudge=0.02, extra=knitted),
    'face': make('skin', grey(1), rough=0.55, wear=0.0, edge=0, smudge=0.05, extra=skin),
    'eye': make('eyeball', (0.36, 0.32, 0.295), rough=0.10, wear=0.0, edge=0, smudge=0.0, extra=eyeball),
}
for k, o in detailed.items():
    o.data.materials.clear()
    o.data.materials.append(cloths[k.split('_')[0]])
    simple[k].data.materials.clear()
    simple[k].data.materials.append(cloths[k.split('_')[0]])


def other_side(o, name):
    """The left one as the right one in a mirror, with the same places in the textures."""
    m = o.copy(); m.data = o.data.copy(); m.name = name; scene.collection.objects.link(m)
    m.data.transform(Matrix.Diagonal((-1, 1, 1, 1)))
    m.data.flip_normals()
    return m


def picture(places, name, size=(560, 800)):
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 8; scene.render.resolution_x, scene.render.resolution_y = size
    scene.cycles.use_denoising = False
    w = scene.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1.6, 1.6, 1.7, 1)
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 14; sun.rotation_euler = Vector((-0.5, 0.8, -0.9)).to_track_quat('Z', 'Y').to_euler(); scene.collection.objects.link(sun)
    cam = scene.camera = bpy.data.objects.new('c', bpy.data.cameras.new('c')); scene.collection.objects.link(cam); cam.data.clip_end = 20000
    for i, (eye_, to, lens) in enumerate(places):
        eye_, to = Vector(eye_), Vector(to)
        cam.location, cam.data.lens = eye_, lens
        back = (eye_ - to).normalized(); right = Vector((0, 1, 0)).cross(back).normalized(); up = back.cross(right)
        cam.rotation_euler = Matrix((right, up, back)).transposed().to_euler()
        scene.render.filepath = f'/tmp/{name}-{i}.png'; bpy.ops.render.render(write_still=True)


if LOOK:
    for m, outputs, out, target in surface.MADE.values():
        t = m.node_tree; s = outputs['normal'].node
        t.links.new(outputs['colour'].node.inputs['Color'].links[0].from_socket, s.inputs['Base Color'])
        t.links.new(outputs['packed'].node.inputs['Color'].links[0].from_node.inputs[1].links[0].from_socket, s.inputs['Roughness'])
        t.links.new(s.outputs[0], out.inputs['Surface'])
    if 'boot' in detailed:
        other_side(detailed['boot'], 'left')
    for o in (solid, *simple.values()):
        bpy.data.objects.remove(o)
    VIEWS = {'whole': [((1100, 1150, -3100), (0, 900, 0), 62), ((-1500, 1150, 2900), (0, 900, 0), 62)], 'shirt': [((600, 1400, -1700), (0, 1250, 0), 60), ((-900, 1500, 1500), (0, 1250, 0), 60)], 'trousers': [((700, 750, -1900), (0, 600, 0), 55), ((900, 750, 1800), (0, 600, 0), 55)], 'head': [((260, 1660, -800), (0, 1640, -40), 75), ((-620, 1760, 620), (0, 1640, -20), 75)],
             'boots': [((520, 240, -560), (200, 110, -60), 60), ((-60, 200, 560), (200, 110, -60), 60), ((760, 60, -60), (200, 110, -80), 60)]}
    kind = 'head' if set(WANTED) <= {'mask', 'cap', 'face'} else WANTED[0] if len(WANTED) == 1 else 'whole'
    picture(VIEWS['whole'] + VIEWS['head'][:1] if len(WANTED) > 3 else VIEWS[kind], 'fighter')
    say('look')
    sys.exit()
bpy.data.objects.remove(solid)

# --- Textures
def pattern(objects, high):
    """The camouflage on the same places as other textures of the clothes, a picture of its own"""
    kept = []
    for m, outputs, out, target in surface.MADE.values():
        n = surface.Nodes(m.node_tree)
        n.at = n.node('ShaderNodeTexCoord', 'Object')
        kept.append((outputs, outputs['colour']))
        outputs['colour'] = n.node('ShaderNodeEmission', Color=spots(n))
    size = SIZE // 2
    was, surface.SAMPLES = surface.SAMPLES, dict(surface.SAMPLES, packed=1, normal=1)
    image = bake('spots', objects, size, high)['colour']
    surface.SAMPLES = was
    for outputs, before in kept:
        outputs['colour'] = before
    scene.view_settings.view_transform = 'Standard'
    scene.render.image_settings.file_format, scene.render.image_settings.quality = 'WEBP', 85
    image.save_render(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'fighter-spots.webp'), scene=scene)


surface.SAMPLES.update(colour=4, packed=8, normal=4)
groups = {'cloth': ['shirt', 'trousers', 'belt'], 'gear': ['boot', 'cap'], 'face': ['face', 'eye_R', 'eye_L'], 'mask': ['mask']}
for group, names in groups.items():
    size = SIZE // 2 if group in ('mask', 'face') else SIZE
    objects = [simple[k] for k in names]
    surface.CAGE = (6.0, 13.0) if group == 'cloth' else (3.0, 7.0)
    unwrap(objects, 4 / size)
    images = bake(group, objects, size, {k: detailed[k] for k in names})
    if group == 'cloth':
        pattern(objects, {k: detailed[k] for k in names})
    done = final(group, images)
    done.use_backface_culling = False
    for o in objects:
        o.data.materials.clear(); o.data.materials.append(done)
        o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
    say('baked', group)
for o in detailed.values():
    bpy.data.objects.remove(o)
simple['boot_L'] = other_side(simple['boot'], 'boot_L')

# --- Who moves each point: the nearest skin, stiff things go with one bone
tree = cKDTree(body)
N = {b: i for i, b in enumerate(BONES)}


def weights(k, o):
    p, _ = arrays(o)
    w = np.zeros((len(p), len(BONES)))
    if k == 'cap':
        w[:, N['Head']] = 1
    elif k in ('eye_R', 'eye_L'):
        w[:, N['RightEye' if k == 'eye_R' else 'LeftEye']] = 1
    elif k == 'face':
        upper_, lower_ = lid_weights(p)
        q = half(p) - BROW
        brow = 0.9 * np.exp(-(q[:, 0] / 20) ** 2 - ((q[:, 1] - 2) / 9) ** 2) * (1 - np.clip(upper_ + lower_, 0, 1))
        for side, there in (('Right', p[:, 0] > 0), ('Left', p[:, 0] <= 0)):
            for bone, share in (('EyelidUpper', upper_), ('EyelidLower', lower_), ('Brow', brow)):
                w[:, N[side + bone]] = share * there
        w[:, N['Head']] = 1 - w.sum(1)
    elif k == 'belt':
        w[:, N['Hips']] = 1
    elif k == 'mask':
        d, i = tree.query(p, k=14)
        share = 1 / (d + 6) ** 2
        w = (weight[i] * share[..., None]).sum(1) / share.sum(1)[:, None]
        up = ease(HEAD[1] - 55, HEAD[1] + 20, p[:, 1])[:, None]
        w = w * (1 - up) + np.eye(len(BONES))[N['Head']] * up
    elif k.startswith('boot'):
        side = 'Left' if k == 'boot_L' else 'Right'
        up = ease(ANKLE[1] + 5, ANKLE[1] + 75, p[:, 1])
        toes = ease(BALL[2] + 16, BALL[2] - 16, p[:, 2]) * (1 - up)
        w[:, N[side + 'Leg']], w[:, N[side + 'ToeBase']], w[:, N[side + 'Foot']] = up, toes, (1 - up) * (1 - toes)
    else:
        d, i = tree.query(p, k=14)
        share = 1 / (d + 6) ** 2
        w = (weight[i] * share[..., None]).sum(1) / share.sum(1)[:, None]
        give = [('Hand', 'ForeArmRoll')] if k == 'shirt' else [('Foot', 'Leg'), ('ToeBase', 'Leg')]
        for from_, to in give:
            for side in ('Right', 'Left'):
                w[:, N[side + to]] += w[:, N[side + from_]]; w[:, N[side + from_]] = 0
        if k == 'shirt':
            for from_, to in (('Head', 'Neck'), ('RightUpLeg', 'Hips'), ('LeftUpLeg', 'Hips')):
                w[:, N[to]] += w[:, N[from_]]; w[:, N[from_]] = 0
        w = smoothed(w, np.array([f.vertices[:] for f in o.data.polygons]), 5)
        if k == 'trousers':                                      # under the belt it goes with it
            hold_ = ease(BELT - 60, BELT - 25, p[:, 1])[:, None]
            w = w * (1 - hold_) + np.eye(len(BONES))[N['Hips']] * hold_
        if k == 'shirt':
            hold_ = ease(BELT + 45, BELT + 5, p[:, 1])[:, None]
            w = w * (1 - hold_) + np.eye(len(BONES))[N['Hips']] * hold_
    w[w < 0.02] = 0
    w[np.arange(len(w))[:, None], np.argsort(w, 1)[:, :-4]] = 0  # four bones at most
    return w / w.sum(1, keepdims=True)


skeleton = bpy.data.objects.new('fighter', bpy.data.armatures.new('fighter'))
scene.collection.objects.link(skeleton)
bpy.context.view_layer.objects.active = skeleton
bpy.ops.object.mode_set(mode='EDIT')
for name, parent, joint, way, back in SKELETON:
    e = skeleton.data.edit_bones.new(name)
    e.head, e.tail = Vector(joint) * 0.001, Vector(joint + way * 70) * 0.001
    e.align_roll(Vector(back))
    e.parent = skeleton.data.edit_bones.get(parent) if parent else None
bpy.ops.object.mode_set(mode='OBJECT')
MESHES = {'shirt': ['shirt'], 'trousers': ['trousers', 'belt'], 'boots': ['boot', 'boot_L'], 'mask': ['mask'], 'cap': ['cap'], 'face': ['face'], 'eyes': ['eye_R', 'eye_L']}
for mesh, names in MESHES.items():
    for k in names:
        o = simple[k]
        o.vertex_groups.clear()
        w = weights(k, o)
        for j, bone in enumerate(BONES):
            on = np.nonzero(w[:, j])[0]
            if len(on):
                g = o.vertex_groups.new(name=bone)
                for i in on:
                    g.add([int(i)], float(w[i, j]), 'REPLACE')
    bpy.ops.object.select_all(action='DESELECT')
    for k in names:
        simple[k].select_set(True)
    bpy.context.view_layer.objects.active = one = simple[names[0]]
    if len(names) > 1:
        bpy.ops.object.join()
    one.name = one.data.name = mesh
    one.data.validate()
    one.data.transform(Matrix.Scale(0.001, 4))
    one.parent = skeleton
    one.modifiers.new('fighter', 'ARMATURE').object = skeleton
    say(mesh, sum(len(f.vertices) - 2 for f in one.data.polygons), 'triangles')
save('fighter', export_yup=False, export_image_format='WEBP', export_image_quality=90, export_animations=False, export_tangents=False, export_attributes=False)
say('saved')
