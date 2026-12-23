"""Builds the Desert Eagle and the .50 AE round as game models: python tools/blender/deagle.py [texture size]
Needs the same packages as glock19.py. Makes models/desert-eagle.gltf.json and models/round-50ae.gltf.json with their textures.
Metres, muzzle to -Z, up +Y. Names of the parts: weapons/desert-eagle/parts.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import fast_simplification

import deagle_parts as P
from shapes import *
from save import save
from surface import attr, make, plain, unwrap, bake, final

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects
for build in (P.slide, P.rear_sight, P.safety, P.bolt, P.extractor, P.firing_pin, P.piston, P.barrel, P.front_sight, P.recoil, P.pins, P.slide_stop, P.barrel_lock, P.mag_catch,
              P.trigger, P.trigger_bar, P.hammer, P.magazine, P.cartridge, P.markings):
    build()
say('metal')
# Soft shapes: a fine mesh for the pictures, a light one for the game
fine = {}
for name, build, faces in (('frame', P.frame, 46000), ('grips', P.grips, 16000)):
    v, t = build(0.28 if SIZE > 1024 else 0.5)
    o = fine[name] = add(name + '_fine', v, t)
    if name == 'grips':
        for k, values in P.pebbles(v).items():
            o.data.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', values.astype(np.float32))
    o.data.shade_smooth()
    v, t = build(0.5)   # out of a finer one it would leave long triangles that cut corners
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=faces)
    finish(add(name, v, t), name, smooth=180).data.shade_smooth()
say('shapes')


# --- Materials
def pebbled(n, p):
    """Small irregular grains on the sides of the grip."""
    cells = n.node('ShaderNodeTexVoronoi', 'Distance', Vector=n.at, Scale=0.85, Randomness=1.0)
    grains = n.math('MULTIPLY', n.ramp(cells, 0.62, 0.22), attr(n, 'grip_side'))
    p['normal'] = n.bump(grains, 0.6, p['normal'])
    p['rough'] = n.math('SUBTRACT', p['rough'], n.math('MULTIPLY', grains, 0.12))
    p['colour'] = n.colour(p['colour'], (0.040, 0.040, 0.041), n.math('MULTIPLY', grains, 0.6))


def inside_barrel(n, p):
    """The bore is bare and a little sooty."""
    x, z = (n.node('ShaderNodeSeparateXYZ', i, Vector=n.at) for i in (0, 2))
    bare = n.ramp(n.math('SQRT', n.math('ADD', n.math('MULTIPLY', x, x), n.math('MULTIPLY', z, z))), 7.6, 7.3)
    p['colour'] = n.colour(p['colour'], (0.30, 0.29, 0.28), bare)
    p['rough'] = n.node('ShaderNodeMix', _0=bare, _2=p['rough'], _3=0.30)


def soot(n, p):
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    dark = n.math('MULTIPLY', n.ramp(n.math('ADD', y, n.math('MULTIPLY', n.noise(0.4, 4), 6.0)), 27.0, 35.0), 0.75)
    p['colour'] = n.colour(p['colour'], (0.10, 0.075, 0.05), dark)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', dark, 0.3))


CHROME, RUBBED = (0.50, 0.51, 0.525), (0.62, 0.62, 0.63)
polished = make('polished', CHROME, RUBBED, rough=0.24, metal=1.0, wear=0.35, edge=0.4, smudge=0.04, grain=(0.004, 2.0), worn_rough=0.22)
polished_barrel = make('polished_barrel', CHROME, RUBBED, rough=0.24, metal=1.0, wear=0.35, edge=0.4, smudge=0.04, grain=(0.004, 2.0), worn_rough=0.22, extra=inside_barrel)
satin = make('satin', (0.42, 0.43, 0.445), (0.58, 0.58, 0.59), rough=0.33, metal=1.0, wear=0.45, edge=0, smudge=0.05, grain=(0.012, 3.5), worn_rough=0.24)
satin_parts = make('satin_parts', (0.42, 0.43, 0.445), (0.58, 0.58, 0.59), rough=0.28, metal=1.0, wear=0.45, edge=0.3, smudge=0.05, grain=(0.008, 3.5), worn_rough=0.22)
steel = make('steel', (0.40, 0.40, 0.40), (0.62, 0.61, 0.60), rough=0.32, metal=1.0, wear=0.6, edge=0.25, grain=(0.006, 3.0))
dark = make('dark', (0.040, 0.040, 0.042), (0.26, 0.26, 0.27), rough=0.44, metal=1.0, wear=0.45, edge=0.25, grain=(0.008, 4.0))
spring = make('spring', (0.30, 0.30, 0.31), (0.5, 0.5, 0.5), rough=0.30, metal=1.0, wear=0.3, edge=0)
rubber = make('rubber', (0.020, 0.020, 0.021), (0.048, 0.048, 0.048), rough=0.62, wear=0.3, edge=0, smudge=0.07, grain=(0.03, 2.2), worn_rough=0.48, extra=pebbled)
black = make('black', (0.022, 0.022, 0.023), (0.06, 0.06, 0.06), rough=0.55, wear=0.3, edge=0.3, grain=(0.02, 2.2))
brass = make('brass', (0.76, 0.50, 0.19), (0.86, 0.64, 0.32), rough=0.24, metal=1.0, wear=0.4, edge=0.15, smudge=0.08)
copper = make('copper', (0.70, 0.34, 0.19), (0.84, 0.50, 0.32), rough=0.26, metal=1.0, wear=0.3, edge=0.15, smudge=0.07)
nickel = make('nickel', (0.62, 0.60, 0.55), rough=0.25, metal=1.0, wear=0.0, edge=0.1)
fired = make('fired', (0.66, 0.43, 0.17), (0.80, 0.58, 0.28), rough=0.32, metal=1.0, wear=0.5, edge=0.15, smudge=0.10, extra=soot)

GROUPS = {
    'slide': (SIZE, {'slide': polished, 'rear_sight': dark, 'safety': satin_parts, 'hammer': satin_parts}),
    'frame': (SIZE, {'frame': satin, 'grips': rubber}),
    'barrel': (SIZE, {'barrel': polished_barrel, 'front_sight': dark, 'bolt': steel, 'extractor': steel, 'firing_pin': steel, 'piston': steel, 'recoil_rods': steel, 'recoil_springs': spring, 'pins': satin_parts,
                      'slide_stop': satin_parts, 'barrel_lock': satin_parts, 'mag_catch': satin_parts, 'trigger': satin_parts, 'trigger_bar': steel}),
    'magazine': (SIZE // 2, {'mag_body': satin_parts, 'mag_floor': satin_parts, 'mag_follower': black, 'mag_spring': spring}),
    'round': (SIZE // 2, {'case': brass, 'primer': nickel, 'bullet': copper, 'case_fired': fired}),
}
fine['frame'].data.materials.append(satin)
fine['grips'].data.materials.append(rubber)
for group, (size, parts) in GROUPS.items():
    objects = [D[n] for n in parts]
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(parts[o.name])
    unwrap(objects, 6 / size)
    done = final(group, bake(group, objects, size, fine if group == 'frame' else None))
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(done)
    say('baked', group)
for o in fine.values():
    D.remove(o)
engraved, printed = plain('engraved', (0.10, 0.10, 0.105), 0.6), plain('printed', (0.11, 0.11, 0.112), 0.6)
for n, m in (('markings_slide', engraved), ('markings_frame', engraved), ('markings_grips', printed)):
    D[n].data.materials.append(m)


# --- Tree of nodes. Every place is written on the whole weapon, `hang` turns it into the coordinates of the parent
def empty(name, at=(0, 0, 0), lean=0.0):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = at, (math.radians(lean), 0, 0)
    return o


root, magazine = empty('desert_eagle'), empty('magazine', P.MAG, -P.LEAN)
for i, down in enumerate(P.stack()):
    # The base of the round, its nose a little up in the pistol
    lean = math.radians(P.LEAN)
    o = empty(f'mag_round_{i + 1:02}', (0, -20.5 * math.cos(lean), -20.5 * math.sin(lean) - down), P.LEAN + 3)
    o.parent = magazine
empty('socket_muzzle', (0, P.Y(1223) - 0.5, 0))
empty('socket_chamber')
empty('socket_eject', (8, -20, 9))
empty('socket_mag', P.MAG, -P.LEAN)
empty('socket_sight', (0, P.RAIL_AT, 15.7))   # the top of the rail, its middle groove
TREE = {
    'slide': 'rear_sight safety markings_slide', 'bolt': 'extractor', 'barrel': 'front_sight socket_muzzle socket_chamber socket_sight',
    'frame': 'grips pins slide_stop barrel_lock mag_catch trigger trigger_bar hammer markings_frame socket_mag socket_eject', 'grips': 'markings_grips',
    'desert_eagle': 'frame slide bolt firing_pin piston barrel recoil_rods recoil_springs magazine',
}
PLACES = {o.name: o.location.copy() for o in D}
for up, names in TREE.items():
    for n in names.split():
        D[n].parent = D[up]
        D[n].location = PLACES[n] - PLACES[up]
for n in ('mag_body', 'mag_floor', 'mag_follower', 'mag_spring'):   # already in the coordinates of the magazine
    D[n].parent = magazine
round_root = empty('round')
for n in ('case', 'primer', 'bullet', 'case_fired'):
    D[n].parent = round_root
UNIT = 0.001 * 0.85   # smaller than the real one, which looks far too big in the hands of the game. SIZE in weapons/desert-eagle/mechanics.js is the same number
for o in D:
    o.location *= UNIT
    if o.type == 'MESH':
        o.data.transform(Matrix.Scale(UNIT, 4))

for top, name in ((root, 'desert-eagle'), (round_root, 'round-50ae')):
    bpy.ops.object.select_all(action='DESELECT')
    for o in (top, *top.children_recursive):
        o.select_set(True)
    save(name, use_selection=True, export_image_format='WEBP', export_image_quality=94)
    say(name, sum(len(o.data.polygons) for o in top.children_recursive if o.type == 'MESH'), 'faces')
