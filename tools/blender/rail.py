"""Builds the laser and the light that hang under a barrel or beside it: python tools/blender/rail.py [texture size] ['look']
Makes models/rail.gltf.json with one group for each, both with one set of textures. Metres, muzzle to -Z, up +Y, zero is the middle of the top of the clamp, where it touches the weapon. How they are put on a weapon and what they do: weapons/rail/
Our own designs with made-up writing."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
from save import save
from surface import make, plain, bake, final, unwrap

args = sys.argv[1:]
SIZE = int(args.pop(0)) if args and args[0].isdigit() else 1024
start = time.time()
reset()
D = bpy.data.objects
ENDS = {'laser': (0, 22.6, -13.0), 'light': (0, 27.4, -15.5)}   # where the light comes out, mm


def ring(outline, n=96, c=(0, 0), name='part'):
    """The (radius, y) outline is closed, so the middle stays open."""
    k = len(outline)
    verts = [(c[0] + r * math.cos(2 * math.pi * i / n), y, c[1] + r * math.sin(2 * math.pi * i / n)) for r, y in outline for i in range(n)]
    return add(name, verts, [(a * n + i, a * n + (i + 1) % n, b * n + (i + 1) % n, b * n + i) for a in range(k) for b in ((a + 1) % k,) for i in range(n)])


def sides(a, b):
    return [tuple(sorted((s * a, s * b))) for s in (-1, 1)]


def clamp(name, back, front):
    """Two jaws that hold the rail and the bolt that pulls them together."""
    middle = (back + front) / 2
    plate = prism([(-11.2, -3.4), (11.2, -3.4), (12.6, -2.2), (12.6, 1.6), (11.0, 3.0), (9.4, 3.0), (9.4, 0), (-9.4, 0), (-9.4, 3.0), (-11.0, 3.0), (-12.6, 1.6), (-12.6, -2.2)], back, front, 'y')
    for y in (middle - 9, middle + 9):
        for x in sides(11.6, 14):
            cut(plate, box(x, (y - 2.2, y + 2.2), (-1.6, 4)))
    body = soften(plate, 0.3)
    head = cyl(3.1, 12.2, 14.4, 'x', (middle, 0.0), 32)
    cut(head, box((13.5, 15), (middle - 3.5, middle + 3.5), (-0.5, 0.5)))
    nut = cyl(2.7, -14.0, -12.2, 'x', (middle, 0.0), 6)
    return finish(merge(name, body, soften(head, 0.2), nut), name)


def laser():
    """A low block with its window in a short round nose."""
    side = [(-9.0, -3.2), (9.0, -3.2), (12.2, -6.0), (12.2, -15.6), (8.4, -20.8), (-8.4, -20.8), (-12.2, -15.6), (-12.2, -6.0)]
    body = prism(side, -20.5, 17.5, 'y')
    keep(body, hull([(x * k, y, -12 + (z + 12) * k) for x, z in side for y, k in ((-20.5, 0.84), (-16.5, 1.02), (12.0, 1.02), (17.5, 0.86))]))
    for x in sides(11.3, 14):   # long hollows and grooves over the battery
        cut(body, hull([(v, y, z) for v, d in ((x[0] if x[0] > 0 else x[1], 0), (x[1] if x[0] > 0 else x[0], 1.5)) for y in (-8 - d, 10 + d) for z in (-14.6 - d, -8.0 + d)]))
    for y in (-14.5, -12.2, -9.9):
        cut(body, box((-20, 20), (y - 0.5, y + 0.5), (-22, -20.1)))
    cut(body, cyl(6.7, 10, 30, 'y', (0, -13.0), 48))
    return finish(soften(body, 0.35), 'laser_body')


def laser_nose():
    nose = ring([(3.4, 9.0), (6.5, 9.0), (6.5, 19.2), (7.6, 19.8), (7.6, 22.4), (7.0, 23.2), (5.0, 23.2), (3.4, 20.8)], 72, (0, -13.0))
    for i in range(12):
        a = 2 * math.pi * i / 12
        cut(nose, cyl(0.75, 18, 26, 'y', (8.0 * math.cos(a), -13.0 + 8.0 * math.sin(a)), 12))
    # Two small screws that move the beam
    screws = [soften(cyl(1.7, 11.6, 12.7, 'x', (13.6, -10.6), 24), 0.15), soften(cyl(1.7, -22.2, -20.4, 'z', (0, 10.0), 24), 0.15)]
    return finish(merge('laser_nose', soften(nose, 0.2), *screws), 'laser_nose')


def buttons(name, y, z, wide):
    """One for each thumb, at the back."""
    both = []
    for s in (-1, 1):
        pad = soften(box(tuple(sorted((s * (wide - 1.5), s * (wide + 1.6)))), (y - 4.2, y + 1.6), (z - 3.0, z + 3.0)), 0.7, 3)
        for d in (-1.5, 0, 1.5):
            cut(pad, box(tuple(sorted((s * (wide + 1.1), s * (wide + 3)))), (y - 6, y + 4), (z + d - 0.3, z + d + 0.3)))
        both.append(pad)
    return finish(merge(name, *both), name)


def lens(name, r, y, z, deep):
    """A bulging pane."""
    rows = 8
    return finish(lathe([(r * math.sin(math.pi / 2 * (1 - i / rows)), y + deep * math.cos(math.pi / 2 * (1 - i / rows))) for i in range(rows + 1)], 48, (0, z)), name)


def light():
    """A block with the battery and a round head with ribs that cool it."""
    side = [(-9.0, -3.2), (9.0, -3.2), (12.0, -6.2), (12.0, -20.0), (8.0, -25.0), (-8.0, -25.0), (-12.0, -20.0), (-12.0, -6.2)]
    body = prism(side, -21.0, 7.5, 'y')
    keep(body, hull([(x * k, y, -14 + (z + 14) * k) for x, z in side for y, k in ((-21.0, 0.84), (-17.0, 1.02), (7.5, 1.02))]))
    for x in sides(11.1, 14):
        cut(body, hull([(v, y, z) for v, d in ((x[0] if x[0] > 0 else x[1], 0), (x[1] if x[0] > 0 else x[0], 1.5)) for y in (-9 - d, 3 + d) for z in (-18.6 - d, -8.6 + d)]))
    return finish(soften(body, 0.35), 'light_body')


def head():
    r = 12.4
    outline = [(9.4, 6.0), (11.2, 6.0)]
    for i in range(4):
        y = 8.2 + i * 2.5
        outline += [(11.2, y), (r, y + 0.35), (r, y + 1.15), (11.2, y + 1.5)]
    outline += [(11.2, 19.2), (r + 0.6, 20.6), (r + 0.6, 28.0), (r - 0.2, 28.8), (10.9, 28.8), (10.6, 26.2), (9.4, 26.2)]
    body = ring(outline, 96, (0, -15.5))
    for i in range(6):   # waves of the rim, so that it stands on a table with the light seen
        a = 2 * math.pi * (i + 0.5) / 6
        cut(body, cyl(3.2, 26.9, 32, 'y', (13.6 * math.cos(a), -15.5 + 13.6 * math.sin(a)), 32))
    # No part of it reaches over the clamp
    cut(body, box((-20, 20), (0, 40), (-3.3, 10)))
    return finish(soften(body, 0.25), 'light_head')


def mirror():
    """The bright cup behind the glass."""
    rows = 10
    cup = [(1.8 + (10.4 - 1.8) * math.sqrt(i / rows), 14.0 + 11.6 * i / rows) for i in range(rows + 1)]
    return finish(ring(cup + [(10.6, 25.6), (10.6, 13.0), (1.8, 13.0)], 64, (0, -15.5)), 'light_mirror')


def writing():
    finish(merge('markings_laser', on_side(text('MIQ  G5', 3.4), -1, -11.33, 1, -11.4), on_side(text('LASER 520', 2.8), 1, 11.33, 1, -11.4)), 'markings_laser', smooth=0)
    finish(merge('markings_light', on_side(text('MIQ', 3.8), -1, -11.13, -3, -13.8), on_side(text('LUX', 3.8), 1, 11.13, -3, -13.8)), 'markings_light', smooth=0)


anodized = make('anodized', (0.052, 0.053, 0.057), (0.34, 0.34, 0.35), rough=0.46, metal=1.0, wear=0.55, edge=0.4, smudge=0.07, grain=(0.012, 5.0), worn_rough=0.34)
steel = make('steel', (0.17, 0.165, 0.155), (0.42, 0.42, 0.42), rough=0.36, metal=1.0, wear=0.6, edge=0.3, smudge=0.08, grain=(0.006, 5.0), worn_rough=0.28)
polymer = make('polymer', (0.03, 0.031, 0.033), (0.09, 0.09, 0.092), rough=0.62, metal=0.0, wear=0.4, edge=0.3, smudge=0.06, grain=(0.02, 3.0))
bright = make('bright', (0.75, 0.75, 0.74), (0.8, 0.8, 0.8), rough=0.12, metal=1.0, wear=0.1, edge=0.1, smudge=0.02, grain=(0.002, 5.0), worn_rough=0.12)
baked = {'laser_clamp': steel, 'laser_body': polymer, 'laser_nose': anodized, 'laser_buttons': polymer, 'light_clamp': steel, 'light_body': polymer, 'light_head': anodized, 'light_mirror': bright, 'light_buttons': polymer}
white, glass = plain('markings', (0.42, 0.42, 0.41), 0.6), plain('glass', (0.5, 0.5, 0.5), 0.1)
GROUPS = {
    'laser': ['laser_clamp', 'laser_body', 'laser_nose', 'laser_buttons', 'laser_lens', 'markings_laser'],
    'light': ['light_clamp', 'light_body', 'light_head', 'light_mirror', 'light_buttons', 'light_lens', 'markings_light']
}

clamp('laser_clamp', -14, 14)
clamp('light_clamp', -15, 7)
laser(), laser_nose(), light(), head(), mirror(), writing()
buttons('laser_buttons', -17.5, -11.5, 10.6)
buttons('light_buttons', -18.0, -13.0, 10.4)
lens('laser_lens', 3.5, 19.6, -13.0, 0.9)
lens('light_lens', 10.7, 25.4, -15.5, 1.2)
objects = [D[n] for n in baked]
for o in objects:
    o.data.materials.clear()
    o.data.materials.append(baked[o.name])
unwrap(objects, 6 / SIZE)
done = final('rail', bake('rail', objects, SIZE))
for o in objects:
    o.data.materials.clear()
    o.data.materials.append(done)
root = D.new('rail', None)
bpy.context.scene.collection.objects.link(root)
parts = []
for name, names in GROUPS.items():
    group, front = D.new(name, None), D.new(name + '_front', None)
    for o in (group, front):
        bpy.context.scene.collection.objects.link(o)
    group.parent, front.location = root, ENDS[name]
    for o in (*(D[n] for n in names), front):
        o.parent = group
        parts.append(o)
        for start_, its in (('markings', white), (name + '_lens', glass)):
            if o.name.startswith(start_):
                o.data.materials.clear()
                o.data.materials.append(its)
for o in parts:
    o.location *= 0.001
    if o.data:
        o.data.transform(Matrix.Scale(0.001, 4))
bpy.ops.object.select_all(action='DESELECT')
for o in (root, *(D[n] for n in GROUPS), *parts):
    o.select_set(True)
save('rail', use_selection=True, export_image_format='WEBP', export_image_quality=92)
print(f'[{time.time() - start:5.1f} s]', sum(len(o.data.polygons) for o in parts if o.data), 'faces', flush=True)
if 'look' in args:
    scene, cam = bpy.context.scene, bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    lamp = bpy.data.objects.new('lamp', bpy.data.lights.new('lamp', 'AREA'))
    for o in (cam, lamp):
        scene.collection.objects.link(o)
    lamp.data.energy, lamp.data.size = 1.6, 0.4
    lamp.location = (-0.2, 0.15, 0.35)
    lamp.rotation_euler = (Vector((0, 0, 0)) - lamp.location).to_track_quat('-Z', 'Y').to_euler()
    scene.world = bpy.data.worlds.new('w')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.77, 0.8, 1)
    cam.data.clip_start, cam.data.lens = 0.001, 60
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = 800, 560
    scene.cycles.samples = 24
    for name in GROUPS:
        for n in GROUPS:
            for o in D[n].children:
                o.hide_render = n != name
        middle = Vector((0, 0.003, -0.012))
        cam.location = middle + Vector((-0.09, 0.09, 0.05))
        cam.rotation_euler = (middle - cam.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = f'/tmp/rail-{name}.png'
        bpy.ops.render.render(write_still=True)
