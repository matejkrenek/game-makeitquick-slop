"""Makes the skeleton under zombies and fighters, models/dummy.gltf.json (its textures are not kept in the game, nobody sees it): 15 stiff parts on joints, moved by 3d/puppet.js of the engine.
python tools/blender/dummy.py <folder data of makehuman-data 1.1.1 from Ubuntu> <targets.npz of the package makehuman 1.3.2 from PyPI> [texture size]     `512` a quick draft
The shape under it is the base mesh of MakeHuman (CC0, see hand_base.py), melted so that only a mannequin is left, then cut in the joints.

Every part has its zero in the joint it hangs on, its bone goes down -Y and its front looks to -Z, so the figure stands straight with its arms down. Millimetres here, metres in the file.
Nodes are nested as the parts hang: pelvis > chest > head, arm_R > fore_R > hand_R; pelvis > thigh_R > shin_R > foot_R, the same with _L.
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Matrix
from scipy import ndimage
from skimage.measure import marching_cubes

import surface
from save import save
from sdf import blend, ease
from surface import bake, final, make, unwrap

DATA, TARGETS = sys.argv[1:3]
SIZE = int(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3].isdigit() else 2048
LOOK = 'look' in sys.argv                    # saves a picture of the figure to /tmp/dummy.png instead of the model
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)
unit = lambda v: v / np.linalg.norm(v)
MM = 101.0                                   # base units are decimetres, this makes it 1.77 m tall
STEP = 3.0                                   # of the field of the whole body
FINE = 2.5 if SIZE > 600 else 4.0            # of the fields of parts

# --- The body as a distance field, in the axes of the game
base = np.load(os.path.join(DATA, '3dobjs', 'base.npz'))
v = base['coord'].astype(float)
targets = np.load(TARGETS)
for name in ('caucasian-male-young', 'universal-male-young-averagemuscle-averageweight'):
    p = 'targets/macrodetails/' + name
    v[targets[p + '.index']] += targets[p + '.vector'].astype(float) * 1e-3
rig = json.load(open(os.path.join(DATA, 'rigs', 'default.mhskel')))
TURN = np.array([-1.0, 1.0, -1.0]) * MM      # MakeHuman looks to +Z
ground = v[:13380, 1].min()
v = (v - [0, ground, 0]) * TURN
at = lambda bone, end='head': v[rig['joints'][rig['bones'][bone][end]]].mean(0)
faces = np.array([q for q in base['fvert'] if q.max() < 13380])
low = v[:13380].min(0) - 30
shape = np.ceil((v[:13380].max(0) + 30 - low) / STEP).astype(int)
wall = np.zeros(shape, bool)
a, b, c, d = (v[faces[:, i]] for i in range(4))
longest = max(np.linalg.norm(a - c, axis=1).max(), np.linalg.norm(b - d, axis=1).max())
n = int(longest / STEP * 1.6)
for i in np.linspace(0, 1, n):
    for j in np.linspace(0, 1, n):
        p = (a * (1 - i) + b * i) * (1 - j) + (d * (1 - i) + c * i) * j
        wall[tuple(((p - low) / STEP).astype(int).T)] = True
outside = ndimage.label(~ndimage.binary_dilation(wall))[0]
solid = ndimage.binary_erosion(outside != outside[0, 0, 0], iterations=1)
field = (ndimage.distance_transform_edt(~solid) - ndimage.distance_transform_edt(solid)).astype(np.float32) * STEP
melted = {s: ndimage.gaussian_filter(field, s / STEP) for s in (4, 7, 10)}
say('body', shape)

# --- Where parts are and how they are turned: rows are right, up and back
J = {'waist': np.array([0, (3.45 - ground) * MM, 12]), 'neck': (at('neck02') + at('neck01')) / 2, 'pelvis': (at('upperleg01.R') + at('upperleg01.L')) / 2,
     'shoulder': at('upperarm01.R'), 'elbow': at('lowerarm01.R'), 'wrist': at('wrist.R'), 'hip': at('upperleg01.R'), 'knee': at('lowerleg01.R'), 'ankle': at('foot.R')}
J['pelvis'][0] = J['neck'][0] = 0


def axes(a, b, front):
    up = unit(a - b)
    front = unit(front - up * (front @ up))
    return np.stack([np.cross(front, up), up, -front])


FRONT = np.array([0, 0, -1.0])
knuckles = at('finger3-1.R')
arm = axes(J['shoulder'], J['elbow'], J['wrist'] - J['elbow'])
hinge = arm[0]
fore = axes(J['elbow'], J['wrist'], np.cross(unit(J['elbow'] - J['wrist']), hinge))
PLACES = {
    'pelvis': ('pelvis', np.eye(3)), 'chest': ('waist', np.eye(3)), 'head': ('neck', np.eye(3)),
    'arm_R': ('shoulder', arm), 'fore_R': ('elbow', fore), 'hand_R': ('wrist', axes(J['wrist'], knuckles, fore[2] * -1)),
    'thigh_R': ('hip', axes(J['hip'], J['knee'], FRONT)), 'shin_R': ('knee', axes(J['knee'], J['ankle'], FRONT)), 'foot_R': ('ankle', np.eye(3))
}
long = {k: float(np.linalg.norm(J[a] - J[b])) for k, a, b in (('arm', 'shoulder', 'elbow'), ('fore', 'elbow', 'wrist'), ('thigh', 'hip', 'knee'), ('shin', 'knee', 'ankle'))}
say({k: round(x) for k, x in long.items()}, {k: p.round().tolist() for k, p in J.items()})


def volume(p, f):
    a, b, c = (p[f[:, i]] for i in range(3))
    return np.einsum('ij,ij->', a, np.cross(b, c)) / 6


class Part:
    """A grid around a part in its own axes."""
    def __init__(self, name, x, y, z, melt=7):
        joint, self.turn = PLACES[name]
        self.zero, self.low = J[joint], np.array([x[0], y[0], z[0]], float)
        grid = [np.arange(a, b + FINE, FINE) for a, b in (x, y, z)]
        self.x, self.y, self.z = np.meshgrid(*grid, indexing='ij')
        points = np.stack([self.x, self.y, self.z], -1) @ self.turn + self.zero
        self.body = ndimage.map_coordinates(melted[melt], ((points - low) / STEP - 0.5).transpose(3, 0, 1, 2), order=1, mode='nearest')

    def ball(self, r, x=0, y=0, z=0):
        return np.sqrt((self.x - x) ** 2 + (self.y - y) ** 2 + (self.z - z) ** 2) - r

    def pin(self, r, wide, y=0, z=0, edge=3):
        """A cylinder across, like the axle of a hinge."""
        a, b = np.hypot(self.y - y, self.z - z) - r + edge, np.abs(self.x) - wide + edge
        return np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - edge

    def rod(self, r, top, bottom, z=0):
        return np.maximum(np.hypot(self.x, self.z - z) - r, np.maximum(self.y - top, bottom - self.y))

    def mesh(self, d):
        verts, faces, _, _ = marching_cubes(d.astype(np.float32), 0.0, spacing=(FINE,) * 3)
        assert volume(verts, faces) > 0, 'inside out'
        return verts + self.low, faces


ROUND = 9.0                                  # edges of the cuts


def both(*fields, k=ROUND):
    """What is in all of them, with rounded edges."""
    out = fields[0]
    for f in fields[1:]:
        out = -blend(-out, -f, k)
    return out


def groove(d, wide=1.6, deep=1.5):
    return deep * np.exp(-(d / wide) ** 2)


# Every part: the shell and its dark joint
parts = {}
q = Part('pelvis', (-215, 215), (-170, 250), (-190, 190), 10)
hip = J['hip'] - J['pelvis']
tilt = np.array([0.78, -0.62])               # the cut between the pelvis and the legs goes up to the sides
legs = [q.ball(97, s * hip[0], hip[1], hip[2]) for s in (-1, 1)]
under = [(s * q.x - 78) * tilt[0] + (q.y + 40) * tilt[1] for s in (-1, 1)]
waist = J['waist'][1] - J['pelvis'][1]
shell = both(q.body, *under, *[-g for g in legs], q.y - waist + 48)
parts['pelvis'] = q.mesh(shell + groove(q.x)), q.mesh(np.minimum.reduce([q.ball(52, s * (hip[0] - 14), hip[1], hip[2]) for s in (-1, 1)] + [q.pin(28, abs(hip[0]))]))
q = Part('chest', (-260, 260), (-70, 420), (-200, 200), 10)
shoulder, neck = J['shoulder'] - J['waist'], J['neck'] - J['waist']
arms = [q.ball(82, s * shoulder[0], shoulder[1], shoulder[2]) for s in (-1, 1)]
sides = [s * q.x - shoulder[0] + 4 for s in (-1, 1)]
collar = q.y - neck[1] + 26 - (q.z - neck[2]) * 0.35
shell = both(q.body, *sides, *[-g for g in arms], collar, 6 - q.y)
belly = both(np.sqrt((q.x / 1.45) ** 2 + (q.z + 12) ** 2) - 66, np.abs(q.y + 6) - 60, k=20) + 2.6 * np.sin(q.y * 0.42)      # a rubber bellows
balls = [q.ball(50, s * shoulder[0], shoulder[1], shoulder[2]) for s in (-1, 1)]
throat = both(np.hypot(q.x, q.z - neck[2] + (neck[1] - q.y) * 0.12) - 41, np.abs(q.y - neck[1] + 6) - 62, k=8) + 2.0 * np.sin(q.y * 0.5)
parts['chest'] = q.mesh(shell + groove(q.y - shoulder[1] + 175) + groove(q.x) * (q.z > 0)), q.mesh(np.minimum.reduce([belly, throat, *balls]))
q = Part('head', (-115, 115), (-70, 270), (-165, 135), 4)
face = both(q.body, 20 - q.y - (q.z + 20) * -0.42, k=12)
parts['head'] = q.mesh(face + groove(q.z - 22) + groove(q.y - 150) * (q.z > 22)), None
q = Part('arm_R', (-90, 90), (-long['arm'] - 50, 100), (-90, 90))
bone = np.hypot(q.x, q.z)
cap = np.minimum(q.ball(70), np.maximum(q.y + 5, bone - 66))
shell = both(q.body, cap, -q.pin(40, 200, -long['arm']), -long['arm'] + 12 - q.y)
parts['arm_R'] = q.mesh(shell + groove(q.x, 1.4, 1.2)), None
q = Part('fore_R', (-75, 75), (-long['fore'] - 30, 60), (-75, 75))
shell = both(q.body, q.y + 26, 16 - long['fore'] - q.y, np.hypot(q.x, q.z) - 58)
parts['fore_R'] = q.mesh(shell + groove(q.x, 1.4, 1.2)), q.mesh(np.minimum.reduce([q.pin(34, 38), q.rod(22, 0, -50), q.rod(19, 40 - long['fore'], -long['fore'] - 6)]))
q = Part('hand_R', (-80, 80), (-235, 60), (-90, 90), 4)
parts['hand_R'] = q.mesh(both(q.body, q.y + 10)), q.mesh(q.ball(24))
q = Part('thigh_R', (-130, 130), (-long['thigh'] - 60, 120), (-130, 130))
inner = -(q.x * 1.0) - (hip[0] - 6) - q.y * -0.02
cap = np.minimum(q.ball(88), np.maximum(q.y + 10, np.hypot(q.x, q.z) - 104))
shell = both(q.body, cap, inner, -q.pin(56, 200, -long['thigh']), -long['thigh'] + 18 - q.y)
parts['thigh_R'] = q.mesh(shell + groove(q.x, 1.4, 1.2)), None
q = Part('shin_R', (-90, 90), (-long['shin'] - 40, 80), (-90, 90))
shell = both(q.body, q.y + 34, 26 - long['shin'] - q.y)
parts['shin_R'] = q.mesh(shell + groove(q.x, 1.4, 1.2)), q.mesh(np.minimum.reduce([q.pin(48, 52), q.rod(24, 0, -40), q.rod(24, 60 - long['shin'], -long['shin'] - 8)]))
q = Part('foot_R', (-80, 80), (-100, 60), (-210, 110), 4)
parts['foot_R'] = q.mesh(both(q.body, q.y + 2, k=14)), q.mesh(np.minimum(q.pin(31, 34), both(q.body - 2.5, q.y + 58.8, -71.2 - q.y, k=3)))        # with a rubber sole, its planes between points of the grid, on them the mesh would be torn
say('parts')

# --- Meshes: the detailed ones for baking and simple ones for the game
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
YELLOW, WORN, BLACK, RUBBER = (0.74, 0.33, 0.012), (0.34, 0.25, 0.13), (0.012, 0.012, 0.013), (0.020, 0.020, 0.022)


def marks(*discs):
    """Black and yellow quarters of a circle, as on crash test dummies: (axis it is seen along, centre in the other two, radius, side of the axis where it is)."""
    def paint(n, p):
        xyz = [n.node('ShaderNodeSeparateXYZ', i, Vector=n.at) for i in range(3)]
        dirt = n.ramp(n.noise(0.022, 6), 0.46, 0.74)
        dark = 0.0
        for axis, (u0, v0), r, side in discs:
            u, w = (n.math('SUBTRACT', xyz[i], c) for i, c in zip([i for i in range(3) if i != axis], (u0, v0)))
            far = n.math('SQRT', n.math('ADD', n.math('MULTIPLY', u, u), n.math('MULTIPLY', w, w)))
            quarter = n.math('GREATER_THAN', n.math('MULTIPLY', u, w), 0.0)
            ring = n.math('MULTIPLY', n.math('GREATER_THAN', far, r * 0.86), 1.0)
            here = n.math('MULTIPLY', n.math('LESS_THAN', far, r), n.math('GREATER_THAN', n.math('MULTIPLY', xyz[axis], side), 0.0) if side else 1.0)
            dark = n.math('MAXIMUM', dark, n.math('MULTIPLY', here, n.math('MAXIMUM', quarter, ring)))
        chipped = n.math('MULTIPLY', dark, n.math('SUBTRACT', 1.0, n.math('MULTIPLY', p['rub'], 0.8)), clamp=True) if discs else 0.0
        p['colour'] = n.colour(p['colour'], BLACK, chipped)
        p['colour'] = n.colour(p['colour'], (0.055, 0.045, 0.035), n.math('MULTIPLY', dirt, 0.6))
        p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', dirt, 0.25))
    return paint


DISCS = {
    'chest': [(2, (0, 235), 52, -1), (2, (0, 235), 60, 1)], 'head': [(0, (118, 10), 36, 0)], 'pelvis': [], 'arm_R': [(0, (-12, 0), 27, 1)], 'fore_R': [],
    'hand_R': [], 'thigh_R': [(0, (-190, 0), 32, 1)], 'shin_R': [], 'foot_R': []
}
COUNT = {'pelvis': 1700, 'chest': 3000, 'head': 1900, 'arm_R': 900, 'fore_R': 1000, 'hand_R': 900, 'thigh_R': 1100, 'shin_R': 1200, 'foot_R': 900}
joint = make('joint', RUBBER, (0.05, 0.05, 0.05), rough=0.62, wear=0.5, edge=0, smudge=0.08)


def add(name, meshes, materials):
    points, faces, slot, count = [], [], [], 0
    for i, (p, f) in enumerate(meshes):
        points.append(p); faces.append(f + count); slot += [i] * len(f); count += len(p)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(np.concatenate(points).tolist(), [], np.concatenate(faces).tolist())
    for m in materials:
        mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index', slot)
    mesh.shade_smooth()
    o = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(o)
    return o


def simpler(mesh, ratio):
    o = add('simpler', [mesh], [])
    m = o.modifiers.new('m', 'DECIMATE')
    m.ratio, m.use_collapse_triangulate = ratio, True
    done = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    p, f = np.empty(len(done.vertices) * 3), np.empty(len(done.polygons) * 3, int)
    done.vertices.foreach_get('co', p); done.polygons.foreach_get('vertices', f)
    p, f = p.reshape(-1, 3), f.reshape(-1, 3)
    bpy.data.objects.remove(o)
    assert abs(volume(p, f) / volume(*mesh) - 1) < 0.08, 'the simple mesh has another shape'
    return p, f


simple, high = {}, {}
for name, meshes in parts.items():
    shell = make('shell_' + name, YELLOW, WORN, rough=0.40, wear=0.55, edge=0, grain=(0.05, 0.5), smudge=0.10, worn_rough=0.7, extra=marks(*DISCS[name]))
    meshes = [m for m in meshes if m]
    materials = [shell, joint][:len(meshes)]
    high[name] = add(name + '_detailed', meshes, materials)
    # The shell and the joint one by one: together the sole and the foot, which touch, tear each other apart
    share = COUNT[name] / sum(len(f) for p, f in meshes)
    simple[name] = add(name, [simpler(m, share if len(meshes) == 1 else max(share, 350 / len(m[1]))) for m in meshes], materials)
say('triangles', {k: len(o.data.polygons) for k, o in simple.items()}, 'in one figure', sum(len(o.data.polygons) * (1 + k.endswith('_R')) for k, o in simple.items()))

if not LOOK:
    surface.SAMPLES.update(colour=4, packed=8, normal=4)
    surface.CAGE = (4.0, 9.0)
    unwrap(list(simple.values()), 5 / SIZE)
    images = bake('dummy', list(simple.values()), SIZE, high)
    done = final('dummy', images)
    for o in simple.values():
        o.data.materials.clear()
        o.data.materials.append(done)
        o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
    say('baked')
    for o in high.values():
        bpy.data.objects.remove(o)
else:
    for k, o in list(simple.items()):
        bpy.data.objects.remove(o)
        simple[k] = high[k]
        high[k].name = k

# --- Put together, the left side is a mirror of the right one
PARENT = {'chest': 'pelvis', 'head': 'chest', 'arm': 'chest', 'fore': 'arm', 'hand': 'fore', 'thigh': 'pelvis', 'shin': 'thigh', 'foot': 'shin'}
offset = {'pelvis': J['pelvis'], 'chest': J['waist'] - J['pelvis'], 'head': neck, 'arm': shoulder, 'fore': (0, -long['arm'], 0), 'hand': (0, -long['fore'], 0), 'thigh': hip, 'shin': (0, -long['thigh'], 0), 'foot': (0, -long['shin'], 0)}
for name in list(simple):
    if name.endswith('_R'):
        o = simple[name]
        twin = simple[name[:-1] + 'L'] = bpy.data.objects.new(name[:-1] + 'L', o.data.copy())
        scene.collection.objects.link(twin)
        twin.data.transform(Matrix.Diagonal((-1, 1, 1, 1)))
        twin.data.flip_normals()
for name, o in simple.items():
    kind, side = (name.split('_') + [''])[:2]
    o.data.transform(Matrix.Scale(0.001, 4))
    parent = PARENT.get(kind)
    if parent:
        o.parent = simple.get(parent) or simple[f'{parent}_{side}']
    x, y, z = np.array(offset[kind], float) * 0.001
    o.location = (-x if side == 'L' else x, y, z)
if LOOK:
    import math
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 24; scene.render.resolution_x, scene.render.resolution_y = 1500, 1000
    root = bpy.data.objects.new('r', None); scene.collection.objects.link(root); simple['pelvis'].parent = root; root.rotation_euler = (math.pi / 2, 0, 0)
    w = scene.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.5, 0.5, 0.55, 1)
    for m, outputs, out, target in surface.MADE.values():      # what is baked as light is painted here
        t = m.node_tree; s = outputs['normal'].node; t.links.new(outputs['colour'].node.inputs['Color'].links[0].from_socket, s.inputs['Base Color']); s.inputs['Roughness'].default_value = 0.45; t.links.new(s.outputs[0], out.inputs['Surface'])
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (0.8, 0.2, 2.6); scene.collection.objects.link(sun)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); scene.collection.objects.link(cam); scene.camera = cam
    for i, a in enumerate((0.0, 0.9, math.pi)):
        cam.location = (math.sin(a) * 3.6, math.cos(a) * 3.6, 0.9); cam.rotation_euler = (math.pi / 2, 0, math.pi - a)
        scene.render.resolution_x = 700; scene.render.filepath = f'/tmp/dummy{i}.png'; bpy.ops.render.render(write_still=True)
    say('look')
else:
    save('dummy', export_yup=False, export_image_format='WEBP', export_image_quality=90, export_animations=False, export_attributes=False)
    say('saved')
