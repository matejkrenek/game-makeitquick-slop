"""Makes the zombies, models/zombie-<name>.gltf.json with textures: bodies in torn clothes, bent by the 15 parts of the dummy (dummy.py) and a jaw.
python tools/blender/zombies.py <folder data of makehuman-data 1.1.1 from Ubuntu> <targets.npz of the package makehuman 1.3.2 from PyPI> [names] [size of the texture, 1024]
Needs numpy, scipy, pillow, rectpack, meshoptimizer, and bpy for the occlusion. Blender draws nothing here: textures are painted point by point on the finished shape, so rot, blood and dirt go over seams and from cloth to skin.
Bodies, clothes, hair and skins are the graphical assets of MakeHuman (CC0, see hand_base.py).

Every body is stretched to the joints of the dummy, limb by limb, so 3d/puppet.js moves it and it falls exactly like the dummy. It stands straight with its arms down and looks to -Z, metres.
Attributes of the only mesh: skinIndex are numbers of parts in the order of PARTS of puppet.js, 15 is the jaw; _mark = [cloth that can be dyed, glow of the eyes, hair, 1].
`extras` of the mesh: jaw = its joint, eyes = middle of the left and of the right eyeball, face = what the face can do, see FACE and write(), lod = indices of a coarse shape on the same points, for shadows and far away, soft = { triangles of each part, first and count } of the index, which is sorted by the parts.
"""
import base64
import ctypes
import json
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from meshoptimizer._loader import lib
from PIL import Image
from rectpack import newPacker
from scipy import ndimage
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

DATA, TARGETS = sys.argv[1:3]
MODELS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models'))
SIZE = next((int(a) for a in sys.argv[3:] if a.isdigit()), 1024)
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
ease = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
cross = lambda a, b: a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]     # of flat vectors
path = lambda *a: os.path.join(DATA, *a)
MM = 101.0                                   # the same size as the dummy

PARTS = ['pelvis', 'chest', 'head', *(f'{n}_{s}' for n in ('arm', 'fore', 'hand', 'thigh', 'shin', 'foot') for s in 'LR'), 'jaw']
SKIN, CLOTH, SHOE, HAIR, EYE, TEETH = range(6)

# --- The cast. body = targets and how much of each, wear = clothes, tris = how many triangles; bare(y, x) = where cloth is torn away
OLD, YOUNG = 'macrodetails/{}-{}-old', 'macrodetails/{}-{}-young'
both = lambda name, k: {name.format('l'): k, name.format('r'): k}
GAUNT = {**both('cheek/{}-cheek-volume-decr', 1), **both('cheek/{}-cheek-bones-incr', 0.8), **both('cheek/{}-cheek-inner-decr', 0.7), **both('eyes/{}-eye-bag-incr', 0.8), **both('eyes/{}-eye-push1-in', 0.6), 'head/head-fat-decr': 0.6,
         'expression/units/caucasian/eyebrows-left-down': 0.8, 'expression/units/caucasian/eyebrows-right-down': 0.8, 'expression/units/caucasian/mouth-upward-retraction': 0.45, 'expression/units/caucasian/nose-compression': 0.5}


def build(race, sex, age, muscle, weight, **more):
    m, w = ('minmuscle', 'averagemuscle', 'maxmuscle'), ('minweight', 'averageweight', 'maxweight')
    out = {f'macrodetails/{race}-{sex}-{age}': 1}
    for i, a in enumerate(m):
        for j, b in enumerate(w):
            k = max(0, 1 - abs(muscle - i)) * max(0, 1 - abs(weight - j))
            if k:
                out[f'macrodetails/universal-{sex}-{age}-{a}-{b}'] = k
    return out


