"""Builds the sights and the rail: python tools/blender/sights.py [texture size] [names of the models]
Makes models/sight-<name>.gltf.json: rail, peep, notch, drum (iron), window, wide, micro (holographic), and pistol = all six for slides in one file with one set of pictures. Metres, muzzle to -Z, up +Y. How they are put on a weapon: weapons/sights/sights.js"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pistol_sights_parts as S
import sights_parts as P
from shapes import *
from save import save
from surface import make, plain, bake, final, unwrap

args = sys.argv[1:]
SIZE = int(args.pop(0)) if args and args[0].isdigit() else 2048
start = time.time()
reset()
D = bpy.data.objects

anodized = make('anodized', (0.078, 0.079, 0.083), (0.38, 0.38, 0.39), rough=0.48, metal=1.0, wear=0.65, edge=0.35, smudge=0.05, grain=(0.012, 5.0), worn_rough=0.36)
steel = make('steel', (0.088, 0.088, 0.092), (0.38, 0.38, 0.39), rough=0.42, metal=1.0, wear=0.7, edge=0.3, smudge=0.05, grain=(0.008, 5.0), worn_rough=0.30)
sand = make('sand', (0.255, 0.185, 0.115), (0.46, 0.42, 0.37), rough=0.58, metal=0.3, wear=0.6, edge=0.35, smudge=0.05, grain=(0.014, 5.0), worn_rough=0.42)
rubber = make('rubber', (0.022, 0.022, 0.023), (0.05, 0.05, 0.05), rough=0.72, wear=0.2, edge=0.35, grain=(0.03, 3.0))


def glow(name, colour, strength):
    m = plain(name, colour, 0.35)
    s = m.node_tree.nodes['Principled BSDF']
    s.inputs['Emission Color'].default_value, s.inputs['Emission Strength'].default_value = (*colour, 1), strength
    return m


white, clear = plain('white', (0.62, 0.62, 0.60), 0.6), plain('clear', (0.6, 0.75, 0.8), 0.05)
red, green = glow('fibre_red', (1.0, 0.07, 0.03), 0.55), glow('fibre_green', (0.16, 1.0, 0.10), 0.35)
tritium, orange = glow('tritium', (0.05, 0.62, 0.12), 0.55), glow('orange', (0.9, 0.13, 0.01), 0.12)
slide = plain('stand', (0.055, 0.056, 0.06), 0.5, 1.0)
bronze = make('bronze', (0.20, 0.145, 0.085), (0.50, 0.42, 0.32), rough=0.44, metal=0.9, wear=0.6, edge=0.25, smudge=0.05, grain=(0.008, 5.0), worn_rough=0.32)

# name: (how it is built, share of the texture size, baked parts, plain parts, where the parts stand along the barrel)
ends = lambda n: {n + '_front': P.IRON, n + '_rear': -P.IRON}
MODELS = {
    'rail': (P.rail, 2, {'rail': anodized}, {}, {}),
    'ak_rail': (P.ak_rail, 1, {'ak_rail': anodized}, {}, {}),
    'peep': (P.peep, 1, {'peep_rear': steel, 'peep_front': steel}, {}, ends('peep')),
    'notch': (P.notch, 1, {'notch_rear': steel, 'notch_front': steel}, {'notch_rear_fibre': green, 'notch_front_fibre': red}, ends('notch')),
    'drum': (P.drum, 1, {'drum_rear': steel, 'drum_front': steel}, {}, ends('drum')),
    'window': (P.window, 1, {'window_body': anodized, 'window_hood': anodized, 'window_buttons': rubber}, {'window_marks': white, 'window_glass': clear, 'window_front': clear}, {}),
    'wide': (P.wide, 1, {'wide_body': sand, 'wide_wheel': anodized}, {'wide_glass': clear, 'wide_front': clear}, {}),
    'micro': (P.micro, 1, {'micro_body': anodized, 'micro_buttons': rubber, 'micro_riser': anodized}, {'micro_glass': clear}, {}),
    'pistol': (S.build, 1, {**dict.fromkeys(('fibre_rear', 'fibre_front', 'night_rear', 'night_front', 'ring_rear', 'ring_front'), steel), 'box_body': anodized, 'round_body': anodized, 'slim_body': bronze,
                            **dict.fromkeys(('box_buttons', 'round_buttons', 'slim_buttons'), rubber)},
               {'fibre_front_light': red, 'night_rear_rings': white, 'night_rear_light': tritium, 'night_front_rings': orange, 'night_front_light': tritium, 'ring_front_light': orange,
                **dict.fromkeys(('box_glass', 'box_front', 'round_glass', 'slim_glass'), clear), 'stand': slide}, {}),
}
for name in args or MODELS:
    build, share, baked, simple, places = MODELS[name]
    build()
    objects = [D[n] for n in baked]
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(baked[o.name])
    size = SIZE // share
    unwrap(objects, 6 / size)
    done = final(name, bake(name, objects, size))
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(done)
    for n, m in simple.items():
        D[n].data.materials.clear()
        D[n].data.materials.append(m)
    root = bpy.data.objects.new('sight_' + name, None)
    bpy.context.scene.collection.objects.link(root)
    parts = [*objects, *(D[n] for n in simple)]
    for o in parts:
        on = o.name.rsplit('_', 1)
        o.parent = D[on[0]] if on[-1] in ('fibre', 'light', 'rings') else root
        o.location *= 0.001
        o.data.transform(Matrix.Scale(0.001, 4))
        o.location.y += places.get(o.name, 0) * 0.001
    bpy.ops.object.select_all(action='DESELECT')
    for o in (root, *parts):
        o.select_set(True)
    save('sight-' + name.replace('_', '-'), use_selection=True, export_image_format='WEBP', export_image_quality=98 if name == 'pistol' else 94)
    print(f'[{time.time() - start:5.1f} s]', name, sum(len(o.data.polygons) for o in parts), 'faces', flush=True)
