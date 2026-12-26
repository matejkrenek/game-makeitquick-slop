"""Makes the hats of the fighter, models/hat-cut-<cut>.gltf.json, and hat-<skin>-colour.webp, a picture of colours for every skin. Normals and occlusion + roughness + metal are pictures of the cut, shared by all its skins.
python tools/blender/hats.py <folder data of makehuman-data 1.1.1 from Ubuntu> <targets.npz of the package makehuman 1.3.2 from PyPI> [skins] [texture size]     no skin = all of them, about half a minute each; `768` a quick draft
`paint` among them = only the pictures of colours, on the models that are already there. So a new skin of an old cut leaves the cut and its other skins alone: another version of Blender lays the pictures out differently
Every model is one mesh `cap` on the bone Head of fighter.gltf.json, figure.wear('cap', model) of the engine puts it on instead of the one of the fighter. They are worn over every ski mask of masks.py, at the end it says when one would look out.
Shapes and patterns are in hat_skins.py and hat_show.py, the way from them to a mesh and pictures is the one of masks.py. A hat has no inside: its lower edge is folded in and the rest is hidden by the mask.
"""
import base64
import glob
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import ndimage

import masks
from hat_show import SKINS
from hat_skins import Place
from masks import EYES, MODELS, Box, Shape, body, say

PAINT = 'paint' in sys.argv[3:]
skull = body[body[:, 1] > EYES[1] + 45]
FRONT, BACK = skull[:, 2].min() - 11, skull[:, 2].max() + 10
SIZES = dict(middle=(FRONT + BACK) / 2, long=(BACK - FRONT) / 2, wide=np.abs(skull[:, 0]).max() + 10, tall=body[:, 1].max() + 17 - EYES[1])


class Round:
    """Where a point of the crown is: the angle around from the front to the right, mm along the cloth down from the top and mm from the axis. Seen from a point in the head, so also a flat top has its threads"""
    TURNS, FALLS = 240, 140

    def __init__(self, box, crown, middle):
        self.middle = middle
        turn, fall, far = np.meshgrid(np.arange(self.TURNS) / self.TURNS * 2 * np.pi - np.pi, np.linspace(0, 0.8 * np.pi, self.FALLS), np.arange(20, 190, 1.0), indexing='ij')
        way = np.stack([np.sin(fall) * np.sin(turn), np.cos(fall), -np.sin(fall) * np.cos(turn)], -1)
        inside = box.sample(crown, (middle + way * far[..., None]).reshape(-1, 3)).reshape(turn.shape) < 0
        r = 20.0 + inside.shape[2] - np.argmax(inside[:, :, ::-1], 2)
        r = ndimage.gaussian_filter(r, (3, 2), mode=('wrap', 'nearest'))
        step = 0.8 * np.pi / (self.FALLS - 1)
        way = np.cumsum(np.hypot(r, np.gradient(r, step, axis=1)), 1) * step
        self.way, self.r = (np.concatenate([ndimage.gaussian_filter(k, (4, 1), mode=('wrap', 'nearest')), k[:1]]) for k in (way - way[:, :1], r))

    def of(self, p):
        q = p - self.middle
        out = np.hypot(q[:, 0], q[:, 2])
        turn, fall = np.arctan2(q[:, 0], -q[:, 2]), np.arctan2(out, q[:, 1])
        place = [(turn + np.pi) / (2 * np.pi) * self.TURNS, fall / (0.8 * np.pi) * (self.FALLS - 1)]
        return turn, ndimage.map_coordinates(self.way, place, order=1, mode='nearest'), out


class Hat(Shape):
    KIND, MESH = 'hat', 'cap'

    def form(self, cut):
        low, high = cut.room
        self.box = box = Box((low[0], EYES[1] + low[1], SIZES['middle'] + low[2]), (high[0], EYES[1] + high[1], SIZES['middle'] + high[2]))
        q = Place(np.stack([box.x, box.y, box.z], -1), EYES, SIZES, box.skin)
        self.round = Round(box, cut.crown(q), np.array([0, EYES[1] + 42, SIZES['middle']]))
        d = np.minimum.reduce(list(cut.parts(q).values()))
        inner = box.skin(5) + 3.0
        d = np.maximum(d, -inner)
        if PAINT:
            return box, d, mesh_of(cut.name)
        return box, d, masks.simple(box, d, cut.count, lambda p: box.sample(inner, p) > 2.0)

    def where(self, p, n):
        at = Place(p, EYES, SIZES, lambda melt: self.box.sample(self.box.skin(melt), p))
        at.n, (at.turn, at.way, at.wide) = n, self.round.of(p)
        at.across = at.turn * 85
        parts = self.cut.parts(at)
        near = np.argmin(np.stack(list(parts.values())), 0)
        at.of = {name: near == i for i, name in enumerate(parts)}
        at.field = parts
        return at

    def metal(self):
        return self.cut.metal(self.at)

    def bones(self, p):
        return np.tile([0, 0, 1.0], (len(p), 1))

    def check(self):
        """Every ski mask has to stay under the hat"""
        for file in sorted(glob.glob(os.path.join(MODELS, 'mask-*.gltf.json'))):
            p = places(file)
            q = Place(p, EYES, SIZES, None)
            p = p[(q.up > 8) & self.cut.covers(q)]
            # From the mesh of the mask outwards there has to be some of the hat
            out = p + self.box.slope(self.box.skin(5), p) * 1.0
            bad = self.box.sample(self.solid, out) > 0
            if bad.any():
                say(f'  {os.path.basename(file)[:-10]} looks out at {bad.sum()} points, by up to {self.box.sample(self.solid, out)[bad].max():.1f} mm, at', np.round(p[bad].mean(0) - EYES))


def read(file, *names):
    """Numbers of the only mesh of a model, `indices` or attributes by their names"""
    gltf = json.load(open(file))
    mesh, data = gltf['meshes'][0]['primitives'][0], base64.b64decode(gltf['buffers'][0]['uri'].split(',')[1])
    for name in names:
        a = gltf['accessors'][mesh['indices'] if name == 'indices' else mesh['attributes'][name]]
        wide = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        yield np.frombuffer(data, {5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']], a['count'] * wide, gltf['bufferViews'][a['bufferView']]['byteOffset'] + a.get('byteOffset', 0)).reshape(-1, wide)


def places(file):
    return next(read(file, 'POSITION')) * 1000.0


def mesh_of(cut):
    """The model of a cut as simple() of masks.py gives it"""
    p, uv, index = read(os.path.join(MODELS, f'hat-cut-{cut}.gltf.json'), 'POSITION', 'TEXCOORD_0', 'indices')
    index = index.reshape(-1).astype(int)
    return p * 1000.0, index.reshape(-1, 3), uv[index].reshape(-1, 3, 2).astype(float)


if __name__ == '__main__':
    wanted = [a for a in sys.argv[3:] if a in SKINS] or list(SKINS)
    for cut in dict.fromkeys(SKINS[k].cut for k in wanted):
        made = Hat(cut)
        made.solid = np.minimum.reduce(list(cut.parts(Place(np.stack([made.box.x, made.box.y, made.box.z], -1), EYES, SIZES, made.box.skin)).values()))
        if PAINT:
            made.h = cut.height(made.at)
        else:
            made.check()
            made.weave()
        for k in wanted:
            if SKINS[k].cut is cut:
                made.bake(k, SKINS[k])
    say('saved')
