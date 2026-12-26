"""Makes the boots of the fighter, models/boots-cut-<cut>.gltf.json, and boots-<skin>-colour.webp, a picture of colours for every skin. Normals and occlusion + roughness + metal are pictures of the cut, shared by all its skins.
python tools/blender/boots.py [skins] [texture size]     no skin = all of them, about a minute for every cut; `768` a quick draft. `colours` = only the pictures of colours for models that are there, for a new skin of an old cut. Needs bpy, numpy, scipy, scikit-image and pillow, nothing else
Every model is one mesh `boots`, the right boot and its mirror with the same places in the pictures, on the bones Leg, Foot and ToeBase of fighter.gltf.json. figure.wear('boots', model) of the engine puts it on.
Shapes and patterns are in boot_skins.py, boot_goofy.py and boot_serious.py: a cut (a distance field, the height of its seams and leather in mm, what is what) and a paint. As in masks.py every point of a picture is found on the fine shape and asked for its height and colour, nothing is rendered.
Millimetres, right, up, back, as in fighter.py. The trousers end 186 mm over the skin of the foot and lie around the shaft in an ellipse of 51 x 60 mm, so from 180 mm up every boot stays in one of 47 x 56 mm and is at least 222 mm high.
"""
import base64
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from skimage.measure import marching_cubes

from boot_serious import SKINS
from boot_skins import FINE, SPOTS, ease, unit
from save import MODELS

SIZE = next((int(a) for a in sys.argv[1:] if a.isdigit()), 1536)
COLOURS = 'colours' in sys.argv
WANTED = [a for a in sys.argv[1:] if a in SKINS] or list(SKINS)
TRIANGLES = 4200                             # of one boot in the game
ANKLE, BALL = np.array([198.3, 73.1, -19.1]), np.array([204.3, 26, -155.2])        # joints as in fighter.py
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)


def simple(box, d):
    """The mesh for the game: points, triangles, and the places of their corners in the pictures."""
    points, faces, _, _ = marching_cubes(np.pad(d, 1, constant_values=50).astype(np.float32), 0.0, spacing=(FINE,) * 3)
    points = points + box.low - FINE
    _, piece = connected_components(coo_matrix((np.ones(len(faces) * 2), (faces[:, [0, 1]].ravel(), faces[:, [1, 2]].ravel())), shape=(len(points),) * 2), directed=False)
    faces = faces[piece[faces[:, 0]] == np.bincount(piece).argmax()]                # crumbs that belong to nothing
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = bpy.data.meshes.new('boots')
    mesh.from_pydata(points.tolist(), [], faces.tolist())
    o = bpy.data.objects.new('boots', mesh)
    bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('m', 'DECIMATE')
    m.ratio, m.use_collapse_triangulate = TRIANGLES / len(faces), True
    o.data = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear()
    o.data.validate()
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    o.data.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.0, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=5 / 2048, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')
    p, f, uv = np.empty(len(o.data.vertices) * 3), np.empty(len(o.data.loops), int), np.empty(len(o.data.loops) * 2)
    o.data.vertices.foreach_get('co', p); o.data.loops.foreach_get('vertex_index', f); o.data.uv_layers[0].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    return p.reshape(-1, 3), f.reshape(-1, 3), np.stack([uv[:, 0], 1 - uv[:, 1]], 1).reshape(-1, 3, 2)


