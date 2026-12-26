"""Makes the zombies, models/zombie-<name>.gltf.json with textures: bodies in torn clothes, bent by the 15 parts of the dummy (dummy.py) and a jaw.
python tools/blender/zombies.py <folder data of makehuman-data 1.1.1 from Ubuntu> <targets.npz of the package makehuman 1.3.2 from PyPI> [names] [size of the texture, 2048]
Needs numpy, scipy, pillow, rectpack, meshoptimizer, and bpy for the occlusion. Blender draws nothing here: textures are painted point by point on the finished shape, so rot, blood and dirt go over seams and from cloth to skin.
Bodies, clothes, hair and skins are the graphical assets of MakeHuman (CC0, see hand_base.py).

Every body is stretched to the joints of the dummy, limb by limb, so 3d/puppet.js moves it and it falls exactly like the dummy. It stands straight with its arms down and looks to -Z, metres.
Attributes of the only mesh: skinIndex are numbers of parts in the order of PARTS of puppet.js, 15 is the jaw; _mark = [cloth that can be dyed, glow of the eyes, hair, 1, or the number of the plate / 255 for a crust]. After the jaw skinIndex goes on with the pieces of the chains.
`extras` of the mesh: jaw = its joint, eyes = middle of the left and of the right eyeball, face = what the face can do, see FACE and write(), lod = indices of a coarse shape on the same points, for shadows and far away, hangs = the chains that long hair and the skirt of a gown hang on, see chains() and hangs.js of the engine, soft = { triangles of each part, first and count } of the index, which is sorted by the parts, plates = a crust around the body that breaks off piece by piece, see PLATES: [{ name, parts it covers, middle, size: half of its box, near: numbers of the plates beside it }].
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
from scipy.spatial import cKDTree

DATA, TARGETS = sys.argv[1:3]
MODELS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models'))
SIZE = next((int(a) for a in sys.argv[3:] if a.isdigit()), 2048)
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
ease = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
cross = lambda a, b: a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]     # of flat vectors
path = lambda *a: os.path.join(DATA, *a)
MM = 101.0                                   # the same size as the dummy

PARTS = ['pelvis', 'chest', 'head', *(f'{n}_{s}' for n in ('arm', 'fore', 'hand', 'thigh', 'shin', 'foot') for s in 'LR'), 'jaw']
SKIN, CLOTH, SHOE, HAIR, EYE, TEETH, CRUST = range(7)

# --- The cast. body = targets and how much of each, wear = clothes, tris = how many triangles; bare(y, x) = where cloth is torn away
OLD, YOUNG = 'macrodetails/{}-{}-old', 'macrodetails/{}-{}-young'
both = lambda name, k: {name.format('l'): k, name.format('r'): k}
GAUNT = {**both('cheek/{}-cheek-volume-decr', 1), **both('cheek/{}-cheek-bones-incr', 0.8), **both('cheek/{}-cheek-inner-decr', 0.7), **both('eyes/{}-eye-bag-incr', 0.8), **both('eyes/{}-eye-push1-in', 0.6), 'head/head-fat-decr': 0.6,
         'expression/units/caucasian/eyebrows-left-down': 0.8, 'expression/units/caucasian/eyebrows-right-down': 0.8, 'expression/units/caucasian/mouth-upward-retraction': 0.45, 'expression/units/caucasian/nose-compression': 0.5}

SCREAM = {**{f'expression/units/caucasian/eyebrows-{s}-inner-up': 1.0 for s in ('left', 'right')}, 'expression/units/caucasian/nose-compression': 0.7, 'expression/units/caucasian/mouth-depression-retraction': 0.5, 'expression/units/caucasian/neck-platysma': 1.0}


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
    # gown = the colour of the gown it lies in a hospital with, made of the shirt of the suit, its skirt is loose cloth. hangs = mm of long hair under its roots, loose too, only with the hair 'long01'. A gown needs hangs as well. Both are moved by hangs.js of the engine, any body may have them
    'broken': {'seed': 11, 'body': {**build('caucasian', 'female', 'young', 0.5, 0.0), **GAUNT, 'expression/units/caucasian/mouth-retraction': 0.5}, 'skin': 'young_lightskinned_female_diffuse', 'tone': (0.50, 0.53, 0.52), 'wear': ['male_casualsuit06', None], 'gown': (0.60, 0.66, 0.64), 'hair': 'long01', 'hangs': 760, 'gore': 0.9,
               'wounds': [('head', (-50, 60, -72), 26), ('chest', (40, 130, -110), 55), ('arm_L', (0, -190, -35), 40), ('fore_R', (0, -120, -30), 48), ('shin_L', (0, -260, -45), 45), ('chest', (0, -40, 90), 60)]},
    # plaster = in a hard crust from head to feet, see PLATES
    'cast': {'seed': 12, 'body': {**build('caucasian', 'male', 'young', 1.2, 0.3), **GAUNT, 'expression/units/caucasian/mouth-retraction': 0.7}, 'skin': 'young_lightskinned_male_diffuse2', 'tone': (0.60, 0.50, 0.46), 'wear': ['male_casualsuit06', None], 'topless': True, 'hair': None, 'gore': 0.8, 'coat': (0.42, 0.47, 0.46), 'plaster': (0.66, 0.62, 0.53),
             'wounds': [('head', (55, 110, -50), 44), ('chest', (70, 130, -110), 75), ('chest', (-60, -20, -110), 62), ('chest', (20, 120, 120), 80), ('arm_R', (30, -110, -30), 52), ('arm_L', (-20, -160, -30), 48), ('fore_R', (0, -90, -30), 44), ('thigh_L', (0, -200, -80), 66), ('thigh_R', (30, -120, -70), 52), ('shin_R', (0, -160, -50), 50)]},
    # The siren screams and drives the others mad. bare = how high its legs are without trousers, dry = hanging hair that is not black and wet, throat = mm it swells in the shape `puff`, in place of the cheeks
    'siren': {'seed': 21, 'body': {**build('caucasian', 'female', 'old', 0.35, 0.0), **GAUNT, **SCREAM, 'neck/neck-scale-vert-incr': 1.0}, 'skin': 'old_lightskinned_female_diffuse', 'tone': (0.60, 0.60, 0.56), 'wear': ['male_casualsuit06', None], 'gown': (0.78, 0.84, 0.80), 'bare': 690, 'hair': 'long01', 'hangs': 620, 'dry': True, 'throat': 42, 'gore': 1.5,
              'wounds': [('head', (56, 42, -62), 30), ('head', (-56, 42, -62), 30), ('fore_L', (0, -120, -25), 40), ('shin_R', (10, -170, -45), 45), ('arm_R', (0, -120, -30), 36)]},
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
KEEP = {'crust': 5600, 'body': 4500, 'cloth': 2900, 'shoes': 500, 'hair': 750, 'eyes': 120, 'teeth': 460}
DENSE = {'crust': 0.62, 'rim': 0.4, 'stick': 0.5, 'body': 1.0, 'cloth': 0.72, 'shoes': 0.6, 'hair': 0.8, 'strands': 0.26, 'eyes': 2.0, 'teeth': 1.5}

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
    if not file or not os.path.exists(file):
        return None
    out = np.asarray(Image.open(file).convert(mode), np.float32) / 255
    return out if out.ndim == 3 else out[..., None]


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


def piece(name, kind, p, g, quads, uvs, texco, colour, bumps=None, keep=1000, sew=None, moves=None, folds=None):
    """Points split where the map is cut, made simpler. colour, bumps, folds = pictures, sew = the points look where they do with these quads, which go on in another piece, moves = how far each point goes with every shape of FACE"""
    f, t = triangles(quads, uvs)
    whole = f if sew is None else triangles(sew, sew)[0]
    n = normals(p, whole)
    pairs, back = np.unique(np.stack([f.ravel(), t.ravel()], 1), axis=0, return_inverse=True)
    P, G, N, T = p[pairs[:, 0]], g[pairs[:, 0]], n[pairs[:, 0]], texco[pairs[:, 1]]
    index = back.reshape(-1).astype(np.uint32)
    if len(index) // 3 > keep:
        extra = np.concatenate([N * 0.6, T * 2.0, G[:, :len(PARTS)] * 0.35], 1) * 0.12   # the library takes 32 numbers at most
        if moves is not None:   # lids and lips keep the points they need to move
            extra = np.concatenate([extra, np.linalg.norm(moves, axis=2).T[pairs[:, 0]] * [0.09 if n.startswith('shut') else 0.03 for n, *_ in FACE]], 1)
        index = simpler(index, P / np.ptp(P, 0).max(), extra, keep, 0.2, sew is not None)
    used, index = np.unique(index, return_inverse=True)
    face = None if moves is None else np.stack([np.stack([m, normals(p + m, whole) - n], 1)[pairs[used, 0]] for m in moves], 1)   # points, shapes, [way, change of the normal]
    G = G[used]
    return {'name': name, 'kind': kind, 'face': face, 'p': P[used], 'g': G[:, :len(PARTS)], 'hangs': G[:, len(PARTS):] if G.shape[1] > len(PARTS) else None, 'n': N[used], 't': T[used], 'f': index.reshape(-1, 3), 'colour': colour, 'bumps': bumps, 'folds': folds}


# What hangs and is moved by hangs.js of the engine: chains of PIECES pieces that go straight down on the one who stands
PIECES, LOCKS, FOLDS = 6, 9, 12              # pieces of a chain, chains of the hair from one temple around the back to the other, chains around the gown
SPREAD = 2.05                                # rad from the back of the head to the first and the last chain


def hung(p, along, first, count, closed, top, long):
    """Which pieces of which chains each point hangs on. along = 0 to count - 1 (or count when they go all around) which chain it is at, top = where they begin, long = mm"""
    out = np.zeros((len(p), (LOCKS + FOLDS) * PIECES))
    s = np.clip((top - p[:, 1]) / long * PIECES, 0, PIECES - 1e-3)
    k = np.floor(s).astype(int)
    f, i = s - k, np.floor(along).astype(int)
    if not closed:
        i = np.clip(i, 0, count - 2)
    side = along - i
    beside = np.where(f < 0.5, np.maximum(k - 1, 0), np.minimum(k + 1, PIECES - 1))
    row = np.arange(len(p))
    for chain, share in ((i % count, 1 - side), ((i + 1) % count, side)):
        np.add.at(out, (row, (first + chain) * PIECES + k), share * (1 - np.abs(f - 0.5)))
        np.add.at(out, (row, (first + chain) * PIECES + beside), share * np.abs(f - 0.5))
    return out


def chains(one):
    """For the engine, m"""
    egg = lambda a, y: [np.sin(a) * EGG[0], y, EGG[1] + np.cos(a) * EGG[2]]
    m = lambda x: (np.array(x) / 1000).round(4).tolist()
    top, out = REST['head'][1] + ROOTS, []
    for i in range(LOCKS):
        a = -SPREAD + 2 * SPREAD * i / (LOCKS - 1)
        out.append({'part': 'head', 'from': m(egg(a, top)), 'to': m(egg(a, top - one['hangs'])), 'stiff': 0.004, 'around': ['skull', 'neck', 'trunk', 'shoulders', 'arm_L', 'arm_R']})
        if i < LOCKS - 1:
            out[-1].update(next=i + 1, wide=2.6)
    for i, (high, low) in enumerate(one.get('skirt', [])):
        out.append({'part': 'pelvis', 'from': m(high), 'to': m(low), 'next': LOCKS + (i + 1) % FOLDS, 'wide': 1.12, 'stiff': 0.002, 'around': ['waist', 'trunk', 'thigh_L', 'thigh_R', 'shin_L', 'shin_R']})
    return {'pieces': PIECES, 'chains': out}


SHORT, HEM = 215, 585                        # how high trousers under a gown end, and the gown


def loose(p, g, q, out, one):
    """The shirt of male_casualsuit06 made wide, and under it the rest of a gown down to the knees: rings that go on from its hem. They come as pieces of their own, outside and inside"""
    e = np.sort(np.concatenate([q[:, [a, (a + 1) % 4]] for a in range(4)]), 1)
    e, count = np.unique(e[e[:, 0] != e[:, 1]], axis=0, return_counts=True)
    e = e[(count == 1) & (p[e].max((1, 2)) < 960) & (p[e][:, :, 1].min(1) > 860)]
    near, ring = {}, [e[0, 0]]
    for a, b in e:
        near.setdefault(a, []).append(b); near.setdefault(b, []).append(a)
    while len(ring) < len(near):
        ring.append(next(i for i in near[ring[-1]] if i not in ring[-2:] and (i != ring[0])))
    p, trunk = p.copy(), 1 - g[:, [PARTS.index(f'{n}_{s}') for n in ('arm', 'fore', 'thigh', 'shin') for s in 'LR']].sum(1)
    shirt = np.zeros(len(p), bool)
    group = connected_components(coo_matrix((np.ones(q.size), (q.ravel(), np.roll(q, 1, 1).ravel())), (len(p), len(p))), False)[1]
    shirt[group == group[ring[0]]] = True
    middle = np.array([0, 0, -12.0])
    way = unit((p - middle) * [1, 0, 1])
    fold = lambda x, y, z: np.sin(np.arctan2(x, -z) * 11 + noise(np.stack([x, y * 0.3, z], 1), 120, 2, 80) * 7)
    wide = ease(1420, 1000, p[:, 1]) * np.clip(trunk + 0.5, 0, 1) * (np.abs(p[:, 0]) < 200) * shirt
    p += way * (wide * (13 + 5 * fold(*p.T)))[:, None]
    # It falls straight from the hips, the hem of a shirt turns in there
    angle, far = np.arctan2(p[:, 0], p[:, 2] + 12), np.hypot(p[:, 0], p[:, 2] + 12)
    waist = np.flatnonzero(shirt & (np.abs(p[:, 1] - 1015) < 30) & (np.abs(p[:, 0]) < 215))
    waist = waist[np.argsort(angle[waist])]
    round_ = np.interp(angle, angle[waist], ndimage.gaussian_filter1d(far[waist], 5, mode='wrap'), period=2 * np.pi) + (1015 - p[:, 1]) * 0.08
    low = ease(1040, 985, p[:, 1]) * shirt * (np.abs(p[:, 0]) < 215)
    p += way * ((round_ - far) * low)[:, None]
    top, turns = p[ring], g[ring]
    if np.cross(top[1] - top[0], [0, -1, 0]) @ way[ring[0]] < 0:
        ring, top, turns = ring[::-1], top[::-1], turns[::-1]
    n, rows = len(ring), 9
    P, G, T = [], [], []
    out_ = way[ring]
    end = HEM + (noise(top * [1, 0, 1], 70, 3, 81) - 0.5) * 130
    long = np.append(0, np.cumsum(np.linalg.norm(np.roll(top, -1, 0) - top, axis=1)))
    for r in range(rows):
        k = r / (rows - 1)
        x = top + out_ * (k * 34 + 13 * k * fold(top[:, 0], top[:, 1] - 300 * k, top[:, 2]))[:, None]
        x[:, 1] = top[:, 1] + (end - top[:, 1]) * k
        P.append(x); G.append(turns); T.append(np.stack([long / long[-1], np.full(n + 1, 0.6 + 0.3 * (1 - k))], 1))
    P, G, T = np.concatenate(P), np.concatenate(G), np.concatenate(T)
    # The chains go down from the hem of the shirt, evenly around it
    a = lambda x: np.arctan2(x[:, 0], x[:, 2] + 12)
    high, low = P[:n], P[-n:]
    at = -np.pi + 2 * np.pi * np.arange(FOLDS) / FOLDS
    ringed = lambda x: np.stack([np.interp(at, a(x)[np.argsort(a(x))], x[np.argsort(a(x)), k], period=2 * np.pi) for k in range(3)], 1)
    high, low = ringed(high), ringed(low)
    high[:, 1], low[:, 1] = high[:, 1].mean(), HEM
    one['skirt'] = list(zip(high, low))
    s_ = hung(P, ((a(P) + np.pi) / (2 * np.pi) * FOLDS) % FOLDS, LOCKS, FOLDS, True, high[0, 1], high[0, 1] - HEM)
    free = np.repeat(ease(0, 0.16, np.arange(rows) / (rows - 1)), n)[:, None]
    G = np.concatenate([G * (1 - free), s_ * free], 1)
    i, r = (a.ravel() for a in np.meshgrid(np.arange(n), np.arange(rows - 1)))
    j = (i + 1) % n
    Q, U = np.stack([r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i], 1), np.stack([r * (n + 1) + i, r * (n + 1) + i + 1, (r + 1) * (n + 1) + i + 1, (r + 1) * (n + 1) + i], 1)
    plain = np.full((4, 4, 4), 0.6, np.float32)
    out.append(piece('cloth', CLOTH, P, G, Q, U, T, plain, keep=760))
    out.append(piece('cloth', CLOTH, P - np.tile(out_, (rows, 1)) * 2, G, Q[:, ::-1], U[:, ::-1], T, plain, keep=520))
    return p, g


THROAT = 42                                  # mm over the joint of the head: the middle of the throat
# The crust: every plate has a point around which it lies, mm, among those of the same shell. A shell is a tube of its own, so an arm does not stick to the trunk. Not more than 24 of them, they are bits of one number in the engine
OFF, THICK = 25, 21                          # mm from the skin to the outside of the crust, and from there to the end of its broken edge
SHELLS = {
    'trunk': (('pelvis', 'chest', 'head', 'jaw'), {'face_R': (70, 1660, -70), 'face_L': (-70, 1660, -70), 'skull': (0, 1690, 110), 'jaw': (0, 1556, -75), 'chest_R': (90, 1375, -110), 'chest_L': (-90, 1385, -110), 'belly': (0, 1165, -120), 'back': (15, 1385, 120), 'loin': (-10, 1140, 120), 'pelvis': (0, 945, -110), 'seat': (0, 940, 120)}),
    **{f'arm_{s}': ((f'arm_{s}', f'fore_{s}', f'hand_{s}'), {f'arm_{s}': (190 * o, 1350, -22), f'elbow_{s}': (190 * o, 1157, -22), f'fore_{s}': (190 * o, 975, -22)}) for s, o in (('L', -1), ('R', 1))},
    **{f'leg_{s}': ((f'thigh_{s}', f'shin_{s}', f'foot_{s}'), {f'thigh_{s}': (111 * o, 800, 4), f'knee_{s}': (111 * o, 509, 4), f'shin_{s}': (111 * o, 215, 4)}) for s, o in (('L', -1), ('R', 1))}
}
PLATES = [n for _, seeds in SHELLS.values() for n in seeds]
shell_of = lambda o: next(k for k, (_, seeds) in SHELLS.items() if PLATES[o['plate'][0]] in seeds)


def crust(one, list_, p, g):
    """Plaster around the body whose pieces are `list_`, p and g = all points of its skin. The pieces it returns have `plate`, the number of the plate of each point"""
    q = base['fvert'][(base['fvert'].max(1) < BODY)]
    P, G, F = p[:BODY], g[:BODY], triangles(q, q)[0]
    skin = normals(P, F)
    eyes = next(o['p'] for o in list_ if o['name'] == 'eyes')
    eyes = [(eyes[eyes[:, 0] * s > 0].min(0) + eyes[eyes[:, 0] * s > 0].max(0)) / 2 for s in (-1, 1)]
    mouth = np.array([0, eyes[0][1] - 66, eyes[0][2] - 12])
    out, link = [], bpy.context.scene.collection.objects.link
    def shaped(p, f, *changes):
        mesh = bpy.data.meshes.new('crust'); mesh.from_pydata(p.tolist(), [], f.tolist())
        o = bpy.data.objects.new('crust', mesh); link(o)
        for kind, values in changes:
            m = o.modifiers.new(kind, kind)
            for k, v in values.items():
                setattr(m, k, v)
        done = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        done.calc_loop_triangles()
        v, t = np.zeros(len(done.vertices) * 3), np.zeros(len(done.loop_triangles) * 3, int)
        done.vertices.foreach_get('co', v); done.loop_triangles.foreach_get('vertices', t)
        bpy.data.objects.remove(o)
        return v.reshape(-1, 3), t.reshape(-1, 3)
    def used(p, f):
        keep, f = np.unique(f, return_inverse=True)
        return p[keep], f.reshape(-1, 3), keep
    for parts, seeds in SHELLS.values():
        mine = G[:, [PARTS.index(n) for n in parts]].sum(1) > 0.3
        v, f, own = used(P, F[mine[F].all(1)])
        tree = cKDTree(v)                      # an arm hangs beside the hips, but it does not go with them
        inside, n = BVHTree.FromPolygons([tuple(x) for x in v], f.tolist()), normals(v, f)
        v, f = shaped(v + n * OFF, f, ('SOLIDIFY', {'thickness': 18, 'offset': -1}), ('REMESH', {'mode': 'VOXEL', 'voxel_size': 8}), ('SMOOTH', {'iterations': 9, 'factor': 0.6}))
        # Only its outside, without the holes for the eyes, the mouth, the hands and the toes
        near = [inside.find_nearest(Vector(x)) for x in v]
        far = np.array([(np.array(x) - np.array(h[0])) @ np.array(h[1]) for x, h in zip(v, near)])
        rag = lambda size, k: (noise(v, size, 3, 90) - 0.5) * k
        lost = far < OFF * 0.45
        for e in eyes:
            lost |= np.linalg.norm((v - e) * [0.85, 1.15, 0.5], axis=1) + rag(30, 16) < 27
        lost |= np.linalg.norm((v - mouth) * [0.8, 1.1, 0.45], axis=1) + rag(34, 18) < 36
        if parts[0].startswith('arm'):
            lost |= v[:, 1] + rag(40, 26) < REST['hand_R'][1] + 12
        if parts[0].startswith('thigh'):
            lost |= (v[:, 2] + rag(40, 20) < REST['foot_R'][2] - 118) & (v[:, 1] < 140)
            v[:, 1] = np.maximum(v[:, 1], 3)
        f = f[~lost[f].any(1)]
        label = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v), len(v))), False)[1]
        f = f[label[f[:, 0]] == np.bincount(label[f[:, 0]]).argmax()]
        n = normals(v, f)
        v = v + n * ((noise(v, 90, 3, 91) - 0.5) * 9 + (noise(v, 24, 3, 92) - 0.5) * 3)[:, None]
        # Which plate: the nearest point, along a ragged line
        bent = v + (np.stack([noise(v, 75, 4, 93 + k) for k in range(3)], 1) - 0.5) * 95
        which = np.argmin([np.linalg.norm((bent - at) * [1, 0.85 if parts[0] == 'pelvis' else 1, 1], axis=1) for at in seeds.values()], 0)
        plate = np.array([np.bincount(which[t]).argmax() for t in f])
        size = [np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1).sum() for t in (f[plate == k] for k in range(len(seeds)))]
        for k, name in enumerate(seeds):
            if not (plate == k).any(): print('EMPTY', name); continue
            a, t, _ = used(v, f[plate == k])
            label = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), (len(a), len(a))), False)[1]
            a, t, _ = used(a, t[np.bincount(label[t[:, 0]])[label[t[:, 0]]] > 60])
            # Its edge without the steps of the grid, then as few triangles as it needs
            e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1)
            e, count = np.unique(e, axis=0, return_counts=True)
            e = e[count == 1]
            for _ in range(3):
                total, many = np.zeros_like(a), np.zeros(len(a))
                for i, j in (e.T, e.T[::-1]):
                    np.add.at(total, i, a[j]); np.add.at(many, i, 1)
                line = many > 0
                a[line] += (total[line] / many[line, None] - a[line]) * 0.6
            smooth = normals(a, t)
            keep = max(60, KEEP['crust'] * size[k] / AREA * (2.2 if seeds[name][1] > 1500 else 1))
            b, t = shaped(a, t, ('DECIMATE', {'ratio': min(1, keep / len(t))}))
            b, t, _ = used(b, t)
            n = smooth[cKDTree(a).query(b)[1]]
            at = own[tree.query(b, k=6)[1]]
            down = -unit(skin[at].mean(1) + n * 0.4)
            w = G[at].mean(1)
            if name not in ('jaw',):   # only the chin goes with the jaw
                w[:, PARTS.index('head')] += w[:, PARTS.index('jaw')]; w[:, PARTS.index('jaw')] = 0
            number = PLATES.index(name)
            out.append(flat('crust', b, n, w, t, number))
            # Its broken edge goes down to the skin
            e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
            known = {(i, j) for i, j in e}
            e = np.array([(i, j) for i, j in e if (j, i) not in known])
            q = np.concatenate([b[e[:, 1]], b[e[:, 0]], b[e[:, 0]] + down[e[:, 0]] * THICK, b[e[:, 1]] + down[e[:, 1]] * THICK])
            m, i = len(e), np.arange(len(e))
            side = unit(np.cross(b[e[:, 1]] - b[e[:, 0]], -down[e[:, 0]]))
            t = np.concatenate([np.stack([i, i + m, i + 2 * m], 1), np.stack([i, i + 2 * m, i + 3 * m], 1)])
            long = np.append(0, np.cumsum(np.linalg.norm(b[e[:, 1]] - b[e[:, 0]], axis=1)))
            col, row = np.arange(m) % 24, np.arange(m) // 24
            uv = lambda x, y: np.stack([(col + x) / 25, (row + y * 0.8) / (m // 24 + 1)], 1)
            rim = {'name': 'rim', 'kind': CRUST, 'face': None, 'p': q, 'g': np.concatenate([w[e[:, 1]], w[e[:, 0]], w[e[:, 0]], w[e[:, 1]]]), 'n': np.tile(side, (4, 1)), 't': np.concatenate([uv(1, 0), uv(0, 0), uv(0, 1), uv(1, 1)]), 'f': t, 'colour': None, 'bumps': None, 'folds': None, 'plate': np.full(len(q), number)}
            out.append(rim)
    return out + splint()


# How the engine holds an arm that is tied up, see `splint` in 3d/moves/undead.js: up, out, bent in the elbow
TIED = (0.62, 0.86, 1.2)


def splint():
    """Two sticks from the trunk to the left arm. They stand as they do when it is held out, and are taken back to the arm that hangs down"""
    up, wide, bent = TIED
    A, E = REST['arm_L'] - 0, REST['fore_L'] - 0
    arm = turn([1, 0, 0], up) @ turn([0, 0, 1], -wide)
    fore, elbow = arm @ turn([1, 0, 0], bent), A + arm @ (E - A)
    out, round_ = [], np.arange(9) / 8 * 2 * np.pi
    for a, b, part in (((-150, 1040, -45), (-352, 1262, -112), 'arm_L'), ((-105, 1130, -135), (-418, 1318, -232), 'fore_L')):
        a, b = np.array(a, float), np.array(b, float)
        way = unit(b - a)
        x = unit(np.cross(way, [0, 0, 1])); y = np.cross(way, x)
        n = np.cos(round_)[:, None] * x + np.sin(round_)[:, None] * y
        back = (lambda q, o=0: (q - A * o) @ arm + A * o) if part == 'arm_L' else (lambda q, o=0: (q - elbow * o) @ fore + E * o)   # its turn undone
        p, m = np.concatenate([a + n * 12, back(b + n * 11, 1)]), np.concatenate([n, back(n)])
        g = np.zeros((18, len(PARTS))); g[:9, PARTS.index('chest')] = 1; g[9:, PARTS.index(part)] = 1
        i = np.arange(8)
        f = np.concatenate([np.stack([i, i + 1, i + 10], 1), np.stack([i, i + 10, i + 9], 1)])
        if np.cross(p[f[0, 1]] - p[f[0, 0]], (a - p[f[0, 0]]) + way * 100) @ n[0] < 0:
            f = f[:, ::-1]
        uv = np.stack([np.tile(round_ / 7, 2), np.repeat([0, 1], 9)], 1)
        out.append({'name': 'stick', 'kind': CRUST, 'face': None, 'p': p, 'g': g, 'n': m, 't': uv, 'f': f, 'colour': None, 'bumps': None, 'folds': None, 'plate': np.full(18, PLATES.index('elbow_L'))})
    return out


AREA = 4.4e6                                 # twice the area of all plates, about


def flat(name, p, n, g, f, number):
    """A plate with a map of its own: cut where it turns away too far"""
    mesh = bpy.data.meshes.new('flat'); mesh.from_pydata(p.tolist(), [], f.tolist())
    o = bpy.data.objects.new('flat', mesh); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=0.01)
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.zeros(len(mesh.loops) * 2); mesh.uv_layers.active.data.foreach_get('uv', uv)
    bpy.data.objects.remove(o)
    pairs, index = np.unique(np.concatenate([f.reshape(-1, 1), np.round(uv.reshape(-1, 2), 5)], 1), axis=0, return_inverse=True)
    at = pairs[:, 0].astype(int)
    return {'name': name, 'kind': CRUST, 'face': None, 'p': p[at], 'g': g[at], 'n': n[at], 't': pairs[:, 1:], 'f': index.reshape(-1, 3), 'colour': None, 'bumps': None, 'folds': None, 'plate': np.full(len(at), number)}


ROOTS = 118                                  # mm over the joint of the head: from here down long hair hangs free


EGG = [94, -65, 113]                         # mm the roots go around the head: half as wide, its middle, half as deep


def hanging(p, g, out, length):
    """Long hair on the head alone: the short one of MakeHuman is a cap, under it locks grow that are flat bands with ragged ends, each hangs on the chains it is between"""
    top = REST['head'][1] + ROOTS
    lock = lambda p: (np.clip(np.arctan2(p[:, 0] / EGG[0], (p[:, 2] - EGG[1]) / EGG[2]), -SPREAD, SPREAD) + SPREAD) / (2 * SPREAD) * (LOCKS - 1)
    def bones(p, g, soft):
        free = ease(0, soft, top - p[:, 1])[:, None]
        g = np.zeros((len(p), len(PARTS)))
        g[:, PARTS.index('head')] = 1
        return np.concatenate([g * (1 - free), hung(p, lock(p), 0, LOCKS, False, top, length) * free], 1)
    p = p.copy()
    # The cap falls straight, it does not lie on the shoulders before it hangs
    way = np.stack([p[:, 0] / EGG[0], (p[:, 2] - EGG[1]) / EGG[2]], 1)
    far = np.linalg.norm(way, axis=1)
    low = ease(0, 90, top - p[:, 1])
    k = 1 + (np.clip(far, 1.02, 1.12) / np.maximum(far, 1e-3) - 1) * low
    p[:, 0] *= k
    p[:, 2] = EGG[1] + (p[:, 2] - EGG[1]) * k
    rnd = np.random.default_rng(83)
    P, Q, U, T, start = [], [], [], [], 0
    rows, across, many = 10, 3, 46
    for i in range(many):
        a = (-1 + 2 * (i + 0.5) / many + (rnd.random() - 0.5) * 0.05) * SPREAD
        wide, long, deep = 15 + 10 * rnd.random(), length * (0.62 + 0.36 * rnd.random() ** 0.7) * (0.86 if abs(a) > 1.6 else 1), 0.99 + 0.07 * (i % 3) / 2
        tile, curl = i % 4, rnd.random() * 6
        root = ease(1.2, 1.6, abs(a)) * 0.9   # at the temples the cap ends, there a lock comes out of the skin in a point
        for side in (1, -1):
            for r_ in range(rows):
                v = r_ / (rows - 1)
                grown = min(1, r_ / 2)
                for c in range(across):
                    u = c / (across - 1) * 2 - 1
                    b = a + (u * wide * (1 - 0.45 * v) * (1 - root * (1 - grown)) + 7 * np.sin(v * 7 + curl) * v) / 105
                    d = deep + (0.03 * (1 - u * u) - (0.012 if side < 0 else 0)) + 0.03 * np.sin(v * 5 + curl * 2) * v - 0.16 * root * (1 - grown)
                    P.append([np.sin(b) * EGG[0] * d, top + 6 - long * v, EGG[1] + np.cos(b) * EGG[2] * d])
                    T.append([(tile + 0.03 + 0.94 * (u + 1) / 2) / 4, 0.995 - 0.99 * v])
            for r_ in range(rows - 1):
                for c in range(across - 1):
                    f = [start + r_ * across + c, start + (r_ + 1) * across + c, start + (r_ + 1) * across + c + 1, start + r_ * across + c + 1]
                    Q.append(f if side > 0 else f[::-1])
            start += rows * across
    P, Q, T = np.array(P, float), np.array(Q), np.array(T, float)
    out.append(piece('strands', HAIR, P, bones(P, None, 40), Q, Q, T, strands(), keep=1 << 20))
    return p, bones(p, g, 60)


def strands():
    """Four locks beside each other as a picture: single hairs that stick together at the top and part to the ends"""
    H, W, rnd = 1024, 512, np.random.default_rng(84)
    y, x = np.mgrid[0:H, 0:W]
    v, u = y / H, (x % (W // 4)) / (W // 4)
    alpha, lum = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
    for tile in range(4):
        mine = x // (W // 4) == tile
        for _ in range(17):
            at, ends, thick, wave, light = 0.08 + 0.84 * rnd.random(), 0.45 + 0.55 * rnd.random() ** 0.6, 0.055 + 0.05 * rnd.random(), rnd.random() * 6, 0.45 + 0.75 * rnd.random()
            middle = at + 0.05 * np.sin(v * 6 + wave) * v + 0.02 * np.sin(v * 19 + wave * 3) * v
            half = thick * np.clip((ends - v) / 0.5, 0, 1) ** 0.6
            k = np.clip(1.25 - np.abs(u - middle) / np.maximum(half, 1e-4), 0, 1) * mine * (v < ends)
            alpha = np.maximum(alpha, k)
            lum = np.where(k > 0.25, light * (0.6 + 0.4 * k), lum)
    out = np.repeat(np.maximum(lum, 0.25)[..., None] * 0.35, 4, 2)
    out[..., 3] = alpha
    return out.astype(np.float32)


def tight(p, body):
    """Trousers pressed to the skin, there is a crust over them"""
    skin, q = body.pose(body.v[:BODY], W[:BODY])[0], base['fvert'][base['fvert'].max(1) < BODY]
    n, (far, at) = normals(skin, triangles(q, q)[0]), cKDTree(skin).query(p, k=4)
    k = 1 / (far + 1)
    k = (k / k.sum(1, keepdims=True))[..., None]
    return p + ((skin[at] * k).sum(1) + unit((n[at] * k).sum(1)) * 7 - p) * ease(8, 14, far[:, 0])[:, None]


def pieces(one):
    body = Body(one)
    out, hidden = [], set()
    def wear(kind, name, what, code, keep, only=None, image=None, change=None):
        v, w, mesh, gone, folder = cloth(kind, name, body)
        p, g = body.pose(v, w)
        q, u = mesh['fvert'], mesh['fuvs']
        if change:
            p, g = change(p, g, q)
        if only is not None:
            ok = only(p[q].mean(1), mesh['texco'][u].mean(1))
            q, u = q[ok], u[ok]
        else:
            hidden.update(gone)
        files = os.listdir(folder)
        pick = lambda s: next((os.path.join(folder, f) for f in files if f.endswith(s + '.png')), None)
        out.append(piece(what, code, p, g, q, u, mesh['texco'], picture(image or pick('_diffuse'), 'RGBA'), picture(pick('_normal')), keep, folds=picture(pick('_ao'), 'L')))
        return gone
    topless, gown, short = one.get('topless'), one.get('gown'), one.get('bare', SHORT)
    # One without a shirt: only the trousers of the suit, the lower half of its picture
    gone = wear('clothes', one['wear'][0], 'cloth', CLOTH, KEEP['cloth'] // (2 if topless else 1), (lambda c, t: c[:, 1] < 1075) if topless else (lambda c, t: (t[:, 1] > 0.55) | (c[:, 1] > short)) if gown else None, change=(lambda p, g, q: loose(p, g, q, out, one)) if gown else (lambda p, g, q: (tight(p, body), g)) if one.get('plaster') else None)
    if topless:
        low = body.pose(body.v[:BODY], W[:BODY])[0]
        hidden.update(i for i in gone if i < BODY and low[i, 1] < 1010)
    if gown:
        low = body.pose(body.v[:BODY], W[:BODY])[0]
        hidden.update(i for i in gone if i < BODY and low[i, 1] > short + 60)
    if one['wear'][1]:
        wear('clothes', one['wear'][1], 'shoes', SHOE, KEEP['shoes'])
    if one['hair']:
        wear('hair', one['hair'], 'hair', HAIR, KEEP['hair'] * (2 if one['hair'] == 'long01' else 1), change=(lambda p, g, q: hanging(p, g, out, one['hangs'])) if one.get('hangs') else None)
    wear('eyes', 'low-poly', 'eyes', EYE, KEEP['eyes'], image=path('eyes', 'materials', 'ice_eye.png'))
    wear('teeth', 'teeth_shape03', 'teeth', TEETH, KEEP['teeth'], image=path('teeth', 'materials', 'teeth.png'))
    p, g = body.pose(body.v, W)
    q, u = base['fvert'], base['fuvs']
    lost = np.zeros(len(p), bool)
    lost[list(hidden)] = True
    if one['wear'][0].startswith('male') and not topless:   # the neck goes on under the collar, otherwise there is a hole when the head bows. A blouse is too tight for it
        lost &= ~((p[:, 1] > REST['head'][1] - 150) & (np.abs(p[:, 0]) < 105))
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
        if one.get('throat') and 'cheek/l-cheek-volume-incr' in shape:
            x = p - REST['head'] - [0, THROAT, 0]
            m = unit(x * [1, 0.35, 1]) * (one['throat'] * np.exp(-(x[:, 1] / 34) ** 2) * ease(60, -30, x[:, 2]) * ease(0.12, 0.35, g[:, [2, 15]].sum(1)))[:, None]
        moves.append(m * ease(-6, 6, p[:, :1] * half) if half else m)
    # The head apart, it keeps more triangles
    top = g[q][..., [2, 15]].sum(-1).mean(1) > (0.1 if one.get('throat') else 0.5)   # with the whole neck, when that swells
    skin = picture(path('skins', 'textures', one['skin'] + '.png'))
    rest = (ok & ~top).sum() * 2
    out.append(piece('body', SKIN, p, g, q[ok & top], u[ok & top], base['texco'], skin, None, HEAD, q[ok], np.array(moves)))
    out.append(piece('body', SKIN, p, g, q[ok & ~top], u[ok & ~top], base['texco'], skin, None, min(rest, KEEP['body'] - HEAD + (900 if topless else 0)), q[ok]))
    if one.get('plaster'):
        out += crust(one, out, p, g)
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
    PAD = 3 * SIZE // 1024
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
    """0 to 1, size in mm of its largest waves. Every octave is turned another way, so no grid is seen."""
    out, k, total = 0, 1.0, 0
    for i in range(octaves):
        q = p @ TURNS[i % len(TURNS)] / size * 2 ** i + seed * 7.31 + i * 13.7
        q = np.floor(q) + ease(0, 1, q % 1)
        out = out + k * ndimage.map_coordinates(NOISE, q.T, order=1, mode='grid-wrap')
        total += k; k *= 0.55
    return np.clip((out / total - 0.5) * 1.9 + 0.5, 0, 1)


TURNS = [np.eye(3)] + [turn(np.random.default_rng(i).normal(size=3), 1.1 * i) for i in range(1, 6)]
mix = lambda a, b, k: a + (np.asarray(b, np.float32) - a) * np.asarray(k)[:, None]
# Wavy lines that branch, such as veins and cracks: 1 in the middle of a line. thin = near 1
lines = lambda p, size, thin, seed, octaves=3: ease(thin, 1, 1 - np.abs(noise(p, size, octaves, seed) - 0.5) * 2)


def drops(p, some, count, small, large, rnd):
    """Drops of blood on random places among the points `some`: how deep in a drop each point is, over 0 = in it"""
    at = p[rnd.choice(some, min(count, len(some)), replace=False)]
    size = small + (large - small) * rnd.random(len(at)) ** 4
    far, which = cKDTree(at).query(p, k=3, distance_upper_bound=large * 1.5, workers=-1)
    return (1 - far / np.append(size, 1)[which]).max(1)


def wound(p, n, g, part, at, r, shape, seed):
    """Where a wound is: which points are near it, how deep in the flesh they are (0 its edge, 1 the bottom) and how far below it blood runs. shape: 0 bitten out, 1 torn by claws"""
    c = REST[part] + np.array(at, float)
    mine = g[:, PARTS.index(part)]
    first = np.argmin(np.where(mine > 0.5, np.linalg.norm(p - c, axis=1), 1e9))
    o, N = p[first], n[first]
    near = np.flatnonzero((np.abs(p - o).max(1) < r * 7) & (n @ N > -0.1) & (mine > 0.02))
    q, P = p[near] - o, p[near]
    U = unit(np.array([0, 1, 0]) - N * N[1])
    side, up, out = q @ np.cross(U, N), q @ U, q @ N
    rnd = np.random.default_rng(seed)
    x, y = side + (noise(P, r * 0.9, 5, seed) - 0.5) * r * 0.9, up + (noise(P, r * 0.9, 5, seed + 1) - 0.5) * r * 0.9
    if shape == 1:
        a = rnd.uniform(0.35, 0.8) * rnd.choice([-1, 1])
        x, y = x * np.cos(a) + y * np.sin(a), y * np.cos(a) - x * np.sin(a)
        deep = np.max([1 - np.abs(x - (k - 1) * r * 0.52 - 0.1 * r * np.sin(y / r * 2 + k)) / np.maximum(r * 0.20 * (1 - ((y - rnd.uniform(-0.2, 0.2) * r) / r / rnd.uniform(1.1, 1.6)) ** 2), 0.5) for k in range(3)], 0)
        deep = np.where(np.abs(y) < r * 1.7, deep, -9)
    else:
        deep = 1 - np.sqrt(x * x + (y * rnd.uniform(0.7, 1)) ** 2 + (out * 0.5) ** 2) / r
        deep += (noise(P, r * 0.35, 4, seed + 2) - 0.5) * 0.55
    # Blood that ran down: every stream is of another length and thins out
    lane = np.stack([(side + (noise(P, 60, 2, seed + 4) - 0.5) * 16) / 7, 0 * side, 0 * side], 1)
    long = r * (0.6 + 6 * noise(lane, 1, 2, seed + 5) ** 2.2)
    run = ease(1, 0.72, -up / long) * ease(0.95, 0.65, np.abs(side) / r) * ease(r * 0.5, 0, up) * ease(0.40, 0.55, noise(lane, 1.3, 2, seed + 6) + 0.25 * ease(-r * 1.6, 0, up))
    return near, np.clip(deep, -9, 1), run, np.linalg.norm(q, axis=1) / r


def paint(one, list_, maps, body):
    ok = maps['which'] >= 0
    p, n, t, kind, which, g, ao = (maps[k][ok] for k in ('p', 'n', 't', 'kind', 'which', 'g', 'ao'))
    colour, bump, alpha, folds = np.zeros((len(p), 3), np.float32), np.tile(np.float32([0, 0, 1]), (len(p), 1)), np.ones(len(p), np.float32), np.ones((len(p), 1), np.float32)
    for i, o in enumerate(list_):
        mine = which == i
        if not mine.any():
            continue
        for what, to in (('colour', colour), ('bumps', bump), ('folds', folds)):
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
                    to[mine, c] = v * 2 - 1 if what == 'bumps' else v
    folds = np.clip(folds[:, 0], 0.35, 1)
    skin, cloth_, shoe, hair, eye, teeth, crust_ = (kind == k for k in range(7))
    seed = one['seed']
    rnd = np.random.default_rng(seed)
    part = lambda *names: g[:, [PARTS.index(k) for k in names]].sum(1)
    lum = colour @ np.float32([0.3, 0.59, 0.11])
    height = np.zeros(len(p), np.float32)        # mm
    rough = np.where(skin, 0.58, np.where(cloth_, 0.92, np.where(shoe, 0.6, np.where(hair, 0.55, np.where(eye, 0.12, 0.5))))).astype(np.float32)
    rough[crust_] = 0.92
    # Logos on the shirt go away
    if 'casualsuit0' in one['wear'][0]:
        hue = colour.max(1) - colour.min(1)
        if one['wear'][0].endswith('06'):
            shirt = cloth_ & (t[:, 1] > 0.55)
            colour[shirt] = np.float32(one.get('gown', [0.62, 0.60, 0.55])) * (0.9 + 0.1 * noise(p[shirt], 60, 3, 2))[:, None]
            if one.get('gown'):   # the trousers under it, nearly black
                colour[cloth_ & ~shirt] = colour[cloth_ & ~shirt] * 0.22 + 0.03
        if one['wear'][0].endswith('04'):
            shirt = cloth_ & (p[:, 1] > 1010) & (lum < 0.99) & ((hue > 0.0) & (np.abs(p[:, 0]) < 240) & (p[:, 1] > 1100))
            flat = np.median(colour[cloth_ & (p[:, 1] > 1100)], 0)
            colour[shirt] = flat * (0.92 + 0.16 * noise(p[shirt], 40, 3, 2))[:, None]
        lum = colour @ np.float32([0.3, 0.59, 0.11])
    # --- Dead skin: the photograph without its warmth, then what death does to it. Made for all points, cloth has holes
    tone = np.float32(one['tone'])
    tone = (tone * 0.55 + tone.mean() * 0.45) * [0.92, 0.88, 0.86]
    photo = np.ones_like(colour)
    for i in np.unique(which[skin]):
        photo[which == i] = np.clip(colour[which == i] / np.median(colour[(which == i)], 0), 0.12, 1.3)
    grain = photo @ np.float32([0.3, 0.59, 0.11])
    photo = grain[:, None] + (photo - grain[:, None]) * (0.55 * ease(0, 0.12, photo[:, 0] - photo[:, 1]))[:, None]   # lips and creases keep some of their colour
    dead = tone * photo ** 1.35
    bent = p + (np.stack([noise(p, 90, 3, seed + k) for k in (70, 71, 72)], 1) - 0.5) * 30
    patch = lambda size, a, b, k: ease(a, b, noise(bent, size, 5, seed + k))
    low = np.clip(part('hand_L', 'hand_R', 'foot_L', 'foot_R') + part('fore_L', 'fore_R', 'shin_L', 'shin_R') * 0.45, 0, 1)   # blood sinks where it can
    dead = mix(dead, dead * [1.10, 1.04, 0.74], patch(120, 0.35, 0.9, 3) * 0.6)
    dead = mix(dead, dead * [0.80, 0.55, 0.62], np.clip(patch(130, 0.45, 0.95, 0) * 0.6 + low * patch(60, 0.15, 0.8, 1) * 0.8, 0, 0.9))
    dead = mix(dead, dead * [0.62, 0.72, 0.52], patch(90, 0.5, 0.95, 4) * 0.7)
    dead = mix(dead, dead * [0.45, 0.36, 0.44], patch(48, 0.66, 0.98, 7) * 0.8)       # bruises
    dead *= (0.88 + 0.24 * noise(p, 9, 3, seed + 60))[:, None]
    spot = drops(p, np.flatnonzero(skin), 700, 0.8, 5, rnd)
    dead = mix(dead, dead * [0.50, 0.36, 0.30], ease(0, 0.5, spot) * 0.6)
    web = np.maximum(lines(bent, 95, 0.95, seed + 5, 4), 0.75 * lines(bent, 42, 0.94, seed + 6, 3)) * patch(120, 0.40, 0.62, 8)
    around = ease(0.75, 0.97, 1 - np.abs(noise(bent, 95, 4, seed + 5) - 0.5) * 2) * patch(120, 0.40, 0.62, 8)
    dead = mix(dead, dead * [0.66, 0.62, 0.74], around * 0.5)
    dead = mix(dead, tone * [0.26, 0.22, 0.36], web * 0.72)
    # Dry skin that peels off in flakes, darker and raw under it
    peel = noise(p, 22, 5, seed + 9) - 0.12 + 0.36 * (noise(p, 110, 3, seed + 10) - 0.5)
    under = ease(0.69, 0.71, peel) * skin
    dead = mix(dead, dead * [0.92, 0.50, 0.42], under * 0.75)
    dead = mix(dead, dead * 1.0 + 0.10, ease(0.64, 0.69, peel) * (1 - ease(0.69, 0.70, peel)) * 0.8)
    crack = lines(p, 7, 0.86, seed + 12, 2) * patch(100, 0.5, 0.75, 13)
    dead = mix(dead, dead * 0.6, crack * 0.6)
    height += np.where(skin, web * 0.5 + (noise(p, 3.2, 2, 8) - 0.5) * 0.35 + (noise(p, 40, 3, 9) - 0.5) * 1.6 + np.clip(grain - 1, -0.5, 0.3) * 2.2 - crack * 0.5 + ease(0.62, 0.69, peel) * 0.5 - under * 1.0, 0)
    rough += np.where(skin, (noise(p, 60, 4, 14) - 0.5) * 0.30 + under * -0.12 + (1 - np.clip(grain, 0.5, 1)) * 0.3, 0)
    nails = ease(REST['hand_R'][1] - 150, REST['hand_R'][1] - 185, p[:, 1]) * part('hand_L', 'hand_R')
    dead = mix(dead, dead * [0.34, 0.28, 0.26], nails * 0.8)
    eyes = [list_[i]['p'][list_[i]['p'][:, 0] * s > 0].mean(0) for i, o in enumerate(list_) if o['name'] == 'eyes' for s in (1, -1)]
    socket = sum(np.exp(-(np.linalg.norm((p - e) * [1, 1.15, 0.6], axis=1) / 23) ** 2) for e in eyes)
    dead = mix(dead, dead * [0.50, 0.33, 0.35], np.clip(socket, 0, 1) * 0.85)
    rim_ = sum(np.exp(-((np.linalg.norm(p - e, axis=1) - 15) / 3) ** 2) for e in eyes)
    dead = mix(dead, tone * [0.62, 0.20, 0.17], np.clip(rim_, 0, 1) * 0.55)
    colour = np.where(skin[:, None], dead, colour)
    if one.get('light'):   # a black suit has no picture to speak of
        colour[cloth_] = colour[cloth_] * 0.8 + one['light']
    if one.get('dark'):
        colour[cloth_ & (p[:, 1] > 1010)] *= [one['dark'] * 1.5, one['dark'] * 1.25, one['dark'] * 0.95]
    if one.get('coat'):   # washed too often, folds stay as they were
        flat = np.median(lum[cloth_])
        colour[cloth_] = np.float32(one['coat']) * np.clip(0.94 + (lum[cloth_] - flat) * 1.4, 0.55, 1.1)[:, None]
    # Cloth worn for months: threads, bleached where it rubs, grey in the folds
    flat = p @ turn([0, 1, 0], 0.6)
    thread = noise(flat * [1, 0.16, 1], 2.6, 2, 61) * 0.5 + noise(flat * [0.3, 1, 0.3], 2.6, 2, 62) * 0.5
    worn = patch(90, 0.5, 0.8, 15) * ease(0.75, 1, folds) * ease(0.35, 0.65, noise(flat * [1, 0.3, 1], 14, 4, 63))
    body_ = colour[cloth_]
    body_ = np.clip(body_ * 0.62 + lum[cloth_, None] * [0.36, 0.34, 0.29], 0, 0.56) * 0.86 + 0.015
    body_ = mix(body_, body_ * 0.75 + 0.14, worn[cloth_] * 0.55)
    colour[cloth_] = body_ * (0.80 + 0.40 * thread[cloth_, None]) * (0.86 + 0.28 * noise(bent[cloth_], 200, 4, seed + 64))[:, None]
    colour[cloth_ | shoe] *= folds[cloth_ | shoe, None] ** 0.8
    height += np.where(cloth_, (thread - 0.5) * 0.7 + (noise(p, 70, 3, 51) - 0.5) * 4.5, 0)
    # Greasy hair in strands
    if hair.any():
        strand = np.clip(lum[hair] / np.median(lum[hair]), 0.2, 2.2)
        grease = noise(p[hair] * [1, 0.12, 1], 9, 4, 65)
        colour[hair] = (colour[hair] * 0.28 + np.median(lum[hair]) * np.float32([0.26, 0.24, 0.20])) * (strand ** 1.5 * (0.45 + 1.0 * grease))[:, None]
        height[hair] += (strand - 1) * 1.6 + grease * 3
        rough[hair] = 0.80 - 0.22 * grease
        if one.get('dry'):   # brown and dull, the cap as well as the locks under it
            colour[hair] = np.float32([0.105, 0.070, 0.046]) * (np.clip(strand, 0.5, 1.6) * (0.45 + 0.9 * grease))[:, None]
            rough[hair] = 0.72 - 0.16 * grease
        elif one.get('hangs'):   # black and wet
            colour[hair] = colour[hair] * 0.22 + 0.006
            rough[hair] = 0.50 - 0.16 * grease
    # Eyes gone white, bloodshot around
    e = np.zeros(len(p))
    e[eye] = np.min([np.linalg.norm(p[eye] - c - [0, 0, -11], axis=1) for c in eyes], 0)
    white = np.float32([0.66, 0.63, 0.50]) * (0.7 + 0.3 * lum[:, None])
    white = mix(white, [0.52, 0.12, 0.07], ease(7.5, 13, e) * (0.35 + 0.65 * noise(p, 5, 2, 4)))
    white = mix(white, [0.56, 0.62, 0.58], (e < 6.2) * 0.8)
    white = mix(white, [0.16, 0.16, 0.15], ease(2.6, 1.8, e))
    red = lines(p, 6, 0.8, 66, 3) * ease(5.5, 10, e) * eye
    white = mix(white, [0.45, 0.05, 0.04], red * 0.8)
    colour = np.where(eye[:, None], white, colour)
    colour[teeth] = colour[teeth] * [0.92, 0.80, 0.56] * (0.55 + 0.6 * noise(p[teeth] * [1, 0.4, 1], 7, 3, 7))[:, None]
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
    if crust_.any():
        plaster(one, colour, height, rough, crust_, p, n, np.array([o['name'] == 'rim' for o in list_])[which], eyes)
        wood = np.array([o['name'] == 'stick' for o in list_])[which]
        grain = noise(t[wood][:, [1, 0, 0]] * [40, 260, 1], 26, 4, 71)
        colour[wood] = np.float32([0.30, 0.19, 0.10]) * (0.45 + 0.9 * grain)[:, None]; height[wood] = grain * 1.2; rough[wood] = 0.82
    # --- Dirt: mud from the ground up, dust in patches, dark in the folds
    mud = ease(0.52, 0.78, noise(bent, 90, 6, seed + 11) * 0.7 + 0.55 * ease(520, 40, p[:, 1]) + 0.18 * part('hand_L', 'hand_R'))
    dust = patch(170, 0.45, 0.85, 16) * (0.6 + 0.4 * noise(p, 6, 3, 17))
    keeps = np.where(cloth_ | shoe, 1, np.where(skin, 0.55, np.where(crust_, 0.6, 0.35))) * ~eye * ~teeth
    colour = mix(colour, np.float32([0.31, 0.265, 0.20]) * (0.7 + 0.5 * noise(p, 22, 4, 12))[:, None], dust * 0.50 * keeps)
    colour = mix(colour, np.float32([0.20, 0.155, 0.11]) * (0.55 + 0.9 * noise(p, 12, 4, 18))[:, None], mud * 0.8 * keeps)
    height += mud * keeps * noise(p, 10, 3, 19) * 1.2
    rough += (0.95 - rough) * mud * keeps * 0.8
    # --- Wounds: how deep each point is in one, what ran out of it, how far it is
    deep, run, far, size = np.full(len(p), -9.0), np.zeros(len(p)), np.full(len(p), 99.0), np.full(len(p), 99.0)
    for i, (name, at, r) in enumerate(one['wounds']):
        near, d, down, away = wound(p, n, g, name, at, r, 0 if name == 'head' else (i + seed) % 2, seed * 100 + i * 10)
        size[near] = np.where(d > deep[near], r, size[near])
        deep[near] = np.maximum(deep[near], d); run[near] = np.maximum(run[near], down); far[near] = np.minimum(far[near], away)
    hard = eye | teeth | hair | crust_
    deep[hard] = -9
    # Small holes in the cloth, wide or long
    hole = np.where(cloth_ & (deep > -8), deep * size + 9 + (noise(p, 30, 4, 45) - 0.5) * 26, -99)          # mm inside its edge
    for i, k in enumerate(rnd.choice(np.flatnonzero(cloth_), 16)):
        q = p - p[k]
        a, wide = rnd.uniform(-0.5, 0.5), rnd.uniform(5, 20)
        side = np.hypot(q[:, 0], q[:, 2])
        d = np.hypot(side / 1.7, q[:, 1] + a * q[:, 0]) + np.where(n @ n[k] > 0, 0, 999)
        hole = np.maximum(hole, np.where(cloth_, wide - d + (noise(p, 14, 4, 46) - 0.5) * 16, -99))
    # --- Blood: soaked and dried around wounds, streams down, from the mouth over the chest, on the hands, and drops
    gore = one.get('gore', 1)
    mouth = np.array([0, eyes[0][1] - 66, eyes[0][2] - 12])
    m = p - mouth
    lips = np.exp(-(np.linalg.norm(m * [0.8, 1.25, 0.8], axis=1) / 26) ** 2)
    smear = noise(p * [1, 0.5, 1], 26, 5, seed + 32)
    chin = np.clip(1.25 - np.linalg.norm(m * [1, 0.72, 0.7], axis=1) / 52, 0, 1)
    lane = np.stack([(p[:, 0] + (smear - 0.5) * 9) / 6, 0 * p[:, 0], 0 * p[:, 0]], 1)
    long = (60 + 430 * noise(lane, 1, 2, seed + 31) ** 1.6) * (0.6 + 0.4 * gore)
    run = np.maximum(run, ease(1, 0.8, -m[:, 1] / long) * ease(62, 34, np.abs(p[:, 0]) + 26 * (smear - 0.5) - 0.06 * m[:, 1]) * ease(4, -14, m[:, 1]) * ease(0.2, -0.3, n[:, 2]) * ease(0.36, 0.5, noise(lane, 1.4, 2, seed + 33) + 0.14 * gore) * skin.clip(0.8))
    hands = part('hand_L', 'hand_R') + ease(REST['hand_R'][1] + 130, REST['hand_R'][1], p[:, 1]) * part('fore_L', 'fore_R')
    front = ease(0.3, -0.4, n[:, 2]) * ease(950, 1350, p[:, 1])
    dried = ease(2.0, 0.9, far + (noise(bent, 45, 5, seed + 20) - 0.5) * 2.2) * np.where(cloth_, 1, 0.45)
    dried = np.maximum(dried, ease(0.60, 0.92, noise(bent, 110, 6, seed + 30) + 0.12 * (gore - 1) + 0.06 * front) * np.where(cloth_, 0.85, 0.5))
    dried = np.maximum(dried, ease(0.50, 0.68, 0.48 * hands * gore + 0.55 * smear))
    dried = np.maximum(dried, ease(0.42, 0.75, chin * (0.45 + 0.75 * smear)) * 0.8)
    fresh = np.maximum(run, ease(0.45, 0.7, lips * (0.55 + 0.6 * smear)))
    some = np.flatnonzero((far < 4.5) | (np.linalg.norm(m * [1, 0.6, 1], axis=1) < 260))
    spray = ease(0, 0.18, drops(p + (noise(p, 5, 2, 21)[:, None] - 0.5) * 3, some, int(520 * gore), 0.7, 4.5, rnd))
    fresh = np.maximum(fresh, spray * 0.9)
    edge = dried * (1 - dried) * 4                # a stain dries darkest on its edge
    keeps = np.where(hair, 0.5, np.where(teeth, 0.3, 1)) * ~eye
    if crust_.any():   # what ran out of the wounds below stays in there, only the mouth and a few drops reached it
        clean = 1 - ease(105, 45, np.linalg.norm(m * [1, 0.45, 1], axis=1))
        dried, fresh = np.where(crust_, dried * 0.30 * (1 - clean) + dried * 0.12, dried), np.where(crust_, np.maximum(fresh * (1 - clean) * 0.55, spray * 0.7), fresh)
    brown = np.float32([0.155, 0.048, 0.034]) * (0.55 + 0.9 * noise(p, 18, 5, 33))[:, None] * (1 - 0.35 * edge)[:, None]
    red = np.float32([0.205, 0.022, 0.018]) * (0.6 + 0.7 * noise(p, 14, 3, 37))[:, None]
    if one.get('acid'):
        green = ease(0.30, 0.62, noise(p * [1, 0.35, 1], 34, 4, 34) + 0.25 * lips) * ease(260, 60, np.linalg.norm(m * [1, 0.6, 1], axis=1))
        red = mix(red, np.float32([0.30, 0.33, 0.10]) * (0.7 + 0.6 * noise(p, 12, 3, 38))[:, None], green)
        brown = mix(brown, np.float32([0.26, 0.29, 0.09]), green * 0.8)
        # The throat is full of it
        sack = np.exp(-(np.linalg.norm((p - [0, mouth[1] - 95, mouth[2] + 45]) * [1, 1, 0.8], axis=1) / 58) ** 2) * skin
        colour = mix(colour, np.float32([0.34, 0.36, 0.16]) * (0.65 + 0.6 * noise(p, 16, 4, 35))[:, None] * (1 - 0.5 * web)[:, None], sack * 0.75)
        height += sack * noise(p, 14, 3, 36) * 3
    colour = mix(colour, colour * [0.34, 0.14, 0.11] + brown * 0.62, dried * keeps * (0.70 + 0.25 * smear))
    colour = mix(colour, red, fresh * keeps * 0.93)
    rough += (0.80 - rough) * dried * keeps * np.where(cloth_, 0, 0.7)
    rough += (np.where(cloth_, 0.55, 0.30) - rough) * fresh * keeps
    height += fresh * keeps * np.where(cloth_, 0.2, 0.7)
    if one.get('boils'):   # blisters that will burst, many small ones and a few large
        at = np.concatenate([drops(p, np.flatnonzero(skin), k, a, b, rnd)[None] for k, a, b in ((260, 2, 6), (45, 6, 15))]).max(0) * ease(1.0, 0.6, socket + lips)
        ball = np.sqrt(np.clip(1 - (1 - np.clip(at, 0, 1)) ** 2, 0, 1)) * skin
        colour = mix(colour, colour * [0.75, 0.32, 0.30], ease(-0.6, 0.0, at) * skin * 0.75)
        colour = mix(colour, np.float32([0.58, 0.51, 0.27]) * (0.7 + 0.5 * noise(p, 5, 2, 40))[:, None], ease(0.12, 0.6, at) * skin * 0.75)
        height += ball * 3.4; rough = rough - ball * 0.30
    # --- Holes: skin under the cloth, in its shadow and dirty, threads hang over the edge
    fringe = (noise(p * [1, 0.12, 1], 3.2, 2, 47) - 0.5) * 9
    gap = ease(-0.6, 0.6, hole + fringe) * cloth_
    bare = dead * [0.80, 0.74, 0.70] * ease(-3, 12, hole)[:, None] ** 0.6
    bare = mix(bare, brown, np.clip(dried + ease(2.0, 1.0, far) * 0.6, 0, 1) * 0.7)
    bare = mix(bare, red, np.clip(run * 0.9, 0, 1))
    ragged = ease(-7, -1, hole + fringe * 0.6) * (1 - gap) * cloth_
    colour = mix(colour, colour * 0.8 + 0.05, ragged * (0.3 + 0.7 * thread))
    colour = mix(colour, bare, gap)
    height += ragged * 0.8 + gap * ((noise(p, 3.2, 2, 8) - 0.5) * 0.3 - 2.2) - np.where(gap > 0.5, (thread - 0.5) * 0.7, 0)
    rough += (0.55 - rough) * gap
    # --- Flesh: swollen skin around, its pale torn edge, a bit of fat, muscle in fibres, clotted blood at the bottom
    mm = deep * size
    sore = ease(-16, -2, mm) * (1 - ease(-1, 0, mm)) * np.where(cloth_, gap, 1)
    colour = mix(colour, colour * [0.72, 0.36, 0.36], sore * 0.8)
    height += sore * 1.3
    lip = ease(-2.4, -1.0, mm) * ease(0.8, -0.2, mm) * np.where(cloth_, gap, 1)
    colour = mix(colour, dead * [0.95, 0.78, 0.68], lip * 0.55)
    fibre = noise(p @ turn([0, 0, 1], 0.35) @ turn([1, 0, 0], 0.2) * [1, 0.10, 1], 5.5, 3, 41)
    lumps = noise(p, 13, 4, 42)
    flesh = np.float32([0.255, 0.066, 0.052]) * (0.45 + 0.95 * fibre)[:, None]
    flesh = mix(flesh, [0.37, 0.24, 0.17], ease(0.72, 0.95, fibre) * ease(0.45, 0.6, lumps) * 0.55)     # sinews
    fat = ease(3.4, 1.2, mm + (lumps - 0.5) * 7) * ease(0.35, 0.6, noise(p, 4.5, 2, 43))
    flesh = mix(flesh, [0.41, 0.29, 0.155], fat * 0.75)
    clot = ease(0.42, 0.66, np.clip(deep, 0, 1) * 0.75 + 0.42 * (lumps - 0.15))
    flesh = mix(flesh, np.float32([0.075, 0.014, 0.012]) * (0.6 + 0.8 * lumps)[:, None], clot * 0.92)
    in_ = ease(-0.4, 0.5, mm)
    pit = np.clip(deep, 0, 1)
    colour = mix(colour, flesh * (1 - 0.5 * pit)[:, None], in_)
    rough += (0.52 - 0.12 * clot - rough + (fibre - 0.5) * 0.2) * in_
    height += in_ * (-1.6 - np.minimum(size * 0.10, 6) * ease(0, 0.9, pit) + (fibre - 0.5) * 1.5 + (lumps - 0.5) * 3 + fat * 0.7)
    ao = np.where(np.array([o['name'] == 'rim' for o in list_])[which], ao * 0.62, ao)
    colour *= np.where(teeth, 0.9, 0.70 + 0.30 * ao)[:, None]
    bump = mix(bump, [0, 0, 1], np.maximum(in_, gap) * 0.7)
    colour, rough = throat(colour, rough, skin, teeth, p, n, mouth)
    # --- Out: whole pictures, empty places filled by their neighbours
    def whole(x):
        out = np.zeros((SIZE, SIZE, *x.shape[1:]), np.float32)
        out[ok] = x
        return out
    near = ndimage.distance_transform_edt(~ok, return_distances=False, return_indices=True)
    fill = lambda x: whole(x)[tuple(near)]
    h = fill(height)
    texel = pack.k                             # how many points are in a millimetre, about
    label = maps['which'][tuple(near)]
    dx, dy = (np.gradient(h, axis=a) * texel for a in (1, 0))
    b = fill(bump)
    dx, dy = np.tanh(dx / 1.1) * 1.1, np.tanh(dy / 1.1) * 1.1
    b = np.stack([b[..., 0] - dx * 1.0, b[..., 1] - dy * 1.0, np.maximum(b[..., 2], 0.25)], -1)
    b = unit(b * [1, -1, 1])                 # glTF: green looks up the picture, maps of MakeHuman and rows go the other way
    al = fill(alpha)
    al = np.where(np.isin(label, [i for i, o in enumerate(list_) if o['kind'] == HAIR]), al, 1)
    return np.concatenate([np.clip(fill(colour), 0, 1), al[..., None]], -1), b * 0.5 + 0.5, np.stack([fill(ao), np.clip(fill(rough), 0.08, 1), np.zeros_like(al)], -1)


def plaster(one, colour, height, rough, mine, p, n, rim, eyes):
    """Bandages soaked in plaster, wound around the body and gone hard long ago: yellow, stained from inside, full of cracks. Its broken edge is white and the gauze looks out of it"""
    q, edge, seed = p[mine], rim[mine], one['seed'] + 90
    bent = q + (np.stack([noise(q, 80, 3, seed + k) for k in range(3)], 1) - 0.5) * 60
    # Every turn of the bandage lies over the one below it
    lay = (bent @ turn([0.3, 0, 1], 0.22))[:, 1] / 62 + (noise(q, 160, 2, seed + 4) - 0.5) * 1.6
    k = lay % 1
    over = ease(0, 0.05, k) * ease(1.0, 0.25, k)
    weave = 0.5 + 0.25 * (np.sin(bent[:, 1] * 2.3) + np.sin((bent[:, 0] + bent[:, 2]) * 2.3))
    smooth = ease(0.35, 0.65, noise(q, 70, 4, seed + 5))      # where a hand rubbed plaster over it
    c = np.float32(one['plaster']) * (0.80 + 0.32 * noise(q, 55, 5, seed + 6))[:, None] * (0.93 + 0.10 * over)[:, None]
    c = mix(c, c * [0.80, 0.68, 0.46], ease(0.45, 0.85, noise(bent, 130, 5, seed + 7)) * 0.75)       # it went yellow
    c = mix(c, c * [0.62, 0.56, 0.50], ease(0.09, 0.0, np.minimum(k, 1 - k)) * (1 - smooth) * 0.6)
    def cracks(count, wide, warp, k):      # on the borders between random points
        at = np.random.default_rng(seed + k).uniform(q.min(0) - 30, q.max(0) + 30, (count, 3))
        x = q + (np.stack([noise(q, 60, 4, seed + k + i) for i in range(3)], 1) - 0.5) * warp
        far = cKDTree(at).query(x, k=2, workers=-1)[0]
        return ease(wide, wide * 0.3, far[:, 1] - far[:, 0])
    crack = cracks(360, 3.4, 45, 8) * ease(0.44, 0.55, noise(q, 140, 3, seed + 9))
    small = cracks(5200, 2.6, 22, 11) * ease(0.64, 0.76, noise(q, 90, 3, seed + 10))
    c = mix(c, [0.045, 0.030, 0.022], np.clip(crack + small * 0.8, 0, 1) * 0.92)
    chip = ease(0.70, 0.73, noise(q, 26, 4, seed + 12))
    c = mix(c, np.float32([0.70, 0.67, 0.60]) * (0.8 + 0.3 * noise(q, 5, 2, seed + 13))[:, None], chip * 0.8)
    # What came through from inside, the most around the eyes and on the chest
    soak = ease(0.82, 0.97, noise(bent, 120, 5, seed + 14) + 0.10 * ease(1000, 1300, q[:, 1]) * ease(0.2, -0.5, n[mine][:, 2]))
    ring = soak * (1 - soak) * 4
    c = mix(c, c * [0.62, 0.26, 0.17], np.clip(soak * 0.75 + ring * 0.35, 0, 1))
    near = np.min([np.linalg.norm((q - e) * [0.9, 0.62, 0.5], axis=1) for e in eyes], 0)
    c = mix(c, c * [0.40, 0.16, 0.12], ease(50, 22, near + (noise(q, 24, 4, seed + 15) - 0.5) * 34) * 0.5)
    h = over * 1.5 * (1 - 0.7 * smooth) + (weave - 0.5) * 0.35 * (1 - smooth) + (noise(q, 12, 4, seed + 16) - 0.5) * 1.6 - crack * 2.2 - small * 1.2 - chip * 1.1
    # The edge: chalk in crumbs, layers of gauze
    layers = 0.5 + 0.5 * np.sin((noise(q, 30, 2, seed + 17) * 9 + q[:, 1] * 0.5))
    white = np.float32([0.60, 0.55, 0.46]) * (0.45 + 0.6 * noise(q, 7, 4, seed + 18))[:, None] * (0.8 + 0.25 * layers)[:, None]
    colour[mine] = np.where(edge[:, None], white, c)
    height[mine] = np.where(edge, (noise(q, 7, 4, seed + 18) - 0.5) * 3.5, h)
    rough[mine] = 0.93 - 0.18 * soak * ~edge


def occlusion(list_):
    """How much of the sky each point sees, among all pieces."""
    def among(some):
        v, f, n = [], [], 0
        for o in some:
            v.append(o['p']); f.append(o['f'] + n); n += len(o['p'])
        return BVHTree.FromPolygons([tuple(x) for x in np.concatenate(v)], np.concatenate(f).tolist())
    # What is under a crust is painted as it looks without it, and a broken edge as if the next plate was gone
    crusts = [o for o in list_ if o['kind'] == CRUST]
    bare = among([o for o in list_ if o['kind'] != CRUST])
    shells = {}                                # an arm is not always beside the hips, so every shell is alone
    for o in crusts:
        if o['name'] == 'crust':
            shells.setdefault(shell_of(o), []).append(o)
    shells = {k: among(some) for k, some in shells.items()}
    k = np.arange(28) + 0.5
    z = 1 - k / 28
    ways = np.stack([np.sqrt(1 - z * z) * np.cos(k * 2.39996), np.sqrt(1 - z * z) * np.sin(k * 2.39996), z], 1)
    for o in list_:
        tree = shells[shell_of(o)] if o['kind'] == CRUST else bare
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
    plate = np.concatenate([o.get('plate', np.full(len(o['p']), 255)) for o in list_])
    colour[:, 3] = plate
    main = g.argmax(1)
    hangs = [o.get('hangs') for o in list_]
    if any(h is not None for h in hangs):   # pieces of the chains are more bones after the jaw
        g = np.concatenate([g, np.concatenate([np.zeros((len(o['p']), (LOCKS + FOLDS) * PIECES)) if h is None else h for o, h in zip(list_, hangs)])], 1)
        loose_ = g[:, len(PARTS):].sum(1) > 0.5
        main = np.where(loose_, 99, main)   # nobody is shot there, it hangs elsewhere by then
    order = np.argsort(-g, 1)[:, :4]
    w = np.take_along_axis(g, order, 1)
    w = w / w.sum(1, keepdims=True)
    q = np.floor(w * 255 + 0.5).astype(int)
    q[:, 0] += 255 - q.sum(1)
    order = np.where(q > 0, order, 0)
    # Sorted by the part, so that a part can be drawn or shot at alone
    main = np.where(main == 15, 2, main)[f]
    main = np.where(main[:, 0] == main[:, 1], main[:, 0], main[:, 2])
    by = np.argsort(main, kind='stable')
    f, main = f[by], main[by]
    soft = {PARTS[i]: [int(np.searchsorted(main, i) * 3), int((main == i).sum() * 3)] for i in range(15)}
    low = simpler(f[plate[f[:, 0]] == 255].ravel(), p, None, 1500, 0.05)   # a crust makes nearly the same shadow as what is in it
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
    plates = []
    for i, n_ in enumerate(PLATES if (plate < 255).any() else []):
        at = p[plate == i]
        if not len(at): continue
        others = [int(j) for j in np.unique(plate) if j not in (i, 255) and cKDTree(at).query(p[plate == j])[0].min() < 0.03]
        share = g[plate == i].mean(0)
        plates.append({'name': n_, 'parts': [PARTS[2 if k == 15 else k] for k in np.argsort(-share) if share[k] > 0.12], 'middle': ((at.min(0) + at.max(0)) / 2).round(4).tolist(), 'size': (np.ptp(at, 0) / 2).round(4).tolist(), 'near': others})
    files = []
    for what, image, size, quality in (('colour', images[0], SIZE, 72), ('normal', images[1], SIZE // 2, 80), ('packed', images[2], SIZE // 4, 74)):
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
            'meshes': [{'name': name, 'primitives': [{'attributes': attributes, 'indices': index, 'material': 0}], 'extras': {'jaw': (body.jaw / 1000).round(4).tolist(), 'eyes': eyes, 'face': face, 'soft': soft, 'lod': lod, **({'hangs': chains(CAST[name[7:]])} if CAST[name[7:]].get('hangs') else {}), **({'plates': plates} if plates else {})}}],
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
