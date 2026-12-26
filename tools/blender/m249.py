"""Builds the M249 and its round with a link as game models: python tools/blender/m249.py [texture size]
Needs the same packages as glock19.py. Makes models/m249.gltf.json and models/round-556-link.gltf.json with their textures.
Metres, muzzle to -Z, up +Y. Names of the parts: weapons/m249/parts.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import m249_parts as P
from shapes import *
from save import save
from surface import make, plain, unwrap, bake, final

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)

reset()
D = bpy.data.objects
for build in (P.receiver, P.pins, P.feed_tray, P.mag_well, P.feed_cover, P.cover_rail, P.rear_sight, P.barrel, P.flash_hider, P.gas_block, P.front_sight, P.gas_tube, P.heat_shield, P.handguard, P.bipod, P.carry_handle,
              P.bolt, P.recoil, P.charging_handle, P.trigger, P.sear, P.trigger_guard, P.safety, P.grip, P.stock, P.butt_plate, P.magazine, P.cartridge, P.link, P.markings, P.markings_box):
    build()
    say(build.__name__)


# --- Materials
def dust(n, p):
    """Gray where the coat is thin, a little sand in the corners."""
    patches = n.math('MULTIPLY', n.ramp(n.noise(0.05, 5), 0.44, 0.72), 0.5)
    p['colour'] = n.colour(p['colour'], (0.072, 0.073, 0.074), patches)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', patches, 0.08))


def pebbles(n, p):
    """The plastic is moulded with a fine grain."""
    p['normal'] = n.bump(n.node('ShaderNodeTexVoronoi', 'Distance', Vector=n.at, Scale=1.2), 0.12, p['normal'])


def scuffs(n, p):
    """Lighter where the box was dragged over the ground."""
    marks = n.math('MULTIPLY', n.ramp(n.noise(0.11, 6), 0.56, 0.72), 0.5)
    p['colour'] = n.colour(p['colour'], (0.21, 0.185, 0.12), marks)
    pebbles(n, p)


def heat(n, p):
    """Blue and straw where the barrel gets hot."""
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    p['colour'] = n.colour(p['colour'], (0.115, 0.100, 0.082), n.math('MULTIPLY', n.ramp(n.math('ADD', y, n.math('MULTIPLY', n.noise(0.03, 3), 60.0)), 40.0, 170.0), 0.5))


def tip(n, p):
    """A green tip."""
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    paint = n.ramp(y, 53.0, 53.25)
    p['colour'] = n.colour(p['colour'], (0.020, 0.085, 0.040), paint)
    p['metal'] = n.math('SUBTRACT', 1.0, paint)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', paint, 0.22))


def soot(n, p):
    y = n.node('ShaderNodeSeparateXYZ', 1, Vector=n.at)
    dark = n.math('MULTIPLY', n.ramp(n.math('ADD', y, n.math('MULTIPLY', n.noise(0.5, 4), 6.0)), 35.0, 44.0), 0.7)
    p['colour'] = n.colour(p['colour'], (0.10, 0.07, 0.05), dark)
    p['rough'] = n.math('ADD', p['rough'], n.math('MULTIPLY', dark, 0.3))


coat = make('coat', (0.034, 0.035, 0.037), (0.26, 0.26, 0.26), rough=0.50, metal=0.8, wear=0.8, edge=0.4, smudge=0.06, grain=(0.014, 3.0), worn_rough=0.36, extra=dust)
dark = make('dark', (0.026, 0.027, 0.029), (0.24, 0.24, 0.24), rough=0.46, metal=0.8, wear=0.75, edge=0.3, smudge=0.06, grain=(0.012, 3.0), worn_rough=0.34)
barrel_steel = make('barrel_steel', (0.060, 0.061, 0.065), (0.30, 0.30, 0.30), rough=0.42, metal=1.0, wear=0.6, edge=0.3, grain=(0.008, 4.0), extra=heat)
bright = make('bright', (0.36, 0.355, 0.35), (0.60, 0.59, 0.58), rough=0.32, metal=1.0, wear=0.7, edge=0.3, grain=(0.006, 3.0))
spring = make('spring', (0.24, 0.24, 0.25), (0.5, 0.5, 0.5), rough=0.32, metal=1.0, wear=0.3, edge=0)
plastic = make('plastic', (0.017, 0.0175, 0.0185), (0.055, 0.055, 0.056), rough=0.50, wear=0.6, edge=0, smudge=0.07, worn_rough=0.42, extra=pebbles)
rubber = make('rubber', (0.012, 0.012, 0.013), (0.05, 0.05, 0.05), rough=0.78, wear=0.5, edge=0, smudge=0.06, grain=(0.03, 2.2), worn_rough=0.7)
olive = make('olive', (0.115, 0.108, 0.058), (0.24, 0.215, 0.135), rough=0.52, wear=0.6, edge=0.4, smudge=0.07, worn_rough=0.60, extra=scuffs)
brass = make('brass', (0.66, 0.42, 0.15), (0.80, 0.58, 0.27), rough=0.26, metal=1.0, wear=0.4, edge=0.1, smudge=0.07)
copper = make('copper', (0.66, 0.33, 0.18), (0.82, 0.50, 0.32), rough=0.26, metal=1.0, wear=0.2, edge=0.1, smudge=0.06, extra=tip)
primer = make('primer', (0.62, 0.45, 0.20), rough=0.28, metal=1.0, wear=0.0, edge=0.1)
fired = make('fired', (0.60, 0.38, 0.14), (0.76, 0.54, 0.25), rough=0.34, metal=1.0, wear=0.4, edge=0.1, smudge=0.08, extra=soot)
phosphate = make('phosphate', (0.030, 0.030, 0.032), (0.30, 0.30, 0.30), rough=0.48, metal=0.9, wear=0.8, edge=0.12, smudge=0.06)

named = lambda names, material: dict.fromkeys(names.split(), material)
GROUPS = {
    'receiver': (SIZE, named('receiver feed_cover mag_well trigger_guard', coat) | named('feed_tray cover_rail rear_sight pins charging_handle safety mag_catch', dark)),
    'barrel': (SIZE, named('barrel flash_hider', barrel_steel) | named('gas_block front_sight gas_tube heat_shield bipod carry_handle', dark) | named('gas_regulator', bright)),
    'works': (SIZE // 2, named('bolt recoil_guide trigger sear', bright) | named('recoil_spring', spring)),
    'plastic': (SIZE, named('handguard grip stock carry_grip', plastic) | named('butt_plate', rubber)),
    'magazine': (SIZE // 2, named('mag_body mag_lid mag_hooks', olive)),
    'round': (SIZE // 2, {'case': brass, 'primer': primer, 'bullet': copper, 'case_fired': fired, 'link': phosphate}),
}
for group, (size, parts) in GROUPS.items():
    objects = [D[n] for n in parts]
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(parts[o.name])
    unwrap(objects, 5 / size)
    done = final(group, bake(group, objects, size))
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(done)
    say('baked', group)
D['markings_receiver'].data.materials.append(plain('markings', (0.30, 0.30, 0.30), 0.6))
D['markings_box'].data.materials.append(plain('stencil', (0.42, 0.35, 0.12), 0.7))


# --- Tree of nodes. Every place is written on the whole weapon, `hang` turns it into the coordinates of the parent
def empty(name, at=(0, 0, 0), turn=0.0):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = at, (0, turn, 0)
    return o


root = empty('m249')
empty('magazine')
for kind, places in (('mag_round', P.belt()), ('mag_loose', P.loose())):
    for i, (place, turn) in enumerate(places):
        empty(f'{kind}_{i + 1:02}', place, turn)
empty('socket_muzzle', (0, P.Y(1357), 0))
empty('socket_chamber')
empty('socket_eject', (P.WIDE + 4, P.Y(738), P.Z(488)))
empty('socket_link', (P.WIDE + 4, P.Y(744), 24))
empty('socket_mag')
empty('socket_sight', (0, P.Y(660), P.RAIL_TOP))   # the top of the rail on the feed cover
numbers = ' '.join(f'{kind}_{i + 1:02}' for kind in ('mag_round', 'mag_loose') for i in range(P.SHOWN))
TREE = {
    'receiver': 'pins feed_tray mag_well trigger sear trigger_guard safety mag_catch grip stock butt_plate markings_receiver socket_mag socket_eject socket_link',
    'feed_cover': 'cover_rail rear_sight socket_sight',
    'barrel': 'flash_hider carry_handle carry_grip socket_muzzle socket_chamber',
    'gas_tube': 'gas_regulator gas_block front_sight bipod',
    'magazine': f'mag_body mag_lid mag_hooks markings_box {numbers}',
    'm249': 'receiver feed_cover barrel gas_tube heat_shield handguard bolt recoil_guide recoil_spring charging_handle magazine',
}
PLACES = {o.name: o.location.copy() for o in D}
for up, names in TREE.items():
    for n in names.split():
        D[n].parent = D[up]
        D[n].location = PLACES[n] - PLACES[up]
round_root = empty('round')
for n in ('case', 'primer', 'bullet', 'case_fired', 'link'):
    D[n].parent = round_root
for o in D:
    o.location *= 0.001
    if o.type == 'MESH':
        o.data.transform(Matrix.Scale(0.001, 4))

for top, name in ((root, 'm249'), (round_root, 'round-556-link')):
    bpy.ops.object.select_all(action='DESELECT')
    for o in (top, *top.children_recursive):
        o.select_set(True)
    save(name, use_selection=True, export_image_format='WEBP', export_image_quality=92)
    say(name, sum(len(o.data.polygons) for o in top.children_recursive if o.type == 'MESH'), 'faces')
    for o in top.children_recursive:
        if o.type == 'MESH' and len(o.data.polygons) > 3000:
            say('  ', o.name, len(o.data.polygons))