CAST = {
    'man': {'seed': 1, 'body': {**build('caucasian', 'male', 'old', 0.8, 0.8), **GAUNT, 'asym/asym-cheek-1-l': 0.8}, 'skin': 'old_lightskinned_male_diffuse', 'tone': (0.50, 0.53, 0.43), 'wear': ['male_casualsuit01', 'shoes01'], 'hair': 'short02',
            'wounds': [('head', (-52, 78, -70), 34), ('chest', (70, 120, -120), 60), ('arm_L', (0, -130, -40), 45), ('thigh_R', (20, -260, -70), 55), ('fore_R', (0, -130, -30), 40)]},
    'clerk': {'seed': 2, 'body': {**build('african', 'male', 'old', 0.7, 1.1), **GAUNT, 'asym/asym-brown-1-r': 0.8, 'nose/nose-width1-decr': 0.4}, 'skin': 'old_darkskinned_male_diffuse', 'tone': (0.40, 0.39, 0.34), 'wear': ['male_elegantsuit01', 'shoes03'], 'hair': 'short01', 'light': 0.055,
              'wounds': [('head', (60, 120, -40), 42), ('head', (30, 20, -95), 24), ('chest', (-60, 60, -130), 75), ('arm_R', (30, -120, -30), 55), ('shin_L', (0, -150, -50), 50)]},
    'woman': {'seed': 3, 'body': {**build('caucasian', 'female', 'old', 0.8, 0.5), **GAUNT}, 'skin': 'middleage_lightskinned_female_diffuse', 'tone': (0.55, 0.56, 0.49), 'wear': ['female_elegantsuit01', 'shoes03'], 'hair': 'long01',
              'wounds': [('head', (48, 60, -75), 30), ('chest', (0, 170, -100), 55), ('fore_L', (0, -120, -25), 45), ('thigh_L', (-20, -380, -60), 48), ('shin_R', (10, -170, -45), 50)]},
    'runner': {'seed': 4, 'body': {**build('caucasian', 'male', 'young', 1.35, 0.35), **GAUNT, 'expression/units/caucasian/mouth-retraction': 0.6}, 'skin': 'young_lightskinned_male_diffuse2', 'tone': (0.56, 0.50, 0.44), 'wear': ['male_casualsuit06', 'shoes05'], 'hair': 'short04', 'gore': 1.5,
               'wounds': [('head', (0, 0, -105), 46), ('chest', (-80, 60, -110), 55), ('fore_L', (0, -90, -30), 55), ('fore_R', (0, -170, -30), 45), ('thigh_L', (0, -250, -80), 50)]},
    'spitter': {'seed': 5, 'body': {**build('asian', 'male', 'old', 0.1, 0.05), **GAUNT, 'neck/neck-double-incr': 1.6, 'neck/neck-scale-horiz-incr': 1.0, 'neck/neck-scale-depth-incr': 1.2, 'stomach/stomach-tone-decr': 0.8}, 'skin': 'old_lightskinned_male_diffuse2', 'tone': (0.47, 0.56, 0.34), 'wear': ['male_casualsuit06', None], 'topless': True, 'hair': None, 'acid': True,
                'wounds': [('head', (-40, 130, -60), 34), ('chest', (0, 200, -80), 60), ('chest', (40, 20, -100), 48), ('arm_R', (10, -200, -30), 36)]},
    'bloater': {'seed': 6, 'body': {**build('caucasian', 'male', 'old', 0.6, 2.0), 'stomach/stomach-pregnant-incr': 1.0, 'neck/neck-double-incr': 1.0, 'head/head-fat-incr': 0.8, **both('eyes/{}-eye-bag-incr', 1)}, 'skin': 'old_lightskinned_male_diffuse2', 'tone': (0.52, 0.56, 0.38), 'wear': ['male_worksuit01', 'shoes01'], 'hair': None, 'boils': True,
                'wounds': [('head', (60, 110, -50), 40), ('chest', (-90, 40, -190), 85), ('arm_L', (-20, -150, -40), 60), ('fore_R', (0, -120, -30), 45), ('chest', (90, 170, -110), 50)]},
    'brute': {'seed': 7, 'body': {**build('caucasian', 'male', 'young', 2.0, 1.55), 'torso/torso-vshape-incr': 0.9, 'torso/torso-muscle-dorsi-incr': 0.8, 'torso/torso-muscle-pectoral-incr': 0.6, 'neck/neck-scale-horiz-incr': 1.0, 'neck/neck-scale-depth-incr': 0.6, 'head/head-scale-horiz-decr': 0.5, 'head/head-square': 0.8, **both('eyes/{}-eye-push1-in', 1),
                                   'expression/units/caucasian/eyebrows-left-down': 1, 'expression/units/caucasian/eyebrows-right-down': 1}, 'skin': 'middleage_lightskinned_male_diffuse', 'tone': (0.50, 0.44, 0.42), 'wear': ['male_casualsuit04', 'shoes04'], 'hair': None, 'gore': 1.2, 'dark': 0.45,
              'wounds': [('head', (50, 140, -50), 50), ('chest', (90, 150, -150), 85), ('arm_R', (30, -110, -50), 75), ('fore_L', (0, -130, -40), 60), ('chest', (-40, 40, -150), 60), ('thigh_R', (0, -200, -100), 70)]},
    # Bosses of the hospital. coat = the colour their clothes are painted with, mask = what a surgeon wears over the face and the head
    'surgeon': {'seed': 8, 'body': {**build('caucasian', 'male', 'old', 1.7, 1.2), **GAUNT, 'torso/torso-vshape-incr': 0.5, 'neck/neck-scale-horiz-incr': 0.6}, 'skin': 'old_lightskinned_male_diffuse', 'tone': (0.52, 0.52, 0.45), 'wear': ['male_elegantsuit01', 'shoes03'], 'hair': None, 'gore': 1.7, 'coat': (0.66, 0.72, 0.68), 'mask': (0.34, 0.50, 0.46),
                'wounds': [('head', (62, 60, -30), 30), ('chest', (80, 120, -140), 70), ('fore_L', (0, -120, -30), 50), ('thigh_L', (0, -240, -90), 50)]},
    'matron': {'seed': 9, 'body': {**build('caucasian', 'female', 'old', 1.0, 1.75), 'neck/neck-double-incr': 1.6, 'neck/neck-scale-horiz-incr': 1.0, 'head/head-fat-incr': 0.5, **both('eyes/{}-eye-bag-incr', 1), **both('eyes/{}-eye-push1-in', 0.6)}, 'skin': 'middleage_lightskinned_female_diffuse', 'tone': (0.50, 0.57, 0.38), 'wear': ['female_elegantsuit01', 'shoes03'], 'hair': 'bob02', 'acid': True, 'gore': 1.2, 'coat': (0.70, 0.72, 0.70),
               'wounds': [('head', (-50, 90, -50), 36), ('chest', (-70, 90, -150), 70), ('arm_L', (0, -130, -30), 50), ('shin_R', (0, -150, -50), 55)]},
    'patient': {'seed': 10, 'body': {**build('caucasian', 'male', 'old', 1.9, 1.9), 'torso/torso-muscle-dorsi-incr': 0.8, 'neck/neck-scale-horiz-incr': 1.4, 'neck/neck-scale-depth-incr': 1.0, 'head/head-square': 0.6, 'stomach/stomach-pregnant-incr': 0.4, **both('eyes/{}-eye-push1-in', 1), 'asym/asym-cheek-1-l': 1, 'asym/asym-brown-1-r': 1}, 'skin': 'middleage_lightskinned_male_diffuse2', 'tone': (0.58, 0.52, 0.50), 'wear': ['male_casualsuit06', None], 'topless': True, 'hair': None, 'boils': True, 'gore': 1.3,
                'wounds': [('head', (40, 150, -40), 60), ('chest', (0, 120, -180), 95), ('chest', (-120, 200, -120), 60), ('arm_L', (-20, -120, -50), 85), ('fore_R', (0, -120, -40), 70), ('thigh_R', (0, -200, -100), 70)]}
}
# What the face can do, in the order 3d/face.js of the engine knows: targets of MakeHuman and how much of each at 1. half = only the left (-1) or the right (1) half of the face
UNIT = 'expression/units/caucasian/'
FACE = [
    ('shut_L', {UNIT + 'eye-left-closure': 1}, 0), ('shut_R', {UNIT + 'eye-right-closure': 1}, 0),
    ('angry', {UNIT + 'eyebrows-left-down': 0.9, UNIT + 'eyebrows-right-down': 0.9, UNIT + 'nose-compression': 1}, 0),
    ('pain', {UNIT + 'eyebrows-left-inner-up': 1.3, UNIT + 'eyebrows-right-inner-up': 1.3, UNIT + 'eyebrows-left-up': 0.6, UNIT + 'eyebrows-right-up': 0.6}, 0),
    *((f'snarl_{s}', {UNIT + 'mouth-upward-retraction': 0.7, UNIT + f'nose-{side}-elevation': 1, UNIT + f'nose-{side}-dilatation': 1}, o) for s, side, o in (('L', 'left', -1), ('R', 'right', 1))),
    ('stretch', {UNIT + 'mouth-depression-retraction': 0.8, UNIT + 'mouth-retraction': 0.7, UNIT + 'neck-platysma': 0.9}, 0),
    ('pucker', {UNIT + 'mouth-protusion': 0.6, UNIT + 'mouth-pursing': 0.55}, 0),
    ('puff', {'cheek/l-cheek-volume-incr': 1.6, 'cheek/r-cheek-volume-incr': 1.6, UNIT + 'mouth-compression': 0.4}, 0)
]
# How many triangles each piece keeps, and how dense its texture is
HEAD = 2900
KEEP = {'body': 4500, 'cloth': 2900, 'shoes': 500, 'hair': 750, 'eyes': 120, 'teeth': 460}
DENSE = {'body': 1.0, 'cloth': 0.72, 'shoes': 0.6, 'hair': 0.8, 'eyes': 2.0, 'teeth': 1.5}

base, targets = np.load(path('3dobjs', 'base.npz')), np.load(TARGETS)
rig = json.load(open(path('rigs', 'default.mhskel')))
heavy = json.load(open(path('rigs', 'default_weights.mhw')))['weights']
BODY = 13380
BONES = list(rig['bones'])
parent = {b: rig['bones'][b]['parent'] for b in BONES}
W = np.zeros((len(base['coord']), len(BONES)))
for b, list_ in heavy.items():
    for i, k in list_:
        W[i, BONES.index(b)] = k
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)


def above(b):
    while b:
        yield b
        b = parent[b]


def part_of(b):
    """Which parts of the puppet carry a bone of MakeHuman, with shares."""
    side = '_' + b[-1] if b[-2:] in ('.L', '.R') else ''
    for a in above(b):
        n = a.split('.')[0]
        if n == 'jaw': return {'jaw': 1}
        if n == 'head' or n == 'neck03': return {'head': 1}
        if n == 'neck02': return {'head': 0.6, 'chest': 0.4}
        if n == 'neck01': return {'head': 0.2, 'chest': 0.8}
        if n == 'wrist': return {'hand' + side: 1}
        if n.startswith('lowerarm'): return {'fore' + side: 1}
        if n.startswith('upperarm'): return {'arm' + side: 1}
        if n == 'shoulder01': return {'arm' + side: 0.3, 'chest': 0.7}
        if n == 'foot': return {'foot' + side: 1}
        if n.startswith('lowerleg'): return {'shin' + side: 1}
        if n.startswith('upperleg'): return {'thigh' + side: 1}
    return {'trunk': 1}


