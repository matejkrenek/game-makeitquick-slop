"""Builds the M79 grenade launcher and its 40 mm grenade as game models: python tools/blender/m79.py [texture size]
Needs the same packages as glock19.py. Makes models/m79.gltf.json and models/round-40mm.gltf.json with their textures.
Metres, muzzle to -Z, up +Y. Names of the parts: weapons/m79/parts.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import m79_parts as P
from shapes import *
from save import save
from surface import make, plain, unwrap, bake, final

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 2048
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects
for build in (P.receiver, P.latch, P.safety, P.trigger_guard, P.trigger, P.hammer, P.stock, P.recoil_pad, P.barrel, P.front_sight, P.rear_sight, P.leaf, P.forend, P.forend_screw, P.extractor, P.markings, P.grenade):
    build()
say('shapes')


# --- Materials
def walnut(lean=0.0):
    """Oiled walnut, lighter and redder than that of the shotgun: long dark figure along Y, leaned by some degrees, and open pores."""
    def paint(n, p):
        along = n.node('ShaderNodeMapping', Vector=n.at, Rotation=(math.radians(lean), 0, 0))
        stretched = lambda *scale: n.node('ShaderNodeMapping', Vector=along, Scale=scale)
        figure = n.noise(1.0, 5, stretched(0.10, 0.010, 0.10), 0.6)
        fibres = n.noise(1.0, 3, stretched(1.3, 0.03, 1.3), 0.6)
        pores = n.ramp(n.noise(1.0, 2, stretched(3.0, 0.09, 3.0)), 0.62, 0.72)
        c = n.colour((0.075, 0.027, 0.012), (0.27, 0.105, 0.036), n.ramp(figure, 0.34, 0.64))
        c = n.colour(c, (0.37, 0.165, 0.062), n.math('MULTIPLY', n.ramp(fibres, 0.52, 0.74), 0.35))
        c = n.colour(c, (0.035, 0.015, 0.008), n.math('MULTIPLY', pores, 0.6))
        c = n.colour(c, (0.48, 0.27, 0.13), n.math('MULTIPLY', p['rub'], 0.55))
        p['colour'] = c
        p['rough'] = n.math('ADD', p['rough'], n.math('ADD', n.math('MULTIPLY', pores, 0.16), n.math('MULTIPLY', p['rub'], 0.16)))
        p['normal'] = n.bump(n.math('SUBTRACT', n.math('MULTIPLY', fibres, 0.35), n.math('MULTIPLY', pores, 0.5)), 0.09, p['normal'])
    return paint


def grenade(n, p):
    """Green body, a copper band that the grooves bite into, a golden nose."""
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    nose, band = n.math('GREATER_THAN', y, 71.2), n.math('MULTIPLY', n.math('GREATER_THAN', y, 46.8), n.math('LESS_THAN', y, 52.0))
    line = n.math('MULTIPLY', n.math('GREATER_THAN', y, 57.0), n.math('LESS_THAN', y, 59.4))
    p['colour'] = n.colour(p['colour'], (0.60, 0.42, 0.05), line)
    p['colour'] = n.colour(p['colour'], n.colour((0.42, 0.17, 0.07), (0.70, 0.36, 0.19), p['rub']), band)
    p['colour'] = n.colour(p['colour'], n.colour((0.62, 0.40, 0.10), (0.84, 0.66, 0.34), p['rub']), nose)
    p['metal'] = n.math('MAXIMUM', nose, band)
    p['rough'] = n.math('SUBTRACT', p['rough'], n.math('MULTIPLY', p['metal'], 0.16))


def powder(n, p):
    """Soot at the mouth of a fired case."""
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    dark = n.math('MULTIPLY', n.ramp(n.math('ADD', y, n.math('MULTIPLY', n.noise(0.3, 4), 14.0)), 36.0, 52.0), 0.8)
    p['colour'] = n.colour(p['colour'], (0.03, 0.028, 0.026), dark)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', dark, 0.25))


park = make('park', (0.070, 0.073, 0.075), (0.30, 0.30, 0.30), rough=0.46, metal=0.95, wear=0.6, edge=0.4, smudge=0.06, grain=(0.014, 2.2), worn_rough=0.32)
tube = make('tube', (0.052, 0.054, 0.058), (0.33, 0.33, 0.34), rough=0.42, metal=0.95, wear=0.5, edge=0.35, smudge=0.06, grain=(0.012, 2.4), worn_rough=0.30)
steel = make('steel', (0.20, 0.20, 0.21), (0.52, 0.51, 0.50), rough=0.34, metal=1.0, wear=0.9, edge=0.25, grain=(0.008, 3.0))
wood = make('wood', (0.2, 0.08, 0.03), rough=0.40, wear=0.7, edge=0, smudge=0.05, worn_rough=0.50, extra=walnut())
wood_stock = make('wood_stock', (0.2, 0.08, 0.03), rough=0.38, wear=0.6, edge=0, smudge=0.05, worn_rough=0.48, extra=walnut(-14))
rubber = make('rubber', (0.022, 0.021, 0.021), (0.05, 0.048, 0.046), rough=0.78, wear=0.5, edge=0.3, grain=(0.03, 1.4))
alloy = make('alloy', (0.50, 0.50, 0.49), (0.72, 0.72, 0.71), rough=0.36, metal=1.0, wear=0.5, edge=0.25, smudge=0.06, grain=(0.006, 2.0))
burnt = make('burnt', (0.42, 0.41, 0.39), (0.64, 0.63, 0.61), rough=0.40, metal=1.0, wear=0.5, edge=0.25, smudge=0.08, grain=(0.006, 2.0), extra=powder)
brass = make('brass', (0.72, 0.52, 0.22), (0.86, 0.68, 0.36), rough=0.26, metal=1.0, wear=0.3, edge=0.1)
olive = make('olive', (0.062, 0.078, 0.034), (0.17, 0.18, 0.12), rough=0.50, wear=0.5, edge=0.3, smudge=0.05, grain=(0.01, 1.8), extra=grenade)

GROUPS = {
    'metal': (SIZE, dict.fromkeys(('receiver', 'trigger_guard', 'latch', 'safety', 'rear_sight', 'front_sight', 'leaf'), park) | {'barrel': tube, 'trigger': steel, 'hammer': steel, 'extractor': steel, 'forend_screw': steel}),
    'wood': (SIZE, {'forend': wood, 'stock': wood_stock, 'recoil_pad': rubber}),
    'round': (SIZE // 2, {'case': alloy, 'primer': brass, 'bullet': olive, 'case_fired': burnt}),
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
D['markings_receiver'].data.materials.append(plain('markings', (0.34, 0.33, 0.31), 0.5))


# --- Tree of nodes. Every place is written on the whole weapon, `hang` turns it into the coordinates of the parent
def empty(name, at=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location = at
    return o


root = empty('m79')
empty('crane', (0, *P.HINGE))        # turns with the barrel
empty('mag_round_01')
empty('loader')                      # a grenade in the hand
empty('load_round_01')
empty('socket_muzzle', (0, P.MUZZLE, 0))
empty('socket_chamber')
empty('socket_eject', (0, -4, 4))
TREE = {
    'receiver': 'trigger_guard trigger hammer latch safety stock recoil_pad markings_receiver',
    'barrel': 'front_sight rear_sight leaf forend forend_screw socket_muzzle socket_chamber socket_eject',
    'crane': 'barrel extractor mag_round_01',
    'loader': 'load_round_01',
    'm79': 'receiver crane loader',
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

for top, name in ((root, 'm79'), (round_root, 'round-40mm')):
    bpy.ops.object.select_all(action='DESELECT')
    for o in (top, *top.children_recursive):
        o.select_set(True)
    save(name, use_selection=True, export_image_format='WEBP', export_image_quality=92)
    say(name, sum(len(o.data.polygons) for o in top.children_recursive if o.type == 'MESH'), 'faces')
if '--blend' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath='/tmp/m79.blend')
