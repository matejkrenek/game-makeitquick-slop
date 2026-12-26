"""Builds the MP5 as a game model: python tools/blender/mp5.py [texture size]
Needs the same packages as glock19.py. Makes models/mp5.gltf.json with its textures. Its round is that of the Glock, see glock19.py.
Metres, muzzle to -Z, up +Y. Names of the parts: weapons/mp5/parts.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import mp5_parts as P
from shapes import *
from save import save
from surface import make, plain, unwrap, bake, final

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects
for build in (P.receiver, P.pins, P.cocking_tube, P.cocking_handle, P.front_base, P.front_sight, P.rear_sight, P.barrel, P.bolt, P.bolt_carrier, P.recoil, P.trigger, P.hammer, P.selector, P.mag_catch,
              P.grip, P.handguard, P.front_cap, P.stock, P.butt_pad, P.magazine, P.markings):
    build()
say('shapes')


# --- Materials
def enamel(n, p):
    """Black paint baked on the steel, with a very fine peel and dust in it."""
    p['normal'] = n.bump(n.noise(0.9, 3), 0.05, p['normal'])
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', n.ramp(n.noise(0.05, 5), 0.42, 0.70), 0.08))


def pebbles(n, p):
    """The plastic is moulded with a fine grain."""
    p['normal'] = n.bump(n.node('ShaderNodeTexVoronoi', 'Distance', Vector=n.at, Scale=1.3), 0.13, p['normal'])


def rubber(n, p):
    p['normal'] = n.bump(n.noise(1.6, 4), 0.10, p['normal'])


coat = dict(metal=1.0, wear=0.8, edge=0.4, smudge=0.05, grain=(0.010, 2.6), worn_rough=0.32, extra=enamel)
black = make('black', (0.070, 0.073, 0.079), (0.42, 0.42, 0.43), rough=0.44, **coat)
dark = make('dark', (0.052, 0.054, 0.058), (0.40, 0.40, 0.41), rough=0.40, **coat)
steel = make('steel', (0.36, 0.36, 0.37), (0.60, 0.60, 0.59), rough=0.31, metal=1.0, wear=0.7, edge=0.3, grain=(0.006, 4.0))
barrel_steel = make('barrel_steel', (0.105, 0.108, 0.114), (0.44, 0.44, 0.44), rough=0.36, metal=1.0, wear=0.7, edge=0.3, grain=(0.006, 4.0))
spring = make('spring', (0.26, 0.26, 0.27), (0.5, 0.5, 0.5), rough=0.30, metal=1.0, wear=0.3, edge=0)
plastic = make('plastic', (0.020, 0.021, 0.022), (0.052, 0.052, 0.053), rough=0.50, wear=0.5, edge=0.35, smudge=0.06, worn_rough=0.42, extra=pebbles)
pad = make('pad', (0.013, 0.013, 0.013), (0.045, 0.044, 0.042), rough=0.78, wear=0.4, edge=0.3, smudge=0.08, extra=rubber)
box_steel = make('box_steel', (0.066, 0.069, 0.076), (0.42, 0.42, 0.42), rough=0.38, metal=1.0, wear=0.85, edge=0.3, smudge=0.06, grain=(0.008, 4.0), worn_rough=0.30)

GROUPS = {
    'receiver': (SIZE, dict.fromkeys(('receiver', 'cocking_tube', 'front_base'), black) | dict.fromkeys(('front_sight', 'rear_sight', 'selector', 'mag_catch', 'cocking_handle'), dark) | {'pins': steel}),
    'plastic': (SIZE, dict.fromkeys(('grip', 'handguard', 'front_cap', 'stock'), plastic) | {'butt_pad': pad}),
    'works': (SIZE // 2, dict.fromkeys(('bolt', 'bolt_carrier', 'recoil_guide', 'hammer'), steel) | {'barrel': barrel_steel, 'trigger': dark, 'recoil_spring': spring}),
    'magazine': (SIZE // 2, {'mag_body': box_steel, 'mag_floor': box_steel, 'mag_follower': steel, 'mag_spring': spring}),
}
for group, (size, parts) in GROUPS.items():
    objects = [D[n] for n in parts]
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(parts[o.name])
    unwrap(objects, 6 / size)
    done = final(group, bake(group, objects, size))
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(done)
    say('baked', group)
for name, colour in (('receiver', (0.32, 0.32, 0.32)), ('safe', (0.72, 0.72, 0.70)), ('fire', (0.62, 0.035, 0.02))):
    D['markings_' + name].data.materials.append(plain('markings_' + name, colour, 0.6))


# --- Tree of nodes. Every place is written on the whole weapon and turned into the coordinates of the parent
def empty(name, at=(0, 0, 0), lean=0.0):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = at, (lean, 0, 0)
    return o


root = empty('mp5')
empty('magazine', (0, *P.place(0.5, 0)[0]))
for i, (place, lean) in enumerate(P.stack()):
    empty(f'mag_round_{i + 1:02}', place, lean)
empty('socket_muzzle', (0, P.MUZZLE, 0))
empty('socket_chamber')
empty('socket_eject', (12, P.Y(606), P.Z(262)))
empty('socket_mag', (0, *P.place(0.5, 0)[0]))
empty('socket_sight', (0, P.Y(585), 38.7))   # the top of the receiver over the port
TREE = {
    'receiver': 'pins cocking_tube front_base rear_sight selector trigger hammer mag_catch grip handguard front_cap stock butt_pad markings_receiver markings_safe markings_fire socket_mag socket_eject socket_sight',
    'front_base': 'front_sight',
    'barrel': 'socket_muzzle socket_chamber',
    'magazine': 'mag_body mag_floor mag_follower mag_spring ' + ' '.join(f'mag_round_{i + 1:02}' for i in range(P.COUNT)),
    'mp5': 'receiver barrel cocking_handle bolt bolt_carrier recoil_guide recoil_spring magazine',
}
PLACES = {o.name: o.location.copy() for o in D}
for up, names in TREE.items():
    for n in names.split():
        D[n].parent = D[up]
        D[n].location = PLACES[n] - PLACES[up]
for o in D:
    o.location *= 0.001
    if o.type == 'MESH':
        o.data.transform(Matrix.Scale(0.001, 4))

bpy.ops.object.select_all(action='DESELECT')
for o in (root, *root.children_recursive):
    o.select_set(True)
save('mp5', use_selection=True, export_image_format='WEBP', export_image_quality=92)
say('mp5', sum(len(o.data.polygons) for o in root.children_recursive if o.type == 'MESH'), 'faces')
say('follower', P.follower_way())