GROUP = np.zeros((len(BONES), len(PARTS) + 1))   # the last column is the trunk, shared by height
for i, b in enumerate(BONES):
    for p, k in part_of(b).items():
        GROUP[i, len(PARTS) if p == 'trunk' else PARTS.index(p)] = k

# --- The joints of the dummy, which every body gets
dummy = json.load(open(os.path.join(MODELS, 'dummy.gltf.json')))
REST = {}


def walk(i, o):
    n = dummy['nodes'][i]
    p = o + np.array(n.get('translation', [0, 0, 0]))
    REST[n['name']] = p * 1000
    for c in n.get('children', []):
        walk(c, p)


for i in dummy['scenes'][0]['nodes']:
    walk(i, np.zeros(3))


def axes(a, b, front):
    up = unit(a - b)
    front = unit(front - up * (front @ up))
    return np.stack([np.cross(front, up), up, -front])


def turn(axis, angle):
    x, y, z = unit(np.asarray(axis, float))
    c, s = np.cos(angle), np.sin(angle)
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + s * k + (1 - c) * k @ k


class Body:
    def __init__(self, one):
        v = base['coord'].astype(float).copy()
        for name, share in one['body'].items():
            p = 'targets/' + name
            v[targets[p + '.index']] += targets[p + '.vector'].astype(float) * 1e-3 * share
        self.raw = v
        self.ground = v[:BODY, 1].min()
        self.v = self.game(v)
        J = lambda b, end='head': self.v[rig['joints'][rig['bones'][b][end]]].mean(0)
        # Fingers bent to claws, each a little different
        rnd = np.random.default_rng(one['seed'])
        local = {}
        for s, o in (('R', 1), ('L', -1)):
            palm = unit(np.cross(J('finger2-1.' + s) - J('wrist.' + s), J('finger5-1.' + s) - J('wrist.' + s))) * o
            for f in range(1, 6):
                for k in range(1, 4):
                    b = f'finger{f}-{k}.{s}'
                    way = unit(J(b, 'tail') - J(b))
                    a = (0.25 if f == 1 else (0.30, 0.65, 0.5)[k - 1]) * rnd.uniform(0.6, 1.35)
                    local[b] = turn(np.cross(way, palm if f > 1 else unit(palm + unit(J('finger3-1.' + s) - J(b)))), a)
        world = {}
        for b in BONES:
            for a in reversed(list(above(b))):
                if a in world:
                    continue
                R, t = world[parent[a]] if parent[a] else (np.eye(3), np.zeros(3))
                if a in local:
                    j = J(a)
                    world[a] = (R @ local[a], R @ (j - local[a] @ j) + t)
                else:
                    world[a] = (R, t)
        self.curl = [world[b] for b in BONES]
        # To the joints of the dummy
        neck, waist = (J('neck02') + J('neck01')) / 2, None
        hips = (J('upperleg01.R') + J('upperleg01.L')) / 2
        neck[0] = hips[0] = 0
        waist = hips + (neck - hips) * ((REST['chest'] - REST['pelvis'])[1] / (REST['head'] - REST['pelvis'])[1])
        waist[2] += REST['chest'][2] - (REST['pelvis'][2] + (REST['head'] - REST['pelvis'])[2] * 0.39)
        front = np.array([0, 0, -1.0])
        self.fit = {}
        def put(name, joint, R, k=(1, 1, 1)):
            self.fit[name] = (np.diag(k) @ R, REST[name] - np.diag(k) @ R @ joint)
        wide = REST['arm_R'][0] / J('upperarm01.R')[0]
        tall = (REST['head'] - REST['chest'])[1] / (neck - waist)[1]
        put('pelvis', hips, np.eye(3), (REST['thigh_R'][0] / J('upperleg01.R')[0] * 0.5 + 0.5, (REST['chest'] - REST['pelvis'])[1] / (waist - hips)[1], 1))
        put('chest', waist, np.eye(3), (wide * 0.5 + 0.5, tall, 1))
        put('head', neck, np.eye(3))
        self.fit['jaw'] = self.fit['head']
        self.jaw = self.fit['head'][0] @ J('jaw') + self.fit['head'][1]
        for s, o in (('R', 1), ('L', -1)):
            S, E, H, K = J('upperarm01.' + s), J('lowerarm01.' + s), J('wrist.' + s), J('finger3-1.' + s)
            arm = axes(S, E, H - E)
            fore = axes(E, H, np.cross(unit(E - H), arm[0]))
            long = lambda a, b, c, d: np.linalg.norm(REST[a + s] - REST[b + s]) / np.linalg.norm(c - d)
            put('arm_' + s, S, arm, (1, long('arm_', 'fore_', S, E), 1))
            put('fore_' + s, E, fore, (1, long('fore_', 'hand_', E, H), 1))
            put('hand_' + s, H, axes(H, K, -fore[2]))
            P, N, A = J('upperleg01.' + s), J('lowerleg01.' + s), J('foot.' + s)
            put('thigh_' + s, P, axes(P, N, front), (1, long('thigh_', 'shin_', P, N), 1))
            put('shin_' + s, N, axes(N, A, front), (1, long('shin_', 'foot_', N, A), 1))
            put('foot_' + s, A, np.eye(3), (1, 1, 1))
        self.waist = waist[1]

    def game(self, v):
        return (v - [0, self.ground, 0]) * np.array([-1.0, 1.0, -1.0]) * MM

    def pose(self, p, w):
        """p in the game's axes, w = weights of bones of MakeHuman. Gives points standing like the dummy and weights of parts"""
        q = sum(w[:, i:i + 1] * (p @ R.T + t) for i, (R, t) in enumerate(self.curl) if w[:, i].any())
        g = w @ GROUP
        up = ease(-85, 85, p[:, 1] - self.waist)
        g[:, 1] += g[:, -1] * up
        g[:, 0] += g[:, -1] * (1 - up)
        g = g[:, :-1]
        out = sum(g[:, i:i + 1] * (q @ self.fit[n][0].T + self.fit[n][1]) for i, n in enumerate(PARTS) if g[:, i].any())
        return out, g


def cloth(kind, name, body):
    """A piece of clothing laid on the body as MakeHuman does: every point hangs on three points of the body."""
    folder = path(kind, name)
    file = next(f for f in os.listdir(folder) if f.endswith('.mhclo'))
    scale, refs, gone, mode = np.ones(3), [], [], ''
    for line in open(os.path.join(folder, file)):
        w = line.split()
        if not w or w[0] == '#':
            continue
        if w[0] in ('x_scale', 'y_scale', 'z_scale'):
            k = 'xyz'.index(w[0][0])
            scale[k] = abs(body.raw[int(w[1])][k] - body.raw[int(w[2])][k]) / float(w[3])
        elif w[0] in ('verts', 'delete_verts', 'weights'):
            mode = w[0]
        elif mode == 'verts' and w[0].lstrip('-').isdigit():
            if len(w) == 1:
                refs.append([int(w[0])] * 3 + [1, 0, 0, 0, 0, 0])
            else:
                refs.append([*map(int, w[:3]), *map(float, w[3:9])])
        elif mode == 'delete_verts':
            it = iter(range(len(w)))
            for i in it:
                if i + 2 < len(w) and w[i + 1] == '-':
                    gone += range(int(w[i]), int(w[i + 2]) + 1)
                    next(it); next(it)
                elif w[i].isdigit():
                    gone.append(int(w[i]))
    refs = np.array(refs)
    near, k = refs[:, :3].astype(int), refs[:, 3:6]
    v = (body.raw[near] * k[..., None]).sum(1) + refs[:, 6:9] * scale
    k = np.maximum(k, 0) + 1e-6
    w = (W[near] * (k / k.sum(1, keepdims=True))[..., None]).sum(1)
    mesh = np.load(os.path.join(folder, next(f for f in os.listdir(folder) if f.endswith('.npz'))))
    return body.game(v), w, mesh, gone, folder