def kept(name):
    """The same from the model there is, its right boot."""
    with open(os.path.join(MODELS, f'boots-{name}.gltf.json')) as f:
        gltf = json.load(f)
    data = base64.b64decode(gltf['buffers'][0]['uri'].split(',')[1])
    read = lambda i, kind, wide: np.frombuffer(data, kind, gltf['accessors'][i]['count'] * wide, gltf['bufferViews'][i]['byteOffset']).reshape(-1, wide)
    points, uv, faces = read(0, np.float32, 3), read(2, np.float32, 2), read(5, np.uint16, 1).reshape(-1, 3).astype(int)
    faces = faces[:len(faces) // 2]
    return points[:len(points) // 2] * 1000.0, faces, uv[faces].astype(float)


def drawn(uv, size):
    """For every point of the pictures that belongs to a triangle: its row and column, the triangle and the share of its corners."""
    owner, shares = np.full((size, size), -1), np.zeros((size, size, 3), np.float32)
    for i, t in enumerate(uv * size - 0.5):
        (x0, y0), (x1, y1) = np.floor(t.min(0) - 0.6).astype(int), np.ceil(t.max(0) + 0.6).astype(int) + 1
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, size), min(y1, size)
        y, x = np.mgrid[y0:y1, x0:x1]
        (ax, ay), (bx, by), (cx, cy) = t
        whole = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(whole) < 1e-6:
            continue
        b = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / whole
        c = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / whole
        s = np.stack([1 - b - c, b, c], -1)
        on = (s.min(-1) > -0.02) | ((s.min(-1) > -0.12) & (owner[y0:y1, x0:x1] < 0))
        owner[y0:y1, x0:x1][on] = i
        shares[y0:y1, x0:x1][on] = s[on]
    rows, columns = np.nonzero(owner >= 0)
    return rows, columns, owner[rows, columns], shares[rows, columns].astype(float)


class Shape:
    """A cut as a mesh with everything its paints need, made once for all skins of that cut."""
    def __init__(self, cut):
        box = self.box = cut.box
        d = cut.shape()
        say(cut.name, 'field')
        self.cut = cut
        whole = box.smooth(d)
        self.points, self.faces, self.uv = kept('cut-' + cut.name) if COLOURS else simple(box, d)
        self.normals = box.slope(whole, self.points, 2.0)
        say(len(self.faces), 'triangles')
        rows, columns, owner, shares = drawn(self.uv, SIZE)
        self.place = rows, columns
        corner = self.faces[owner]
        p, flat = (self.points[corner] * shares[..., None]).sum(1), unit((self.normals[corner] * shares[..., None]).sum(1))
        for _ in range(3):                   # onto the fine shape
            p = p - box.slope(whole, p, 1.0) * np.clip(box.sample(whole, p), -2, 2)[:, None]
        n = box.slope(whole, p, 0.9)
        # Axes of the pictures on the surface, as three.js finds them from a model without tangents
        t, q = self.uv[owner], self.points[corner]
        e1, e2, u1, u2 = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0], t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]
        area = (u1[:, 0] * u2[:, 1] - u2[:, 0] * u1[:, 1])[:, None] + 1e-12
        right, down = (e1 * u2[:, 1:] - e2 * u1[:, 1:]) / area, (e2 * u1[:, :1] - e1 * u2[:, :1]) / area
        right = unit(right - flat * (right * flat).sum(1)[:, None])
        up = np.cross(flat, right) * -np.sign((np.cross(flat, right) * down).sum(1))[:, None]
        self.axes = right, up, flat
        self.p, self.n = p, n
        self.at = cut.where(p, n)
        # The nearer to other things, the darker: laces on the tongue, the welt under the leather
        full = (d < 0).astype(np.float32)
        near, far = (ndimage.gaussian_filter(full, k / FINE) for k in (2.5, 7))
        self.shade = np.clip(1 - 1.1 * (box.sample(near, p + n * 1.2) - 0.36), 0.35, 1) * np.clip(1 - 1.0 * (box.sample(far, p + n * 2) - 0.42), 0.45, 1)
        say('asked', len(p), 'points')

    def press(self, what, name, values, quality, size=SIZE):
        """A picture of these values, one for every point of the pictures, whose colours go on over the edges."""
        if not hasattr(self, 'near'):
            empty = np.ones((SIZE, SIZE), bool); empty[self.place] = False
            self.near = tuple(ndimage.distance_transform_edt(empty, return_distances=False, return_indices=True))
        sheet = np.zeros((SIZE, SIZE, 3), np.uint8)
        sheet[self.place] = np.round(np.clip(values, 0, 1) * 255).astype(np.uint8)
        file = f'boots-{name}-{what}.webp'
        image = Image.fromarray(sheet[self.near])
        if size != SIZE:
            image = image.resize((size, size), Image.BOX)
        image.save(os.path.join(MODELS, file), 'WEBP', quality=quality, method=5)
        say(file, os.path.getsize(os.path.join(MODELS, file)) // 1024, 'kB')
        return file

    def weave(self):
        """Normals and occlusion + roughness + metal, and for cuts in the colour of the player the places that have another one."""
        e = 0.15                             # mm
        first = unit(np.cross(self.n, np.where(np.abs(self.n[:, 1:2]) < 0.8, [[0, 1.0, 0]], [[1.0, 0, 0]])))
        second = np.cross(self.n, first)
        h = self.h
        n = unit(self.n - sum(way * np.clip((self.cut.height(self.cut.where(self.p + way * e, self.n)) - h) / e, -2.2, 2.2)[:, None] for way in (first, second)))
        right, up, flat = self.axes
        local = unit(np.stack([(n * right).sum(1), (n * up).sum(1), np.maximum((n * flat).sum(1), 0.15)], 1))
        deep = self.shade * self.cut.deep(self.at, h)
        rough, metal = self.cut.matter(self.at, h)
        name = 'cut-' + self.cut.name
        self.pictures = {'normal': self.press('normal', name, local * 0.5 + 0.5, 78), 'packed': self.press('packed', name, np.stack([deep, rough, metal], 1), 78)}
        write(name, self, self.pictures)     # skins of the cut share it, each has only its colours
        if any(s.cut is self.cut and s.dyed for s in SKINS.values()):
            self.press(SPOTS, name, self.cut.spots(self.at), 80, SIZE // 2)
        say('woven')

    def bake(self, name, skin):
        colour = np.clip(skin.paint(self.at, self.h), 0, 1)
        colour = np.where(colour < 0.0031308, colour * 12.92, 1.055 * colour ** (1 / 2.4) - 0.055)
        self.press('colour', name, colour, 84)


def write(name, shape_, pictures):
    """The same kind of file as save.py makes, without the exporter: one skinned mesh of both boots and their six bones."""
    corners = np.concatenate([shape_.faces.reshape(-1, 1), np.round(shape_.uv.reshape(-1, 2) * 1e6)], 1)
    _, first, index = np.unique(corners, axis=0, return_index=True, return_inverse=True)
    who, uv = shape_.faces.reshape(-1)[first], shape_.uv.reshape(-1, 2)[first]
    p, n, index = shape_.points[who], shape_.normals[who], index.reshape(-1, 3)
    up = ease(ANKLE[1] + 5, ANKLE[1] + 75, p[:, 1]) * (ease(*shape_.cut.LEG, p[:, 2]) if shape_.cut.LEG else 1)
    toes = ease(BALL[2] + 16, BALL[2] - 16, p[:, 2]) * (1 - up)
    w = np.stack([up, (1 - up) * (1 - toes), toes, np.zeros(len(p))], 1)
    joints = np.tile(np.array([0, 1, 2, 0]), (len(p), 1))
    # The left one is the right one in a mirror
    count, mirror = len(p), np.array([-1.0, 1, 1])
    p, n, uv, w = np.concatenate([p, p * mirror]), np.concatenate([n, n * mirror]), np.concatenate([uv, uv]), np.concatenate([w, w])
    joints, index = np.concatenate([joints, np.where(w[count:] > 0, joints + 3, 3)]), np.concatenate([index, index[:, ::-1] + count]).reshape(-1)
    places = np.stack([ANKLE + [0, 200, 0], ANKLE, BALL]) / 1000
    places = np.concatenate([places, places * mirror])
    back = np.tile(np.eye(4), (6, 1, 1)); back[:, 3, :3] = -places                    # matrices are written by columns
    data, views, accessors = b'', [], []
    for values, kind, type_, target in ((p / 1000, np.float32, 'VEC3', 34962), (n, np.float32, 'VEC3', 34962), (uv, np.float32, 'VEC2', 34962), (joints, np.uint8, 'VEC4', 34962), (w, np.float32, 'VEC4', 34962), (index, np.uint16, 'SCALAR', 34963), (back.reshape(6, 16), np.float32, 'MAT4', None)):
        values = np.asarray(values, kind)
        views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': values.nbytes, **({'target': target} if target else {})})
        accessors.append({'bufferView': len(views) - 1, 'componentType': {np.float32: 5126, np.uint8: 5121, np.uint16: 5123}[kind], 'count': len(values), 'type': type_, **({'min': values.min(0).tolist(), 'max': values.max(0).tolist()} if len(views) == 1 else {})})
        data += values.tobytes() + b'\0' * (-values.nbytes % 4)
    order = list(pictures)
    bone = lambda name, at, *children: {'name': name, 'translation': at.tolist(), **({'children': list(children)} if children else {})}
    legs = [b for side, k in (('Right', 0), ('Left', 3)) for b in (bone(side + 'Leg', places[k], k + 1), bone(side + 'Foot', places[k + 1] - places[k], k + 2), bone(side + 'ToeBase', places[k + 2] - places[k + 1]))]
    gltf = {
        'asset': {'version': '2.0', 'generator': 'tools/blender/boots.py'}, 'scene': 0, 'scenes': [{'nodes': [7]}], 'extensionsUsed': ['EXT_texture_webp'],
        'nodes': [*legs, {'name': 'boots', 'mesh': 0, 'skin': 0}, {'name': 'boots-' + name, 'children': [0, 3, 6]}],
        'skins': [{'joints': list(range(6)), 'inverseBindMatrices': 6}],
        'meshes': [{'name': 'boots', 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'JOINTS_0': 3, 'WEIGHTS_0': 4}, 'indices': 5, 'material': 0}]}],
        'materials': [{'name': 'boots', 'normalTexture': {'index': order.index('normal')}, 'occlusionTexture': {'index': order.index('packed')},
                       'pbrMetallicRoughness': {'metallicRoughnessTexture': {'index': order.index('packed')}}}],
        'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(len(order))], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
        'images': [{'mimeType': 'image/webp', 'name': what, 'uri': pictures[what]} for what in order],
        'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(data), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(data).decode()}],
    }
    with open(os.path.join(MODELS, f'boots-{name}.gltf.json'), 'w') as f:
        json.dump(gltf, f, separators=(',', ':'))


for cut in dict.fromkeys(SKINS[k].cut for k in WANTED):
    made = Shape(cut)
    made.h = made.cut.height(made.at)
    if not COLOURS:
        made.weave()
    for k in WANTED:
        if SKINS[k].cut is cut:
            made.bake(k, SKINS[k])
say('saved')
