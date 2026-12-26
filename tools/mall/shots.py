# python tools/mall/shots.py <folder> [samples]   photographs of things for the posters of the Mall: can.png, cheese.png and coffee.png on a clear background. Needs bpy (pip install bpy), about a minute. label.png in the same folder is the label of the can, made by draw.mjs
import bpy, math, os, random, sys
from mathutils import Vector
OUT, SAMPLES = os.path.abspath(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 64
rgb = lambda h: tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)

def begin(w, h, lens, eye, look):
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
    S.render.engine = 'CYCLES'; S.cycles.samples = SAMPLES; S.cycles.use_denoising = True; S.render.film_transparent = True; S.render.resolution_x, S.render.resolution_y = w, h
    S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(c); S.camera = c; c.data.lens = lens; c.location = eye; c.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler()
    W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .62, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .35
    for at, size, power, color in [((-4, -3, 4), 2.6, 420, (1, .95, .88)), ((4.5, -1, 2), 1.4, 300, (.85, .93, 1)), ((1, 4, 4), 3, 380, (1, 1, 1))]:
        l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); l.data.size = size; l.data.size_y = size * 2; l.data.shape = 'RECTANGLE'; l.data.energy = power; l.data.color = color; l.location = at; l.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(l)
    return S
def mat(name, color, rough=.4, metal=0, **more):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = rgb(color); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in more.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m
def mesh(name, verts, faces, material, smooth=True, uv=None):
    d = bpy.data.meshes.new(name); d.from_pydata(verts, [], faces); o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(o); o.data.materials.append(material)
    if uv: l = d.uv_layers.new(); [setattr(l.data[i], 'uv', uv[v.vertex_index]) for i, v in enumerate(d.loops)]
    for p in d.polygons: p.use_smooth = smooth
    return o
def lathe(name, profile, material, n=96, uv=None, parent=None):
    V = [(r * math.cos(a * 2 * math.pi / n), r * math.sin(a * 2 * math.pi / n), z) for z, r in profile for a in range(n + 1)]
    F = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(len(profile) - 1) for i in range(n)]
    o = mesh(name, V, F, material, uv=[(i / n, (z - profile[0][0]) / (profile[-1][0] - profile[0][0])) for z, r in profile for i in range(n + 1)] if uv else None); o.parent = parent; return o
def done(name): S = bpy.context.scene; S.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)

def can():
    begin(640, 960, 80, (0, -9.2, 1.6), (0, 0, 1.18)); random.seed(4)
    root = bpy.data.objects.new('r', None); bpy.context.scene.collection.objects.link(root); root.rotation_euler = (.1, .2, 0); root.location = (-.2, 0, 0)
    label = mat('label', '#ffffff', .26, .55); t = label.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(OUT, 'label.png')); label.node_tree.links.new(t.outputs[0], label.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    tin = mat('tin', '#d9dcde', .2, 1)
    body = lathe('body', [(.2, .66), (2.15, .66)], label, uv=True, parent=root); body.rotation_euler[2] = .35
    lathe('foot', [(.02, .46), (.0, .5), (.03, .53), (.2, .66)], tin, parent=root); lathe('neck', [(2.15, .66), (2.3, .58), (2.34, .545), (2.375, .55), (2.385, .54), (2.375, .525), (2.33, .51), (2.33, 0)], tin, parent=root)
    drop = mat('drop', '#ffffff', .02, 0, Transmission_Weight=1.0, IOR=1.33)
    for i in range(330):
        a, z, r = random.uniform(math.pi, 2 * math.pi), random.uniform(.15, 2.25), .009 + .03 * random.random() ** 3
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=r, location=(.66 * math.cos(a), .66 * math.sin(a), z)); o = bpy.context.object; o.parent = root; o.scale = (1, 1, random.uniform(1, 1.5)); o.data.materials.append(drop); bpy.ops.object.shade_smooth()
    done('can')

