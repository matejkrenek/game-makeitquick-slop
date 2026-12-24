"""Builds the SSG 10 sniper rifle with its scope and the .300 round as game models: python tools/blender/ssg10.py [texture size]
Needs the same packages as glock19.py. Makes models/ssg10.gltf.json and models/round-300.gltf.json with their textures.
Metres, muzzle to -Z, up +Y. Names of the parts: weapons/ssg10/parts.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import ssg10_parts as P
from shapes import *
from save import save
from surface import make, plain, unwrap, bake, final

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects
for build in (P.receiver, P.barrel, P.bolt, P.bolt_handle, P.bolt_shroud, P.chassis, P.forend, P.trigger, P.mag_catch, P.safety, P.grip, P.stock_hinge, P.stock, P.butt_pad, P.cheek_rest,
              P.magazine, P.scope, P.scope_mount, P.cartridge, P.markings):
    build()
    say(build.__name__)


# --- Materials
def soot(n, p):
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    dark = n.math('MULTIPLY', n.ramp(n.math('ADD', y, n.math('MULTIPLY', n.noise(0.5, 4), 6.0)), 58.0, 70.0), 0.75)
    p['colour'] = n.colour(p['colour'], (0.07, 0.055, 0.045), dark)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', dark, 0.3))


anodised = make('anodised', (0.030, 0.031, 0.034), (0.20, 0.20, 0.21), rough=0.50, metal=0.55, wear=0.42, edge=0.5, smudge=0.05, grain=(0.012, 3.2), worn_rough=0.36)
steel = make('steel', (0.050, 0.052, 0.057), (0.30, 0.30, 0.31), rough=0.40, metal=0.9, wear=0.5, edge=0.4, smudge=0.05, grain=(0.008, 3.0), worn_rough=0.30)
bright = make('bright', (0.56, 0.56, 0.57), (0.72, 0.71, 0.70), rough=0.25, metal=1.0, wear=0.5, edge=0.25, grain=(0.005, 3.0))
gold = make('gold', (0.60, 0.36, 0.085), (0.78, 0.60, 0.32), rough=0.30, metal=1.0, wear=0.35, edge=0.3, smudge=0.05, grain=(0.005, 3.0))
rubber = make('rubber', (0.013, 0.013, 0.014), (0.05, 0.05, 0.05), rough=0.80, wear=0.4, edge=0.4, smudge=0.06, grain=(0.03, 2.2), worn_rough=0.7)
polymer = make('polymer', (0.016, 0.0165, 0.018), (0.055, 0.055, 0.058), rough=0.62, wear=0.5, edge=0.3, smudge=0.06, grain=(0.045, 1.7), worn_rough=0.5)
grey = make('grey', (0.085, 0.087, 0.090), (0.26, 0.26, 0.26), rough=0.50, metal=0.5, wear=0.55, edge=0.4, smudge=0.06, grain=(0.014, 2.4), worn_rough=0.4)
optic = make('optic', (0.020, 0.0205, 0.022), (0.15, 0.15, 0.16), rough=0.44, metal=0.5, wear=0.30, edge=0.35, smudge=0.05, grain=(0.006, 4.0), worn_rough=0.34)
spring = make('spring', (0.24, 0.24, 0.25), (0.5, 0.5, 0.5), rough=0.32, metal=1.0, wear=0.3, edge=0)
brass = make('brass', (0.66, 0.43, 0.15), (0.80, 0.60, 0.30), rough=0.24, metal=1.0, wear=0.3, edge=0.12, smudge=0.06)
copper = make('copper', (0.62, 0.30, 0.17), (0.80, 0.48, 0.30), rough=0.26, metal=1.0, wear=0.3, edge=0.1, smudge=0.07)
primer = make('primer', (0.62, 0.55, 0.42), rough=0.28, metal=1.0, wear=0.0, edge=0.1)
fired = make('fired', (0.56, 0.36, 0.13), (0.72, 0.53, 0.27), rough=0.32, metal=1.0, wear=0.5, edge=0.12, smudge=0.08, extra=soot)

GROUPS = {
    'metal': (SIZE, dict.fromkeys(('receiver', 'barrel', 'bolt_handle'), steel) | dict.fromkeys(('bolt_knob', 'bolt_shroud'), gold) | dict.fromkeys(('bolt', 'striker'), bright)
              | {'trigger': steel, 'mag_catch': steel, 'safety': steel, 'mag_body': grey, 'mag_floor': grey, 'mag_follower': steel, 'mag_spring': spring}),
    'chassis': (SIZE, dict.fromkeys(('chassis', 'forend', 'stock_hinge', 'stock'), anodised) | {'grip': polymer, 'butt_pad': rubber, 'cheek_rest': polymer}),
    'scope': (SIZE, dict.fromkeys(('scope_body', 'scope_zoom', 'scope_elevation', 'scope_windage', 'scope_focus'), optic) | {'scope_mount': anodised}),
    'round': (SIZE // 2, {'case': brass, 'primer': primer, 'bullet': copper, 'case_fired': fired}),
}
for group, (size, parts) in GROUPS.items():
    objects = [D[n] for n in parts]
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(parts[o.name])
    unwrap(objects, 4 / size)
    done = final(group, bake(group, objects, size))
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(done)
    say('baked', group)
D['markings_chassis'].data.materials.append(plain('markings', (0.34, 0.34, 0.34), 0.6))
D['scope_glass'].data.materials.append(plain('lens', (0.030, 0.018, 0.055), 0.04, 0.6))


# --- Tree of nodes. Every place is written on the whole weapon, the code below turns it into the coordinates of the parent
def empty(name, at=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location = at
    return o


root = empty('ssg10')
empty('magazine', (0, -50, -60))
for i, place in enumerate(P.stack()):
    empty(f'mag_round_{i + 1:02}', place)
empty('scope', (0, -45, P.EYE))
empty('socket_muzzle', (0, 447, 0))
empty('socket_chamber')
empty('socket_eject', (12, -46, 4))
empty('socket_mag', (0, -50, -60))
TREE = {
    'chassis': 'forend trigger mag_catch safety grip stock_hinge markings_chassis socket_mag',
    'stock_hinge': 'stock', 'stock': 'butt_pad cheek_rest',
    'receiver': 'socket_eject', 'barrel': 'socket_muzzle socket_chamber',
    'bolt_handle': 'bolt_knob', 'bolt_shroud': 'striker',
    'scope': 'scope_body scope_zoom scope_elevation scope_windage scope_focus scope_mount scope_glass',
    'magazine': 'mag_body mag_floor mag_follower mag_spring ' + ' '.join(f'mag_round_{i + 1:02}' for i in range(P.ROUNDS)),
    'ssg10': 'chassis receiver barrel bolt bolt_handle bolt_shroud magazine scope',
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

for top, name in ((root, 'ssg10'), (round_root, 'round-300')):
    bpy.ops.object.select_all(action='DESELECT')
    for o in (top, *top.children_recursive):
        o.select_set(True)
    save(name, use_selection=True, export_image_format='WEBP', export_image_quality=92)
    say(name, sum(len(o.data.polygons) for o in top.children_recursive if o.type == 'MESH'), 'faces')
for o in root.children_recursive:
    if o.type == 'MESH':
        say(o.name, len(o.data.polygons))
