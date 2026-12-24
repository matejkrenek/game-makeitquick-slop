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
            if material['name'].split('.')[0] in (tints or {}):
                material['pbrMetallicRoughness']['baseColorFactor'] = [*tints[material['name'].split('.')[0]], 1]
        os.makedirs(MODELS, exist_ok=True)
        for image in gltf.get('images', []):
            served = name + '-' + image['uri']
            shutil.copy(os.path.join(folder, image['uri']), os.path.join(MODELS, served))
            image['uri'] = served
        with open(os.path.join(MODELS, name + '.gltf.json'), 'w') as f:
            json.dump(gltf, f, separators=(',', ':'))


def replace_mesh(name, other, node):
    """Puts the mesh of a node of the model `other` instead of the same one of the model `name`, which keeps the names of its pictures, and removes `other`. Both have the same skeleton."""
    path = lambda n: os.path.join(MODELS, n + '.gltf.json')
    old, new = (json.load(open(path(n))) for n in (name, other))
    data = [base64.b64decode(g['buffers'][0]['uri'].split(',')[1]) for g in (old, new)]
    bones = [[g['nodes'][j]['name'] for j in g['skins'][0]['joints']] for g in (old, new)]
    if bones[0] != bones[1]:
        raise ValueError('The skeletons differ')
    at = lambda g: next(n for n in g['nodes'] if n['name'] == node)['mesh']
    old_mesh, new_mesh = old['meshes'][at(old)], new['meshes'][at(new)]
    numbers = lambda m: [i for p in m['primitives'] for i in (*p['attributes'].values(), p['indices'])]
    gone, moved = set(numbers(old_mesh)), {}
    accessors, views, out = [], [], b''
    for g, bin_, wanted in ((old, data[0], [i for i in range(len(old['accessors'])) if i not in gone]), (new, data[1], numbers(new_mesh))):
        for i in wanted:
            a = dict(g['accessors'][i])
            v = dict(g['bufferViews'][a['bufferView']])
            start = v.get('byteOffset', 0)
            piece = bin_[start:start + v['byteLength']]
            v['byteOffset'], a['bufferView'] = len(out), len(views)
            out += piece + bytes(-len(piece) % 4)
            moved[g is new, i] = len(accessors)
            views.append(v)
            accessors.append(a)
    for m in old['meshes']:
        fresh = m is old_mesh
        for p, q in zip(m['primitives'], new_mesh['primitives'] if fresh else m['primitives']):
            p['attributes'] = {k: moved[fresh, i] for k, i in q['attributes'].items()}
            p['indices'] = moved[fresh, q['indices']]
    for s in old['skins']:
        s['inverseBindMatrices'] = moved[False, s['inverseBindMatrices']]
    old['accessors'], old['bufferViews'] = accessors, views
    old['buffers'] = [{'byteLength': len(out), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(out).decode()}]
    with open(path(name), 'w') as f:
        json.dump(old, f, separators=(',', ':'))
    for image in new['images']:
        os.replace(os.path.join(MODELS, image['uri']), os.path.join(MODELS, image['uri'].replace(other, name, 1)))
    os.remove(path(other))