def triangles(quads, uvs):
    f, t = [], []
    for a, b, c in ((0, 1, 2), (0, 2, 3)):
        ok = (quads[:, a] != quads[:, b]) & (quads[:, b] != quads[:, c]) & (quads[:, a] != quads[:, c])
        f.append(quads[ok][:, [a, b, c]]); t.append(uvs[ok][:, [a, b, c]])
    return np.concatenate(f), np.concatenate(t)


def normals(p, f):
    n = np.zeros_like(p)
    c = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
    for i in range(3):
        np.add.at(n, f[:, i], c)
    return unit(n)


def picture(file, mode='RGB'):
    return np.asarray(Image.open(file).convert(mode), np.float32) / 255 if file and os.path.exists(file) else None


def simpler(index, p, extra, keep, error, still=False):
    """Fewer triangles on the same points. extra = what else should not change, None = only the shape matters. The Python functions of meshoptimizer give wrong types, so the library is called itself. still = points on the edge of the piece stay"""
    size, number, points, numbers = ctypes.c_size_t, ctypes.c_float, ctypes.POINTER(ctypes.c_uint), ctypes.POINTER(ctypes.c_float)
    index, p, out = np.ascontiguousarray(index, np.uint32), np.ascontiguousarray(p, np.float32), np.zeros(index.size, np.uint32)
    first = (out.ctypes.data_as(points), index.ctypes.data_as(points), size(index.size), p.ctypes.data_as(numbers), size(len(p)), size(12))
    if extra is None:
        call = lib.meshopt_simplifySloppy
        call.restype, call.argtypes = size, None
        return out[:call(*first, size(keep * 3), number(error), None)]
    extra, weigh = np.ascontiguousarray(extra, np.float32), np.ones(extra.shape[1], np.float32)
    call = lib.meshopt_simplifyWithAttributes
    call.restype, call.argtypes = size, None
    return out[:call(*first, extra.ctypes.data_as(numbers), size(4 * len(weigh)), weigh.ctypes.data_as(numbers), size(len(weigh)), None, size(keep * 3), number(error), ctypes.c_uint(int(still)), None)]


def piece(name, kind, p, g, quads, uvs, texco, colour, bumps=None, keep=1000, sew=None, moves=None):
    """Points split where the map is cut, made simpler. colour, bumps = pictures, sew = the points look where they do with these quads, which go on in another piece, moves = how far each point goes with every shape of FACE"""
    f, t = triangles(quads, uvs)
    whole = f if sew is None else triangles(sew, sew)[0]
    n = normals(p, whole)
    pairs, back = np.unique(np.stack([f.ravel(), t.ravel()], 1), axis=0, return_inverse=True)
    P, G, N, T = p[pairs[:, 0]], g[pairs[:, 0]], n[pairs[:, 0]], texco[pairs[:, 1]]
    index = back.reshape(-1).astype(np.uint32)
    if len(index) // 3 > keep:
        extra = np.concatenate([N * 0.6, T * 2.0, G * 0.35], 1) * 0.12
        if moves is not None:   # lids and lips keep the points they need to move
            extra = np.concatenate([extra, np.linalg.norm(moves, axis=2).T[pairs[:, 0]] * [0.09 if n.startswith('shut') else 0.03 for n, *_ in FACE]], 1)
        index = simpler(index, P / np.ptp(P, 0).max(), extra, keep, 0.2, sew is not None)
    used, index = np.unique(index, return_inverse=True)
    face = None if moves is None else np.stack([np.stack([m, normals(p + m, whole) - n], 1)[pairs[used, 0]] for m in moves], 1)   # points, shapes, [way, change of the normal]
    return {'name': name, 'kind': kind, 'face': face, 'p': P[used], 'g': G[used], 'n': N[used], 't': T[used], 'f': index.reshape(-1, 3), 'colour': colour, 'bumps': bumps}


def pieces(one):
    body = Body(one)
    out, hidden = [], set()
    def wear(kind, name, what, code, keep, only=None, image=None):
        v, w, mesh, gone, folder = cloth(kind, name, body)
        p, g = body.pose(v, w)
        q, u = mesh['fvert'], mesh['fuvs']
        if only is not None:
            ok = only(p[q].mean(1), mesh['texco'][u].mean(1))
            q, u = q[ok], u[ok]
        else:
            hidden.update(gone)
        files = os.listdir(folder)
        pick = lambda s: next((os.path.join(folder, f) for f in files if f.endswith(s + '.png')), None)
        out.append(piece(what, code, p, g, q, u, mesh['texco'], picture(image or pick('_diffuse'), 'RGBA'), picture(pick('_normal')), keep))
        return gone
    topless = one.get('topless')
    # One without a shirt: only the trousers of the suit, the lower half of its picture
    gone = wear('clothes', one['wear'][0], 'cloth', CLOTH, KEEP['cloth'] // (2 if topless else 1), (lambda c, t: c[:, 1] < 1075) if topless else None)
    if topless:
        low = body.pose(body.v[:BODY], W[:BODY])[0]
        hidden.update(i for i in gone if i < BODY and low[i, 1] < 1010)
    if one['wear'][1]:
        wear('clothes', one['wear'][1], 'shoes', SHOE, KEEP['shoes'])
    if one['hair']:
        wear('hair', one['hair'], 'hair', HAIR, KEEP['hair'] * (2 if one['hair'] == 'long01' else 1))
    wear('eyes', 'low-poly', 'eyes', EYE, KEEP['eyes'], image=path('eyes', 'materials', 'ice_eye.png'))
    wear('teeth', 'teeth_shape03', 'teeth', TEETH, KEEP['teeth'], image=path('teeth', 'materials', 'teeth.png'))
    p, g = body.pose(body.v, W)
    q, u = base['fvert'], base['fuvs']
    lost = np.zeros(len(p), bool)
    lost[list(hidden)] = True
    ok = (q.max(1) < BODY) & ~lost[q].all(1)
    moves = []
    edge = np.concatenate([np.stack([q[ok][:, a], q[ok][:, b]], 1) for a, b in ((0, 1), (1, 2), (2, 3), (3, 0), (1, 0), (2, 1), (3, 2), (0, 3))])
    many = np.maximum(np.bincount(edge[:, 0], minlength=len(p)), 1)[:, None]
    around = lambda x: np.stack([np.bincount(edge[:, 0], x[edge[:, 1], k], len(p)) for k in range(3)], 1) / many
    e = next(o['p'] for o in out if o['name'] == 'eyes')
    ball = {side: (e[e[:, 0] * o > 0].min(0) + e[e[:, 0] * o > 0].max(0)) / 2 for side, o in (('left', -1), ('right', 1))}
    BALL = np.ptp(e[e[:, 0] > 0], 0).max() / 2
    for _, shape, half in FACE:
        v = body.raw.copy()
        for name, share in shape.items():
            v[targets[f'targets/{name}.index']] += targets[f'targets/{name}.vector'].astype(float) * 1e-3 * share
        m = body.pose(body.game(v), W)[0] - p
        if 'mouth' in ''.join(shape):   # skin gives way softly, otherwise a cheek folds over the lip
            for _ in range(6):
                m = m * 0.4 + around(m) * 0.6
        if name.endswith('closure'):   # over the eyeball, which bulges out under it, without the folds it has when it is open
            lid = ease(0.3, 2.5, np.linalg.norm(m, axis=1))[:, None]
            x = p + m
            for _ in range(8):
                x += (around(x) - x) * lid * 0.5
                d = np.linalg.norm(x - ball[name.split('-')[1]], axis=1, keepdims=True)
                x += (x - ball[name.split('-')[1]]) * (np.maximum(d, BALL + 1.3) / d - 1) * lid
            m = x - p
        moves.append(m * ease(-6, 6, p[:, :1] * half) if half else m)
    # The head apart, it keeps more triangles
    top = g[q][..., [2, 15]].sum(-1).mean(1) > 0.5
    skin = picture(path('skins', 'textures', one['skin'] + '.png'))
    rest = (ok & ~top).sum() * 2
    out.append(piece('body', SKIN, p, g, q[ok & top], u[ok & top], base['texco'], skin, None, HEAD, q[ok], np.array(moves)))
    out.append(piece('body', SKIN, p, g, q[ok & ~top], u[ok & ~top], base['texco'], skin, None, min(rest, KEEP['body'] - HEAD + (900 if topless else 0)), q[ok]))
    return body, out


def islands(o):
    f = o['f']
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]]])
    # Points with the same place in the map belong together
    _, same = np.unique(np.round(o['t'], 6), axis=0, return_inverse=True)
    same = same.reshape(-1)
    n = same.max() + 1
    g = connected_components(coo_matrix((np.ones(len(e)), (same[e[:, 0]], same[e[:, 1]])), (n, n)), False)[1]
    return g[same]


