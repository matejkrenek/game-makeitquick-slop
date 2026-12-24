"""The man under the clothes for tops.py: the same body, places and weights as in fighter.py, without Blender. Millimetres, right, up, back; every length is of the right side, the left one is its mirror."""
import json
import math
import os

import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree

MM, BODY, STEP = 101.0, 13380, 3.0
ease = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((np.asarray(x) - a) / (b - a), 0, 1))
within = lambda x, a, b, soft=6: ease(a - soft, a, x) * ease(b + soft, b, x)
unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9)
half = lambda p: p * [0, 1, 1] + np.abs(p) * [1, 0, 0]
MIRROR = np.array([-1.0, 1, 1])


class Man:
    def __init__(self, data, targets):
        base, targets = np.load(os.path.join(data, '3dobjs', 'base.npz')), np.load(targets)
        v = base['coord'].astype(float)
        for name, share in (('caucasian-male-young', 1), ('universal-male-young-averagemuscle-averageweight', 0.5), ('universal-male-young-maxmuscle-averageweight', 0.5)):
            p = 'targets/macrodetails/' + name
            v[targets[p + '.index']] += targets[p + '.vector'].astype(float) * 1e-3 * share
        v = (v - [0, v[:BODY, 1].min(), 0]) * np.array([-1.0, 1.0, -1.0]) * MM
        rig = json.load(open(os.path.join(data, 'rigs', 'default.mhskel')))
        at = lambda bone: v[rig['joints'][rig['bones'][bone]['head']]].mean(0)
        self.points, self.quads = v[:BODY], np.array([q for q in base['fvert'] if q.max() < BODY])
        self.S, self.E, self.W = at('upperarm01.R'), at('lowerarm01.R'), at('wrist.R')
        self.neck = (at('neck01') + at('neck02')) / 2 * [0, 1, 1]
        self.upper, self.fore = unit(self.E - self.S), unit(self.W - self.E)
        self.long = np.linalg.norm(self.E - self.S), np.linalg.norm(self.W - self.E)
        self.cuff, self.line, self.belt = sum(self.long) - 16, 1511, 1000        # mm down the arm where sleeves end, the neckline, the middle of the belt
        self._field()
        self._weights(data)
        self._melted = {}

    def _field(self):
        body, corners = self.points, self.points[self.quads]
        self.low = body.min(0) - 60
        shape = np.ceil((body.max(0) + 60 - self.low) / STEP).astype(int)
        wall = np.zeros(shape, bool)
        steps = (np.maximum(np.linalg.norm(corners[:, 0] - corners[:, 2], axis=1), np.linalg.norm(corners[:, 1] - corners[:, 3], axis=1)) / STEP * 1.6).astype(int) + 2
        for n in np.unique(steps):
            a, b, c, d = corners[steps == n].transpose(1, 0, 2)
            for i in np.linspace(0, 1, n):
                for j in np.linspace(0, 1, n):
                    wall[tuple((((a * (1 - i) + b * i) * (1 - j) + (d * (1 - i) + c * i) * j - self.low) / STEP).astype(int).T)] = True
        outside = ndimage.label(~ndimage.binary_dilation(wall))[0]
        inside = ndimage.binary_erosion(outside != outside[0, 0, 0])
        self.field = (ndimage.distance_transform_edt(~inside) - ndimage.distance_transform_edt(inside)).astype(np.float32) * STEP

    def melted(self, melt):
        if melt not in self._melted:
            self._melted[melt] = ndimage.gaussian_filter(self.field, melt / STEP)
        return self._melted[melt]

    def distance(self, p, melt):
        """mm from the skin, whose hollows are filled the more the larger `melt` is"""
        return ndimage.map_coordinates(self.melted(melt), np.moveaxis((np.asarray(p) - self.low) / STEP - 0.5, -1, 0), order=1, mode='nearest')

    def down(self, p):
        """mm down either arm from the shoulder, without a jump in the elbow"""
        p = half(p)
        d = (p - self.E) @ unit(self.upper + self.fore)
        straight = np.where(d > 0, self.long[0] + (p - self.E) @ self.fore, (p - self.S) @ self.upper)
        k = ease(110, 20, np.abs(d))
        return straight * (1 - k) + (self.long[0] + d) * k

    def arm(self, p):
        """The middle of the right arm beside a point, and its way there"""
        d = (self.down(p) - self.long[0])[..., None]
        k = ease(-70, 70, d)
        way = self.upper * (1 - k) + self.fore * k
        return self.E + way * d, unit(way)

    def along(self, p):
        return self.arm(p)[1]

    def round(self, p):
        """The angle around the right arm: 0 outside, half a turn on the seam that looks to the body"""
        from_, axis = self.arm(p)
        out = np.array([0.93, 0.30, 0.20])
        a = unit(out - axis * (axis @ out)[..., None])
        q = p - from_
        return np.arctan2((q * np.cross(axis, a)).sum(-1), (q * a).sum(-1))

    def collar(self, p):
        return p[..., 1] - 0.55 * (p[..., 2] - self.neck[2])

    # --- Bones, with the names of the fighter
    def _weights(self, data):
        self.bones = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', *(s + b for s in ('Right', 'Left') for b in ('Shoulder', 'Arm', 'ForeArm', 'ForeArmRoll'))]
        def of(name):
            kind, side = name.split('.')[0], {'R': 'Right', 'L': 'Left'}.get(name[-1]) if name[-2:-1] == '.' else ''
            whole = kind.rstrip('0123456789').split('-')[0].rstrip('0123456789')
            if name in ('root', 'spine05') or whole in ('pelvis', 'upperleg', 'lowerleg', 'foot', 'toe'):
                return {'Hips': 1}
            if whole == 'spine':
                return {{'spine04': 'Spine', 'spine03': 'Spine1'}.get(kind, 'Spine2'): 1}
            if whole == 'breast':
                return {'Spine2': 1}
            if whole == 'shoulder':
                return {side + 'Shoulder': 0.6, side + 'Arm': 0.4}
            if kind == 'lowerarm02':
                return {side + 'ForeArmRoll': 1}
            part = {'clavicle': 'Shoulder', 'upperarm': 'Arm', 'lowerarm': 'ForeArm', 'wrist': 'ForeArmRoll', 'metacarpal': 'ForeArmRoll', 'finger': 'ForeArmRoll'}.get(whole)
            return {side + part: 1} if part else {'Neck': 1}
        w = np.zeros((BODY, len(self.bones)))
        for name, list_ in json.load(open(os.path.join(data, 'rigs', 'default_weights.mhw')))['weights'].items():
            for i, x in list_:
                if i < BODY:
                    for b, share in of(name).items():
                        w[i, self.bones.index(b)] += x * share
        self.weight, self.tree = w / w.sum(1, keepdims=True), cKDTree(self.points)
        arm = self.weight[:, [self.bones.index('Right' + b) for b in ('Arm', 'ForeArm', 'ForeArmRoll')]].sum(1)
        parts = self.points[(arm > 0.3) & (arm < 0.7)]
        self.pit = parts[np.argmin(parts[:, 1])]                                # under the arm

    def weights(self, p, sleeve):
        """Which bones move these points: those of the nearest skin. sleeve = 0 to 1, how much a point belongs to a sleeve"""
        d, i = self.tree.query(p, k=14)
        share = 1 / (d + 6) ** 2
        w = (self.weight[i] * share[..., None]).sum(1) / share.sum(1)[:, None]
        hips = ease(self.belt + 45, self.belt - 5, p[:, 1])[:, None] * (1 - sleeve[:, None])
        w = w * (1 - hips) + np.eye(len(self.bones))[0] * hips
        return w
