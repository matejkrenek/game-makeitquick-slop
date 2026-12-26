"""Small things for a weapon as one model: every group has its parts and an empty node where the bullet comes out. For muzzle.py and muzzle_long.py, which build them in millimetres, muzzle to +Y."""
import bpy
from mathutils import Matrix, Vector
from save import save
from surface import bake, final, unwrap


def pack(name, baked, loose, groups, white, size):
    """baked = { part: material }, loose = parts that stay beside the groups, such as threads, groups = { id: ([parts], mm where the bullet comes out) }, white = material of the writing, parts called markings_*"""
    objects = [bpy.data.objects[n] for n in baked]
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(baked[o.name])
    unwrap(objects, 6 / size)
    done = final(name, bake(name, objects, size))
    for o in objects:
        o.data.materials.clear()
        o.data.materials.append(done)
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    parts = [bpy.data.objects[n] for n in loose]
    for o in parts:
        o.parent = root
    for key, (names, end) in groups.items():
        group, front = bpy.data.objects.new(key, None), bpy.data.objects.new(key + '_front', None)
        for o in (group, front):
            bpy.context.scene.collection.objects.link(o)
        group.parent, front.location = root, (0, end, 0)
        for o in (*(bpy.data.objects[n] for n in names), front):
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
    for o in (root, *(bpy.data.objects[n] for n in groups), *parts):
        o.select_set(True)
    save(name, use_selection=True, export_image_format='WEBP', export_image_quality=94)
    print(sum(len(o.data.polygons) for o in parts if o.data), 'faces', flush=True)


def look(groups, name):
    """A picture of each group: /tmp/<name>-<group>.png"""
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
    for key, (_, end) in groups.items():
        for n in groups:
            for o in bpy.data.objects[n].children:
                o.hide_render = n != key
        middle = Vector((0, end / 2000, 0))
        cam.location = middle + Vector((-0.17, 0.13, 0.11)) * max(0.62, end / 138)
        cam.rotation_euler = (middle - cam.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = f'/tmp/{name}-{key}.png'
        bpy.ops.render.render(write_still=True)
