"""Builds the M4 carbine and the 5.56 x 45 round as game models: python tools/blender/m4.py [texture size]
Needs the same packages as glock19.py. Makes models/m4.gltf.json and models/round-556.gltf.json with their textures.
Metres, muzzle to -Z, up +Y. Names of the parts: weapons/m4/parts.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import m4_parts as P
from shapes import *
from save import save
from surface import make, plain, unwrap, bake, final

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects
for build in (P.upper, P.port_cover, P.charging_handle, P.rear_sight, P.receiver, P.pins, P.selector, P.bolt_catch, P.mag_catch, P.trigger, P.hammer, P.barrel, P.flash_hider, P.gas_block, P.front_sight, P.gas_tube, P.sling_loop,
              P.handguard, P.panels, P.bolt_carrier, P.bolt, P.recoil, P.buffer_tube, P.stock, P.stock_metal, P.grip, P.magazine, P.cartridge, P.markings):
    build()
    say(build.__name__)


# --- Materials
def dusty(much):
    """Dust and grease in the hollows and in large pale clouds, so that black is not one colour."""
    def paint(n, p):
        cloud = n.math('MULTIPLY', n.ramp(n.noise(0.035, 5), 0.45, 0.72), much)
        p['colour'] = n.colour(p['colour'], (0.20, 0.185, 0.16), cloud)
        p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', cloud, 0.25))
    return paint


def pebbled(n, p):
    """Fine grain of moulded plastic."""
    p['normal'] = n.bump(n.noise(1.7, 2), 0.05, p['normal'])
    dusty(0.06)(n, p)


def soot(n, p):
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    dark = n.math('MULTIPLY', n.ramp(n.math('ADD', y, n.math('MULTIPLY', n.noise(0.5, 4), 6.0)), 36.0, 47.0), 0.7)
    p['colour'] = n.colour(p['colour'], (0.12, 0.08, 0.05), dark)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', dark, 0.3))


anodized = make('anodized', (0.042, 0.043, 0.047), (0.36, 0.36, 0.37), rough=0.50, metal=0.75, wear=0.5, edge=0.4, smudge=0.05, grain=(0.012, 3.0), worn_rough=0.34, extra=dusty(0.10))
lower = make('lower', (0.049, 0.050, 0.053), (0.36, 0.36, 0.37), rough=0.52, metal=0.75, wear=0.5, edge=0.4, smudge=0.05, grain=(0.012, 3.0), worn_rough=0.34, extra=dusty(0.12))
steel = make('steel', (0.058, 0.059, 0.061), (0.32, 0.32, 0.32), rough=0.50, metal=0.9, wear=0.6, edge=0.35, smudge=0.06, grain=(0.014, 2.5), worn_rough=0.33, extra=dusty(0.08))
control = make('control', (0.075, 0.075, 0.079), (0.46, 0.46, 0.46), rough=0.42, metal=0.95, wear=0.8, edge=0.3, smudge=0.05, grain=(0.010, 3.0), worn_rough=0.28)
bright = make('bright', (0.20, 0.20, 0.205), (0.58, 0.57, 0.56), rough=0.34, metal=1.0, wear=0.7, edge=0.3, smudge=0.07, grain=(0.006, 3.0), worn_rough=0.24)
spring = make('spring', (0.24, 0.24, 0.25), (0.5, 0.5, 0.5), rough=0.32, metal=1.0, wear=0.3, edge=0)
polymer = make('polymer', (0.019, 0.0193, 0.0205), (0.065, 0.065, 0.066), rough=0.62, metal=0.0, wear=0.45, edge=0.4, smudge=0.05, worn_rough=0.45, extra=pebbled)
rubber = make('rubber', (0.014, 0.014, 0.015), (0.05, 0.05, 0.05), rough=0.82, metal=0.0, wear=0.3, edge=0.4, smudge=0.04, extra=dusty(0.09))
alloy = make('alloy', (0.115, 0.118, 0.122), (0.46, 0.46, 0.46), rough=0.46, metal=0.85, wear=0.75, edge=0.35, smudge=0.07, grain=(0.012, 2.5), worn_rough=0.32, extra=dusty(0.10))
follower = make('follower', (0.10, 0.16, 0.11), rough=0.55, wear=0.2, edge=0.3)
brass = make('brass', (0.71, 0.50, 0.21), (0.86, 0.68, 0.36), rough=0.26, metal=1.0, wear=0.3, edge=0.1, smudge=0.06)
copper = make('copper', (0.70, 0.36, 0.21), (0.84, 0.50, 0.32), rough=0.27, metal=1.0, wear=0.3, edge=0.1, smudge=0.07)
primer = make('primer', (0.66, 0.58, 0.44), rough=0.28, metal=1.0, wear=0.0, edge=0.1)
fired = make('fired', (0.62, 0.42, 0.17), (0.80, 0.60, 0.30), rough=0.34, metal=1.0, wear=0.5, edge=0.12, smudge=0.08, extra=soot)

GROUPS = {
    'receiver': (SIZE, {'upper': anodized, 'handguard_lower': anodized, 'receiver': lower, 'buffer_tube': lower, 'charging_handle': control}),
    'steel': (SIZE, dict.fromkeys(('barrel', 'flash_hider', 'gas_block', 'front_sight', 'sling_loop', 'port_cover', 'rear_sight', 'hammer'), steel) | dict.fromkeys(('selector', 'bolt_catch', 'mag_catch', 'trigger', 'pins', 'gas_tube', 'recoil_buffer'), control)
              | {'bolt_carrier': bright, 'bolt': bright, 'recoil_spring': spring}),
    'polymer': (SIZE, {'stock': polymer, 'grip': polymer, 'handguard_panels': polymer, 'stock_metal': rubber}),
    'magazine': (SIZE, {'mag_body': alloy, 'mag_floor': alloy, 'mag_follower': follower, 'mag_spring': spring}),
    'round': (SIZE // 2, {'case': brass, 'primer': primer, 'bullet': copper, 'case_fired': fired}),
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
D['markings_receiver'].data.materials.append(plain('markings', (0.42, 0.42, 0.41), 0.6))


# --- Tree of nodes. Every place is written on the whole weapon, `hang` turns it into the coordinates of the parent
def empty(name, at=(0, 0, 0), lean=0.0):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = at, (lean, 0, 0)
    return o


root = empty('m4')
empty('magazine', (0, *P.place(0.5, 0)[0]))
for i, (place, lean) in enumerate(P.stack()):
    empty(f'mag_round_{i + 1:02}', place, lean)
empty('socket_muzzle', (0, 398, 0))
empty('socket_chamber')
empty('socket_eject', (16, -34, 1))
empty('socket_mag', (0, *P.place(0.5, 0)[0]))
empty('socket_sight', (0, -78, P.RAIL))   # the top of the rail
TREE = {
    'receiver': 'pins selector bolt_catch mag_catch trigger hammer grip buffer_tube markings_receiver socket_mag',
    'buffer_tube': 'stock stock_metal',
    'upper': 'port_cover rear_sight socket_sight socket_eject',
    'barrel': 'flash_hider gas_block gas_tube socket_muzzle socket_chamber',
    'gas_block': 'front_sight sling_loop',
    'handguard_lower': 'handguard_panels',
    'magazine': 'mag_body mag_floor mag_follower mag_spring ' + ' '.join(f'mag_round_{i + 1:02}' for i in range(30)),
    'm4': 'receiver upper barrel handguard_lower charging_handle bolt_carrier bolt recoil_buffer recoil_spring magazine',
}
PLACES = {o.name: o.location.copy() for o in D}
for up, names in TREE.items():
    for n in names.split():
        D[n].parent = D[up]
        D[n].location = PLACES[n] - PLACES[up]
round_root = empty('round')
for n in ('case', 'primer', 'bullet', 'case_fired'):
    D[n].parent = round_root
for o in D:
    o.location *= 0.001
    if o.type == 'MESH':
        o.data.transform(Matrix.Scale(0.001, 4))

for top, name in ((root, 'm4'), (round_root, 'round-556')):
    bpy.ops.object.select_all(action='DESELECT')
    for o in (top, *top.children_recursive):
        o.select_set(True)
    save(name, use_selection=True, export_image_format='WEBP', export_image_quality=92)
    say(name, sum(len(o.data.polygons) for o in top.children_recursive if o.type == 'MESH'), 'faces')
