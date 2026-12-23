"""Builds the suppressor: python tools/blender/suppressor.py [texture size] ['look']
Makes models/suppressor.gltf.json. Metres, muzzle to -Z, up +Y, zero is the middle of the end of the barrel. How it is put on a weapon and what it does: weapons/suppressor/suppressor.js
A game model by looks, our own design with made-up writing. The inside is only a few plain rings, so that the cut view shows something."""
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
    """The end of the barrel it is screwed on, seen until it is on."""
    outline = [(4.6, -2), (6.4, -2), (6.4, 0.6)]
    for i in range(11):
        outline += [(6.0, 1.0 + i * 0.95), (6.55, 1.45 + i * 0.95)]
    outline += [(5.9, 11.8), (5.4, 12.4), (4.6, 12.4)]
    return finish(ring(outline, 64), 'suppressor_thread')


def writing():
    left = on_side(text('MIQ  QUIET 9', 5.2), -1, -FLAT - 0.03, 62, -0.2)
    right = on_side(text('9 x 19   No. 0024', 3.6), 1, FLAT + 0.03, 62, -0.2)
    return finish(merge('markings_suppressor', left, right), 'markings_suppressor', smooth=0)


anodized = make('anodized', (0.052, 0.053, 0.057), (0.34, 0.34, 0.35), rough=0.46, metal=1.0, wear=0.6, edge=0.4, smudge=0.07, grain=(0.012, 5.0), worn_rough=0.34)
steel = make('steel', (0.17, 0.165, 0.155), (0.42, 0.42, 0.42), rough=0.36, metal=1.0, wear=0.6, edge=0.3, smudge=0.08, grain=(0.006, 5.0), worn_rough=0.28)
baked = {'suppressor_tube': anodized, 'suppressor_mount': steel, 'suppressor_cap': anodized, 'suppressor_inside': steel, 'suppressor_thread': steel}
simple = {'markings_suppressor': plain('markings', (0.42, 0.42, 0.41), 0.6)}

for f in (tube, mount, cap, inside, thread, writing):
    f()
objects = [D[n] for n in baked]
for o in objects:
    o.data.materials.clear()
    o.data.materials.append(baked[o.name])
unwrap(objects, 6 / SIZE)
done = final('suppressor', bake('suppressor', objects, SIZE))
for o in objects:
    o.data.materials.clear()
    o.data.materials.append(done)
for n, m in simple.items():
    D[n].data.materials.clear()
    D[n].data.materials.append(m)
root = D.new('suppressor', None)
front = D.new('socket_front', None)
parts = [*objects, *(D[n] for n in simple), front]
for o in (root, front):
    bpy.context.scene.collection.objects.link(o)
front.location = (0, LONG, 0)
for o in parts:
    o.parent = root
    o.location *= 0.001
    if o.data:
        o.data.transform(Matrix.Scale(0.001, 4))
bpy.ops.object.select_all(action='DESELECT')
for o in (root, *parts):
    o.select_set(True)
save('suppressor', use_selection=True, export_image_format='WEBP', export_image_quality=94)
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
    scene.render.resolution_x, scene.render.resolution_y = 1200, 560
    scene.cycles.samples = 24
    for name, at in (('back', (-0.2, -0.13, 0.09)), ('front', (-0.17, 0.27, 0.08))):
        cam.location = at
        cam.rotation_euler = (Vector((0, 0.07, 0)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = f'/tmp/suppressor-{name}.png'
        bpy.ops.render.render(write_still=True)
