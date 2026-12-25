"""Builds the MAC-10 as a game model: python tools/blender/mac10.py [texture size]
Needs the same packages as glock19.py. Makes models/mac-10.gltf.json with its textures. Its round is that of the Colt, see colt1911.py.
Metres, muzzle to -Z, up +Y. Names of the parts: weapons/mac-10/parts.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import mac10_parts as P
from shapes import *
from save import save
from surface import make, plain, unwrap, bake, final

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects
for build in (P.upper_receiver, P.lower_receiver, P.trigger_guard, P.grip_back, P.end_plate, P.pins, P.front_sight, P.rear_sight, P.bolt, P.cocking_knob, P.barrel, P.recoil,
              P.trigger, P.sear, P.selector, P.safety, P.mag_catch, P.magazine, P.markings):
    build()
say('shapes')


# --- Materials
def phosphate(n, p):
    """A dull gray coat, uneven as it came from the bath, a little greasy where hands were."""
    patches = n.math('MULTIPLY', n.ramp(n.noise(0.045, 5), 0.40, 0.70), 0.55)
    p['colour'] = n.colour(p['colour'], (0.098, 0.106, 0.112), patches)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', patches, 0.07))


def pebbles(n, p):
    """The plastic is moulded with a fine grain."""
    p['normal'] = n.bump(n.node('ShaderNodeTexVoronoi', 'Distance', Vector=n.at, Scale=1.1), 0.16, p['normal'])


coat = dict(metal=1.0, wear=0.85, grain=(0.016, 3.2), smudge=0.05, worn_rough=0.34, extra=phosphate)
gray = make('gray', (0.108, 0.115, 0.124), (0.40, 0.40, 0.41), rough=0.48, edge=0.4, **coat)
upper = make('upper', (0.092, 0.099, 0.108), (0.40, 0.40, 0.41), rough=0.46, edge=0.4, **coat)
levers = make('levers', (0.066, 0.069, 0.073), (0.42, 0.42, 0.42), rough=0.42, edge=0.3, **coat)
steel = make('steel', (0.30, 0.30, 0.31), (0.56, 0.55, 0.54), rough=0.33, metal=1.0, wear=0.8, edge=0.35, grain=(0.006, 4.0))
barrel_steel = make('barrel_steel', (0.13, 0.133, 0.14), (0.44, 0.44, 0.44), rough=0.36, metal=1.0, wear=0.7, edge=0.3, grain=(0.006, 4.0))
spring = make('spring', (0.26, 0.26, 0.27), (0.5, 0.5, 0.5), rough=0.30, metal=1.0, wear=0.3, edge=0)
plastic = make('plastic', (0.016, 0.016, 0.017), (0.045, 0.045, 0.046), rough=0.52, wear=0.5, edge=0.4, smudge=0.06, worn_rough=0.44, extra=pebbles)
box_steel = make('box_steel', (0.080, 0.083, 0.088), (0.40, 0.40, 0.40), rough=0.40, metal=1.0, wear=0.85, edge=0.3, smudge=0.06, grain=(0.008, 4.0), worn_rough=0.30)

GROUPS = {
    'receiver': (SIZE, {'upper_receiver': upper, 'lower_receiver': gray} | dict.fromkeys(('trigger_guard', 'end_plate', 'front_sight', 'rear_sight'), levers)),
    'works': (SIZE // 2, {'bolt': steel, 'recoil_guide': steel, 'sear': steel, 'barrel': barrel_steel, 'recoil_spring': spring, 'pins': barrel_steel} | dict.fromkeys(('cocking_knob', 'trigger', 'selector', 'safety', 'mag_catch'), levers)),
    'grip': (SIZE // 4, {'grip_back': plastic}),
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
D['markings_receiver'].data.materials.append(plain('markings', (0.030, 0.031, 0.033), 0.6))


# --- Tree of nodes. Every place is written on the whole weapon and turned into the coordinates of the parent, only what is in the magazine is written in it
def empty(name, at=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location = at
    return o


root = empty('mac10')
empty('magazine', P.MAG)
for i, place in enumerate(P.stack()):
    empty(f'mag_round_{i + 1:02}', place).parent = D['magazine']
empty('socket_muzzle', (0, P.MUZZLE, 0))
empty('socket_chamber')
empty('socket_eject', (16, -24, 10))
empty('socket_mag', P.MAG)
for n in ('mag_body', 'mag_floor', 'mag_follower', 'mag_spring'):
    D[n].parent = D['magazine']
TREE = {
    'lower_receiver': 'trigger_guard grip_back end_plate pins trigger sear selector safety mag_catch markings_receiver socket_mag',
    'upper_receiver': 'front_sight rear_sight socket_eject',
    'barrel': 'socket_muzzle socket_chamber',
    'bolt': 'cocking_knob',
    'mac10': 'lower_receiver upper_receiver barrel bolt recoil_guide recoil_spring magazine',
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
save('mac-10', use_selection=True, export_image_format='WEBP', export_image_quality=92)
say('mac-10', sum(len(o.data.polygons) for o in root.children_recursive if o.type == 'MESH'), 'faces')
