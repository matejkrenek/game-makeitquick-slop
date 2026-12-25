"""Builds the grips under the handguard of a rifle: python tools/blender/foregrip.py [texture size] ['look']
Makes models/foregrip.gltf.json with one group for each grip, all with one set of textures. Built in millimetres, saved in metres, muzzle to -Z, up +Y, zero is where the bottom of the handguard touches the middle of the mount.
How they are put on a weapon and what they do: weapons/foregrips/. Our own designs."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fast_simplification
from shapely.geometry import Polygon
from shapes import *
from save import save
from sdf import Field, blend, ease, rounded
from surface import make, bake, final, unwrap

args = sys.argv[1:]
SIZE = int(args.pop(0)) if args and args[0].isdigit() else 1024
start = time.time()
reset()
D = bpy.data.objects

DEEP = 5.0         # how far the mount goes into the handguard, so that no gap is seen under a bent one
RAIL, FOOT = -8.6, -15.5   # where the rail and the clamp on it end
TAU = 2 * math.pi


def mount(name, half, clamp):
    """A short rail with grooves that is screwed to the handguard, and the clamp of the grip on it. half = of the length of the rail, clamp = (back, front) of the clamp."""
    rail = prism([(-9.4, DEEP), (9.4, DEEP), (9.4, -2.6), (7.9, -4.0), (10.6, -6.4), (10.6, -7.6), (9.6, RAIL), (-9.6, RAIL), (-10.6, -7.6), (-10.6, -6.4), (-7.9, -4.0), (-9.4, -2.6)], -half, half, 'y')
    for i in range(-3, 4):
        if abs(i * 10) < half - 4:
            cut(rail, box((-12, 12), (i * 10 - 2.6, i * 10 + 2.6), (-12, -5.6)))
    back, front = clamp
    body = prism([(-13.2, -4.6), (-12.0, -3.6), (-10.9, -3.6), (-9.0, -5.0), (-11.0, -7.4), (-11.0, -9.0), (11.0, -9.0), (11.0, -7.4), (9.0, -5.0), (10.9, -3.6), (12.0, -3.6), (13.2, -4.6), (13.2, FOOT + 1.5), (11.7, FOOT), (-11.7, FOOT), (-13.2, FOOT + 1.5)], back, front, 'y')
    middle = (back + front) / 2
    screws = [cyl(3.4, -15.0, -12.4, 'x', (y, -10.6), 24) for y in ((middle - 9, middle + 9) if front - back > 30 else (middle,))]
    for y in ((middle - 9, middle + 9) if front - back > 30 else (middle,)):
        cut(screws[0 if y == middle - 9 or len(screws) == 1 else 1], box((-20, -14.2), (y - 4, y + 4), (-11.1, -10.1)))
    return finish(merge(name, soften(rail, 0.35), soften(body, 0.45), *(soften(s, 0.25) for s in screws)), name)


def moulded(f, d, faces, name):
    v, t = f.mesh(d)
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=faces)
    return finish(add(name, v, t), name, smooth=50)


def handle(name, long, faces, fingers):
    """An upright grip: a soft oval, a little thinner where the fingers close, ribs in front and at the back."""
    end = FOOT - long
    f = Field(20, (-24, 26), (end - 3, FOOT + 4), 0.4)
    z = f.z
    lean = 0.07 * (z - FOOT)          # its lower end stands a little further forward
    y = f.y + lean
    swell = 1.5 * ease(end + 26, end + 6, z) + 1.2 * ease(FOOT - 13, FOOT - 2, z)
    a, b = 13.2 + swell, 16.4 + swell          # half of the width and of the length
    k = np.sqrt((f.x / a) ** 2 + (y / b) ** 2)
    d = (k - 1) * np.minimum(a, b) * 0.98
    side = ease(8.6, 10.8, f.x)            # smooth in the middle of both sides, with a shallow field of small squares
    down = ease(end + 13, end + 16, z) * ease(FOOT - 6, FOOT - 9, z)
    d = d + 0.55 * (0.5 - 0.5 * np.cos((z - FOOT) * TAU / 5.2)) * down * (1 - side)
    grain = np.maximum(np.abs(np.mod(z, 4.0) - 2), np.abs(np.mod(y, 4.0) - 2))
    d = d + 0.42 * ease(1.35, 1.7, grain) * side * down * ease(9.5, 8, np.abs(y))
    if fingers:
        d = d + 1.0 * (0.5 - 0.5 * np.cos((z - FOOT + 6) * TAU / 22.5)) * ease(5, 14, y) * down
    # The foot is rounded, with a groove above the cap
    d = blend(d, np.maximum(k * 14 - 15.4, np.abs(z - (end + 4)) - 4), 2.5)
    over = np.maximum(end - z + 2.4, 0)
    d = np.maximum(d + 0.9 * ease(0.9, 0.3, np.abs(z - (end + 10.2))) + 0.11 * over ** 2 * 3, end - z)
    d = np.maximum(d, z - FOOT - 1.5)
    return moulded(f, d, faces, name)


def wedge():
    """The angled one: its lower side falls to the back, along the hand that comes from below. A lip in front stops the fingers."""
    outline = rounded([(-47, FOOT + 1.5), (56, FOOT + 1.5), (59, -19), (58, -31), (50, -32), (43, -27.5), (20, -34.5), (-22, -48.5), (-40, -53), (-50, -49), (-52, -40)], 3.0)
    f = Field(18, (-56, 63), (-57, FOOT + 5), 0.42)
    y, z = f.y, f.z
    wide = 13.4 + 1.6 * ease(20, -40, y) - 1.4 * ease(40, 58, y)
    d = f.slab(outline, wide, 8.5 - 4.5 * ease(-26, -18, z))
    edge = f.flat(outline)
    along = (y * 0.94 - z * 0.34)
    under = ease(-9, -3, edge) * ease(-22, -27, z)
    d = d + 0.55 * (0.5 - 0.5 * np.cos(along * TAU / 5.6)) * under * ease(-42, -36, y) * ease(40, 35, y)
    # A hollow on both sides, as deep as the thumb and the finger tips like
    inner = Polygon([(-38, -23), (34, -23), (22, -29), (-20, -42.5), (-37, -46)]).buffer(-3).buffer(3)
    d = np.maximum(d, -(np.maximum(f.flat(inner), wide - 1.3 - f.x)))
    lines = ease(1.7, 0.9, np.abs(np.mod(along, 7.0) - 3.5)) * ease(-3, -4, f.flat(inner))
    d = d - 0.45 * lines * ease(9, 11, f.x)
    d = np.maximum(d, z - FOOT - 1.5)
    return moulded(f, d, 12000, 'angled_body')


metal = make('metal', (0.045, 0.046, 0.05), (0.30, 0.30, 0.31), rough=0.46, metal=0.9, wear=0.55, edge=0.4, smudge=0.06, grain=(0.012, 4.0), worn_rough=0.34)
polymer = make('polymer', (0.018, 0.0185, 0.02), (0.06, 0.06, 0.062), rough=0.62, wear=0.5, edge=0.3, smudge=0.06, grain=(0.045, 1.7), worn_rough=0.5)
GROUPS = {'vertical': lambda: (mount('vertical_mount', 27, (-17, 17)), handle('vertical_body', 84, 12000, True)),
          'stubby': lambda: (mount('stubby_mount', 27, (-17, 17)), handle('stubby_body', 50, 8000, False)),
          'angled': lambda: (mount('angled_mount', 37, (-32, 32)), wedge())}
objects = []
for name, build in GROUPS.items():
    objects += build()
    print(f'[{time.time() - start:5.1f} s] {name}', flush=True)
for o in objects:
    o.data.materials.clear()
    o.data.materials.append(polymer if o.name.endswith('_body') else metal)
unwrap(objects, 5 / SIZE)
done = final('foregrip', bake('foregrip', objects, SIZE))
root = D.new('foregrip', None)
bpy.context.scene.collection.objects.link(root)
for name in GROUPS:
    group = D.new(name, None)
    bpy.context.scene.collection.objects.link(group)
    group.parent = root
    for o in objects:
        if o.name.startswith(name + '_'):
            o.parent = group
            o.data.materials.clear()
            o.data.materials.append(done)
            o.location *= 0.001
            o.data.transform(Matrix.Scale(0.001, 4))
bpy.ops.object.select_all(action='DESELECT')
for o in (root, *(D[n] for n in GROUPS), *objects):
    o.select_set(True)
save('foregrip', use_selection=True, export_image_format='WEBP', export_image_quality=92)
print(f'[{time.time() - start:5.1f} s]', {o.name: len(o.data.polygons) for o in objects}, flush=True)
if 'look' in args:
    scene, cam = bpy.context.scene, bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    lamp = bpy.data.objects.new('lamp', bpy.data.lights.new('lamp', 'AREA'))
    for o in (cam, lamp):
        scene.collection.objects.link(o)
    lamp.data.energy, lamp.data.size, lamp.location = 3, 0.4, (-0.3, 0.1, 0.35)
    lamp.rotation_euler = (Vector((0, 0, -0.04)) - lamp.location).to_track_quat('-Z', 'Y').to_euler()
    scene.world = bpy.data.worlds.new('w')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.77, 0.8, 1)
    cam.data.clip_start, cam.data.lens, scene.camera = 0.001, 60, cam
    scene.render.resolution_x, scene.render.resolution_y, scene.cycles.samples = 700, 600, 24
    for name in GROUPS:
        for o in objects:
            o.hide_render = not o.name.startswith(name + '_')
        middle = Vector((0, 0, -0.045))
        cam.location = middle + Vector((-0.21, -0.12, 0.05))
        cam.rotation_euler = (middle - cam.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = f'/tmp/foregrip-{name}.png'
        bpy.ops.render.render(write_still=True)