def cheese():
    begin(1000, 760, 60, (.4, -6.4, 3.1), (0, 0, .42)); random.seed(5)
    a0, a1, R, H, n = -.42, .5, 3.0, 1.15, 40; pts = [(-1.5, 0)] + [(-1.5 + R * math.cos(a0 + (a1 - a0) * i / n), R * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]; k = len(pts)
    wax, inside = mat('wax', '#c98a1c', .35), mat('cheese', '#f3c44f', .42, Subsurface_Weight=.35, Subsurface_Scale=.12)
    o = mesh('wedge', [(x, y, z) for z in (0, H) for x, y in pts], [tuple(range(k))[::-1], tuple(range(k, 2 * k))] + [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)], inside, smooth=False); o.data.materials.append(wax)
    for i, p in enumerate(o.data.polygons): p.material_index = 1 if 2 < i < k + 1 else 0
    o.rotation_euler[2] = .5; b = o.modifiers.new('b', 'BEVEL'); b.width = .05; b.segments = 3
    b = o.modifiers.new('r', 'REMESH'); b.mode = 'VOXEL'; b.voxel_size = .022; b.use_smooth_shade = True   # small faces, a large one tears between the holes
    # Holes: nature made some of them, the others are all of one calibre
    made, balls = [], []
    def hole(at, r):
        if any((at - p).length < r + q + .05 for p, q in made): return
        made.append((at.copy(), r))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=r, location=at); bpy.context.object.data.materials.append(inside); balls.append(bpy.context.object)
    M = o.rotation_euler.to_matrix(); side = Vector((math.cos(a0), math.sin(a0), 0))
    for _ in range(26): s = random.uniform(.5, 2.8); hole(M @ (Vector((-1.5, 0, random.uniform(.25, .9))) + side * s), random.uniform(.06, .19))
    for _ in range(14): s, a = random.uniform(1, 2.7), random.uniform(a0 + .15, a1 - .1); hole(M @ Vector((-1.5 + s * math.cos(a), s * math.sin(a), H)), random.uniform(.05, .17))
    # All of them cut at once: one after another tears the face between them
    with bpy.context.temp_override(active_object=balls[0], selected_editable_objects=balls, selected_objects=balls): bpy.ops.object.join()
    balls[0].hide_render = True; m = o.modifiers.new('h', 'BOOLEAN'); m.object = balls[0]; m.operation = 'DIFFERENCE'; m.solver = 'MANIFOLD'
    brass, lead = mat('brass', '#e2ab4a', .2, 1), mat('copper', '#c8613a', .22, 1)
    for x, y, r in [(-1.15, -1.35, .5), (-.55, -1.75, 2.2), (.75, -1.5, 1.2)]:
        g = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(g); g.location = (x, y, .1); g.rotation_euler = (math.pi / 2, 0, r)
        lathe('case', [(0, 0), (0, .1), (.02, .1), (.03, .085), (.05, .1), (.38, .097)], brass, 32, parent=g); lathe('tip', [(.38, .092), (.46, .085), (.54, .06), (.585, .02), (.59, 0)], lead, 32, parent=g)
    done('cheese')

def coffee():
    begin(900, 900, 58, (0, -3.4, 5.6), (0, 0, .35)); china = mat('china', '#f6f1e6', .12)
    lathe('saucer', [(.02, 0), (.02, .7), (.12, 1.35), (.17, 1.6), (.15, 1.62), (.09, 1.35), (0, .7), (0, 0)], china); lathe('cup', [(.05, 0), (.05, .45), (.2, .72), (.6, .98), (.95, 1.06), (.97, 1.04), (.95, 1.01), (.6, .92), (.2, .6), (.2, 0)], china)
    h = bpy.data.curves.new('h', 'CURVE'); h.dimensions = '3D'; h.bevel_depth = .07; h.bevel_resolution = 6; s = h.splines.new('BEZIER'); s.bezier_points.add(3)
    for p, at in zip(s.bezier_points, [(.95, 0, .8), (1.42, 0, .82), (1.4, 0, .45), (.85, 0, .33)]): p.co = at; p.handle_left_type = p.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('h', h); bpy.context.scene.collection.objects.link(o); o.data.materials.append(china); o.rotation_euler[2] = -.5
    crema = mat('crema', '#ffffff', .25); t = crema.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(OUT, 'latte.png')); crema.node_tree.links.new(t.outputs[0], crema.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    n = 64; mesh('crema', [(math.cos(i * 2 * math.pi / n) * .99, math.sin(i * 2 * math.pi / n) * .99, .8) for i in range(n)], [tuple(range(n))], crema, uv=[(.5 + .5 * math.cos(i * 2 * math.pi / n), .5 + .5 * math.sin(i * 2 * math.pi / n)) for i in range(n)])
    done('coffee')
for name in sys.argv[3:] or ['can', 'cheese', 'coffee']: globals()[name]()
