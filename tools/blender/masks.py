"""Makes the ski masks of the fighter, models/mask-cut-<cut>.gltf.json, and mask-<skin>-colour.webp, a picture of colours for every skin. Normals and occlusion + roughness are pictures of the cut, shared by all its skins.
python tools/blender/masks.py <folder data of makehuman-data 1.1.1 from Ubuntu> <targets.npz of the package makehuman 1.3.2 from PyPI> [skins] [texture size]     no skin = all of them, about half a minute each; `1024` a quick draft
`paint` among them = only the pictures of colours, on the models that are already there, so a new skin of an old cut leaves the cut and its other skins alone
Every model is one mesh `mask` on the bones Spine2, Neck and Head of fighter.gltf.json, figure.wear('mask', model) of the engine puts it on instead of the one of the fighter.
Shapes and patterns are in mask_skins.py and mask_serious.py: a cut (a distance field and the height of its threads and seams in mm) and a paint. Here they become a mesh and pictures: every point of a picture is found on the fine shape and asked for its height and colour,
so stitches are as sharp as the picture allows and nothing has to be rendered. Millimetres, right, up, back, as in fighter.py. The hole for the eyes, the collar and the place under the cap are the same as there.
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
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

from mask_serious import SKINS
from mask_skins import Points, ease
from save import MODELS

DATA, TARGETS = sys.argv[1:3]
SIZE = next((int(a) for a in sys.argv[3:] if a.isdigit()), 1536)
PAINT = 'paint' in sys.argv[3:]
WANTED = [a for a in sys.argv[3:] if a in SKINS] or list(SKINS)
FINE, TRIANGLES = 1.5, 7000                  # mm of the field, of the game
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)
unit = lambda a: a / (np.linalg.norm(a, axis=1, keepdims=True) + 1e-9)

# --- The body of fighter.py, only from the chest up
MM, BODY = 101.0, 13380
base, targets = np.load(os.path.join(DATA, '3dobjs', 'base.npz')), np.load(TARGETS)
v = base['coord'].astype(float)
for name, share in (('caucasian-male-young', 1), ('universal-male-young-averagemuscle-averageweight', 0.5), ('universal-male-young-maxmuscle-averageweight', 0.5)):
    p = 'targets/macrodetails/' + name
    v[targets[p + '.index']] += targets[p + '.vector'].astype(float) * 1e-3 * share
v = (v - [0, v[:BODY, 1].min(), 0]) * np.array([-1.0, 1.0, -1.0]) * MM
rig = json.load(open(os.path.join(DATA, 'rigs', 'default.mhskel')))
at = lambda bone: v[rig['joints'][rig['bones'][bone]['head']]].mean(0) * [0, 1, 1]
EYES, NECK, HEAD, CHEST = (at('eye.R') + at('eye.L')) / 2, (at('neck01') + at('neck02')) / 2, at('head'), at('spine02') * 0.4 + at('spine01') * 0.6
LINE = 1511                                  # the neckline of the shirt
body, quads = v[:BODY], np.array([q for q in base['fvert'] if q.max() < BODY])
quads = quads[(body[quads][:, :, 1] > 1350).any(1)]
BONES = ['Spine2', 'Neck', 'Head']
weight = np.zeros((BODY, 3))
for name, list_ in json.load(open(os.path.join(DATA, 'rigs', 'default_weights.mhw')))['weights'].items():
    kind = name.split('.')[0]
    share = {'neck01': (0, 1, 0), 'neck02': (0, 1, 0), 'neck03': (0, 0.5, 0.5)}.get(kind) or ((1, 0, 0) if kind.startswith(('spine', 'clavicle', 'shoulder', 'breast', 'upperarm', 'lowerarm', 'wrist', 'metacarpal', 'finger', 'root', 'pelvis', 'upperleg', 'lowerleg', 'foot', 'toe')) else (0, 0, 1))
    for i, w in list_:
        if i < BODY:
            weight[i] += np.multiply(share, w)
weight /= weight.sum(1, keepdims=True)

STEP = 2.0
low, high = np.array([-170.0, 1380, -230]), np.array([170.0, 1810, 150])
shape = np.ceil((high - low) / STEP).astype(int)
wall = np.zeros(shape, bool)
corners = body[quads]
n = int(max(np.linalg.norm(corners[:, 0] - corners[:, 2], axis=1).max(), np.linalg.norm(corners[:, 1] - corners[:, 3], axis=1).max()) / STEP * 1.6) + 2
a, b, c, d = corners.transpose(1, 0, 2)
for i in np.linspace(0, 1, n):
    for j in np.linspace(0, 1, n):
        k = (((a * (1 - i) + b * i) * (1 - j) + (d * (1 - i) + c * i) * j - low) / STEP).astype(int)
        wall[tuple(k[((k >= 0) & (k < shape)).all(1)].T)] = True
outside = ndimage.label(~ndimage.binary_dilation(wall))[0]
inside = ndimage.binary_erosion(outside != outside[0, -1, 0], border_value=1)
field = (ndimage.distance_transform_edt(~inside) - ndimage.distance_transform_edt(inside)).astype(np.float32) * STEP


class Box:
    """The space around the head as a grid, and what cuts may ask of it."""
    def __init__(self, low=(-125.0, 1425, -200), high=(125, 1790, 130)):
        self.low = np.array(low, float)
        self.x, self.y, self.z = np.meshgrid(*[np.arange(a, b, FINE) for a, b in zip(self.low, high)], indexing='ij')
        self.rise, self.front = self.y - EYES[1], -(self.z - EYES[2])
        self.collar = self.y - 0.55 * (self.z - NECK[2]) - LINE       # mm over the neckline
        self.melted = {}

    def skin(self, melt):
        """mm from the skin, whose hollows are filled the more the larger `melt` is"""
        if melt not in self.melted:
            place = (np.stack([self.x, self.y, self.z]) - low[:, None, None, None]) / STEP - 0.5
            self.melted[melt] = ndimage.map_coordinates(ndimage.gaussian_filter(field, melt / STEP), place, order=1, mode='nearest')
        return self.melted[melt]

    def sample(self, d, p):
        return ndimage.map_coordinates(d, (p - self.low).T / FINE, order=1, mode='nearest')

    def slope(self, d, p, e=1.5):
        return unit(np.stack([self.sample(d, p + np.eye(3)[i] * e) - self.sample(d, p - np.eye(3)[i] * e) for i in range(3)], 1))


class Way:
    """Where a point is on the cloth: the angle around the head and the mm along it down from the eyes, as threads run."""
    ANGLES = 240

    def __init__(self, box, whole):
        self.y = np.arange(box.low[1], 1788, 2.0)
        self.turns = np.arange(self.ANGLES) / self.ANGLES * 2 * np.pi - np.pi
        far = np.arange(0, 125, 1.0)
        t, y, r = np.meshgrid(self.turns, self.y, far, indexing='ij')
        d = box.sample(whole, np.stack([r * np.sin(t), y, self.middle(y) - r * np.cos(t)], -1).reshape(-1, 3)).reshape(t.shape) < 0
        rho = np.where(d.any(2), len(far) - np.argmax(d[:, :, ::-1], 2), 0).astype(float)
        rho = np.minimum(rho, 112)
        rho = ndimage.gaussian_filter(rho, (3, 1.5), mode=('wrap', 'nearest'))
        path = np.cumsum(np.minimum(np.hypot(np.gradient(rho, 2.0, axis=1), 1), 4), 1) * 2.0
        path -= path[:, [int((EYES[1] - self.y[0]) / 2)]]
        self.path, self.wide = ndimage.gaussian_filter(-path, (4, 1), mode=('wrap', 'nearest')), rho.mean(0)
        self.path = np.concatenate([self.path, self.path[:1]])        # the way around is closed

    @staticmethod
    def middle(y):
        return np.interp(y - EYES[1], [-150, -60], [-34, -58])

    def of(self, p):
        turn = np.arctan2(p[:, 0], self.middle(p[:, 1]) - p[:, 2])
        place = [(turn + np.pi) / (2 * np.pi) * self.ANGLES, (p[:, 1] - self.y[0]) / 2.0]
        return turn, ndimage.map_coordinates(self.path, place, order=1, mode='nearest'), np.interp(p[:, 1], self.y, self.wide)


def simple(box, d, count=TRIANGLES, seen=None):
    """The mesh for the game: points, triangles, and the places of their corners in the pictures. seen(points) = which of them are ever seen, all if it is left out"""
    points, faces, _, _ = marching_cubes(np.pad(d, 1, constant_values=50).astype(np.float32), 0.0, spacing=(FINE,) * 3)
    points = points + box.low - FINE
    # Crumbs that belong to nothing
    _, piece = connected_components(coo_matrix((np.ones(len(faces) * 2), (faces[:, [0, 1]].ravel(), faces[:, [1, 2]].ravel())), shape=(len(points),) * 2), directed=False)
    faces = faces[piece[faces[:, 0]] == np.bincount(piece).argmax()]
    if seen:
        faces = faces[seen(points[faces].mean(1))]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = bpy.data.meshes.new('mask')
    mesh.from_pydata(points.tolist(), [], faces.tolist())
    o = bpy.data.objects.new('mask', mesh)
    bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('m', 'DECIMATE')
    m.ratio, m.use_collapse_triangulate = count / len(faces), True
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
    bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=6 / 2048, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')
    p, f, uv = np.empty(len(o.data.vertices) * 3), np.empty(len(o.data.loops), int), np.empty(len(o.data.loops) * 2)
    o.data.vertices.foreach_get('co', p); o.data.loops.foreach_get('vertex_index', f); o.data.uv_layers[0].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    return p.reshape(-1, 3), f.reshape(-1, 3), np.stack([uv[:, 0], 1 - uv[:, 1]], 1).reshape(-1, 3, 2)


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


def read(file, *names):
    """Numbers of the only mesh of a model, `indices` or attributes by their names"""
    gltf = json.load(open(file))
    mesh, data = gltf['meshes'][0]['primitives'][0], base64.b64decode(gltf['buffers'][0]['uri'].split(',')[1])
    for name in names:
        a = gltf['accessors'][mesh['indices'] if name == 'indices' else mesh['attributes'][name]]
        wide = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        yield np.frombuffer(data, {5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']], a['count'] * wide, gltf['bufferViews'][a['bufferView']]['byteOffset'] + a.get('byteOffset', 0)).reshape(-1, wide)


def mesh_of(kind, cut):
    """The model of a cut as simple() gives it"""
    p, uv, index = read(os.path.join(MODELS, f'{kind}-cut-{cut}.gltf.json'), 'POSITION', 'TEXCOORD_0', 'indices')
    index = index.reshape(-1).astype(int)
    return p * 1000.0, index.reshape(-1, 3), uv[index].reshape(-1, 3, 2).astype(float)


class Shape:
    """A cut as a mesh with everything its paints need, made once for all skins of that cut. Hats are made with it too, see hats.py"""
    KIND = MESH = 'mask'                     # the names of the files and of the mesh

    def form(self, cut):
        """The space, the field, and the mesh for the game"""
        box = Box()
        whole, d = cut.shape(box)
        self.way = Way(box, whole)
        return box, d, mesh_of('mask', cut.name) if PAINT else simple(box, d, getattr(cut, 'count', TRIANGLES))

    def __init__(self, cut):
        self.cut = cut
        box, d, (self.points, self.faces, self.uv) = self.form(cut)
        self.normals = box.slope(d, self.points, 2.5)
        say(cut.name, len(self.faces), 'triangles')
        rows, columns, owner, shares = drawn(self.uv, SIZE)
        self.place = rows, columns
        corner = self.faces[owner]
        p, flat = (self.points[corner] * shares[..., None]).sum(1), unit((self.normals[corner] * shares[..., None]).sum(1))
        for _ in range(3):                   # onto the fine shape
            p = p - box.slope(d, p, 1.0) * np.clip(box.sample(d, p), -2, 2)[:, None]
        n = box.slope(d, p, 1.2)
        # Axes of the pictures on the surface, as three.js finds them from a model without tangents
        t, q = self.uv[owner], self.points[corner]
        e1, e2, u1, u2 = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0], t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]
        whole_ = (u1[:, 0] * u2[:, 1] - u2[:, 0] * u1[:, 1])[:, None] + 1e-12
        right, down = (e1 * u2[:, 1:] - e2 * u1[:, 1:]) / whole_, (e2 * u1[:, :1] - e1 * u2[:, :1]) / whole_
        right = unit(right - flat * (right * flat).sum(1)[:, None])
        up = np.cross(flat, right) * -np.sign((np.cross(flat, right) * down).sum(1))[:, None]
        self.axes = right, up, flat
        self.p, self.n = p, n
        self.at = self.where(p, n)
        # The nearer to other cloth, the darker
        full = ndimage.gaussian_filter((d < 0).astype(np.float32), 5 / FINE)
        self.shade = np.clip(1 - 1.5 * (box.sample(full, p + n * 1.5) - 0.40), 0.35, 1)
        say('asked', len(p), 'points')

    def where(self, p, n):
        return Points(p, n, *self.way.of(p), EYES, NECK)

    def press(self, what, name, values, quality):
        """A picture of these values, one for every point of the pictures, whose colours go on over the edges."""
        size = SIZE
        if not hasattr(self, 'near'):
            empty = np.ones((size, size), bool); empty[self.place] = False
            self.near = tuple(ndimage.distance_transform_edt(empty, return_distances=False, return_indices=True))
        sheet = np.zeros((size, size, 3), np.uint8)
        sheet[self.place] = np.round(np.clip(values, 0, 1) * 255).astype(np.uint8)
        file = f'{self.KIND}-{name}-{what}.webp'
        Image.fromarray(sheet[self.near]).save(os.path.join(MODELS, file), 'WEBP', quality=quality, method=5)
        say(file, os.path.getsize(os.path.join(MODELS, file)) // 1024, 'kB')
        return file

    def weave(self):
        """Normals and occlusion + roughness."""
        e = 0.15                             # mm
        first = unit(np.cross(self.n, np.where(np.abs(self.n[:, 1:2]) < 0.8, [[0, 1.0, 0]], [[1.0, 0, 0]])))
        second = np.cross(self.n, first)
        h = self.h = self.cut.height(self.at)
        n = unit(self.n - sum(way * ((self.cut.height(self.where(self.p + way * e, self.n)) - h) / e)[:, None] for way in (first, second)))
        right, up, flat = self.axes
        local = unit(np.stack([(n * right).sum(1), (n * up).sum(1), np.maximum((n * flat).sum(1), 0.15)], 1))
        deep = self.shade * (0.62 + 0.38 * ease(-0.5, 0.45, h))
        name = 'cut-' + self.cut.name
        self.pictures = {'normal': self.press('normal', name, local * 0.5 + 0.5, 76), 'packed': self.press('packed', name, np.stack([deep, np.broadcast_to(self.cut.rough(self.at), h.shape), self.metal()], 1), 78)}
        write(name, self, self.pictures)     # skins of the cut share it, each has only its colours

    def metal(self):
        return self.cut.metal(self.at) if hasattr(self.cut, 'metal') else np.zeros(len(self.h))

    def bones(self, p):
        """How much points go with Spine2, Neck and Head"""
        near, i = cKDTree(body).query(p, k=14)
        share = 1 / (near + 6) ** 2
        w = (weight[i] * share[..., None]).sum(1) / share.sum(1)[:, None]
        up = ease(HEAD[1] - 55, HEAD[1] + 20, p[:, 1])[:, None]
        return w * (1 - up) + np.array([0, 0, 1.0]) * up

    def bake(self, name, skin):
        colour = np.clip(skin.paint(self.at, self.h), 0, 1)
        colour = np.where(colour < 0.0031308, colour * 12.92, 1.055 * colour ** (1 / 2.4) - 0.055)
        self.press('colour', name, colour, 86)


def write(name, shape_, pictures):
    """The same kind of file as save.py makes, without the exporter: one skinned mesh and its three bones."""
    corners = np.concatenate([shape_.faces.reshape(-1, 1), np.round(shape_.uv.reshape(-1, 2) * 1e6)], 1)
    _, first, index = np.unique(corners, axis=0, return_index=True, return_inverse=True)
    who, uv = shape_.faces.reshape(-1)[first], shape_.uv.reshape(-1, 2)[first]
    p, n = shape_.points[who], shape_.normals[who]
    w, files, mesh = shape_.bones(p), shape_.KIND, shape_.MESH
    joints = np.tile(np.array([0, 1, 2, 0], np.uint8), (len(p), 1))
    places = np.stack([CHEST, NECK, HEAD]) / 1000
    back = np.tile(np.eye(4), (3, 1, 1)); back[:, 3, :3] = -places                    # matrices are written by columns
    index = index.reshape(-1)
    data, views, accessors = b'', [], []
    for values, kind, type_, target in ((p / 1000, np.float32, 'VEC3', 34962), (n, np.float32, 'VEC3', 34962), (uv, np.float32, 'VEC2', 34962), (joints, np.uint8, 'VEC4', 34962), (np.c_[w, np.zeros(len(w))], np.float32, 'VEC4', 34962), (index, np.uint16, 'SCALAR', 34963), (back.reshape(3, 16), np.float32, 'MAT4', None)):
        values = np.asarray(values, kind)
        views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': values.nbytes, **({'target': target} if target else {})})
        accessors.append({'bufferView': len(views) - 1, 'componentType': {np.float32: 5126, np.uint8: 5121, np.uint16: 5123}[kind], 'count': len(values), 'type': type_, **({'min': values.min(0).tolist(), 'max': values.max(0).tolist()} if len(views) == 1 else {})})
        data += values.tobytes() + b'\0' * (-values.nbytes % 4)
    order = list(pictures)
    gltf = {
        'asset': {'version': '2.0', 'generator': f'tools/blender/{files}s.py'}, 'scene': 0, 'scenes': [{'nodes': [4]}], 'extensionsUsed': ['EXT_texture_webp'],
        'nodes': [{'name': 'Spine2', 'children': [1], 'translation': places[0].tolist()}, {'name': 'Neck', 'children': [2], 'translation': (places[1] - places[0]).tolist()}, {'name': 'Head', 'translation': (places[2] - places[1]).tolist()},
                  {'name': mesh, 'mesh': 0, 'skin': 0}, {'name': f'{files}-{name}', 'children': [0, 3]}],
        'skins': [{'joints': [0, 1, 2], 'inverseBindMatrices': 6, 'skeleton': 0}],
        'meshes': [{'name': mesh, 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'JOINTS_0': 3, 'WEIGHTS_0': 4}, 'indices': 5, 'material': 0}]}],
        'materials': [{'name': mesh, 'doubleSided': True, 'normalTexture': {'index': order.index('normal')}, 'occlusionTexture': {'index': order.index('packed')},
                       'pbrMetallicRoughness': {'metallicRoughnessTexture': {'index': order.index('packed')}, 'metallicFactor': int(shape_.metal().any())}}],
        'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(len(order))], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
        'images': [{'mimeType': 'image/webp', 'name': what, 'uri': pictures[what]} for what in order],
        'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(data), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(data).decode()}],
    }
    with open(os.path.join(MODELS, f'{files}-{name}.gltf.json'), 'w') as f:
        json.dump(gltf, f, separators=(',', ':'))


if __name__ == '__main__':
    for cut in dict.fromkeys(SKINS[k].cut for k in WANTED):
        made = Shape(cut)
        if PAINT:
            made.h = cut.height(made.at)
        else:
            made.weave()
        for k in WANTED:
            if SKINS[k].cut is cut:
                made.bake(k, SKINS[k])
    say('saved')
