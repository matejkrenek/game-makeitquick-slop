"""Building blocks for the weapon scripts. Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up."""
import math
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add(name, verts, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(map(int, f)) for f in faces])
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    return o


def prism(points, a, b, axis='x', name='part'):
    """Extrudes a 2D outline from a to b. The outline is (y, z) along x, (x, z) along y, (x, y) along z."""
    put = {'x': lambda p, t: (t, p[0], p[1]), 'y': lambda p, t: (p[0], t, p[1]), 'z': lambda p, t: (p[0], p[1], t)}[axis]
    n = len(points)
    verts = [put(p, a) for p in points] + [put(p, b) for p in points]
    faces = [range(n - 1, -1, -1), range(n, 2 * n)] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return add(name, verts, faces)


def box(x, y, z, name='part'):
    return prism([(x[0], y[0]), (x[1], y[0]), (x[1], y[1]), (x[0], y[1])], z[0], z[1], 'z', name)


def circle(r, n=48, c=(0, 0), start=0.0):
    return [(c[0] + r * math.cos(start + 2 * math.pi * i / n), c[1] + r * math.sin(start + 2 * math.pi * i / n)) for i in range(n)]


def cyl(r, a, b, axis='y', c=(0, 0), n=48, name='part'):
    return prism(circle(r, n, c), a, b, axis, name)


def lathe(profile, n=64, c=(0, 0), name='part'):
    """Turns a (radius, y) outline around the Y axis at x, z = c. Radius 0 closes the end."""
    verts, rings = [], []
    for r, y in profile:
        if r <= 1e-6:
            rings.append([len(verts)] * n)
            verts.append((c[0], y, c[1]))
        else:
            rings.append(list(range(len(verts), len(verts) + n)))
            verts += [(c[0] + r * math.cos(2 * math.pi * i / n), y, c[1] + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    faces = []
    for p, q in zip(rings, rings[1:]):
        for i in range(n):
            f = list(dict.fromkeys((p[i], p[(i + 1) % n], q[(i + 1) % n], q[i])))
            if len(f) > 2:
                faces.append(f)
    for ring in (rings[0], rings[-1]):
        if len(set(ring)) > 1:
            faces.append(ring)
    return add(name, verts, faces)


def ring(outline, n=96, name='part'):
    """As lathe(), but the (radius, y) outline is closed, so the middle stays open."""
    k = len(outline)
    verts = [(r * math.cos(2 * math.pi * i / n), y, r * math.sin(2 * math.pi * i / n)) for r, y in outline for i in range(n)]
    return add(name, verts, [(a * n + i, a * n + (i + 1) % n, b * n + (i + 1) % n, b * n + i) for a in range(k) for b in ((a + 1) % k,) for i in range(n)])


def hull(points, name='part'):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    for p in points:
        bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.dissolve_limit(bm, angle_limit=0.01, verts=bm.verts, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    return o


def coil(r, wire, a, b, turns, axis='y', c=(0, 0), squash=1.0, sides=8, steps=20, flat=1.0, name='part'):
    """A spring from a to b, `squash` narrows it in the second direction. The end turns lie flat."""
    count = int(turns * steps) + 1
    verts, faces = [], []
    for i in range(count):
        t = i / (count - 1)
        turn = t * turns
        if turn < flat:
            h = 0
        elif turn > turns - flat:
            h = 1
        else:
            h = (turn - flat) / (turns - 2 * flat)
        along = a + wire + h * (b - a - 2 * wire)
        g = 2 * math.pi * turn
        out = (math.cos(g), math.sin(g))
        for s in range(sides):
            k = 2 * math.pi * s / sides
            rr = r + wire * math.cos(k)
            u, v, w = c[0] + rr * out[0], c[1] + rr * out[1] * squash, along + wire * math.sin(k)
            verts.append((u, w, v) if axis == 'y' else (u, v, w))
    for i in range(count - 1):
        for s in range(sides):
            p, q = i * sides, (i + 1) * sides
            faces.append((p + s, p + (s + 1) % sides, q + (s + 1) % sides, q + s))
    faces += [range(sides), range((count - 1) * sides, count * sides)]
    return add(name, verts, faces)


def boolean(o, others, how):
    others = others if isinstance(others, (list, tuple)) else [others]
    for cutter in others:
        m = o.modifiers.new('b', 'BOOLEAN')
        m.operation, m.object, m.solver = how, cutter, 'EXACT'
        bpy.context.view_layer.update()
        mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        o.modifiers.clear()
        o.data = mesh
        bpy.data.objects.remove(cutter)
    return o


def cut(o, *cutters):
    return boolean(o, cutters, 'DIFFERENCE')


def join(o, *others):
    return boolean(o, others, 'UNION')


def keep(o, *others):
    return boolean(o, others, 'INTERSECT')


def merge(name, *objects):
    """Puts loose pieces into one mesh without cutting them."""
    bm = bmesh.new()
    for o in objects:
        o.data.transform(o.matrix_world)
        bm.from_mesh(o.data)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for o in objects:
        bpy.data.objects.remove(o)
    out = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(out)
    return out


def turned(o, degrees, axis='X', at=(0, 0, 0)):
    at = Vector(at)
    o.data.transform(Matrix.Translation(at) @ Matrix.Rotation(math.radians(degrees), 4, axis) @ Matrix.Translation(-at))
    return o


def moved(o, x=0, y=0, z=0):
    o.data.transform(Matrix.Translation((x, y, z)))
    return o


def mirrored(o):
    copy = bpy.data.objects.new(o.name, o.data.copy())
    bpy.context.scene.collection.objects.link(copy)
    copy.data.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
    copy.data.flip_normals()
    return copy


def soften(o, width=0.25, segments=2, angle=30):
    """Real bevels for parts whose outline is seen up close. The rest gets round edges from the baked normals."""
    m = o.modifiers.new('bevel', 'BEVEL')
    m.width, m.segments, m.limit_method, m.angle_limit = width, segments, 'ANGLE', math.radians(angle)
    m.use_clamp_overlap = True
    mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear()
    o.data = mesh
    return o


def text(string, size, name='part', depth=0.0):
    curve = bpy.data.curves.new(name, 'FONT')
    curve.body, curve.size = string, size
    curve.align_x, curve.align_y = 'CENTER', 'CENTER'
    curve.resolution_u = 3
    o = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    out = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(out)
    return out


def on_side(o, side, x, y, z):
    """Lays flat text on the left (-1) or right (1) side so that it reads from that side."""
    m = Matrix(((0, 0, side, x), (side, 0, 0, y), (0, 1, 0, z), (0, 0, 0, 1)))
    o.data.transform(m)
    return o


def finish(o, name, pivot=(0, 0, 0), smooth=35):
    """Names the part, moves its origin to the point it moves around and sets smooth shading with sharp edges."""
    o.name = o.data.name = name
    o.data.transform(Matrix.Translation(-Vector(pivot)))
    o.location = pivot
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=0.001)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4], ngon_method='BEAUTY')
    limit = math.radians(smooth)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < limit
    bm.to_mesh(o.data)
    bm.free()
    if smooth < 180:   # large faces decide the shading, so flat sides stay flat next to a bevel
        m = o.modifiers.new('normals', 'WEIGHTED_NORMAL')
        m.keep_sharp, m.weight, m.mode = True, 100, 'FACE_AREA'
        mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        o.modifiers.clear()
        o.data = mesh
        o.data.name = name
    return o
