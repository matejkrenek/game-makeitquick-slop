"""Builds everything that goes on a muzzle: python tools/blender/muzzle.py [texture size] ['look']
Makes models/muzzle.gltf.json with one group for each thing, all with one set of textures. Metres, muzzle to -Z, up +Y, zero is the middle of the end of the barrel. How they are put on a weapon and what they do: weapons/muzzle/
Game models by looks, our own designs with made-up writing. The insides are plain, so that the cut view shows something."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
from save import save
from surface import make, plain, bake, final, unwrap

args = sys.argv[1:]
SIZE = int(args.pop(0)) if args and args[0].isdigit() else 2048
start = time.time()
reset()
D = bpy.data.objects

LONG, R = 138.0, 14.5       # the whole length, radius: just under the line over the sights of the Glock
BACK, MOUNT, CAP = 2.6, 21.0, 119.0   # where it begins in front of the muzzle, where the mount and the tube end
FLAT = 13.75                # sides with the writing


def around(n, r, start=0.0):
    return [(r * math.cos(start + 2 * math.pi * i / n), r * math.sin(start + 2 * math.pi * i / n)) for i in range(n)]


def ring(outline, n=96, name='part'):
    """As lathe(), but the (radius, y) outline is closed, so the middle stays open."""
    k = len(outline)
    verts = [(r * math.cos(2 * math.pi * i / n), y, r * math.sin(2 * math.pi * i / n)) for r, y in outline for i in range(n)]
    return add(name, verts, [(a * n + i, a * n + (i + 1) % n, b * n + (i + 1) % n, b * n + i) for a in range(k) for b in ((a + 1) % k,) for i in range(n)])


def tube():
    body = ring([(R - 1.1, MOUNT), (R, MOUNT + 1.1), (R, CAP - 1.1), (R - 1.1, CAP), (12.6, CAP), (12.6, MOUNT)], 128)
    # Long hollows between the two flat sides
    for i in range(12):
        a = 2 * math.pi * i / 12
        if abs(math.cos(a)) > 0.95:
            continue
        x, z = (R + 2.35) * math.cos(a), (R + 2.35) * math.sin(a)
        ends = (MOUNT + 11, CAP - 9)
        cut(body, hull([(x + 3.1 * c * k, y, z + 3.1 * s * k) for y, k in ((ends[0], 0.2), (ends[0] + 5, 1), (ends[1] - 5, 1), (ends[1], 0.2)) for c, s in circle(1, 20)]))
    for s in (-1, 1):
        cut(body, box(tuple(sorted((s * FLAT, s * 20))), (MOUNT + 11, CAP - 9), (-20, 20)))
    for y in (MOUNT + 4, MOUNT + 7):
        cut(body, ring([(R - 0.6, y - 0.6), (R + 2, y - 0.6), (R + 2, y + 0.6), (R - 0.6, y + 0.6)]))
    return finish(soften(body, 0.3), 'suppressor_tube')


def mount():
    """The back end the fingers turn: a ring of ribs."""
    n = 40
    ribs = prism([(r * math.cos(a), r * math.sin(a)) for i in range(n * 4) for a, r in ((2 * math.pi * i / (n * 4), 14.3 if i % 4 < 2 else 13.7),)], BACK + 3.2, MOUNT - 2.4, 'y')
    core = ring([(11.8, BACK), (13.0, BACK + 1.6), (13.0, MOUNT), (7.4, MOUNT), (7.4, BACK)])
    cut(ribs, cyl(12.4, 0, 40))
    return finish(merge('suppressor_mount', core, soften(ribs, 0.2)), 'suppressor_mount')


def cap():
    body = ring([(5.4, CAP + 1), (12.4, CAP + 1), (12.4, CAP), (13.7, CAP), (13.7, CAP + 1.6), (R, CAP + 2.2), (R, LONG - 3.4), (R - 2.6, LONG), (8.6, LONG), (7.6, LONG - 1.6), (5.4, LONG - 1.6)], 128)
    for x, z in around(8, R + 0.9):
        cut(body, moved(cyl(2.3, LONG - 9.5, LONG + 5, 'y', (0, 0), 24), x, 0, z))
    return finish(soften(body, 0.3), 'suppressor_cap')


def inside():
    rings = [ring([(5.4, y), (12.4, y), (12.4, y + 1.6), (5.4, y + 1.6)], 64) for y in range(32, 112, 13)]
    return finish(merge('suppressor_inside', *rings), 'suppressor_inside')


def thread():
    """The end of the barrel, for all of them. Seen until something is on it."""
    outline = [(4.6, -2), (6.4, -2), (6.4, 0.6)]
    for i in range(11):
        outline += [(6.0, 1.0 + i * 0.95), (6.55, 1.45 + i * 0.95)]
    outline += [(5.9, 11.8), (5.4, 12.4), (4.6, 12.4)]
    return finish(ring(outline, 64), 'muzzle_thread')


def writing():
    left = on_side(text('MIQ  QUIET 9', 5.2), -1, -FLAT - 0.03, 62, -0.2)
    right = on_side(text('9 x 19   No. 0024', 3.6), 1, FLAT + 0.03, 62, -0.2)
    return finish(merge('markings_suppressor', left, right), 'markings_suppressor', smooth=0)


def compensator():
    """A block that goes on with the lines of the slide. Two holes on its top send the gas up."""
    end = 37.0
    side = [(-10.6, 11.4), (10.6, 11.4), (12.5, 9.2), (12.5, -8.5), (9.4, -13.6), (-9.4, -13.6), (-12.5, -8.5), (-12.5, 9.2)]
    body = prism(side, BACK, end, 'y')
    front = [(x * 1.2, y, z * 1.2) for x, z in side for y in (end - 40,)] + [(x * k, y, z * k) for x, z in side for y, k in ((end - 3, 1.06), (end, 0.86))]
    keep(body, hull(front))
    cut(body, cyl(7.2, -1, 15.0), cyl(5.5, -1, end + 1))
    for y in (17.5, 27.0):
        cut(body, hull([(x * k, y + dy * k, z) for z, k in ((2, 0.86), (12, 1.08)) for x in (-6.6, 6.6) for dy in (-2.9, 2.9)]))
        for s in (-1, 1):   # and a small one on each side of them
            cut(body, hull([(s * 9.0, y + dy, 13) for dy in (-2.6, 2.6)] + [(s * 14, y + dy, 5.2) for dy in (-2.6, 2.6)] + [(s * 14, y + dy, 13) for dy in (-2.6, 2.6)]))
    for s in (-1, 1):
        for y in (BACK + 3.4, BACK + 6.0, BACK + 8.6):   # grooves for the fingers, slanted as on a slide
            cut(body, turned(box(tuple(sorted((s * 11.9, s * 14))), (y - 0.65, y + 0.65), (-16, 16)), 8, 'X', (0, y, 0)))
        cut(body, box(tuple(sorted((s * 12.1, s * 14))), (17, end - 5), (-6.4, 2.4)))
    return finish(soften(body, 0.35), 'compensator_body')


def brake():
    """Walls with open sides: the gas hits them and pushes the weapon forward."""
    end, r = 46.0, 13.2
    body = ring([(r - 1.4, BACK), (r, BACK + 1.4), (r, end - 2.4), (r - 2.4, end), (7.4, end), (5.5, end - 2), (5.5, 15.0), (7.2, 15.0), (7.2, BACK)], 128)
    for i, y in enumerate((18.5, 27.0, 35.5)):
        for s in (-1, 1):   # leaning back
            cut(body, hull([(s * x, y + dy - 0.22 * x, z) for x in (3.0, 16.0) for dy in (0, 5.4) for z in (-7.6, 7.6)]))
        cut(body, moved(cyl(1.5, 0, 20, 'z', (0, 0), 24), 0, y + 1.8, 0))
    for y in (BACK + 3.6, BACK + 5.8, BACK + 8.0, BACK + 10.2):
        cut(body, ring([(r - 0.7, y - 0.55), (r + 2, y - 0.55), (r + 2, y + 0.55), (r - 0.7, y + 0.55)], 96))
    for s in (-1, 1):
        cut(body, box(tuple(sorted((s * 12.2, s * 16))), (BACK - 1, BACK + 12), (-20, 20)))
    return finish(soften(body, 0.3), 'brake_body')


def weight():
    """Nearly full metal: it only has to be heavy."""
    end, r = 58.0, 14.2
    body = ring([(r - 1.8, BACK), (r, BACK + 1.8), (r, end - 5), (r - 1.2, end - 3.4), (r - 4.6, end), (7.6, end), (6.2, end - 1.6), (6.2, 15.0), (7.2, 15.0), (7.2, BACK)], 128)
    for i in range(6):
        a = 2 * math.pi * (i + 0.5) / 6
        x, z = (r + 3.4) * math.cos(a), (r + 3.4) * math.sin(a)
        cut(body, hull([(x + 5.2 * c * k, y, z + 5.2 * s * k) for y, k in ((21, 0.35), (26, 1), (end - 13, 1), (end - 8, 0.35)) for c, s in circle(1, 24)]))
    for y in (BACK + 4.0, BACK + 6.6, BACK + 9.2, BACK + 11.8):
        cut(body, ring([(r - 0.7, y - 0.6), (r + 2, y - 0.6), (r + 2, y + 0.6), (r - 0.7, y + 0.6)], 96))
    return finish(soften(body, 0.3), 'weight_body')


def bands():
    """Two rings of brass around the weight."""
    return finish(merge('weight_bands', *(ring([(13.0, y - 0.9), (14.45, y - 0.9), (14.45, y + 0.9), (13.0, y + 0.9)], 96) for y in (18.6, 53.0 - 1.6))), 'weight_bands')


def more_writing():
    finish(merge('markings_compensator', on_side(text('MIQ RISE', 3.4), -1, -12.13, 24.5, -2.0), on_side(text('MIQ RISE', 3.4), 1, 12.13, 24.5, -2.0)), 'markings_compensator', smooth=0)
    finish(merge('markings_brake', on_side(text('MIQ', 3.2), -1, -12.23, 9.2, 0), on_side(text('9', 4.2), 1, 12.23, 9.2, 0)), 'markings_brake', smooth=0)


anodized = make('anodized', (0.052, 0.053, 0.057), (0.34, 0.34, 0.35), rough=0.46, metal=1.0, wear=0.6, edge=0.4, smudge=0.07, grain=(0.012, 5.0), worn_rough=0.34)
steel = make('steel', (0.17, 0.165, 0.155), (0.42, 0.42, 0.42), rough=0.36, metal=1.0, wear=0.6, edge=0.3, smudge=0.08, grain=(0.006, 5.0), worn_rough=0.28)
burnt = make('burnt', (0.115, 0.098, 0.085), (0.4, 0.38, 0.36), rough=0.4, metal=1.0, wear=0.7, edge=0.4, smudge=0.12, grain=(0.01, 5.0), worn_rough=0.28)
bright = make('bright', (0.36, 0.355, 0.35), (0.55, 0.55, 0.55), rough=0.3, metal=1.0, wear=0.4, edge=0.3, smudge=0.08, grain=(0.006, 5.0), worn_rough=0.22)
brass = make('brass', (0.5, 0.33, 0.12), (0.66, 0.48, 0.22), rough=0.3, metal=1.0, wear=0.5, edge=0.3, smudge=0.08, grain=(0.005, 5.0), worn_rough=0.22)
baked = {'suppressor_tube': anodized, 'suppressor_mount': steel, 'suppressor_cap': anodized, 'suppressor_inside': steel, 'muzzle_thread': steel,
         'compensator_body': anodized, 'brake_body': burnt, 'weight_body': bright, 'weight_bands': brass}
white = plain('markings', (0.42, 0.42, 0.41), 0.6)
GROUPS = {   # what belongs together and where the bullet comes out, mm
    'suppressor': (['suppressor_tube', 'suppressor_mount', 'suppressor_cap', 'suppressor_inside', 'markings_suppressor'], LONG),
    'compensator': (['compensator_body', 'markings_compensator'], 37.0),
    'brake': (['brake_body', 'markings_brake'], 46.0),
    'weight': (['weight_body', 'weight_bands'], 58.0)
}

for f in (tube, mount, cap, inside, thread, writing, compensator, brake, weight, bands, more_writing):
    f()
objects = [D[n] for n in baked]
for o in objects:
    o.data.materials.clear()
    o.data.materials.append(baked[o.name])
unwrap(objects, 6 / SIZE)
done = final('muzzle', bake('muzzle', objects, SIZE))
for o in objects:
    o.data.materials.clear()
    o.data.materials.append(done)
root = D.new('muzzle', None)
bpy.context.scene.collection.objects.link(root)
parts = [D['muzzle_thread']]
parts[0].parent = root
for name, (names, end) in GROUPS.items():
    group, front = D.new(name, None), D.new(name + '_front', None)
    for o in (group, front):
        bpy.context.scene.collection.objects.link(o)
    group.parent, front.location = root, (0, end, 0)
    for o in (*(D[n] for n in names), front):
        o.parent = group
        parts.append(o)
        if o.name.startswith('markings'):
            o.data.materials.clear()
            o.data.materials.append(white)
for o in parts:
    o.location *= 0.001
    if o.data:
        o.data.transform(Matrix.Scale(0.001, 4))
bpy.ops.object.select_all(action='DESELECT')
for o in (root, *(D[n] for n in GROUPS), *parts):
    o.select_set(True)
save('muzzle', use_selection=True, export_image_format='WEBP', export_image_quality=94)
print(f'[{time.time() - start:5.1f} s]', sum(len(o.data.polygons) for o in parts if o.data), 'faces', flush=True)
if 'look' in args:
    scene, cam = bpy.context.scene, bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    lamp = bpy.data.objects.new('lamp', bpy.data.lights.new('lamp', 'AREA'))
    for o in (cam, lamp):
        scene.collection.objects.link(o)
    lamp.data.energy, lamp.data.size = 1.6, 0.4
    lamp.location = (-0.2, 0.0, 0.35)
    lamp.rotation_euler = (Vector((0, 0.07, 0)) - lamp.location).to_track_quat('-Z', 'Y').to_euler()
    scene.world = bpy.data.worlds.new('w')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.77, 0.8, 1)
    cam.data.clip_start, cam.data.lens = 0.001, 60
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = 1000, 560
    scene.cycles.samples = 24
    for name in GROUPS:
        far = 1.0 if name == 'suppressor' else 0.62
        for n in GROUPS:
            for o in D[n].children:
                o.hide_render = n != name
        middle = Vector((0, GROUPS[name][1] / 2000, 0))
        cam.location = middle + Vector((-0.17, 0.13, 0.11)) * far
        cam.rotation_euler = (middle - cam.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = f'/tmp/muzzle-{name}.png'
        bpy.ops.render.render(write_still=True)