def pack(list_):
    """Every island gets a place in the atlas by how large it is on the body."""
    todo = []
    for o in list_:
        lab = islands(o)
        o['uv'] = np.zeros_like(o['t'])
        for i in np.unique(lab):
            mine = lab == i
            f = o['f'][mine[o['f'][:, 0]]]
            a, b, c = (o['p'][f[:, k]] for k in range(3))
            real = np.linalg.norm(np.cross(b - a, c - a), axis=1).sum() / 2
            a, b, c = (o['t'][f[:, k]] for k in range(3))
            flat = np.abs(cross(b - a, c - a)).sum() / 2
            low, high = o['t'][mine].min(0), o['t'][mine].max(0)
            y = o['p'][f].reshape(-1, 3)[:, 1].mean()
            k = DENSE[o['name']] * (1.7 if o['kind'] == SKIN and y > 1450 else 1)
            todo.append((o, mine, low, high - low, k * np.sqrt(real / max(flat, 1e-9))))
    a, b = 0.05, 3.0
    best = None
    PAD = 3
    for _ in range(12):
        k = (a + b) / 2
        packer = newPacker(rotation=False)
        for i, (_, _, _, size, s) in enumerate(todo):
            packer.add_rect(*(int(np.ceil(x * s * k)) + 2 * PAD for x in size), i)
        packer.add_bin(SIZE, SIZE)
        packer.pack()
        if packer and len(packer.rect_list()) == len(todo):
            best, a = (k, packer.rect_list()), k
        else:
            b = k
    k, rects = best
    for _, x, y, w, h, i in rects:
        o, mine, low, size, s = todo[i]
        o['uv'][mine] = ((o['t'][mine] - low) * s * k + [x + PAD, y + PAD]) / SIZE
    return k


def raster(list_):
    """For every point of the atlas: which piece it belongs to, where on the body it is and what its pictures have there."""
    S = SIZE
    maps = {'which': np.full((S, S), -1, np.int16), 'kind': np.zeros((S, S), np.int8), 'p': np.zeros((S, S, 3), np.float32), 'n': np.zeros((S, S, 3), np.float32), 't': np.zeros((S, S, 2), np.float32), 'g': np.zeros((S, S, len(PARTS)), np.float32), 'ao': np.ones((S, S), np.float32)}
    for i, o in enumerate(list_):
        uv = o['uv'] * S
        for f in o['f']:
            a, b, c = uv[f]
            lo, hi = np.floor(np.minimum(np.minimum(a, b), c) - 1).astype(int), np.ceil(np.maximum(np.maximum(a, b), c) + 1).astype(int)
            lo, hi = np.maximum(lo, 0), np.minimum(hi, S)
            x, y = np.meshgrid(np.arange(lo[0], hi[0]) + 0.5, np.arange(lo[1], hi[1]) + 0.5)
            d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(d) < 1e-9:
                continue
            u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d
            v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d
            soft = 0.75 / np.sqrt(abs(d))
            ok = (u > -soft) & (v > -soft) & (u + v < 1 + soft)
            Y, X = y[ok].astype(int), x[ok].astype(int)
            k = np.stack([1 - u[ok] - v[ok], u[ok], v[ok]], 1)
            maps['which'][Y, X] = i; maps['kind'][Y, X] = o['kind']
            for name in ('p', 'n', 't', 'g'):
                maps[name][Y, X] = k @ o[name][f]
            maps['ao'][Y, X] = k @ o['ao'][f]
    maps['n'] = unit(maps['n'])
    return maps


NOISE = np.random.default_rng(5).random((64, 64, 64), np.float32)


def noise(p, size, octaves=4, seed=0):
    """0 to 1, size in mm of its largest waves."""
    out, k, total = 0, 1.0, 0
    for i in range(octaves):
        q = p / size * 2 ** i + seed * 7.31 + i * 13.7
        out = out + k * ndimage.map_coordinates(NOISE, q.T, order=1, mode='grid-wrap')
        total += k; k *= 0.55
    return np.clip((out / total - 0.5) * 1.9 + 0.5, 0, 1)


mix = lambda a, b, k: a + (np.asarray(b, np.float32) - a) * np.asarray(k)[:, None]


