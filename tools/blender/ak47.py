"""Builds the AK-47 and the 7.62 x 39 round as game models: python tools/blender/ak47.py [texture size]
Needs the same packages as glock19.py. Makes models/ak-47.gltf.json and models/round-762.gltf.json with their textures.
Metres, muzzle to -Z, up +Y. Names of the parts: weapons/ak-47/parts.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import ak47_parts as P
from shapes import *
from save import save
from surface import make, plain, unwrap, bake, final

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects
for build in (P.receiver, P.pins, P.dust_cover, P.rear_block, P.rear_sight, P.selector, P.barrel, P.muzzle_nut, P.front_base, P.front_sight, P.gas_block, P.gas_tube, P.cleaning_rod, P.bands,
              P.bolt_carrier, P.bolt, P.recoil, P.trigger, P.hammer, P.trigger_guard, P.mag_catch, P.handguard_lower, P.handguard_upper, P.grip, P.stock, P.stock_metal, P.magazine, P.cartridge, P.markings):
    build()
say('shapes')


# --- Materials
def timber(lean=0.0):
    """Red shellac over wood. The grain runs along Y, leaned by some degrees."""
    def paint(n, p):
        along = n.node('ShaderNodeMapping', Vector=n.at, Rotation=(math.radians(lean), 0, 0))
        stretched = lambda *scale: n.node('ShaderNodeMapping', Vector=along, Scale=scale)
        wave = n.noise(0.02, 2, along)
        rings = n.noise(1.0, 4, stretched(0.26, 0.013, 0.26), 0.62)
        fibres = n.noise(1.0, 3, stretched(1.5, 0.035, 1.5), 0.6)
        pores = n.ramp(n.noise(1.0, 2, stretched(3.2, 0.10, 3.2)), 0.63, 0.72)
        c = n.colour((0.090, 0.022, 0.008), (0.31, 0.082, 0.021), n.ramp(rings, 0.28, 0.70))
        c = n.colour(c, (0.50, 0.17, 0.045), n.math('MULTIPLY', n.ramp(fibres, 0.50, 0.72), 0.45))
        c = n.colour(c, (0.055, 0.014, 0.006), n.math('MULTIPLY', n.ramp(wave, 0.52, 0.75), 0.55))
        c = n.colour(c, (0.035, 0.012, 0.006), n.math('MULTIPLY', pores, 0.6))
        # Dark where hands and grease stay, lighter where the shellac is rubbed off
        stain = n.math('MULTIPLY', n.ramp(n.noise(0.06, 5), 0.60, 0.74), 0.5)
        c = n.colour(c, (0.040, 0.014, 0.008), stain)
        c = n.colour(c, (0.42, 0.19, 0.075), n.math('MULTIPLY', p['rub'], 0.7))
        p['colour'] = c
        p['rough'] = n.math('ADD', p['rough'], n.math('ADD', n.math('MULTIPLY', pores, 0.15), n.math('MULTIPLY', p['rub'], 0.18)))
        dents = n.ramp(n.noise(0.16, 2), 0.70, 0.80)
        p['normal'] = n.bump(n.math('SUBTRACT', n.math('SUBTRACT', n.math('MULTIPLY', fibres, 0.4), n.math('MULTIPLY', pores, 0.5)), dents), 0.10, p['normal'])
    return paint


def aged(rust):
    """Old bluing: brown stains and spots of rust."""
    def paint(n, p):
        spots = n.math('MULTIPLY', n.ramp(n.math('ADD', n.math('MULTIPLY', n.noise(0.07, 5), 0.6), n.math('MULTIPLY', n.noise(0.7, 4), 0.4)), 0.53, 0.68), rust)
        p['colour'] = n.colour(p['colour'], (0.105, 0.048, 0.026), spots)
        p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', spots, 0.22))
        p['metal'] = n.math('SUBTRACT', 1.0, n.math('MULTIPLY', spots, 0.75))
    return paint


def soot(n, p):
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    dark = n.math('MULTIPLY', n.ramp(n.math('ADD', y, n.math('MULTIPLY', n.noise(0.5, 4), 6.0)), 31.0, 41.0), 0.75)
    p['colour'] = n.colour(p['colour'], (0.07, 0.055, 0.045), dark)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', dark, 0.3))


blued = make('blued', (0.150, 0.155, 0.168), (0.40, 0.40, 0.41), rough=0.40, metal=1.0, wear=0.8, edge=0.4, smudge=0.04, grain=(0.012, 2.5), worn_rough=0.30, extra=aged(0.22))
dark = make('dark', (0.105, 0.108, 0.117), (0.36, 0.36, 0.37), rough=0.42, metal=1.0, wear=0.7, edge=0.3, smudge=0.06, grain=(0.010, 3.0), worn_rough=0.30, extra=aged(0.2))
stamped = make('stamped', (0.125, 0.115, 0.115), (0.30, 0.285, 0.275), rough=0.46, metal=1.0, wear=0.7, edge=0.35, smudge=0.07, grain=(0.016, 2.0), worn_rough=0.34, extra=aged(0.6))
bright = make('bright', (0.46, 0.45, 0.44), (0.64, 0.63, 0.61), rough=0.32, metal=1.0, wear=0.6, edge=0.25, grain=(0.006, 3.0))
spring = make('spring', (0.24, 0.24, 0.25), (0.5, 0.5, 0.5), rough=0.32, metal=1.0, wear=0.3, edge=0)
wood = make('wood', (0.3, 0.1, 0.03), rough=0.36, wear=0.6, edge=0, smudge=0.05, worn_rough=0.45, extra=timber())
wood_stock = make('wood_stock', (0.3, 0.1, 0.03), rough=0.36, wear=0.6, edge=0, smudge=0.05, worn_rough=0.45, extra=timber(-11))
wood_grip = make('wood_grip', (0.3, 0.1, 0.03), rough=0.36, wear=0.6, edge=0, smudge=0.05, worn_rough=0.45, extra=timber(-64))
lacquer = make('lacquer', (0.115, 0.120, 0.070), (0.32, 0.30, 0.22), rough=0.30, metal=0.8, wear=0.35, edge=0.12, smudge=0.05)
copper = make('copper', (0.70, 0.35, 0.20), (0.84, 0.50, 0.32), rough=0.26, metal=1.0, wear=0.3, edge=0.1, smudge=0.07)
primer = make('primer', (0.62, 0.45, 0.20), rough=0.28, metal=1.0, wear=0.0, edge=0.1)
fired = make('fired', (0.105, 0.108, 0.065), (0.32, 0.30, 0.22), rough=0.36, metal=0.8, wear=0.5, edge=0.12, smudge=0.08, extra=soot)

GROUPS = {
    'receiver': (SIZE, dict.fromkeys(('receiver', 'dust_cover', 'rear_block', 'trigger_guard', 'stock_metal'), blued) | dict.fromkeys(('rear_sight', 'selector', 'mag_catch'), dark) | {'pins': bright}),
    'barrel': (SIZE, dict.fromkeys(('barrel', 'gas_block', 'gas_tube', 'bands'), blued) | dict.fromkeys(('muzzle_nut', 'front_base', 'front_sight', 'cleaning_rod', 'hammer'), dark)
               | dict.fromkeys(('bolt_carrier', 'bolt', 'trigger', 'recoil_guide'), bright) | {'recoil_spring': spring}),
    'wood': (SIZE, {'handguard_lower': wood, 'handguard_upper': wood, 'grip': wood_grip, 'stock': wood_stock}),
    'magazine': (SIZE, {'mag_body': stamped, 'mag_floor': stamped, 'mag_follower': dark, 'mag_spring': spring}),
    'round': (SIZE // 2, {'case': lacquer, 'primer': primer, 'bullet': copper, 'case_fired': fired}),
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
D['markings_receiver'].data.materials.append(plain('markings', (0.30, 0.30, 0.30), 0.6))


# --- Tree of nodes. Every place is written on the whole weapon, `hang` turns it into the coordinates of the parent
def empty(name, at=(0, 0, 0), lean=0.0):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = at, (lean, 0, 0)
    return o


root = empty('ak47')
empty('magazine', (0, *P.place(0.5, 0)[0]))
for i, (place, lean, size) in enumerate(P.stack()):
    empty(f'mag_round_{i + 1:02}', place, lean).scale = (1, size, 1)
empty('socket_muzzle', (0, P.Y(73.6), 0))
empty('socket_chamber')
empty('socket_eject', (12, P.Y(880), P.Z(200)))
empty('socket_mag', (0, *P.place(0.5, 0)[0]))
empty('socket_sight', (0, P.Y((806 + 1207) / 2), P.Z(158)))   # the top of the cover, half way along it
TREE = {
    'receiver': 'pins rear_block selector trigger hammer trigger_guard mag_catch grip stock stock_metal markings_receiver socket_mag socket_eject',
    'barrel': 'muzzle_nut front_base front_sight gas_block cleaning_rod bands handguard_lower socket_muzzle socket_chamber',
    'gas_tube': 'handguard_upper', 'dust_cover': 'socket_sight', 'rear_block': 'rear_sight',
    'magazine': 'mag_body mag_floor mag_follower mag_spring ' + ' '.join(f'mag_round_{i + 1:02}' for i in range(30)),
    'ak47': 'receiver dust_cover barrel gas_tube bolt_carrier bolt recoil_guide recoil_spring magazine',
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

for top, name in ((root, 'ak-47'), (round_root, 'round-762')):
    bpy.ops.object.select_all(action='DESELECT')
    for o in (top, *top.children_recursive):
        o.select_set(True)
    save(name, use_selection=True, export_image_format='WEBP', export_image_quality=92)
    say(name, sum(len(o.data.polygons) for o in top.children_recursive if o.type == 'MESH'), 'faces')
