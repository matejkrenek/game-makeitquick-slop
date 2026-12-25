"""Builds the R8 revolver, its speedloader and the .357 Magnum round as game models: python tools/blender/revolver.py [texture size]
Needs the same packages as glock19.py. Makes models/r8-revolver.gltf.json and models/round-357.gltf.json with their textures.
Metres, muzzle to -Z, up +Y. Names of the parts: weapons/r8-revolver/parts.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import fast_simplification

import revolver_parts as P
from shapes import *
from save import save
from surface import attr, make, plain, unwrap, bake, final

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects
for build in (P.barrel, P.front_sight, P.insert, P.rear_sight, P.cylinder, P.ejector, P.crane, P.trigger, P.hammer, P.latch, P.pins, P.loader, P.cartridge, P.markings):
    build()
say('metal')
# Soft shapes: a fine mesh for the pictures, a light one for the game
fine = {}
for name, build, faces in (('frame', P.frame, 42000), ('grips', P.grips, 15000)):
    v, t = build(0.28 if SIZE > 1024 else 0.5)
    o = fine[name] = add(name + '_fine', v, t)
    if name == 'grips':
        for k, values in P.grains(v).items():
            o.data.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', values.astype(np.float32))
    o.data.shade_smooth()
    v, t = build(0.5)
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=faces)
    finish(add(name, v, t), name, smooth=180).data.shade_smooth()
say('shapes')


# --- Materials
def pebbled(n, p):
    """Small irregular grains on the sides of the grip."""
    cells = n.node('ShaderNodeTexVoronoi', 'Distance', Vector=n.at, Scale=0.8, Randomness=1.0)
    grains = n.math('MULTIPLY', n.ramp(cells, 0.62, 0.22), attr(n, 'grip_side'))
    p['normal'] = n.bump(grains, 0.6, p['normal'])
    p['rough'] = n.math('SUBTRACT', p['rough'], n.math('MULTIPLY', grains, 0.12))
    p['colour'] = n.colour(p['colour'], (0.040, 0.040, 0.041), n.math('MULTIPLY', grains, 0.6))


def from_bore(n, x=0.0, z=0.0):
    a, b = (n.math('SUBTRACT', n.node('ShaderNodeSeparateXYZ', i, Vector=n.at), c) for i, c in ((0, x), (2, z)))
    return n.math('SQRT', n.math('ADD', n.math('MULTIPLY', a, a), n.math('MULTIPLY', b, b)))


def inside_barrel(n, p):
    """The bore is bare and a little sooty."""
    bare = n.ramp(from_bore(n), 5.0, 4.75)
    p['colour'] = n.colour(p['colour'], (0.30, 0.29, 0.28), bare)
    p['rough'] = n.node('ShaderNodeMix', _0=bare, _2=p['rough'], _3=0.30)


def burnt(n, p):
    """The front face of the cylinder: a dark ring of soot around every chamber."""
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    dark = n.math('MULTIPLY', n.ramp(n.math('ADD', y, n.math('MULTIPLY', n.noise(0.4, 4), 4.0)), 40.0, 43.5), 0.8)
    p['colour'] = n.colour(p['colour'], (0.035, 0.032, 0.030), dark)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', dark, 0.3))


def soot(n, p):
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    dark = n.math('MULTIPLY', n.ramp(n.math('ADD', y, n.math('MULTIPLY', n.noise(0.4, 4), 6.0)), 27.0, 35.0), 0.75)
    p['colour'] = n.colour(p['colour'], (0.10, 0.075, 0.05), dark)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', dark, 0.3))


BLACK, BARE = (0.034, 0.035, 0.037), (0.30, 0.30, 0.31)
satin = make('satin', BLACK, BARE, rough=0.42, metal=1.0, wear=0.40, edge=0, smudge=0.06, grain=(0.012, 3.5), worn_rough=0.28)
satin_barrel = make('satin_barrel', BLACK, BARE, rough=0.40, metal=1.0, wear=0.42, edge=0.4, smudge=0.06, grain=(0.010, 3.5), worn_rough=0.28, extra=inside_barrel)
blued = make('blued', (0.030, 0.031, 0.034), (0.34, 0.34, 0.35), rough=0.30, metal=1.0, wear=0.5, edge=0.35, smudge=0.06, grain=(0.006, 3.0), worn_rough=0.24, extra=burnt)
steel = make('steel', (0.42, 0.42, 0.42), (0.62, 0.61, 0.60), rough=0.30, metal=1.0, wear=0.6, edge=0.25, grain=(0.006, 3.0))
dark = make('dark', (0.040, 0.040, 0.042), (0.26, 0.26, 0.27), rough=0.44, metal=1.0, wear=0.45, edge=0.25, grain=(0.008, 4.0))
flash = make('flash', (0.36, 0.33, 0.30), (0.55, 0.54, 0.52), rough=0.32, metal=1.0, wear=0.5, edge=0.3, smudge=0.08, grain=(0.006, 3.0))   # case hardened trigger and hammer
glow = make('glow', (0.80, 0.13, 0.02), (0.86, 0.22, 0.06), rough=0.45, wear=0.2, edge=0.1)
rubber = make('rubber', (0.020, 0.020, 0.021), (0.048, 0.048, 0.048), rough=0.62, wear=0.3, edge=0, smudge=0.07, grain=(0.03, 2.2), worn_rough=0.48, extra=pebbled)
plastic = make('plastic', (0.026, 0.026, 0.028), (0.085, 0.085, 0.085), rough=0.52, wear=0.45, edge=0.35, grain=(0.02, 2.2))
alloy = make('alloy', (0.38, 0.385, 0.40), (0.60, 0.60, 0.60), rough=0.34, metal=1.0, wear=0.5, edge=0.3, grain=(0.008, 3.0))
brass = make('brass', (0.76, 0.50, 0.19), (0.86, 0.64, 0.32), rough=0.24, metal=1.0, wear=0.4, edge=0.15, smudge=0.08)
copper = make('copper', (0.70, 0.34, 0.19), (0.84, 0.50, 0.32), rough=0.26, metal=1.0, wear=0.3, edge=0.15, smudge=0.07)
nickel = make('nickel', (0.62, 0.60, 0.55), rough=0.25, metal=1.0, wear=0.0, edge=0.1)
fired = make('fired', (0.66, 0.43, 0.17), (0.80, 0.58, 0.28), rough=0.32, metal=1.0, wear=0.5, edge=0.15, smudge=0.10, extra=soot)

GROUPS = {
    'frame': (SIZE, {'frame': satin, 'grips': rubber}),
    'barrel': (SIZE, {'barrel': satin_barrel, 'front_sight': dark, 'sight_insert': glow, 'rear_sight': dark, 'latch': dark, 'pins': dark}),
    'cylinder': (SIZE, {'cylinder': blued, 'ejector': steel, 'crane': satin_barrel, 'trigger': flash, 'hammer': flash}),
    'loader': (SIZE // 2, {'loader_body': plastic, 'loader_knob': alloy}),
    'round': (SIZE // 2, {'case': brass, 'primer': nickel, 'bullet': copper, 'case_fired': fired}),
}
fine['frame'].data.materials.append(satin)
fine['grips'].data.materials.append(rubber)
for group, (size, parts) in GROUPS.items():
    objects = [D[n] for n in parts]
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(parts[o.name])
    unwrap(objects, 6 / size)
    done = final(group, bake(group, objects, size, fine if group == 'frame' else None))
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(done)
    say('baked', group)
for o in fine.values():
    D.remove(o)
engraved = plain('engraved', (0.42, 0.42, 0.43), 0.5)
D['markings_barrel'].data.materials.append(engraved)


# --- Tree of nodes. Every place is written on the whole weapon, `hang` turns it into the coordinates of the parent
def empty(name, at=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location = at
    return o


root, loader = empty('r8_revolver'), empty('loader')
for i in range(P.CHAMBERS):
    x, z = P.spot(i)
    empty(f'mag_round_{i + 1:02}', (x, 0.05, z))
    empty(f'load_round_{i + 1:02}', (x, 0.05, z - P.AXIS))
empty('socket_muzzle', (0, P.MUZZLE + 0.4, 0))
empty('socket_chamber')
empty('hand_rod')        # goes with the ejector but never turns with the cylinder, for the palm that pushes the rod
empty('socket_eject', (0, 41.6, 6))        # the gap in front of the cylinder, where smoke comes out
rounds = lambda what: ' '.join(f'{what}_round_{i + 1:02}' for i in range(P.CHAMBERS))
TREE = {
    'crane': 'cylinder', 'cylinder': 'ejector ' + rounds('mag'), 'barrel': 'front_sight sight_insert markings_barrel socket_muzzle socket_chamber',
    'frame': 'grips pins latch trigger hammer rear_sight socket_eject', 'loader': 'loader_body loader_knob ' + rounds('load'),
    'r8_revolver': 'frame barrel crane loader hand_rod',
}
PLACES = {o.name: o.location.copy() for o in D}
for up, names in TREE.items():
    for n in names.split():
        D[n].parent = D[up]
        D[n].location = PLACES[n] - PLACES[up]
round_root = empty('round')
for n in ('case', 'primer', 'bullet', 'case_fired'):
    D[n].parent = round_root
UNIT = 0.001 * 0.87   # a little smaller than the real one, as the Desert Eagle is. SIZE in weapons/r8-revolver/mechanics.js is the same number
for o in D:
    o.location *= UNIT
    if o.type == 'MESH':
        o.data.transform(Matrix.Scale(UNIT, 4))

for top, name in ((root, 'r8-revolver'), (round_root, 'round-357')):
    bpy.ops.object.select_all(action='DESELECT')
    for o in (top, *top.children_recursive):
        o.select_set(True)
    save(name, use_selection=True, export_image_format='WEBP', export_image_quality=94)
    say(name, sum(len(o.data.polygons) for o in top.children_recursive if o.type == 'MESH'), 'faces')
