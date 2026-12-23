"""Builds the Glock 19 Gen5 and the 9 mm round as game models: python tools/blender/glock19.py [texture size] [cz_p10c | walther_pdp]
With a name it builds another pistol on the same inside, with the same names, places and axes of parts, so that the mechanics, the grips and all moves of the hands fit it.
Its file says only what looks different: functions of the same names as in glock19_parts.py, its frame and `LOOK`, see cz_p10c.py. The round is made only with the Glock.
Needs: pip install bpy scikit-image shapely scipy fast-simplification
Makes models/glock-19.gltf.json and models/round-9mm.gltf.json with their textures. Metres, muzzle to -Z, up +Y. Names and axes of the parts: weapons/glock-19/parts.js"""
import importlib
import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import fast_simplification

import glock19_frame as frame_shape
import glock19_parts as P
from shapes import *
from save import save
from surface import make, plain, unwrap, bake, final

SIZE = int(next((a for a in sys.argv[1:] if a.isdigit()), 2048))
own = next((importlib.import_module(a) for a in sys.argv[1:] if not a.isdigit()), None)
LOOK = {   # what the file of another pistol may change
    'name': 'glock-19', 'frame': (0.026, 0.026, 0.027), 'frame_worn': (0.065, 0.065, 0.066), 'raised': (0.040, 0.040, 0.041),
    'slide': (0.058, 0.058, 0.060), 'slide_worn': (0.28, 0.28, 0.285), 'pattern': dict(pitch=2.3, edge=(0.33, 0.23), height=0.55, stagger=False),
    'barrel_size': 1, 'markings': (0.13, 0.13, 0.132), **(own.LOOK if own else {})
}
if own:
    frame_shape = own
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects

# --- Shapes
for build in ('slide front_sight rear_sight extractor back_plate striker striker_spring striker_safety barrel recoil locking_block rails '
              'slide_lock slide_stop pins magazine_catch trigger fire_control serial_plate magazine cartridge markings').split():
    if not (own and build == 'cartridge'):
        getattr(own, build, getattr(P, build))()
verts, faces = frame_shape.build(0.25)
detailed = add('frame_detailed', verts, faces)
for name, values in frame_shape.texture_mask(verts).items():
    detailed.data.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', values.astype(np.float32))
detailed.data.shade_smooth()
verts, faces = fast_simplification.simplify(verts.astype(np.float32), faces.astype(np.int32), target_count=44000)
low = finish(add('frame', verts, faces), 'frame', smooth=180)
low.data.shade_smooth()
say('shapes')


# --- Materials
def grip(n, p):
    """Small raised squares on the grip, a fine grain elsewhere."""
    pitch, edge, height, stagger = (LOOK['pattern'][k] for k in ('pitch', 'edge', 'height', 'stagger'))
    x, y, z = (n.node('ShaderNodeSeparateXYZ', i, Vector=n.at) for i in range(3))
    along = n.math('MULTIPLY', z, 1.08)
    across = n.math('SUBTRACT', y, n.math('MULTIPLY', z, P.SLOPE))
    def squares(u):
        if stagger:   # every other row is half a square aside
            u = n.math('ADD', u, n.math('MULTIPLY', n.math('MODULO', n.math('FLOOR', n.math('DIVIDE', n.math('ADD', along, 100 * pitch), pitch)), 2.0), pitch / 2))
        far = [n.math('ABSOLUTE', n.math('SUBTRACT', n.math('FRACT', n.math('DIVIDE', v, pitch)), 0.5)) for v in (u, along)]
        return n.ramp(n.math('MAXIMUM', *far), *edge)
    side, strap = (n.node('ShaderNodeAttribute', 'Fac', settings={'attribute_name': a}) for a in ('grip_side', 'grip_strap'))
    raised = n.math('ADD', n.math('MULTIPLY', squares(across), side), n.math('MULTIPLY', squares(x), strap))
    p['normal'] = n.bump(raised, height, p['normal'])
    p['rough'] = n.math('SUBTRACT', p['rough'], n.math('MULTIPLY', raised, 0.10))
    p['colour'] = n.colour(p['colour'], LOOK['raised'], n.math('MULTIPLY', raised, 0.7))


