"""Builds the Colt 1911 and the .45 round as game models: python tools/blender/colt1911.py [texture size]
Needs the same packages as glock19.py. Makes models/colt-1911.gltf.json and models/round-45.gltf.json with their textures.
Metres, muzzle to -Z, up +Y. Names of the parts: weapons/colt-1911/parts.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import colt1911_parts as P
from shapes import *
from save import save
from surface import make, plain, unwrap, bake, final

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects
for build in (P.slide, P.front_sight, P.rear_sight, P.extractor, P.firing_pin, P.barrel, P.link, P.bushing, P.recoil, P.frame, P.grips, P.grip_screws, P.grip_safety, P.mainspring_housing, P.lanyard_loop, P.main_spring,
              P.slide_stop, P.thumb_safety, P.plunger_tube, P.magazine_catch, P.trigger, P.hammer, P.sear, P.disconnector, P.magazine, P.cartridge, P.markings):
    build()
say('shapes')


# --- Materials
def pyramids(n, u, v, size):
    """Small pyramids between two sets of lines, 1 on their tops."""
    far = [n.math('ABSOLUTE', n.math('SUBTRACT', n.math('FRACT', n.math('DIVIDE', a, size)), 0.5)) for a in (u, v)]
    return n.ramp(n.math('MAXIMUM', *far), 0.46, 0.12)


def along_grip(n):
    """Places along the grip and across it."""
    y, z = (n.node('ShaderNodeSeparateXYZ', i, Vector=n.at) for i in (1, 2))
    c, s = math.cos(math.radians(P.LEAN)), math.sin(math.radians(P.LEAN))
    return (n.math('ADD', n.math('MULTIPLY', z, c), n.math('MULTIPLY', y, s)), n.math('SUBTRACT', n.math('MULTIPLY', y, c), n.math('MULTIPLY', z, s)))


def checkering(n, p):
    """Long diamonds on the brown grips. Their tops are rubbed, dust stays between them."""
    up, across = along_grip(n)
    a, b = n.math('MULTIPLY', up, 0.52), n.math('MULTIPLY', across, 0.86)
    raised = pyramids(n, n.math('ADD', a, b), n.math('SUBTRACT', a, b), 1.45)
    mask = n.node('ShaderNodeAttribute', 'Fac', settings={'attribute_name': 'checkered'})
    p['normal'] = n.bump(n.math('MULTIPLY', raised, mask), 0.55, p['normal'])
    p['colour'] = n.colour(p['colour'], (0.020, 0.008, 0.006), n.math('MULTIPLY', mask, n.math('MULTIPLY', n.math('SUBTRACT', 1.0, raised), 0.75)))
    p['colour'] = n.colour(p['colour'], (0.115, 0.056, 0.035), n.math('MULTIPLY', mask, n.math('MULTIPLY', n.ramp(raised, 0.86, 1.0), 0.45)))
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', mask, n.math('MULTIPLY', n.math('SUBTRACT', 1.0, raised), 0.25)))


def rough_back(n, p):
    """Fine squares on the back of the grip."""
    up, _ = along_grip(n)
    x = n.node('ShaderNodeSeparateXYZ', 0, Vector=n.at)
    behind = n.ramp(n.node('ShaderNodeSeparateXYZ', 1, Vector=n.node('ShaderNodeNewGeometry', 'Normal')), -0.72, -0.82)
    raised = n.math('MULTIPLY', pyramids(n, x, up, 1.25), n.math('MULTIPLY', behind, n.ramp(n.math('ABSOLUTE', x), 6.8, 6.3)))
    p['normal'] = n.bump(raised, 0.35, p['normal'])


def phosphate(n, p):
    """A dull coat with a hint of green, uneven as it came from the bath."""
    patches = n.math('MULTIPLY', n.ramp(n.noise(0.05, 5), 0.42, 0.68), 0.5)
    p['colour'] = n.colour(p['colour'], (0.082, 0.088, 0.080), patches)


def soot(n, p):
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    dark = n.math('MULTIPLY', n.ramp(n.math('ADD', y, n.math('MULTIPLY', n.noise(0.5, 4), 5.0)), 18.0, 25.0), 0.75)
    p['colour'] = n.colour(p['colour'], (0.10, 0.075, 0.05), dark)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', dark, 0.3))


coat = dict(metal=1.0, wear=0.75, grain=(0.014, 3.5), smudge=0.05, worn_rough=0.33, extra=phosphate)
gray = make('gray', (0.092, 0.096, 0.100), (0.38, 0.38, 0.385), rough=0.47, edge=0.35, **coat)
levers = make('levers', (0.072, 0.075, 0.079), (0.40, 0.40, 0.40), rough=0.43, edge=0.25, **coat)
housing = make('housing', (0.088, 0.092, 0.095), (0.36, 0.36, 0.365), rough=0.48, metal=1.0, wear=0.6, edge=0.35, grain=(0.014, 3.5), worn_rough=0.34, extra=rough_back)
barrel_steel = make('barrel_steel', (0.27, 0.27, 0.28), (0.52, 0.51, 0.50), rough=0.30, metal=1.0, wear=0.7, edge=0.3, grain=(0.005, 5.0))
bright = make('bright', (0.46, 0.45, 0.44), (0.64, 0.63, 0.61), rough=0.32, metal=1.0, wear=0.6, edge=0.2, grain=(0.006, 3.0))
spring = make('spring', (0.26, 0.26, 0.27), (0.5, 0.5, 0.5), rough=0.30, metal=1.0, wear=0.3, edge=0)
plastic = make('plastic', (0.056, 0.025, 0.015), (0.125, 0.064, 0.040), rough=0.36, wear=0.5, edge=0.35, smudge=0.05, worn_rough=0.42, extra=checkering)
box_steel = make('box_steel', (0.115, 0.118, 0.125), (0.40, 0.40, 0.40), rough=0.36, metal=1.0, wear=0.7, edge=0.25, smudge=0.05, grain=(0.006, 4.0), worn_rough=0.30)
brass = make('brass', (0.76, 0.50, 0.19), (0.86, 0.64, 0.32), rough=0.24, metal=1.0, wear=0.4, edge=0.12, smudge=0.08)
copper = make('copper', (0.74, 0.36, 0.20), (0.84, 0.50, 0.32), rough=0.24, metal=1.0, wear=0.3, edge=0.1, smudge=0.07)
nickel = make('nickel', (0.62, 0.60, 0.55), rough=0.25, metal=1.0, wear=0.0, edge=0.1)
fired = make('fired', (0.66, 0.43, 0.17), (0.80, 0.58, 0.28), rough=0.32, metal=1.0, wear=0.5, edge=0.12, smudge=0.10, extra=soot)

GROUPS = {
    'slide': (SIZE, {'slide': gray, 'front_sight': levers, 'rear_sight': levers, 'extractor': levers, 'bushing': levers, 'recoil_plug': levers}),
    'frame': (SIZE, {'frame': gray, 'grip_safety': gray, 'mainspring_housing': housing} | dict.fromkeys(('slide_stop', 'thumb_safety', 'plunger_tube', 'mag_catch', 'trigger', 'hammer', 'lanyard_loop', 'grip_screws'), levers)),
    'grips': (SIZE, {'grips': plastic}),
    'barrel': (SIZE // 2, {'barrel': barrel_steel, 'recoil_spring': spring, 'main_spring': spring, 'firing_pin_spring': spring} | dict.fromkeys(('link', 'recoil_guide', 'firing_pin', 'firing_pin_stop', 'sear', 'disconnector', 'ejector'), bright)),
    'magazine': (SIZE // 2, {'mag_body': box_steel, 'mag_floor': box_steel, 'mag_follower': bright, 'mag_spring': spring}),
    'round': (SIZE // 2, {'case': brass, 'primer': nickel, 'bullet': copper, 'case_fired': fired}),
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
paint = plain('markings', (0.035, 0.036, 0.037), 0.6)
for n in ('markings_slide', 'markings_frame'):
    D[n].data.materials.append(paint)


# --- Tree of nodes. Every place is written on the whole weapon and turned into the coordinates of the parent, only what is in the magazine is written in it
def empty(name, at=(0, 0, 0), lean=0.0):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = at, (math.radians(lean), 0, 0)
    return o


root = empty('colt1911')
empty('magazine', P.MAG, -P.LEAN)
half = P.LONG / 2
c, s = math.cos(math.radians(P.LEAN)), math.sin(math.radians(P.LEAN))
for i, down in enumerate(P.stack()):
    empty(f'mag_round_{i + 1:02}', (0, -half * c, -half * s - down), P.LEAN).parent = D['magazine']
empty('socket_muzzle', (0, 127.6, 0))
empty('socket_chamber')
empty('socket_eject', (10, 16, 5))
empty('socket_mag', P.MAG, -P.LEAN)
TREE = {
    'slide': 'front_sight rear_sight extractor firing_pin firing_pin_spring firing_pin_stop bushing recoil_plug markings_slide socket_eject',
    'barrel': 'link socket_muzzle socket_chamber',
    'frame': 'grips grip_screws grip_safety mainspring_housing lanyard_loop main_spring slide_stop thumb_safety plunger_tube mag_catch trigger hammer sear disconnector ejector markings_frame socket_mag',
    'colt1911': 'frame slide barrel recoil_guide recoil_spring magazine',
}
PLACES = {o.name: o.location.copy() for o in D}
for up, names in TREE.items():
    for n in names.split():
        D[n].parent = D[up]
        D[n].location = PLACES[n] - PLACES[up]
for n in ('mag_body', 'mag_floor', 'mag_follower', 'mag_spring'):
    D[n].parent = D['magazine']
round_root = empty('round')
for n in ('case', 'primer', 'bullet', 'case_fired'):
    D[n].parent = round_root
for o in D:
    o.location *= 0.001
    if o.type == 'MESH':
        o.data.transform(Matrix.Scale(0.001, 4))

for top, name in ((root, 'colt-1911'), (round_root, 'round-45')):
    bpy.ops.object.select_all(action='DESELECT')
    for o in (top, *top.children_recursive):
        o.select_set(True)
    save(name, use_selection=True, export_image_format='WEBP', export_image_quality=94)
    say(name, sum(len(o.data.polygons) for o in top.children_recursive if o.type == 'MESH'), 'faces')
