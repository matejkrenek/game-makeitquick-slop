"""Camouflage for the sleeves of first person: models/arm-spots.webp, with the places of the sleeve in models/arm.gltf.json. Run it after arms.py, it takes seconds.

    python tools/blender/sleeve_spots.py
"""
import os

import bpy

import surface
from shirt import spots

MODELS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models')
SIZE = 1024

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(os.path.join(MODELS, 'arm.gltf.json')))
sleeve = next(o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('sleeve'))

material = bpy.data.materials.new('spots')
material.use_nodes = True
material.node_tree.nodes.clear()
n = surface.Nodes(material.node_tree)
place = n.node('ShaderNodeTexCoord', 'Object')
n.at = n.node('ShaderNodeVectorMath', settings={'operation': 'SCALE'}, _0=place, Scale=1000.0)   # the drawing is in millimetres
out = material.node_tree.nodes.new('ShaderNodeOutputMaterial')
n.put(out.inputs['Surface'], n.node('ShaderNodeEmission', Color=spots(n)))
image = bpy.data.images.new('spots', SIZE, SIZE)
image.colorspace_settings.name = 'Non-Color'
target = material.node_tree.nodes.new('ShaderNodeTexImage')
target.image = image
material.node_tree.nodes.active = target
sleeve.data.materials.clear()
sleeve.data.materials.append(material)

scene = bpy.context.scene
scene.render.engine, scene.cycles.samples = 'CYCLES', 1
bpy.ops.object.select_all(action='DESELECT')
sleeve.select_set(True)
bpy.context.view_layer.objects.active = sleeve
bpy.ops.object.bake(type='EMIT', margin=8)
scene.view_settings.view_transform = 'Raw'
scene.render.image_settings.file_format, scene.render.image_settings.quality = 'WEBP', 85
image.save_render(os.path.join(MODELS, 'arm-spots.webp'), scene=scene)
