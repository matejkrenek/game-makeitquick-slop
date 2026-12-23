"""Cuts the right hand out of the human base mesh of MakeHuman and saves it as hand_base.json, from which arms.py makes the glove. Needed only to change the source.
python tools/blender/hand_base.py <folder data of makehuman-data 1.1.1 from Ubuntu> <targets.npz of the package makehuman 1.3.2 from PyPI>
MakeHuman: "The graphical assets bundled with MakeHuman have been released as CC0" (makehuman.py of 1.3.2), http://www.makehumancommunity.org

The result: metres, wrist at zero, fingers to -Z, back of the hand up +Y, thumb to -X, the wrist straight.
"""
import json
import os
import sys

import numpy as np

DATA, TARGETS = sys.argv[1:3]
SIZE = 0.093          # base units are decimetres, 0.1 would make a hand 20.4 cm long
BODY = 13380          # points after this one are helpers for clothes
base = np.load(os.path.join(DATA, '3dobjs', 'base.npz'))
v = base['coord'].astype(float)
targets = np.load(TARGETS)
for name in ('caucasian-male-young', 'universal-male-young-averagemuscle-averageweight'):
    p = 'targets/macrodetails/' + name
    v[targets[p + '.index']] += targets[p + '.vector'].astype(float) * 1e-3
rig = json.load(open(os.path.join(DATA, 'rigs', 'default.mhskel')))
weights = json.load(open(os.path.join(DATA, 'rigs', 'default_weights.mhw')))['weights']
at = lambda bone, end: v[rig['joints'][rig['bones'][bone + '.R'][end]]].mean(0)

FINGERS = ['thumb', 'index', 'middle', 'ring', 'little']
joints = {f: [at(f'finger{i + 1}-{k}', 'head') for k in (1, 2, 3)] + [at(f'finger{i + 1}-3', 'tail')] for i, f in enumerate(FINGERS)}
wrist = at('wrist', 'head')
# Axes of the hand: from the wrist to the middle knuckle, and across the knuckles
back = wrist - (joints['middle'][0] + joints['ring'][0] * 0.4) / 1.4
back /= np.linalg.norm(back)
right = joints['little'][0] - joints['index'][0]
right -= back * (right @ back)
right /= np.linalg.norm(right)
axes = np.stack([right, np.cross(back, right), back])

names = {'wrist.R': 'hand', 'lowerarm02.R': 'fore', 'lowerarm01.R': 'fore', **{f'metacarpal{i}.R': 'hand' for i in range(1, 5)}}
names |= {f'finger{i + 1}-{k}.R': f'{f}{k}' for i, f in enumerate(FINGERS) for k in (1, 2, 3)}
bones = ['fore', 'hand'] + [f'{f}{k}' for f in FINGERS for k in (1, 2, 3)]
w = np.zeros((len(v), len(bones)))
for bone, list_ in weights.items():
    if bone in names:
        for i, x in list_:
            w[int(i), bones.index(names[bone])] += x
faces = [list(dict.fromkeys(q.tolist())) for q in base['fvert']]
point = (v - wrist) @ axes.T * SIZE
keep = lambda i: i < BODY and w[i].sum() > 0.5 and point[i, 2] < 0.075
faces = [q for q in faces if all(keep(i) for i in q)]
used = sorted({i for q in faces for i in q})
new = {a: b for b, a in enumerate(used)}
w = w[used] / w[used].sum(1, keepdims=True)
json.dump({
    'source': 'MakeHuman base mesh, CC0',
    'points': point[used].round(6).tolist(),
    'faces': [[new[i] for i in q] for q in faces],
    'joints': {f: ((np.array(j) - wrist) @ axes.T * SIZE).round(6).tolist() for f, j in joints.items()},
    'elbow': ((at('lowerarm01', 'head') - wrist) @ axes.T * SIZE).round(6).tolist(),
    'weights': [{bones[b]: round(float(x), 4) for b, x in enumerate(row) if x > 0.005} for row in w],
}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hand_base.json'), 'w'), separators=(',', ':'))
print(len(used), 'points', len(faces), 'faces')