def inside_barrel(n, p):
    """The bore and the chamber are bare steel."""
    x, y, z = (n.node('ShaderNodeSeparateXYZ', i, Vector=n.at) for i in range(3))
    far = n.math('SQRT', n.math('ADD', n.math('MULTIPLY', x, x), n.math('POWER', n.math('SUBTRACT', z, 14.5), 2.0)))
    bare = n.ramp(far, 5.25, 5.1)
    p['colour'] = n.colour(p['colour'], (0.42, 0.42, 0.43), bare)
    p['rough'] = n.node('ShaderNodeMix', _0=bare, _2=p['rough'], _3=0.24)


def soot(n, p):
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    dark = n.math('MULTIPLY', n.ramp(n.math('ADD', y, n.math('MULTIPLY', n.noise(0.5, 4), 5.0)), 15.0, 21.0), 0.75)
    p['colour'] = n.colour(p['colour'], (0.10, 0.075, 0.05), dark)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', dark, 0.3))


polymer = dict(rough=0.60, wear=0.35, worn_rough=0.42, smudge=0.07)
slide_black = make('slide_black', LOOK['slide'], LOOK['slide_worn'], rough=0.42, metal=1.0, wear=0.55, edge=0.35, smudge=0.035, grain=(0.010, 5.0), worn_rough=0.32)
barrel_black = make('barrel_black', (0.085, 0.086, 0.090), (0.36, 0.36, 0.37), rough=0.33, metal=1.0, wear=0.7, edge=0.3, grain=(0.005, 5.0), extra=inside_barrel)
frame_black = make('frame_black', LOOK['frame'], LOOK['frame_worn'], edge=0, grain=(0.055, 1.9), extra=grip, **polymer)
black = make('black', (0.024, 0.024, 0.025), (0.06, 0.06, 0.06), edge=0.3, grain=(0.035, 2.2), **polymer)
smooth_black = make('smooth_black', (0.024, 0.024, 0.025), (0.06, 0.06, 0.06), rough=0.45, wear=0.3, edge=0.4, grain=(0.012, 2.0))
dark_steel = make('dark_steel', (0.050, 0.050, 0.053), (0.26, 0.26, 0.27), rough=0.44, metal=1.0, wear=0.45, edge=0.25, grain=(0.008, 4.0))
bright_steel = make('bright_steel', (0.50, 0.49, 0.47), (0.66, 0.65, 0.63), rough=0.32, metal=1.0, wear=0.6, edge=0.2, grain=(0.006, 3.0))
spring_steel = make('spring_steel', (0.30, 0.30, 0.31), (0.5, 0.5, 0.5), rough=0.30, metal=1.0, wear=0.3, edge=0)
orange = make('orange', (0.78, 0.17, 0.02), (0.85, 0.28, 0.08), rough=0.5, wear=0.3, edge=0.4, grain=(0.02, 2.0))
brass = make('brass', (0.76, 0.50, 0.19), (0.86, 0.64, 0.32), rough=0.24, metal=1.0, wear=0.4, edge=0.12, smudge=0.08)
copper = make('copper', (0.74, 0.36, 0.20), (0.84, 0.50, 0.32), rough=0.24, metal=1.0, wear=0.3, edge=0.1, smudge=0.07)
nickel = make('nickel', (0.62, 0.60, 0.55), rough=0.25, metal=1.0, wear=0.0, edge=0.1)
fired = make('fired', (0.66, 0.43, 0.17), (0.80, 0.58, 0.28), rough=0.32, metal=1.0, wear=0.5, edge=0.12, smudge=0.10, extra=soot)