def paint(one, list_, maps, body):
    ok = maps['which'] >= 0
    p, n, t, kind, which, g, ao = (maps[k][ok] for k in ('p', 'n', 't', 'kind', 'which', 'g', 'ao'))
    colour, bump, alpha = np.zeros((len(p), 3), np.float32), np.tile(np.float32([0, 0, 1]), (len(p), 1)), np.ones(len(p), np.float32)
    for i, o in enumerate(list_):
        mine = which == i
        if not mine.any():
            continue
        for what, to in (('colour', colour), ('bumps', bump)):
            im = o[what]
            if im is None:
                continue
            h, w = im.shape[:2]
            # Smoothed to the density it will have
            uv = o['uv'][o['f']] * SIZE
            tt = o['t'][o['f']] * [w, h]
            area = lambda q: np.abs(cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])).sum()
            s = max(0, np.sqrt(area(tt) / area(uv)) * 0.30 - 0.2)
            q = np.stack([(1 - t[mine, 1]) % 1 * h - 0.5, t[mine, 0] % 1 * w - 0.5])
            for c in range(im.shape[2]):
                v = ndimage.map_coordinates(ndimage.gaussian_filter(im[..., c], s) if s > 0.3 else im[..., c], q, order=1, mode='nearest')
                if c == 3:
                    alpha[mine] = v
                else:
                    to[mine, c] = v if what == 'colour' else v * 2 - 1
    skin, cloth_, shoe, hair, eye, teeth = (kind == k for k in range(6))
    seed = one['seed']
    lum = colour @ np.float32([0.3, 0.59, 0.11])
    height = np.zeros(len(p), np.float32)        # mm
    rough = np.where(skin, 0.62, np.where(cloth_, 0.9, np.where(shoe, 0.6, np.where(hair, 0.7, np.where(eye, 0.12, 0.6))))).astype(np.float32)
    # Logos on the shirt go away
    if 'casualsuit0' in one['wear'][0]:
        hue = colour.max(1) - colour.min(1)
        if one['wear'][0].endswith('06'):
            shirt = cloth_ & (t[:, 1] > 0.55)
            colour[shirt] = np.float32([0.62, 0.60, 0.55]) * (0.9 + 0.1 * noise(p[shirt], 60, 3, 2))[:, None]
        if one['wear'][0].endswith('04'):
            shirt = cloth_ & (p[:, 1] > 1010) & (lum < 0.99) & ((hue > 0.0) & (np.abs(p[:, 0]) < 240) & (p[:, 1] > 1100))
            flat = np.median(colour[cloth_ & (p[:, 1] > 1100)], 0)
            colour[shirt] = flat * (0.92 + 0.16 * noise(p[shirt], 40, 3, 2))[:, None]
    # --- Dead skin
    tone = np.float32(one['tone'])
    mean = {i: lum[(which == i)].mean() for i in np.unique(which[skin])}
    level = np.array([mean.get(i, 1) for i in range(len(list_))])[which]
    grain = np.clip(lum / level, 0.35, 1.5) ** 1.35
    pores = 0.80 + 0.40 * noise(p, 5, 3, seed + 60)
    tone = tone * 1.25
    grain = grain * pores
    dead = tone * grain[:, None] * 0.84 + colour * 0.18
    livid = ease(0.52, 0.80, noise(p, 150, 4, seed))
    dead = mix(dead, tone * [0.62, 0.50, 0.60] * grain[:, None], livid * 0.75)
    dead = mix(dead, tone * [1.12, 1.08, 0.72] * grain[:, None], ease(0.55, 0.85, noise(p, 110, 4, seed + 3)) * 0.6)
    vein = 1 - np.abs(noise(p, 75, 3, seed + 5) - 0.5) * 2
    vein = ease(0.93, 0.995, vein) * ease(0.35, 0.6, noise(p, 130, 2, seed + 6))
    dead = mix(dead, tone * [0.36, 0.38, 0.52], vein * 0.7)
    height += np.where(skin, vein * 0.5 + (noise(p, 9, 3, 8) - 0.5) * 0.5 + (noise(p, 40, 3, 9) - 0.5) * 1.6 + (grain - 1) * 1.6, 0)
    eyes = [list_[i]['p'][list_[i]['p'][:, 0] * s > 0].mean(0) for i, o in enumerate(list_) if o['name'] == 'eyes' for s in (1, -1)]
    socket = sum(np.exp(-(np.linalg.norm((p - e) * [1, 1.15, 0.6], axis=1) / 23) ** 2) for e in eyes)
    dead = mix(dead, tone * [0.30, 0.20, 0.22], np.clip(socket, 0, 1) * 0.86)
    colour = np.where(skin[:, None], dead, colour)
    if one.get('light'):   # a black suit has no picture to speak of
        colour[cloth_] = colour[cloth_] * 0.8 + one['light']
    if one.get('dark'):
        colour[cloth_ & (p[:, 1] > 1010)] *= [one['dark'] * 1.5, one['dark'] * 1.25, one['dark'] * 0.95]
    if one.get('coat'):   # washed too often, folds stay as they were
        flat = np.median(lum[cloth_])
        colour[cloth_] = np.float32(one['coat']) * np.clip(0.94 + (lum[cloth_] - flat) * 1.4, 0.55, 1.1)[:, None]
    weave = 0.82 + 0.36 * noise(p * [1, 0.6, 1], 6, 3, 61)
    colour[cloth_] = np.clip(colour[cloth_] * 0.98 + lum[cloth_, None] * 0.14 + 0.03, 0, 0.72) * weave[cloth_, None]
    colour[hair] = colour[hair] * 0.6 + lum[hair, None] * [0.22, 0.20, 0.16]
    # Eyes gone white, bloodshot around
    e = np.zeros(len(p))
    e[eye] = np.min([np.linalg.norm(p[eye] - c - [0, 0, -11], axis=1) for c in eyes], 0)
    white = np.float32([0.92, 0.92, 0.80]) * (0.8 + 0.2 * lum[:, None])
    white = mix(white, [0.52, 0.12, 0.07], ease(7.5, 13, e) * (0.35 + 0.65 * noise(p, 5, 2, 4)))
    white = mix(white, [0.72, 0.80, 0.74], (e < 6.2) * 0.8)
    white = mix(white, [0.16, 0.16, 0.15], ease(2.6, 1.8, e))
    colour = np.where(eye[:, None], white, colour)
    colour[teeth] = colour[teeth] * [0.72, 0.60, 0.40] * (0.5 + 0.6 * noise(p[teeth], 14, 3, 7))[:, None]
    # A mask over the nose and the mouth and a cap, painted on the skin
    if one.get('mask'):
        eye_y, eye_z = eyes[0][1], eyes[0][2]
        head = skin & (g[:, PARTS.index('head')] + g[:, PARTS.index('jaw')] > 0.6)
        over = ease(eye_y - 15, eye_y - 20, p[:, 1] + 0.12 * np.abs(p[:, 0])) * ease(eye_y - 128, eye_y - 120, p[:, 1]) * ease(eye_z + 98, eye_z + 90, p[:, 2])
        band = ease(4, 2.5, np.abs(p[:, 1] - eye_y + 32 - 0.25 * (p[:, 2] - eye_z - 90))) * (p[:, 2] > eye_z + 60)
        cap = ease(eye_y + 46, eye_y + 50, p[:, 1] + 0.32 * (p[:, 2] - eye_z))
        worn = np.maximum(np.maximum(over, band), cap) * head
        fold = 0.86 + 0.14 * np.sin(p[:, 1] / 3.4) * over + 0.2 * (noise(p, 20, 3, 62) - 0.5)
        colour = mix(colour, np.float32(one['mask'])[None] * fold[:, None], worn)
        height = height * (1 - worn) + worn * (3 + 1.2 * np.sin(p[:, 1] / 3.4) * over)
        rough = rough + (0.92 - rough) * worn
    # --- Dirt, more towards the ground
    dirt = ease(0.42, 0.75, noise(p, 170, 5, seed + 11) + 0.30 * ease(620, 60, p[:, 1])) * np.where(cloth_ | shoe, 0.72, np.where(skin, 0.30, 0.2)) * ~eye
    colour = mix(colour, np.float32([0.30, 0.245, 0.175]) * (0.6 + 0.8 * noise(p, 22, 3, 12))[:, None], dirt)
    # --- Wounds: torn cloth over raw flesh
    rnd = np.random.default_rng(seed)
    raw, rim = np.zeros(len(p)), np.zeros(len(p))
    for part, at, r in one['wounds']:
        c = REST[part] + np.array(at, float)
        near = np.argmin(np.where((g[:, PARTS.index(part)] > 0.5) & ~hair, np.linalg.norm(p - c, axis=1), 1e9))
        d = np.linalg.norm((p - p[near]) * [1, rnd.uniform(0.55, 0.9), 0.8], axis=1) / r
        same = ((n @ n[near]) > -0.2) & (g[:, PARTS.index(part)] > 0.02)
        m = np.where(same, 1 - d + (noise(p, r * 0.8, 4, seed + 20) - 0.5) * 1.1, -1)
        raw = np.maximum(raw, m); rim = np.maximum(rim, np.where(same, 1.9 - d + (noise(p, r, 4, seed + 21) - 0.5) * 1.5, 0))
    raw *= ~(eye | teeth | hair)
    # --- Blood: around wounds, down from them, from the mouth over the chest, on the hands
    gore = one.get('gore', 1)
    mouth = np.array([0, eyes[0][1] - 66, eyes[0][2] - 12])
    drool = np.clip(1.02 - np.linalg.norm((p - mouth) * [1, np.where(True, 0.75, 1), 0.7], axis=1) / 46, 0, 2)
    run = ease(95, 20, np.abs(p[:, 0]) + noise(p * [1, 0.25, 1], 45, 3, 31) * 45) * ease(mouth[1] - 420, mouth[1] - 40, p[:, 1]) * ease(0.35, -0.25, n[:, 2]) * ease(mouth[1] + 10, mouth[1] - 45, p[:, 1])
    hands = g[:, [PARTS.index('hand_L'), PARTS.index('hand_R')]].sum(1)
    wet = rim * 0.85 + drool * 1.0 + run * 1.1 * gore + hands * 0.75 * gore + ease(0.62, 0.85, noise(p, 120, 5, seed + 30)) * 0.8 * gore
    wet = ease(0.55, 0.95, wet * (0.45 + 0.9 * noise(p * [1, 0.45, 1], 38, 5, seed + 32))) * ~eye * np.where(hair, 0.4, 1)
    blood = np.float32([0.30, 0.035, 0.025]) * (0.5 + 0.9 * noise(p, 30, 4, 33))[:, None]
    if one.get('acid'):
        green = ease(0.35, 0.8, drool + run * 1.3) * ease(0.3, 0.6, noise(p * [1, 0.4, 1], 40, 4, 34))
        blood = mix(blood, np.float32([0.42, 0.55, 0.08]), green)
        # The throat is full of it
        sack = np.exp(-(np.linalg.norm((p - [0, mouth[1] - 95, mouth[2] + 45]) * [1, 1, 0.8], axis=1) / 58) ** 2) * skin
        colour = mix(colour, np.float32([0.50, 0.62, 0.14]) * (0.75 + 0.5 * noise(p, 16, 3, 35))[:, None], sack * 0.75)
        height += sack * noise(p, 14, 2, 36) * 3
    colour = mix(colour, blood, wet * np.where(teeth, 0.6, 0.93))
    rough = np.where(eye, rough, rough + (0.42 - rough) * wet * np.where(cloth_, 0.6, 1))
    if one.get('boils'):   # blisters that will burst
        q = noise(p, 34, 1, 40)
        boil = ease(0.80, 0.95, q) * skin * ease(1.0, 0.6, socket + drool)
        colour = mix(colour, np.float32([0.66, 0.60, 0.22]), boil * 0.75)
        colour = mix(colour, np.float32([0.42, 0.16, 0.13]), ease(0.70, 0.79, q) * (1 - boil) * skin * 0.6)
        height += boil * 3.2; rough = rough - boil * 0.35 * skin
    fibre = noise(p @ turn([0, 0, 1], 0.4) * [3.2, 0.5, 3.2], 24, 4, 41)
    flesh = np.float32([0.34, 0.062, 0.048]) * (0.5 + 1.0 * fibre)[:, None]
    flesh = mix(flesh, [0.50, 0.36, 0.20], ease(0.72, 0.9, noise(p, 16, 3, 42)) * 0.6)   # fat
    flesh = mix(flesh, [0.10, 0.012, 0.012], ease(0.45, 0.85, raw))
    m = ease(0.06, 0.16, raw)
    colour = mix(colour, np.float32([0.07, 0.015, 0.012]), ease(-0.12, 0.06, raw) * 0.85)
    colour = mix(colour, flesh, m)
    rough = rough + (0.46 - rough) * m
    height = height * (1 - m) + ease(-0.15, 0.03, raw) * 1.5 - m * 3.5 + m * (fibre - 0.5) * 4 - ease(0.3, 0.9, raw) * 3
    # Threads around the holes of cloth
    height += np.where(cloth_ | shoe, (noise(p, 5, 2, 50) - 0.5) * 0.6 + (noise(p, 60, 3, 51) - 0.5) * 3.0, 0)
    colour, rough = throat(colour, rough, skin, teeth, p, n, mouth)
    colour *= (0.76 + 0.24 * ao)[:, None]
    # --- Out: whole pictures, empty places filled by their neighbours
    def whole(x):
        out = np.zeros((SIZE, SIZE, *x.shape[1:]), np.float32)
        out[ok] = x
        return out
    near = ndimage.distance_transform_edt(~ok, return_distances=False, return_indices=True)
    fill = lambda x: whole(x)[tuple(near)]
    h = fill(height)
    texel = SIZE / 1024 * pack.k               # how many points are in a millimetre, about
    label = maps['which'][tuple(near)]
    dx, dy = (np.gradient(h, axis=a) * texel for a in (1, 0))
    b = fill(bump)
    b = np.stack([b[..., 0] - dx * 1.0, b[..., 1] - dy * 1.0, np.maximum(b[..., 2], 0.25)], -1)
    b = unit(b * [1, -1, 1])                 # glTF: green looks up the picture, maps of MakeHuman and rows go the other way
    al = fill(alpha)
    al = np.where(label == next((i for i, o in enumerate(list_) if o['kind'] == HAIR), -1), al, 1)
    return np.concatenate([np.clip(fill(colour), 0, 1), al[..., None]], -1), b * 0.5 + 0.5, np.stack([fill(ao), np.clip(fill(rough), 0.08, 1), np.zeros_like(al)], -1)


