"""Builds the Saiga-12 as a game model: python tools/blender/saiga12.py [texture size]
Needs the same packages as glock19.py. Makes models/saiga-12.gltf.json with its textures, its shell is that of the pump shotgun.
Metres, muzzle to -Z, up +Y. Names of the parts: weapons/saiga-12/parts.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import ak47_parts as A
import saiga12_parts as P
from shapes import *
from save import save
from surface import make, plain, unwrap, bake, final

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects
for build in (P.receiver, A.pins, P.dust_cover, A.rear_block, A.rear_sight, A.selector, P.barrel, P.muzzle_nut, P.front_base, A.front_sight, P.gas_block, P.gas_tube, P.bands,
              P.bolt_carrier, P.bolt, A.recoil, A.trigger, A.hammer, A.trigger_guard, A.mag_catch, P.handguard_lower, P.handguard_upper, A.grip, P.stock, P.stock_metal, P.recoil_pad, P.magazine, P.markings):
    build()
say('shapes')


# --- Materials
def pebbled(n, p):
    """Moulded polymer: small bumps, shiny where hands rub it."""
    bumps = n.noise(1.1, 2)
    p['normal'] = n.bump(bumps, 0.10, p['normal'])
    p['rough'] = n.math('SUBTRACT', p['rough'], n.math('MULTIPLY', p['rub'], 0.16))


blacked = make('blacked', (0.058, 0.059, 0.063), (0.30, 0.30, 0.30), rough=0.44, metal=0.95, wear=0.7, edge=0.35, smudge=0.05, grain=(0.012, 2.4), worn_rough=0.30)
matte = make('matte', (0.044, 0.045, 0.047), (0.24, 0.24, 0.24), rough=0.52, metal=0.9, wear=0.7, edge=0.3, smudge=0.05, grain=(0.016, 2.0), worn_rough=0.36)
bright = make('bright', (0.42, 0.42, 0.42), (0.62, 0.61, 0.60), rough=0.30, metal=1.0, wear=0.6, edge=0.25, grain=(0.006, 3.0))
spring = make('spring', (0.24, 0.24, 0.25), (0.5, 0.5, 0.5), rough=0.32, metal=1.0, wear=0.3, edge=0)
polymer = make('polymer', (0.026, 0.027, 0.028), (0.075, 0.074, 0.072), rough=0.58, wear=0.5, edge=0.25, smudge=0.05, grain=(0.02, 1.6), worn_rough=0.42, extra=pebbled)
box = make('box', (0.030, 0.031, 0.031), (0.085, 0.083, 0.080), rough=0.50, wear=0.6, edge=0.3, smudge=0.05, grain=(0.02, 1.6), worn_rough=0.38, extra=pebbled)
rubber = make('rubber', (0.018, 0.018, 0.018), (0.05, 0.048, 0.046), rough=0.80, wear=0.5, edge=0.3, grain=(0.03, 1.4))
orange = make('orange', (0.62, 0.13, 0.02), rough=0.42, wear=0.0, edge=0.3)

GROUPS = {
    'metal': (SIZE, dict.fromkeys(('receiver', 'dust_cover', 'rear_block', 'trigger_guard', 'barrel', 'gas_block', 'gas_tube', 'bands', 'stock_metal'), blacked)
              | dict.fromkeys(('rear_sight', 'selector', 'mag_catch', 'muzzle_nut', 'front_base', 'front_sight', 'hammer'), matte)
              | dict.fromkeys(('bolt_carrier', 'bolt', 'trigger', 'recoil_guide', 'pins'), bright) | {'recoil_spring': spring}),
    'polymer': (SIZE, dict.fromkeys(('handguard_lower', 'handguard_upper', 'grip', 'stock'), polymer) | {'recoil_pad': rubber, 'mag_body': box, 'mag_floor': box, 'mag_follower': orange, 'mag_spring': spring}),
}
for group, (size, parts) in GROUPS.items():
    objects = [D[n] for n in parts]
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(parts[o.name])
    unwrap(objects, 5 / 2048)   # more, and all the small parts of the metal would not fit
    done = final(group, bake(group, objects, size))
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(done)
    say('baked', group)
D['markings_receiver'].data.materials.append(plain('markings', (0.34, 0.34, 0.34), 0.6))


# --- Tree of nodes. Every place is written on the whole weapon, `hang` turns it into the coordinates of the parent
def empty(name, at=(0, 0, 0), lean=0.0):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = at, (lean, 0, 0)
    return o


root = empty('saiga12')
empty('magazine', (0, *P.place(0.5, 0)[0]))
for i, (place, lean) in enumerate(P.stack()):
    empty(f'mag_round_{i + 1:02}', place, lean)
empty('socket_muzzle', (0, P.MUZZLE, 0))
empty('socket_chamber')
empty('socket_eject', (14, -36, 4))
empty('socket_mag', (0, *P.place(0.5, 0)[0]))
empty('socket_sight', (0, A.Y((806 + 1207) / 2), A.Z(158)))   # the top of the cover, half way along it, the same place as on the AK
TREE = {
    'receiver': 'pins rear_block selector trigger hammer trigger_guard mag_catch grip stock stock_metal recoil_pad markings_receiver socket_mag socket_eject',
    'barrel': 'muzzle_nut front_base front_sight gas_block bands handguard_lower socket_muzzle socket_chamber',
    'gas_tube': 'handguard_upper', 'dust_cover': 'socket_sight', 'rear_block': 'rear_sight',
    'magazine': 'mag_body mag_floor mag_follower mag_spring ' + ' '.join(f'mag_round_{i + 1:02}' for i in range(P.SHELLS)),
    'saiga12': 'receiver dust_cover barrel gas_tube bolt_carrier bolt recoil_guide recoil_spring magazine',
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
save('saiga-12', use_selection=True, export_image_format='WEBP', export_image_quality=92)
say('saiga-12', sum(len(o.data.polygons) for o in root.children_recursive if o.type == 'MESH'), 'faces')
