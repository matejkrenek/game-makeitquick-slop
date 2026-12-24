"""Saves the scene of Blender as a model that the published page can load: models/<name>.gltf.json and its pictures <name>-<picture>.png.

An artifact gives .glb files only to its owner and invited people, on a public link they fail with HTTP 415. JSON and pictures are served to everyone. The file is ordinary glTF 2.0:
geometry is inside as base64, pictures lie beside it. To open it elsewhere, rename it to .gltf. trial/model.js loads it.
"""
import base64
import json
import os
import shutil
import tempfile

import bpy

MODELS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models'))


def save(name, tints=None, **options):
    """tints = {material: a colour its picture is multiplied by until the game gives it another one}, options = more arguments of bpy.ops.export_scene.gltf"""
    with tempfile.TemporaryDirectory() as folder:
        bpy.ops.export_scene.gltf(**{'filepath': os.path.join(folder, name + '.gltf'), 'export_format': 'GLTF_SEPARATE', 'export_apply': True, 'export_tangents': True, **options})
        with open(os.path.join(folder, name + '.gltf')) as f:
            gltf = json.load(f)
        for buffer in gltf.get('buffers', []):
            with open(os.path.join(folder, buffer['uri']), 'rb') as f:
                buffer['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(f.read()).decode()
        for material in gltf.get('materials', []):
            if material['name'] in (tints or {}):
                material['pbrMetallicRoughness']['baseColorFactor'] = [*tints[material['name']], 1]
        os.makedirs(MODELS, exist_ok=True)
        for image in gltf.get('images', []):
            served = name + '-' + image['uri']
            shutil.copy(os.path.join(folder, image['uri']), os.path.join(MODELS, served))
            image['uri'] = served
        with open(os.path.join(MODELS, name + '.gltf.json'), 'w') as f:
            json.dump(gltf, f, separators=(',', ':'))