def occlusion(list_):
    """How much of the sky each point sees, among all pieces."""
    v, f, n = [], [], 0
    for o in list_:
        v.append(o['p']); f.append(o['f'] + n); n += len(o['p'])
    tree = BVHTree.FromPolygons([tuple(x) for x in np.concatenate(v)], np.concatenate(f).tolist())
    k = np.arange(28) + 0.5
    z = 1 - k / 28
    ways = np.stack([np.sqrt(1 - z * z) * np.cos(k * 2.39996), np.sqrt(1 - z * z) * np.sin(k * 2.39996), z], 1)
    for o in list_:
        out = np.ones(len(o['p']))
        for i, (p, m) in enumerate(zip(o['p'], o['n'])):
            a = unit(np.cross(m, [0, 1, 0] if abs(m[1]) < 0.9 else [1, 0, 0]))
            d = ways @ np.stack([a, np.cross(m, a), m])
            at = Vector(p + m * 1.5)
            seen = sum(tree.ray_cast(at, Vector(w), 160)[0] is None for w in d)
            out[i] = seen / 28
        o['ao'] = out
    # Skin of the lids is folded away behind the eyes that are open. It gets the light it has when they are shut
    shut = [o for o in list_ if o['face'] is not None]
    for o in shut:
        way = o['face'][:, 0, 0] + o['face'][:, 1, 0]
        lid = ease(0.2, 1.5, np.linalg.norm(way, axis=1))
        o['ao'] = o['ao'] + (np.maximum(o['ao'], 0.7) - o['ao']) * lid


