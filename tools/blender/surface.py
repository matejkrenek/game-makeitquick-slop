"""Materials drawn with nodes and baked into textures: colour, normals with rounded edges, and occlusion + roughness + metal in one picture."""
import bpy

BLEND = 'ShaderNodeMix'


class Nodes:
    """Writes a node tree as formulas."""
    def __init__(self, tree):
        self.tree = tree

    def node(self, kind, out=0, **inputs):
        settings = inputs.pop('settings', {})
        n = self.tree.nodes.new(kind)
        for k, v in settings.items():
            setattr(n, k, v)
        for k, v in inputs.items():
            self.put(n.inputs[int(k[1:]) if k[0] == '_' else k.replace('_', ' ')], v)
        return n.outputs[out]

    def put(self, socket, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.tree.links.new(v, socket)
        elif socket.type == 'RGBA' and len(v) == 3:
            socket.default_value = (*v, 1)
        else:
            socket.default_value = v

    def math(self, how, a, b=0.0, c=0.0, clamp=False):
        return self.node('ShaderNodeMath', settings={'operation': how, 'use_clamp': clamp}, _0=a, _1=b, _2=c)

    def ramp(self, v, a, b, low=0.0, high=1.0):
        return self.node('ShaderNodeMapRange', settings={'interpolation_type': 'SMOOTHSTEP'}, Value=v, From_Min=a, From_Max=b, To_Min=low, To_Max=high)

    def noise(self, scale, detail=3.0, at=None, rough=0.55):
        return self.node('ShaderNodeTexNoise', Vector=at or self.at, Scale=scale, Detail=detail, Roughness=rough)

    def colour(self, a, b, how_much):
        n = self.tree.nodes.new(BLEND)
        n.data_type = 'RGBA'
        self.put(n.inputs[0], how_much)
        self.put(n.inputs[6], a)
        self.put(n.inputs[7], b)
        return n.outputs[2]

    def bump(self, height, distance, normal=None):
        n = self.tree.nodes.new('ShaderNodeBump')
        n.inputs['Distance'].default_value = distance
        self.put(n.inputs['Height'], height)
        if normal:
            self.put(n.inputs['Normal'], normal)
        return n.outputs['Normal']


def attr(n, name):
    return n.node('ShaderNodeAttribute', 'Fac', settings={'attribute_name': name})


def weave(n, period, vector=None):
    """Threads crossing each other, 0 to 1, from the position on the surface: three flat patterns mixed by where it looks."""
    x, y, z = (n.node('ShaderNodeSeparateXYZ', i, Vector=n.at) for i in range(3))
    k = 6.2832 / period
    s = lambda v: n.math('SINE', n.math('MULTIPLY', v, k))
    normal = n.node('ShaderNodeNewGeometry', 'Normal')
    nx, ny, nz = (n.math('POWER', n.math('ABSOLUTE', n.node('ShaderNodeSeparateXYZ', i, Vector=normal)), 4.0) for i in range(3))
    total = n.math('ADD', n.math('ADD', nx, ny), nz)
    mix = 0.0
    for a, b, share in ((y, z, nx), (x, z, ny), (x, y, nz)):
        mix = n.math('ADD', mix, n.math('MULTIPLY', n.math('MULTIPLY', s(a), s(b)), n.math('DIVIDE', share, total)))
    return n.math('ADD', n.math('MULTIPLY', mix, 0.5), 0.5)


def surface(name, base, worn=None, rough=0.5, metal=0.0, wear=0.5, edge=0.35, grain=(0.0, 1.0), smudge=0.06, worn_rough=None, extra=None):
    """base and worn: colours, edge: radius of the rounded edges in mm, grain: (height in mm, points per mm)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    n = Nodes(t)
    n.at = n.node('ShaderNodeTexCoord', 'Object')
    # Convex edges: rays sent inwards leave the part soon
    inside = n.node('ShaderNodeAmbientOcclusion', 'AO', settings={'inside': True, 'samples': 8, 'only_local': True}, Distance=0.9)
    rub = n.math('ADD', n.math('SUBTRACT', 1.0, inside), n.math('MULTIPLY', n.math('SUBTRACT', n.noise(0.35, 5), 0.5), 0.55))
    rub = n.math('MULTIPLY', n.ramp(rub, 0.42, 0.72), wear)
    scratches = n.noise(1.0, 2, n.node('ShaderNodeMapping', Vector=n.at, Scale=(2.2, 0.05, 2.0), Rotation=(0.12, 0.0, 0.05)))
    rub = n.math('ADD', rub, n.math('MULTIPLY', n.ramp(scratches, 0.70, 0.76), 0.16 * wear), clamp=True)
    grime = n.ramp(n.noise(0.045, 4), 0.35, 0.7)
    tone = n.math('ADD', 0.88, n.math('MULTIPLY', n.noise(0.12, 4), 0.24))
    colour = n.node('ShaderNodeVectorMath', settings={'operation': 'SCALE'}, _0=base, Scale=tone)
    colour = n.colour(colour, worn or base, rub)
    r = n.math('ADD', rough - smudge, n.math('MULTIPLY', grime, 2 * smudge))
    r = n.math('ADD', r, n.math('MULTIPLY', n.math('SUBTRACT', n.noise(1.6, 2), 0.5), 0.10))
    r = n.node('ShaderNodeMix', _0=rub, _2=r, _3=rough * 0.7 if worn_rough is None else worn_rough)
    normal = n.node('ShaderNodeBevel', settings={'samples': 6}, Radius=edge) if edge else None
    parts = {'colour': colour, 'rough': r, 'metal': metal, 'normal': normal, 'rub': rub}
    if grain[0]:
        parts['normal'] = n.bump(n.noise(grain[1], 1.5), grain[0], parts['normal'])
    if extra:
        extra(n, parts)
    shader = t.nodes.new('ShaderNodeBsdfPrincipled')
    if parts['normal']:
        t.links.new(parts['normal'], shader.inputs['Normal'])
    out = t.nodes.new('ShaderNodeOutputMaterial')
    glow_colour = t.nodes.new('ShaderNodeEmission')
    n.put(glow_colour.inputs['Color'], parts['colour'])
    shade = n.node('ShaderNodeAmbientOcclusion', 'AO', settings={'samples': 12, 'only_local': True}, Distance=14.0)
    packed = n.node('ShaderNodeCombineColor', _0=n.math('POWER', shade, 0.9), _1=parts['rough'], _2=parts['metal'])
    glow_packed = t.nodes.new('ShaderNodeEmission')
    t.links.new(packed, glow_packed.inputs['Color'])
    target = t.nodes.new('ShaderNodeTexImage')
    target.name = 'target'
    m['outputs'] = ''
    return m, {'colour': glow_colour.outputs[0], 'packed': glow_packed.outputs[0], 'normal': shader.outputs[0]}, out, target


def unwrap(objects, margin):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.select_set(True)
        while o.data.uv_layers:
            o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='UVMap')
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.05, island_margin=0.0, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=margin, shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT')


CAGE = 0.5, 1.2   # mm: how far over the simple shape rays start, how far they look for the detailed one
SAMPLES = {'colour': 6, 'packed': 14, 'normal': 14}


def bake(group, objects, size, high=None):
    """Bakes a group of parts into three pictures. `high` = { low mesh name: detailed mesh }. Parts stand apart, so they do not shade each other."""
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.use_denoising = False
    scene.render.use_persistent_data = True
    for o in scene.objects:   # only this group is prepared for rendering, that saves most of the time
        o.hide_render = o not in objects and o not in (high or {}).values()
    high = high or {}
    places = {o: o.location.copy() for o in objects}
    for i, o in enumerate(objects):
        o.location.x += 1000 * (i + 1)
        if o.name in high:
            high[o.name].location = o.location
    images = {}
    solid = [o for o in objects if o.name not in high]
    for what in ('colour', 'packed', 'normal'):
        image = images[what] = bpy.data.images.new(f'{group}_{what}', size, size, alpha=False)
        image.colorspace_settings.name = 'sRGB' if what == 'colour' else 'Non-Color'
        scene.cycles.samples = SAMPLES[what]
        for m, outputs, out, target in MADE.values():
            m.node_tree.links.new(outputs[what], out.inputs['Surface'])
            target.image = image
            m.node_tree.nodes.active = target
        kind = 'NORMAL' if what == 'normal' else 'EMIT'
        clear = True
        for own in (solid, *[[o] for o in objects if o.name in high]):
            if not own:
                continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in high.values():
                o.hide_render = own is solid
            for o in own:
                o.select_set(True)
            bpy.context.view_layer.objects.active = own[0]
            detailed = high.get(own[0].name)
            if detailed:
                detailed.select_set(True)
            bpy.ops.object.bake(type=kind, use_clear=clear, margin=max(4, size // 256), use_selected_to_active=bool(detailed), cage_extrusion=CAGE[0], max_ray_distance=CAGE[1])
            clear = False
        image.pack()
    for o, p in places.items():
        o.location = p
    return images


MADE = {}


def make(name, *args, **kw):
    MADE[name] = surface(name, *args, **kw)
    return MADE[name][0]


def final(group, images):
    """The material that goes to the game."""
    m = bpy.data.materials.new(group)
    m.use_nodes = m.use_backface_culling = True
    t = m.node_tree
    shader = t.nodes['Principled BSDF']
    def picture(what):
        n = t.nodes.new('ShaderNodeTexImage')
        n.image = images[what]
        return n.outputs['Color']
    t.links.new(picture('colour'), shader.inputs['Base Color'])
    split = t.nodes.new('ShaderNodeSeparateColor')
    t.links.new(picture('packed'), split.inputs[0])
    t.links.new(split.outputs[1], shader.inputs['Roughness'])
    t.links.new(split.outputs[2], shader.inputs['Metallic'])
    normal = t.nodes.new('ShaderNodeNormalMap')
    t.links.new(picture('normal'), normal.inputs['Color'])
    t.links.new(normal.outputs[0], shader.inputs['Normal'])
    # The exporter takes occlusion from a group with this name
    tree = bpy.data.node_groups.get('glTF Material Output')
    if not tree:
        tree = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
        tree.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    group_node = t.nodes.new('ShaderNodeGroup')
    group_node.node_tree = tree
    t.links.new(split.outputs[0], group_node.inputs['Occlusion'])
    return m


def plain(name, colour, rough, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = m.use_backface_culling = True
    s = m.node_tree.nodes['Principled BSDF']
    s.inputs['Base Color'].default_value = (*colour, 1)
    s.inputs['Roughness'].default_value, s.inputs['Metallic'].default_value = rough, metal
    return m