GROUPS = {
    'slide': (SIZE, {'slide': slide_black, 'front_sight': black, 'rear_sight': black, 'extractor': slide_black, 'back_plate': black}),
    'frame': (SIZE, {'frame': frame_black, 'trigger': smooth_black, 'trigger_safety': smooth_black, 'mag_catch': black}),
    'barrel': (SIZE // LOOK['barrel_size'], {'barrel': barrel_black, 'recoil_rod': dark_steel, 'recoil_sleeve': dark_steel, 'recoil_spring': spring_steel, 'locking_block': dark_steel, 'rails': bright_steel,
               'slide_lock': dark_steel, 'slide_stop': dark_steel, 'pins': dark_steel, 'trigger_bar': bright_steel, 'connector': bright_steel, 'ejector': bright_steel, 'trigger_housing': black,
               'serial_plate': bright_steel, 'striker': bright_steel, 'striker_spring': spring_steel, 'striker_safety': bright_steel}),
    'magazine': (SIZE // 2, {'mag_body': black, 'mag_floor': black, 'mag_follower': orange, 'mag_spring': spring_steel}),
    'round': (SIZE // 2, {'case': brass, 'primer': nickel, 'bullet': copper, 'case_fired': fired}),
}
D['frame_detailed'].data.materials.append(frame_black)
if own:
    del GROUPS['round']
for group, (size, parts) in GROUPS.items():
    objects = [D[n] for n in parts]
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(parts[o.name])
    unwrap(objects, 6 / size)
    images = bake(group, objects, size, {'frame': detailed} if group == 'frame' else None)
    done = final(group, images)
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(done)
    say('baked', group)
bpy.data.objects.remove(detailed)
white = plain('white', (0.85, 0.86, 0.84), 0.55)
paint = plain('markings', LOOK['markings'], 0.7)
numbers = plain('numbers', (0.42, 0.42, 0.41), 0.6)
for n, m in (('front_sight_dot', white), ('rear_sight_outline', white), ('markings_slide', paint), ('markings_barrel', paint), ('markings_frame', paint), ('mag_numbers', numbers)):
    D[n].data.materials.append(m)

# --- Tree of nodes
def empty(name, at=(0, 0, 0), lean=0.0):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = at, (math.radians(lean), 0, 0)
    return o


root, magazine = empty('pistol'), empty('magazine', P.MAG, -P.LEAN)
for i, (x, down) in enumerate(P.stack()):
    # The base of the round, level with the barrel when the magazine is in
    o = empty(f'mag_round_{i + 1:02}', lean=P.LEAN - 1.5)
    o.location = Vector((x, -14.9 * math.cos(math.radians(P.LEAN)), -14.9 * math.sin(math.radians(P.LEAN)) - down))
    o.parent = magazine
TREE = {
    'slide': 'front_sight rear_sight extractor back_plate striker striker_spring striker_safety markings_slide',
    'frame': 'trigger trigger_bar connector ejector trigger_housing locking_block rails slide_lock slide_stop mag_catch pins serial_plate markings_frame',
    'trigger': 'trigger_safety', 'front_sight': 'front_sight_dot', 'rear_sight': 'rear_sight_outline', 'barrel': 'markings_barrel',
    'magazine': 'mag_body mag_floor mag_follower mag_spring mag_numbers', 'pistol': 'frame slide barrel recoil_rod recoil_sleeve recoil_spring magazine',
}
empty('socket_muzzle', (0, 101.7, 0)).parent = D['barrel']
empty('socket_chamber', (0, 0, 0)).parent = D['barrel']
empty('socket_eject', (9, 14, 5)).parent = D['slide']
empty('socket_mag', P.MAG, -P.LEAN).parent = D['frame']
for n, up in (('socket_muzzle', 'barrel'), ('socket_chamber', 'barrel')):
    D[n].location -= D[up].location
for up, names in TREE.items():
    for n in names.split():
        if up not in ('magazine', 'pistol'):
            D[n].location -= D[up].location if D[up].parent is None or up in ('frame', 'slide', 'barrel') else D[up].location + D[D[up].parent.name].location
        D[n].parent = D[up]
done = [(root, LOOK['name'])]
if not own:
    done.append((empty('round'), 'round-9mm'))
    for n in ('case', 'primer', 'bullet', 'case_fired'):
        D[n].parent = done[1][0]
for o in D:
    o.location *= 0.001
    if o.type == 'MESH':
        o.data.transform(Matrix.Scale(0.001, 4))


for top, name in done:
    bpy.ops.object.select_all(action='DESELECT')
    for o in (top, *top.children_recursive):
        o.select_set(True)
    save(name, use_selection=True, export_image_format='WEBP', export_image_quality=96)
    say(name, sum(len(o.data.polygons) for o in top.children_recursive if o.type == 'MESH'), 'faces')