def throat(colour, rough, skin, teeth, p, n, mouth):
    """The inside of the mouth: dark, wet only a little, so that nothing shines in there when it opens"""
    d = (p - mouth) / [36, 44, 76] - [0, 0, 0.62]
    within = np.sum(n * unit(mouth + [0, 0, 28] - p), 1)   # its walls look to the middle, the face looks away from it
    deep = teeth * ease(14, 30, p[:, 2] - mouth[2])
    colour, rough = mix(colour, colour * [0.34, 0.16, 0.15], deep), rough + (0.85 - rough) * deep
    k = skin * ease(1.1, 0.8, np.linalg.norm(d, axis=1)) * ease(0.0, 0.3, within) * ease(4, 9, p[:, 2] - mouth[2])
    return mix(colour, np.float32([0.11, 0.022, 0.02]) * (0.5 + 0.8 * noise(p, 12, 3, 70))[:, None], k), rough + (0.75 - rough) * k


def write(name, list_, body, images):
    p = np.concatenate([o['p'] for o in list_]) / 1000
    n = np.concatenate([o['n'] for o in list_])
    uv = np.concatenate([o['uv'] for o in list_])
    g = np.concatenate([o['g'] for o in list_])
    kind = np.concatenate([np.full(len(o['p']), o['kind']) for o in list_])
    start_, f = 0, []
    for o in list_:
        f.append(o['f'] + start_); start_ += len(o['p'])
    f = np.concatenate(f).astype(np.uint32)
    # Only cloth of the upper half takes dye well
    colour = np.stack([kind == CLOTH, kind == EYE, kind == HAIR, np.ones(len(kind), bool)], 1).astype(np.uint8) * 255
    order = np.argsort(-g, 1)[:, :4]
    w = np.take_along_axis(g, order, 1)
    w = w / w.sum(1, keepdims=True)
    q = np.floor(w * 255 + 0.5).astype(int)
    q[:, 0] += 255 - q.sum(1)
    order = np.where(q > 0, order, 0)
    # Sorted by the part, so that a part can be drawn or shot at alone
    main = np.where(g.argmax(1) == 15, 2, g.argmax(1))[f]
    main = np.where(main[:, 0] == main[:, 1], main[:, 0], main[:, 2])
    by = np.argsort(main, kind='stable')
    f, main = f[by], main[by]
    soft = {PARTS[i]: [int(np.searchsorted(main, i) * 3), int((main == i).sum() * 3)] for i in range(15)}
    low = simpler(f.ravel(), p, None, 1500, 0.05)
    data, views, accessors = b'', [], []
    def add(a, kind_, type_, normalized=False, target=34962, **more):
        nonlocal data
        raw = a.tobytes()
        views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': len(raw), 'target': target})
        if a.ndim > 1 and a.itemsize * a.shape[1] % 4:
            raise ValueError('Points have to start at multiples of 4 bytes')
        accessors.append({'bufferView': len(views) - 1, 'componentType': kind_, 'count': len(a), 'type': type_, **({'normalized': True} if normalized else {}), **more})
        data += raw + bytes(-len(raw) % 4)
        return len(accessors) - 1
    four = lambda a, k: np.concatenate([a, np.full((len(a), 1), k, a.dtype)], 1)
    P = p.astype(np.float32)
    attributes = {'POSITION': add(P, 5126, 'VEC3', min=P.min(0).tolist(), max=P.max(0).tolist()), 'NORMAL': add(np.round(n * 32767).astype(np.int16).astype(np.float32) / 32767, 5126, 'VEC3'),
                  'TEXCOORD_0': add(np.round(np.stack([uv[:, 0], uv[:, 1]], 1) * 65535).clip(0, 65535).astype(np.uint16), 5123, 'VEC2', True),
                  'JOINTS_0': add(order.astype(np.uint8), 5121, 'VEC4'), 'WEIGHTS_0': add(q.astype(np.uint8), 5121, 'VEC4', True), '_MARK': add(colour, 5121, 'VEC4', True)}
    index = add(f.ravel().astype(np.uint16), 5123, 'SCALAR', target=34963)
    files = []
    for what, image, size, quality in (('colour', images[0], SIZE, 82), ('normal', images[1], SIZE, 72), ('packed', images[2], SIZE // 2, 70)):
        im = Image.fromarray((image * 255 + 0.5).astype(np.uint8), 'RGBA' if image.shape[2] == 4 else 'RGB')
        if size != SIZE:
            im = im.resize((size, size), Image.BOX)
        file = f'{name}_{what}.webp'
        im.save(os.path.join(MODELS, file), quality=quality, method=6, alpha_quality=60, exact=True)
        files.append(file)
    text = lambda *a: base64.b64encode(b''.join(x.tobytes() for x in a)).decode()
    lod = text(low.astype('<u2'))
    # The face: numbers of the points that move, then for each of them and each shape its way (127 = `far` m) and the change of its normal (127 = 2)
    move = np.concatenate([np.zeros((len(o['p']), len(FACE), 2, 3)) if o['face'] is None else o['face'] for o in list_])
    move[:, :, 0] /= 1000
    points = np.flatnonzero(np.linalg.norm(move[:, :, 0], axis=2).max(1) > 1e-4)
    far = float(np.abs(move[:, :, 0]).max())
    face = {'shapes': [n for n, *_ in FACE], 'far': round(far, 5), 'count': len(points), 'data': text(points.astype('<u2'), np.round(move[points] / np.array([far, 2])[:, None] * 127).clip(-127, 127).astype(np.int8))}
    eye = p[kind == EYE]
    eyes = [((eye[eye[:, 0] * s > 0].min(0) + eye[eye[:, 0] * s > 0].max(0)) / 2).round(5).tolist() for s in (-1, 1)]
    gltf = {'asset': {'version': '2.0', 'generator': 'zombies.py'}, 'extensionsUsed': ['KHR_mesh_quantization', 'EXT_texture_webp'], 'extensionsRequired': ['KHR_mesh_quantization', 'EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': name, 'mesh': 0}],
            'meshes': [{'name': name, 'primitives': [{'attributes': attributes, 'indices': index, 'material': 0}], 'extras': {'jaw': (body.jaw / 1000).round(4).tolist(), 'eyes': eyes, 'face': face, 'soft': soft, 'lod': lod}}],
            'materials': [{'name': name, 'alphaMode': 'MASK', 'alphaCutoff': 0.45, 'doubleSided': False, 'normalTexture': {'index': 1}, 'occlusionTexture': {'index': 2}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 2}, 'metallicFactor': 0}}],
            'textures': [{'extensions': {'EXT_texture_webp': {'source': i}}, 'sampler': 0} for i in range(3)], 'images': [{'mimeType': 'image/webp', 'uri': x} for x in files], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
            'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(data), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(data).decode()}]}
    with open(os.path.join(MODELS, name + '.gltf.json'), 'w') as out:
        json.dump(gltf, out, separators=(',', ':'))
    say(name, len(f), 'triangles', len(p), 'points,', len(low) // 3, 'coarse,', len(points), 'in the face,', [round(os.path.getsize(os.path.join(MODELS, x)) / 1024) for x in (name + '.gltf.json', *files)], 'KB')


for name in [a for a in sys.argv[3:] if a in CAST] or CAST:
    one = CAST[name]
    body, list_ = pieces(one)
    say(name, {o['name'] + str(i): len(o['f']) for i, o in enumerate(list_)})
    occlusion(list_)
    pack.k = pack(list_)
    # Pictures of glTF go down, maps of MakeHuman up
    for o in list_:
        o['t'] = o['t'].astype(float)
    images = paint(one, list_, raster(list_), body)
    write('zombie-' + name, list_, body, images)
