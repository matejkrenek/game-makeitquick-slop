"""Makes the man who is seen from the outside, models/fighter.gltf.json with textures: the same jacket as on the arms of the player, trousers, boots, a vest, and a hood with goggles instead of a face.
python tools/blender/fighter.py <folder data of makehuman-data 1.1.1 from Ubuntu> <targets.npz of the package makehuman 1.3.2 from PyPI> [texture size]     `512` a quick draft, `look` only takes pictures to /tmp
The body under the clothes is the base mesh of MakeHuman (CC0, see hand_base.py), the same one as in dummy.py, so the parts of the dummy lie inside of him and bullets are tested against them.
Jacket and trousers are cloth larger than the body, laid on it by simulation, so the folds are real. The rest is made of distance fields.

He has no arms: those are the model `arm` of the player, their sleeves go under the short sleeves of this jacket (3d/figure.js of the engine puts them together).
The skeleton is flat: bones pelvis, chest, head, arm_R, thigh_R, shin_R, foot_R and the same with _L, each with its zero and axes as the part of the dummy with that name. Millimetres here, metres in the file.
Materials: `kit` for all clothes, `hood` light grey, so that the game can give it any colour.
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
from surface import attr, bake, final, make, unwrap, weave

DATA, TARGETS = sys.argv[1:3]
SIZE = int(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3].isdigit() else 2048
LOOK = 'look' in sys.argv
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)
unit = lambda v: v / np.linalg.norm(v)
ease = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
MM = 101.0                                   # the same size as the dummy, 1.77 m
FINE = 2.0 if SIZE > 600 else 3.0            # mm, of the fields of gear

# --- The body, in the axes of the game: right, up, back
base = np.load(os.path.join(DATA, '3dobjs', 'base.npz'))
v = base['coord'].astype(float)
targets = np.load(TARGETS)
for name in ('caucasian-male-young', 'universal-male-young-averagemuscle-averageweight'):
    p = 'targets/macrodetails/' + name
    v[targets[p + '.index']] += targets[p + '.vector'].astype(float) * 1e-3
rig = json.load(open(os.path.join(DATA, 'rigs', 'default.mhskel')))
BODY = 13380
ground = v[:BODY, 1].min()
v = (v - [0, ground, 0]) * np.array([-1.0, 1.0, -1.0]) * MM
at = lambda bone, end='head': v[rig['joints'][rig['bones'][bone][end]]].mean(0)
quads = np.array([q for q in base['fvert'] if q.max() < BODY])

# Joints and axes, as in dummy.py
J = {'waist': np.array([0, (3.45 - ground) * MM, 12]), 'neck': (at('neck02') + at('neck01')) / 2, 'pelvis': (at('upperleg01.R') + at('upperleg01.L')) / 2,
     'shoulder': at('upperarm01.R'), 'elbow': at('lowerarm01.R'), 'wrist': at('wrist.R'), 'hip': at('upperleg01.R'), 'knee': at('lowerleg01.R'), 'ankle': at('foot.R')}
J['pelvis'][0] = J['neck'][0] = 0


def axes(a, b, front):
    up = unit(a - b)
    front = unit(front - up * (front @ up))
    return np.stack([np.cross(front, up), up, -front])


FRONT = np.array([0, 0, -1.0])
arm = axes(J['shoulder'], J['elbow'], J['wrist'] - J['elbow'])
BONES = {'pelvis': (J['pelvis'], np.eye(3)), 'chest': (J['waist'], np.eye(3)), 'head': (J['neck'], np.eye(3)), 'arm_R': (J['shoulder'], arm),
         'thigh_R': (J['hip'], axes(J['hip'], J['knee'], FRONT)), 'shin_R': (J['knee'], axes(J['knee'], J['ankle'], FRONT)), 'foot_R': (J['ankle'], np.eye(3))}

# --- Which bone moves what, from the weights of MakeHuman
def bone_of(name):
    side = '_' + name[-1] if name[-2:] in ('.L', '.R') else ''
    kind = name.split('.')[0].rstrip('0123456789')
    if name == 'spine04':
        return {'pelvis': 0.5, 'chest': 0.5}
    if name in ('root', 'spine05') or kind == 'pelvis':
        return {'pelvis': 1}
    if kind in ('spine', 'clavicle', 'breast', 'shoulder'):
        return {'chest': 1}
    if name == 'neck01':
        return {'chest': 0.6, 'head': 0.4}
    part = {'upperarm': 'arm', 'lowerarm': 'arm', 'wrist': 'arm', 'metacarpal': 'arm', 'finger': 'arm', 'upperleg': 'thigh', 'lowerleg': 'shin', 'foot': 'foot', 'toe': 'foot'}.get(kind.split('-')[0].rstrip('0123456789'))
    return {part + side: 1} if part else {'head': 1}


ORDER = ['pelvis', 'chest', 'head'] + [k + s for k in ('arm', 'thigh', 'shin', 'foot') for s in ('_R', '_L')]
weight = np.zeros((BODY, len(ORDER)))
for name, list_ in json.load(open(os.path.join(DATA, 'rigs', 'default_weights.mhw')))['weights'].items():
    for i, w in list_:
        if i < BODY:
            for b, share in bone_of(name).items():
                weight[i, ORDER.index(b)] += w * share
weight /= weight.sum(1, keepdims=True)
body = v[:BODY]
say('body', {k: int(np.linalg.norm(J[a] - J[b])) for k, a, b in (('arm', 'shoulder', 'elbow'), ('thigh', 'hip', 'knee'), ('shin', 'knee', 'ankle'))})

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


def evaluated(o):
    mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear()
    o.shape_key_clear()
    o.data = mesh
    return o


def modified(o, kind, **settings):
    m = o.modifiers.new('m', kind)
    for k, x in settings.items():
        setattr(m, k, x)
    return evaluated(o)


def arrays(o):
    p, n = np.empty(len(o.data.vertices) * 3), np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get('co', p); o.data.vertex_normals.foreach_get('vector', n)
    return p.reshape(-1, 3), n.reshape(-1, 3)


def move(o, points):
    o.data.vertices.foreach_set('co', np.asarray(points, float).ravel())
    o.data.update()


def cut(keep):
    """A piece of the body: faces whose points are all kept, and the numbers of its points."""
    faces = quads[keep[quads].all(1)]
    used = np.unique(faces)
    new = np.full(BODY, -1); new[used] = np.arange(len(used))
    return new[faces], used


def smoothed(points, faces, rounds, hold=None):
    a = np.concatenate([faces[:, [i, (i + 1) % 4]] for i in range(4)])
    a = np.unique(np.sort(a, 1), axis=0)
    count = np.bincount(a.ravel(), minlength=len(points))[:, None]
    for _ in range(rounds):
        total = np.zeros_like(points)
        np.add.at(total, a[:, 0], points[a[:, 1]]); np.add.at(total, a[:, 1], points[a[:, 0]])
        points = points + (total / count - points) * (0.5 if hold is None else 0.5 * (1 - hold[:, None]))
    return points


# --- Clothes: a part of the body a little away from it, whose cloth grows and falls into folds
S = 0.01                                     # the simulation is steadier with larger things
solid = add('solid', smoothed(body, quads, 3) * S, quads)
solid.modifiers.new('c', 'COLLISION')
solid.collision.thickness_outer, solid.collision.cloth_friction = 0.02, 8


def cloth(name, keep, away, grow, pinned, straight, rounds=8, frames=40, stiff=3, sub=1):
    """away = mm from the skin and pinned = 0 to 1, both functions of points, straight(p) = the same points moved to an even edge, grow = how much longer the cloth is than what it covers"""
    faces, used = cut(keep)
    edge = np.zeros(len(used), bool)
    pairs = np.sort(np.concatenate([faces[:, [i, (i + 1) % 4]] for i in range(4)]), 1)
    alone, count = np.unique(pairs, axis=0, return_counts=True)
    edge[np.unique(alone[count == 1])] = True
    points = smoothed(body[used], faces, rounds, edge.astype(float) * 0.7)
    points[edge] = straight(points[edge])
    o = add(name, points, faces)
    p, n = arrays(o)
    move(o, p + n * away(p)[:, None])
    p, _ = arrays(o)
    p[edge] = straight(p[edge])
    move(o, p)
    o = modified(o, 'SUBSURF', levels=sub, render_levels=sub)
    p, _ = arrays(o)
    noise = np.random.default_rng(5).normal(size=p.shape)
    move(o, (p + noise * 0.5) * S)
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
    s.effector_weights.gravity = 0.35
    scene.gravity = (0, -9.81, 0)
    m.collision_settings.use_self_collision = True
    m.collision_settings.self_distance_min = m.collision_settings.distance_min = 0.02
    m.point_cache.frame_end = scene.frame_end = frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
    o = evaluated(o)
    scene.frame_set(1)
    p, _ = arrays(o)
    move(o, p / S)
    say(name, len(p))
    return o


along = lambda p, s: (np.asarray(p) * [s, 1, 1] - J['shoulder']) @ unit(J['elbow'] - J['shoulder'])      # mm from the shoulder down the arm on the side s
on_arm = np.maximum(weight[:, ORDER.index('arm_R')], weight[:, ORDER.index('arm_L')])
side = np.where(body[:, 0] > 0, 1, -1)
down = np.where(side > 0, along(body, 1), along(body, -1))
NECK = J['neck'][1]
collar = body[:, 1] - 0.35 * (body[:, 2] - J['neck'][2])
HEM, BELT, SHORT = 905, 985, 172             # end of the jacket, the belt, length of its short sleeves
on_leg = body[:, 1] < 700
keep = (body[:, 1] > HEM) & (collar < NECK + 22) & ((on_arm < 0.4) | (down < SHORT)) & ~((np.abs(body[:, 0]) > 260) & (down > SHORT))
far = lambda p: np.where(p[:, 0] > 0, along(p, 1), along(p, -1))
sleeve = lambda p: ease(30, 120, far(p)) * (np.abs(p[:, 0]) > 185)
tilt = np.array([0, 1, -0.35]) / 1.1225


def jacket_edge(p):
    p, f = p.copy(), far(p)
    arms, low_ = (f > SHORT - 40) & (np.abs(p[:, 0]) > 230), p[:, 1] < HEM + 45
    way = unit(J['elbow'] - J['shoulder'])
    p[arms] += ((SHORT - f)[:, None] * way * np.stack([np.sign(p[:, 0]), np.ones(len(p)), np.ones(len(p))], 1))[arms]
    p[low_, 1] = HEM
    neck = ~arms & ~low_
    p[neck] += np.outer((NECK + 20 - (p[:, 1] - 0.35 * (p[:, 2] - J['neck'][2]))) / 1.1225, tilt)[neck]
    return p


jacket = cloth('jacket', keep, lambda p: 9 + 9 * sleeve(p) + 5 * ease(1150, 950, p[:, 1]), 0.17,
               lambda p: np.maximum.reduce([ease(NECK - 6, NECK + 10, p[:, 1] - 0.35 * (p[:, 2] - J['neck'][2])), 0.9 * ease(SHORT - 22, SHORT - 8, far(p)) * (np.abs(p[:, 0]) > 200), 0.7 * np.exp(-((p[:, 1] - BELT) / 16) ** 2) * (np.abs(p[:, 0]) < 220)]), jacket_edge)
keep = (body[:, 1] < BELT + 25) & (body[:, 1] > 150) & (on_arm < 0.2) & (np.abs(body[:, 0]) < 300)
trousers = cloth('trousers', keep, lambda p: 6 + 9 * ease(900, 760, p[:, 1]) + 7 * ease(480, 300, p[:, 1]) - 9 * ease(230, 170, p[:, 1]), 0.2,
                 lambda p: np.maximum(ease(BELT - 10, BELT + 10, p[:, 1]), ease(200, 165, p[:, 1])), lambda p: np.stack([p[:, 0], np.where(p[:, 1] > 600, BELT + 20, 158), p[:, 2]], 1))
bpy.data.objects.remove(solid)

# --- Gear as distance fields
STEP = 3.0
low = body.min(0) - 60
shape = np.ceil((body.max(0) + 60 - low) / STEP).astype(int)
wall = np.zeros(shape, bool)
a, b, c, d = (body[quads[:, i]] for i in range(4))
n = int(max(np.linalg.norm(a - c, axis=1).max(), np.linalg.norm(b - d, axis=1).max()) / STEP * 1.6)
for i in np.linspace(0, 1, n):
    for j in np.linspace(0, 1, n):
        wall[tuple((((a * (1 - i) + b * i) * (1 - j) + (d * (1 - i) + c * i) * j - low) / STEP).astype(int).T)] = True
outside = ndimage.label(~ndimage.binary_dilation(wall))[0]
inside = ndimage.binary_erosion(outside != outside[0, 0, 0])
field = (ndimage.distance_transform_edt(~inside) - ndimage.distance_transform_edt(inside)).astype(np.float32) * STEP
melted = {}


class Field:
    def __init__(self, x, y, z, melt=5):
        grid = [np.arange(a, b + FINE, FINE) for a, b in (x, y, z)]
        self.low = np.array([x[0], y[0], z[0]], float)
        self.x, self.y, self.z = np.meshgrid(*grid, indexing='ij')
        if melt not in melted:
            melted[melt] = ndimage.gaussian_filter(field, melt / STEP)
        self.body = ndimage.map_coordinates(melted[melt], ((np.stack([self.x, self.y, self.z], -1) - low) / STEP - 0.5).transpose(3, 0, 1, 2), order=1, mode='nearest')

    def box(self, at, half, r=6, turn=None):
        p = [self.x - at[0], self.y - at[1], self.z - at[2]]
        if turn is not None:
            p = [sum(turn[i][j] * p[j] for j in range(3)) for i in range(3)]
        q = [np.abs(a) - h + r for a, h in zip(p, half)]
        return np.minimum(np.maximum.reduce(q), 0) + np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) - r

    def stick(self, a, b, r):
        a, b = np.array(a, float), np.array(b, float)
        w = b - a
        k = np.clip(((self.x - a[0]) * w[0] + (self.y - a[1]) * w[1] + (self.z - a[2]) * w[2]) / (w @ w), 0, 1)
        return np.sqrt((self.x - a[0] - k * w[0]) ** 2 + (self.y - a[1] - k * w[1]) ** 2 + (self.z - a[2] - k * w[2]) ** 2) - r

    def mesh(self, name, d):
        points, faces, _, _ = marching_cubes(d.astype(np.float32), 0.0, spacing=(FINE,) * 3)
        return add(name, points + self.low, faces)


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


groove = lambda d, wide=1.6, deep=1.5: deep * np.exp(-(d / wide) ** 2)
gear = {}
# The head: knitted cloth over it, an opening for goggles
q = Field((-125, 125), (NECK - 55, 1790), (-190, 130), 5)
# Where the eyes are, all of the face is measured from them
eyes = (at('eye.R') + at('eye.L')) / 2
rise, front = q.y - eyes[1], -(q.z - eyes[2])
folds = 1.7 * np.sin(rise * 0.21 + 0.9 * np.sin(q.x * 0.035) + 0.6 * np.sin(q.z * 0.05)) * ease(-95, -150, rise)
hood = both(q.body - 5.5 + 2 * ease(-125, -160, rise) + folds, NECK - 30 - q.y - 0.35 * -(q.z - J['neck'][2]))
seam = groove(q.x, 1.3, 1.1) * (rise > 45) + groove(q.x, 1.3, 1.1) * (q.z > eyes[2] + 90)
hole = np.sqrt((q.x / 1.0) ** 2 + (rise * 2.05) ** 2) - 74
rim = 2.6 * np.exp(-((hole - 5) / 5) ** 2) * (front > -45)
gear['hood'] = q.mesh('hood_detailed', hood + seam - rim)
# The stand-up collar of the jacket
high = q.y - 0.35 * (q.z - J['neck'][2]) - NECK - 14
gear['collar'] = q.mesh('collar', both(np.abs(q.body - 13 + high * 0.06) - 3.4, np.abs(high) - 25, k=3) + groove(np.abs(high) - 20, 1.0, 0.8) + groove(q.x, 1.3, 2.0) * (q.z < J['neck'][2]))
# Goggles: a soft frame that follows the face and one dark glass
shell = q.body - 5
opening = np.sqrt(q.x ** 2 + 0.0) * 0
wide = np.maximum(np.abs(q.x) - 78, np.abs(rise + 1) - 37 + 7 * np.exp(-(q.x / 16) ** 2) * (rise < 0) + 0.0016 * q.x ** 2)
round_face = np.sqrt((q.x / 1.0) ** 2 + (q.z - eyes[2] - 62) ** 2)
bowl = round_face - 107
frame = both(bowl, wide - 2, -(round_face - 70), front * -1 - 4, k=5)
glass_hole = both(wide + 9, -(round_face - 99), k=2)
frame = both(frame, -glass_hole, k=2)
strap = both(np.abs(q.body - 8) - 2.4, np.abs(rise - 4 + 0.10 * (front + 60)) - 14, front + 6, k=2) + groove(np.abs(rise - 4 + 0.10 * (front + 60)) - 11, 0.9, 0.7)
gear['frame'] = q.mesh('frame', np.minimum(frame, strap))
gear['glass'] = q.mesh('glass', both(round_face - 101.5, wide + 7.5, -(round_face - 95), k=1.5))
say('head')

# Vest: two plates, straps over the shoulders and around the sides, three pouches in front
q = Field((-215, 215), (1010, 1590), (-240, 190), 14)
chest = J['shoulder'][1]
skin = q.body - 20                           # over the jacket
top = lambda half, y, cut: np.maximum(np.maximum(np.abs(q.x) - half, (np.abs(q.x) - half + cut) * 0.72 + (q.y - y) * 0.70), q.y - y)
plate = both(skin - 25, -(skin - 1), top(136, chest + 6, 58), chest - 315 - q.y, k=9)
face_front, face_back = q.z + 15, -(q.z - 15)
panels = both(plate, np.minimum(face_front, face_back), k=6)
band = both(np.abs(skin - 8) - 6, np.abs(q.y - (chest - 235)) - 62, k=5) + groove(q.y - (chest - 235)) + groove(np.abs(q.y - (chest - 235)) - 40)
straps = both(np.abs(skin - 7) - 7, np.abs(np.abs(q.x) - 92) - 25, chest - 40 - q.y, k=5) + groove(np.abs(np.abs(q.x) - 92) - 20, 1.3, 1.0)
rows = sum(groove(q.y - (chest - y), 1.4, 1.5) for y in (95, 120, 145)) * (np.abs(q.x) < 112) + groove(np.abs(q.x) - 122, 1.4, 1.2)
pouches = []
for x in (-78, 0, 78):
    pouches.append(both(skin - 25 - 27, -(skin - 20), np.abs(q.x - x) - 33, np.abs(q.y - (chest - 240)) - 66, face_front + 20, k=8) + groove(q.y - (chest - 205), 1.6, 2.2) * (skin > 30) + groove(np.abs(q.x - x) - 11, 1.2, 1.1) * (q.y > chest - 205))
gear['vest'] = q.mesh('vest', np.minimum(np.minimum.reduce([panels + rows, band, straps]), np.minimum.reduce(pouches)))
# Belt with a pouch for magazines on the left and a holster on the right
q = Field((-250, 250), (770, 1040), (-220, 200), 10)
skin = q.body - 17
belt = both(np.abs(skin - 5) - 4.5, np.abs(q.y - BELT) - 23, k=3) + groove(np.abs(q.y - BELT) - 18, 1.2, 0.9)
buckle = both(skin - 15, -(skin - 4), np.abs(q.x) - 31, np.abs(q.y - BELT) - 20, q.z, k=4) + groove(np.abs(q.x) - 9, 1.2, 1.6)
left = []
for deg in (28, 56):
    r = math.radians(deg)
    turn = np.array([[math.cos(r), 0, -math.sin(r)], [0, 1, 0], [math.sin(r), 0, math.cos(r)]])
    c = np.array([-math.sin(r), 0, -math.cos(r)]) * [178, 1, 142]
    left.append(q.box((c[0], BELT - 22, c[2] + 5), (22, 58, 17), 7, turn) + groove(q.y - BELT - 6, 1.5, 1.8))
hold = q.box((196, BELT - 62, 5), (19, 92, 42), 13) + groove(np.abs(q.z - 5) - 32, 1.4, 1.3) + groove(q.y - BELT + 40, 1.4, 1.3)
loops = both(np.abs(q.body - 34) - 3.5, np.abs(q.y - 800) - 13, 60 - q.x, k=2)
gear['belt'] = q.mesh('belt', np.minimum.reduce([belt, buckle, *left, hold]))
# Boots: only the right one, the left is its mirror
ankle = J['ankle']
foot = body[(body[:, 0] > 0) & (body[:, 1] < 70)]
q = Field((ankle[0] - 95, ankle[0] + 100), (-26, 275), (foot[:, 2].min() - 40, foot[:, 2].max() + 45), 7)
upper = both(q.body - 9 - 5 * ease(120, 230, q.y), q.y - 252, 5 - q.y, k=5)
toe = foot[:, 2].min()
outline = ndimage.gaussian_filter1d(q.body, 1, axis=1)
level = int(round((24 - q.low[1]) / FINE))
plan = np.repeat(np.minimum.reduce([q.body[:, i:i + 1, :] for i in range(level - 3, level + 12, 3)]), q.x.shape[1], axis=1)      # what the foot covers, seen from above
sole = both(plan - 11, np.abs(q.y + 3) - 15 - 5 * ease(toe + 170, toe + 185, q.z), k=4) + groove(q.y - 4, 1.4, 1.6)
tread = np.maximum(np.abs((q.z / 15) % 1 - 0.5) * 15 - 2.6, q.y + 11)
sole = both(sole, -tread, k=1.5)
laces, zmid = [], []
for y in np.arange(66, 238, 17.0):           # laces lie on the front of the shaft
    inside_ = (upper < 0) & (np.abs(q.y - y) < FINE) & (np.abs(q.x - ankle[0] - 2) < 5)
    if inside_.any():
        z = q.z[inside_].min()
        for s in (-1, 1):
            laces.append(q.stick((ankle[0] + 2 - 21 * s, y - 5, z + 4.0), (ankle[0] + 2 + 21 * s, y + 5, z + 4.0), 2.6))
boot = np.minimum(either(upper + groove(q.y - 232, 1.6, 1.6) + groove(q.y - 60 - 0.25 * (q.z - toe), 1.5, 1.4) * (q.z < toe + 95), sole, k=2), np.minimum.reduce(laces))
gear['boot_R'] = q.mesh('boot_R', boot)
p, _ = arrays(gear['boot_R'])
gear['boot_L'] = add('boot_L', p * [-1, 1, 1], [f.vertices[::-1] for f in gear['boot_R'].data.polygons])
# Knee pads
q = Field((J['knee'][0] - 95, J['knee'][0] + 95), (J['knee'][1] - 130, J['knee'][1] + 120), (-190, 90), 10)
kx, ky, kz = J['knee']
dx, dy = q.x - kx, q.y - ky - 5
cap = both(q.body - 38, -(q.body - 18), np.sqrt((dx / 60) ** 2 + (dy / 82) ** 2) * 66 - 62, q.z - kz + 6, k=8) + groove(np.sqrt((dx / 60) ** 2 + (dy / 82) ** 2) * 66 - 46, 1.8, 2.2)
ties = both(np.abs(q.body - 21) - 2.6, np.abs(np.abs(dy) - 52) - 11, k=2)
gear['knee_R'] = q.mesh('knee_R', np.minimum(cap, ties))
p, _ = arrays(gear['knee_R'])
gear['knee_L'] = add('knee_L', p * [-1, 1, 1], [f.vertices[::-1] for f in gear['knee_R'].data.polygons])
say('gear', {k: len(o.data.polygons) for k, o in gear.items()})

# --- Detailed clothes: smooth, with seams and hems
def hem(o, inside=5.0, deep=16.0):
    """Edges get a thickness, so that one does not see through a sleeve."""
    return modified(o, 'SOLIDIFY', thickness=4.0, offset=1.0)


def distance(p, melt):
    return ndimage.map_coordinates(melted[melt], ((p - low) / STEP - 0.5).T, order=1, mode='nearest')


def pressed(o, *zones):
    """Gear holds the cloth down: (how far from the body it may be, melt of the field the gear was made from, how much at each point 0 to 1)."""
    for most, melt, zone in zones:
        p, _ = arrays(o)
        for _ in range(4):
            d = distance(p, melt)
            slope = np.stack([distance(p + np.eye(3)[i] * 4, melt) - distance(p - np.eye(3)[i] * 4, melt) for i in range(3)], 1)
            slope /= np.linalg.norm(slope, axis=1, keepdims=True) + 1e-6
            p = p - slope * (np.maximum(d - most, 0) * zone(p))[:, None]
        move(o, p)


within = lambda x, a, b, soft=14: ease(a - soft, a, x) * ease(b + soft, b, x)
pressed(jacket, (15, 14, lambda p: within(p[:, 1], chest - 325, chest + 12) * within(np.abs(p[:, 0]), -1, 138) * (np.abs(p[:, 2]) > 20)),
        (13, 14, lambda p: within(p[:, 1], chest - 300, chest - 170) * (np.abs(p[:, 0]) < 200)),
        (14, 14, lambda p: within(np.abs(p[:, 0]), 64, 120) * (p[:, 1] > chest - 60)),
        (11, 10, lambda p: within(p[:, 1], BELT - 24, BELT + 24, 20)), (8, 5, lambda p: ease(NECK - 22, NECK - 4, p[:, 1] - 0.35 * (p[:, 2] - J['neck'][2]))))
pressed(trousers, (6, 10, lambda p: within(p[:, 1], BELT - 24, BELT + 30, 20)), *[(14, 10, lambda p, y=y: within(p[:, 1], J['knee'][1] + 5 + y - 13, J['knee'][1] + 5 + y + 13, 18)) for y in (-52, 52)],
        (15, 10, lambda p: within(p[:, 1], J['knee'][1] - 75, J['knee'][1] + 85) * (p[:, 2] < J['knee'][2])))
detailed = {}
for o in (jacket, trousers):
    fine = o.copy(); fine.data = o.data.copy(); scene.collection.objects.link(fine)
    fine = modified(fine, 'SUBSURF', levels=2 if SIZE > 600 else 1, render_levels=2)
    p, n = arrays(fine)
    x, y, z = p.T
    if o is jacket:
        d = groove(far(p) - SHORT + 14, 1.5, 1.6) * (np.abs(x) > 200) + groove(x, 1.3, 1.6) * (z < 0) + groove(np.abs(x) - 7, 1.0, 0.7) * (z < 0) + groove(y - 925, 1.5, 1.3)
    else:
        lx = np.abs(x) - np.interp(y, [ankle[1], J['knee'][1], J['hip'][1]], [ankle[0], J['knee'][0], J['hip'][0] + 20])
        d = groove(z - np.interp(y, [ankle[1], J['knee'][1], J['hip'][1]], [ankle[2], J['knee'][2], J['hip'][2]]), 1.3, 1.4) * (lx > 0)
        # Pockets on the thighs
        flat = np.maximum(np.abs(y - 690) - 82, np.abs(z - 2) - 62)
        on = (lx > 25)
        d = d * (flat > 0) - 5.0 * ease(2.5, -2.5, flat) * on + groove(y - 740, 1.5, 2.0) * (flat < 0) * on
    move(fine, p - n * d[:, None])
    fine.name = o.name + '_detailed'
    detailed[o.name] = fine
detailed.update({k: o for k, o in gear.items()})
say('detailed')

# --- Materials. Colours of the jacket and of the gloves are those of arms.py, so that he looks as the player sees himself
JACKET, JACKET_WORN = (0.016, 0.018, 0.0135), (0.031, 0.033, 0.026)
KNIT = (0.050, 0.042, 0.029)
TROUSERS, TROUSERS_WORN = (0.030, 0.0285, 0.022), (0.055, 0.051, 0.040)


def fabric(base, period=2.2, deep=0.3, grid=9.0, ribs=0):
    def paint(n, p):
        fine = weave(n, period)
        dirt = n.ramp(n.noise(0.012, 5), 0.45, 0.75)
        p['colour'] = n.colour(p['colour'], tuple(c * 0.65 for c in base), n.math('MULTIPLY', n.math('SUBTRACT', 1.0, fine), 0.5))
        p['colour'] = n.colour(p['colour'], (0.075, 0.064, 0.048), n.math('MULTIPLY', dirt, 0.14))
        p['normal'] = n.bump(fine, deep, p['normal'])
    return paint


def knitted(n, p):
    rows = weave(n, 3.4)
    fuzz = n.noise(0.9, 3)
    p['colour'] = n.colour(p['colour'], (0.30, 0.30, 0.30), n.math('MULTIPLY', n.math('SUBTRACT', 1.0, rows), 0.62))
    p['normal'] = n.bump(n.math('ADD', rows, n.math('MULTIPLY', fuzz, 0.4)), 0.7, p['normal'])


cloths = {
    'jacket': make('jacket', JACKET, JACKET_WORN, rough=0.86, wear=0.35, edge=0, smudge=0.04, worn_rough=0.9, extra=fabric(JACKET)),
    'trousers': make('trousers', TROUSERS, TROUSERS_WORN, rough=0.88, wear=0.35, edge=0, smudge=0.04, worn_rough=0.9, extra=fabric(TROUSERS)),
    'webbing': make('webbing', KNIT, tuple(c * 1.6 for c in KNIT), rough=0.82, wear=0.6, edge=0, smudge=0.05, worn_rough=0.85, extra=fabric(KNIT, 2.8, 0.4)),
    'leather': make('leather', (0.017, 0.0155, 0.014), (0.05, 0.043, 0.035), rough=0.55, wear=0.6, edge=0, grain=(0.25, 0.35), smudge=0.12, worn_rough=0.7),
    'rubber': make('rubber', (0.013, 0.013, 0.014), (0.035, 0.034, 0.033), rough=0.55, wear=0.5, edge=0, grain=(0.08, 0.8), smudge=0.08),
    'glass': make('glass', (0.006, 0.007, 0.009), rough=0.09, wear=0.0, edge=0, smudge=0.02),
    'knit': make('knit', (0.62, 0.62, 0.62), rough=0.93, wear=0.0, edge=0, smudge=0.02, extra=knitted),
}
WEARS = {'jacket': 'jacket', 'trousers': 'trousers', 'vest': 'webbing', 'belt': 'webbing', 'boot_R': 'leather', 'boot_L': 'leather', 'knee_R': 'rubber', 'knee_L': 'rubber', 'frame': 'rubber', 'glass': 'glass', 'hood': 'knit', 'collar': 'jacket'}
for k, o in detailed.items():
    o.data.materials.clear()
    o.data.materials.append(cloths[WEARS[k]])


def picture(places, name, size=(700, 1000), glow=False):
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 16; scene.render.resolution_x, scene.render.resolution_y = size
    scene.cycles.use_denoising = False
    if not scene.world:
        w = scene.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1.6, 1.6, 1.7, 1)
        sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 22; sun.rotation_euler = Vector((-0.5, -0.8, 0.9)).to_track_quat('-Z', 'Y').to_euler(); scene.collection.objects.link(sun)
        cam = scene.camera = bpy.data.objects.new('c', bpy.data.cameras.new('c')); scene.collection.objects.link(cam); cam.data.clip_end = 20000; cam.data.lens = 60
    cam = scene.camera
    for i, (eye, to) in enumerate(places):
        eye, to = Vector(eye), Vector(to)
        cam.location = eye
        back = (eye - to).normalized(); right = Vector((0, 1, 0)).cross(back).normalized(); up = back.cross(right)
        cam.rotation_euler = Matrix((right, up, back)).transposed().to_euler()
        scene.render.filepath = f'/tmp/{name}{i}.png'; bpy.ops.render.render(write_still=True)


if LOOK:
    for m, outputs, out, target in surface.MADE.values():
        t = m.node_tree; s = outputs['normal'].node; t.links.new(outputs['colour'].node.inputs['Color'].links[0].from_socket, s.inputs['Base Color']); s.inputs['Roughness'].default_value = 0.6; t.links.new(s.outputs[0], out.inputs['Surface'])
    for o in (jacket, trousers):
        o.hide_render = True
    picture([((900, 1100, -2900), (0, 900, 0)), ((2900, 1100, 700), (0, 900, 0)), ((-900, 1100, 2900), (0, 900, 0)), ((260, 1640, -760), (0, 1570, -20))], 'fighter')
    say('look')
    sys.exit()

# --- Simple meshes for the game
COUNT = {'jacket': 4200, 'trousers': 4200, 'vest': 3400, 'belt': 1600, 'boot_R': 1300, 'boot_L': 1300, 'knee_R': 420, 'knee_L': 420, 'frame': 1100, 'glass': 260, 'collar': 600, 'hood': 2200}
simple = {}
for k, o in detailed.items():
    s = o.copy(); s.data = o.data.copy(); scene.collection.objects.link(s)
    s = modified(s, 'TRIANGULATE')
    s = modified(s, 'DECIMATE', ratio=min(1, COUNT[k] / len(s.data.polygons)), use_collapse_triangulate=True)
    s.name = k
    simple[k] = s
    o.name = k + '_detailed'
for o in (jacket, trousers):
    bpy.data.objects.remove(o)
say('triangles', sum(len(o.data.polygons) for o in simple.values()))

# Who moves each point: the nearest skin, stiff things go with one bone
tree = cKDTree(body)
STIFF = {'vest': 'chest', 'frame': 'head', 'glass': 'head', 'knee_R': 'shin_R', 'knee_L': 'shin_L', 'belt': 'pelvis'}


def weights(k, p):
    if k in STIFF:
        w = np.zeros((len(p), len(ORDER))); w[:, ORDER.index(STIFF[k])] = 1
        return w
    d, i = tree.query(p, k=12)
    share = 1 / (d + 4) ** 2
    w = (weight[i] * share[..., None]).sum(1) / share.sum(1)[:, None]
    if k == 'hood':
        up = ease(NECK - 25, NECK + 45, p[:, 1])
        w = np.zeros_like(w); w[:, ORDER.index('head')] = up; w[:, ORDER.index('chest')] = 1 - up
    if k.startswith('boot'):
        up, s = ease(70, 170, p[:, 1]), k[-2:]
        w = np.zeros_like(w); w[:, ORDER.index('shin' + s)] = up; w[:, ORDER.index('foot' + s)] = 1 - up
    w[w < 0.02] = 0
    # Four bones at most
    w[np.arange(len(w))[:, None], np.argsort(w, 1)[:, :-4]] = 0
    return w / w.sum(1, keepdims=True)


surface.SAMPLES.update(colour=4, packed=8, normal=4)
groups = {'kit': [k for k in simple if k != 'hood'], 'hood': ['hood']}
for group, names in groups.items():
    size = SIZE if group == 'kit' else SIZE // 2
    objects = [simple[k] for k in names]
    surface.CAGE = (5.0, 11.0)
    unwrap(objects, 4 / size)
    images = bake(group, objects, size, {k: detailed[k] for k in names})
    done = final(group, images)
    done.use_backface_culling = False
    for o in objects:
        o.data.materials.clear(); o.data.materials.append(done)
        o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
    say('baked', group)
for o in detailed.values():
    bpy.data.objects.remove(o)

skeleton = bpy.data.objects.new('fighter', bpy.data.armatures.new('fighter'))
scene.collection.objects.link(skeleton)
bpy.context.view_layer.objects.active = skeleton
bpy.ops.object.mode_set(mode='EDIT')
for k in ORDER:
    zero, turn = BONES[k if k in BONES else k[:-1] + 'R']
    zero, turn = zero.copy(), turn.copy()
    if k.endswith('_L'):
        zero[0] *= -1
        turn = turn * np.array([[1, -1, -1], [-1, 1, 1], [-1, 1, 1]])      # the same axes seen in a mirror
    e = skeleton.data.edit_bones.new(k)
    e.head, e.tail = Vector(zero) * 0.001, Vector(zero + turn[1] * 100) * 0.001
    e.align_roll(Vector(turn[2]))
bpy.ops.object.mode_set(mode='OBJECT')
for group, names in groups.items():
    for k in names:
        o = simple[k]
        o.vertex_groups.clear()
        w = weights(k, arrays(o)[0])
        for j, bone in enumerate(ORDER):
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
    one.name = group
    one.data.transform(Matrix.Scale(0.001, 4))
    one.parent = skeleton
    one.modifiers.new('fighter', 'ARMATURE').object = skeleton
save('fighter', export_yup=False, export_image_format='WEBP', export_image_quality=90, export_animations=False, export_tangents=False, export_attributes=False)
say('saved')
