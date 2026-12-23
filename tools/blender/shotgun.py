"""Builds the Remington 870 and its 12 gauge shell as game models: python tools/blender/shotgun.py [texture size]
Needs the same packages as glock19.py. Makes models/pump-shotgun.gltf.json and models/shell-12.gltf.json with their textures.
Metres, muzzle to -Z, up +Y. Names of the parts: weapons/pump-shotgun/parts.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import shotgun_parts as P
from shapes import *
from save import save
from surface import make, plain, unwrap, bake, final

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects
for build in (P.receiver, P.trigger_guard, P.trigger, P.hammer, P.safety, P.slide_release, P.bolt, P.action_bars, P.lifter, P.barrel, P.front_sight, P.bead, P.mag_tube, P.mag_cap, P.mag_follower, P.mag_spring,
              P.forend, P.stock, P.recoil_pad, P.markings, P.shell):
    build()
say('shapes')


# --- Materials
def walnut(lean=0.0):
    """Oiled walnut: long dark figure along Y, leaned by some degrees, and open pores."""
    def paint(n, p):
        along = n.node('ShaderNodeMapping', Vector=n.at, Rotation=(math.radians(lean), 0, 0))
        stretched = lambda *scale: n.node('ShaderNodeMapping', Vector=along, Scale=scale)
        figure = n.noise(1.0, 5, stretched(0.11, 0.009, 0.11), 0.6)
        fibres = n.noise(1.0, 3, stretched(1.3, 0.03, 1.3), 0.6)
        pores = n.ramp(n.noise(1.0, 2, stretched(3.0, 0.09, 3.0)), 0.62, 0.72)
        c = n.colour((0.045, 0.018, 0.009), (0.185, 0.074, 0.028), n.ramp(figure, 0.34, 0.64))
        c = n.colour(c, (0.29, 0.13, 0.052), n.math('MULTIPLY', n.ramp(fibres, 0.52, 0.74), 0.35))
        c = n.colour(c, (0.025, 0.011, 0.006), n.math('MULTIPLY', pores, 0.65))
        c = n.colour(c, (0.42, 0.22, 0.10), n.math('MULTIPLY', p['rub'], 0.55))
        p['colour'] = c
        p['rough'] = n.math('ADD', p['rough'], n.math('ADD', n.math('MULTIPLY', pores, 0.16), n.math('MULTIPLY', p['rub'], 0.16)))
        p['normal'] = n.bump(n.math('SUBTRACT', n.math('MULTIPLY', fibres, 0.35), n.math('MULTIPLY', pores, 0.5)), 0.09, p['normal'])
    return paint


def powder(n, p):
    """Soot at the mouth of a fired hull."""
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    dark = n.math('MULTIPLY', n.ramp(n.math('ADD', y, n.math('MULTIPLY', n.noise(0.4, 4), 8.0)), 60.0, 72.0), 0.7)
    p['colour'] = n.colour(p['colour'], (0.035, 0.02, 0.018), dark)
    hull(n, p)


def hull(n, p):
    """Red plastic above the brass base."""
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    metal = n.math('LESS_THAN', y, 12.05)
    p['colour'] = n.colour(p['colour'], n.colour((0.60, 0.42, 0.17), (0.80, 0.62, 0.32), p['rub']), metal)
    p['metal'] = metal
    p['rough'] = n.math('SUBTRACT', p['rough'], n.math('MULTIPLY', metal, 0.12))


blued = make('blued', (0.085, 0.088, 0.098), (0.36, 0.36, 0.37), rough=0.36, metal=1.0, wear=0.6, edge=0.4, smudge=0.05, grain=(0.010, 2.6), worn_rough=0.28)
matte = make('matte', (0.060, 0.062, 0.066), (0.27, 0.27, 0.27), rough=0.50, metal=0.9, wear=0.55, edge=0.3, smudge=0.05, grain=(0.016, 2.0), worn_rough=0.36)
bright = make('bright', (0.50, 0.49, 0.48), (0.68, 0.67, 0.65), rough=0.26, metal=1.0, wear=0.6, edge=0.25, grain=(0.005, 3.0))
steel = make('steel', (0.20, 0.20, 0.21), (0.52, 0.51, 0.50), rough=0.34, metal=1.0, wear=0.9, edge=0.25, grain=(0.008, 3.0))
spring = make('spring', (0.24, 0.24, 0.25), (0.5, 0.5, 0.5), rough=0.32, metal=1.0, wear=0.3, edge=0)
brass = make('brass', (0.72, 0.52, 0.22), (0.86, 0.68, 0.36), rough=0.24, metal=1.0, wear=0.3, edge=0.1)
orange = make('orange', (0.62, 0.13, 0.02), rough=0.42, wear=0.0, edge=0.3)
wood = make('wood', (0.2, 0.08, 0.03), rough=0.38, wear=0.7, edge=0, smudge=0.05, worn_rough=0.48, extra=walnut())
wood_stock = make('wood_stock', (0.2, 0.08, 0.03), rough=0.36, wear=0.6, edge=0, smudge=0.05, worn_rough=0.46, extra=walnut(-14))
rubber = make('rubber', (0.022, 0.021, 0.021), (0.05, 0.048, 0.046), rough=0.78, wear=0.5, edge=0.3, grain=(0.03, 1.4))
red = make('red', (0.52, 0.022, 0.018), (0.66, 0.09, 0.07), rough=0.40, wear=0.25, edge=0.1, smudge=0.05, grain=(0.012, 1.6), extra=hull)
burnt = make('burnt', (0.46, 0.020, 0.016), (0.60, 0.09, 0.07), rough=0.44, wear=0.4, edge=0.1, smudge=0.07, grain=(0.012, 1.6), extra=powder)
nickel = make('nickel', (0.62, 0.58, 0.50), rough=0.26, metal=1.0, wear=0.0, edge=0.1)
lead = make('lead', (0.16, 0.16, 0.17), rough=0.5, metal=0.9, wear=0.3, edge=0)

GROUPS = {
    'metal': (SIZE, dict.fromkeys(('receiver', 'barrel', 'mag_tube', 'mag_cap'), blued) | dict.fromkeys(('trigger_guard', 'hammer', 'front_sight', 'slide_release'), matte)
              | {'trigger': steel, 'safety': steel, 'bolt': bright, 'action_bars': steel, 'lifter': steel, 'bead': brass, 'mag_follower': orange, 'mag_spring': spring}),
    'wood': (SIZE, {'forend': wood, 'stock': wood_stock, 'recoil_pad': rubber}),
    'shell': (SIZE // 2, {'case': red, 'primer': nickel, 'bullet': lead, 'case_fired': burnt}),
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


root = empty('shotgun')
empty('magazine', (0, P.FIRST, P.TUBE))
for i in range(P.SHELLS):
    empty(f'mag_round_{i + 1:02}', (0, P.FIRST + i * P.PITCH, P.TUBE))
empty('socket_muzzle', (0, P.MUZZLE, 0))
empty('socket_chamber')
empty('socket_eject', (14, -38, -2))
empty('socket_load', (0, -40, P.LOW))
TREE = {
    'receiver': 'trigger_guard trigger hammer safety slide_release stock recoil_pad markings_receiver socket_eject socket_load',
    'barrel': 'front_sight bead socket_muzzle socket_chamber',
    'action_bars': 'forend',
    'magazine': 'mag_tube mag_cap mag_follower mag_spring ' + ' '.join(f'mag_round_{i + 1:02}' for i in range(P.SHELLS)),
    'shotgun': 'receiver barrel bolt action_bars lifter magazine',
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

for top, name in ((root, 'pump-shotgun'), (round_root, 'shell-12')):
    bpy.ops.object.select_all(action='DESELECT')
    for o in (top, *top.children_recursive):
        o.select_set(True)
    save(name, use_selection=True, export_image_format='WEBP', export_image_quality=92)
    say(name, sum(len(o.data.polygons) for o in top.children_recursive if o.type == 'MESH'), 'faces')
if '--blend' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath='/tmp/shotgun.blend')
