# Makes models/trial-block.gltf.json, the test model of the Trial view: a block with bevelled edges and three textures.
# Run from the root of the repository: python tools/blender/trial_block.py   (needs: pip install bpy==5.2.6, Python 3.13)
import bpy
import numpy as np
from save import save

SIZE = 512
rng = np.random.default_rng(1)

bpy.ops.wm.read_factory_settings(use_empty=True)


def image(name, rgb, data=False):
    """An image from an array SIZE x SIZE x 3 with values 0 to 1. data = numbers, not colours"""
    img = bpy.data.images.new(name, SIZE, SIZE, is_data=data)
    img.pixels.foreach_set(np.dstack([rgb, np.ones((SIZE, SIZE))]).astype(np.float32).ravel())
    img.pack()
    return img


# Brushed steel with a painted diagonal stripe on every side
y, x = np.mgrid[0:SIZE, 0:SIZE] / SIZE
brush = np.repeat(rng.normal(0, 1, (SIZE, SIZE // 16)), 16, axis=1)
grain = (brush + np.roll(brush, 5, axis=1)) / 2
paint = np.abs((x + y) % 1 - 0.5) < 0.14
color = np.where(paint[..., None], [0.85, 0.32, 0.05], 0.55 + 0.04 * grain[..., None])
rough = np.where(paint, 0.55, 0.32 + 0.05 * grain)
metal = np.where(paint, 0.0, 1.0)
orm = np.dstack([np.ones_like(rough), rough, metal])
height = 0.15 * grain + 3 * paint
dy, dx = np.gradient(height)
normal = np.dstack([-dx, -dy, np.ones_like(dx) * 2])
normal = normal / np.linalg.norm(normal, axis=2, keepdims=True) * 0.5 + 0.5

mat = bpy.data.materials.new('trial-block')
mat.use_nodes = True
nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
bsdf = nodes['Principled BSDF']


def texture(img):
    node = nodes.new('ShaderNodeTexImage')
    node.image = img
    return node.outputs['Color']


link(texture(image('color', np.clip(color, 0, 1))), bsdf.inputs['Base Color'])
split = nodes.new('ShaderNodeSeparateColor')
link(texture(image('orm', np.clip(orm, 0, 1), True)), split.inputs['Color'])
link(split.outputs['Green'], bsdf.inputs['Roughness'])
link(split.outputs['Blue'], bsdf.inputs['Metallic'])
bump = nodes.new('ShaderNodeNormalMap')
link(texture(image('normal', normal, True)), bump.inputs['Color'])
link(bump.outputs['Normal'], bsdf.inputs['Normal'])

bpy.ops.mesh.primitive_cube_add(size=0.2)   # metres
block = bpy.context.object
block.name = 'trial-block'
block.data.materials.append(mat)
bevel = block.modifiers.new('bevel', 'BEVEL')
bevel.width, bevel.segments, bevel.harden_normals = 0.012, 4, True
bpy.ops.object.shade_smooth()

save('trial-block')
