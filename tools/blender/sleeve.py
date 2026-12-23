"""The sleeve of the jacket: a cloth tube longer than the arm, pushed together by simulation, so the folds are real. Metres, arm along +Z from the wrist at 0."""
import math

import bpy
import numpy as np

SCALE = 10            # the simulation is steadier with larger things
SLACK = 1.35          # how many times the cloth is longer than its way along the arm
#          z,    half width, half height of the arm
ARM = [(0, .029, .024), (.06, .031, .027), (.15, .040, .037), (.244, .046, .043), (.40, .052, .050), (.56, .060, .058)]


def arm(z):
    at, *r = zip(*ARM)
    return [float(np.interp(z, at, x)) for x in r]


def tube(name, places, around, radius):
    verts = [(rx * math.cos(2 * math.pi * k / around), ry * math.sin(2 * math.pi * k / around), z) for z in places for rx, ry in [radius(z)] for k in range(around)]
    faces = [(i * around + k, i * around + (k + 1) % around, (i + 1) * around + (k + 1) % around, (i + 1) * around + k) for i in range(len(places) - 1) for k in range(around)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    return o


def simulate(start, end, around=56, rings=100, frames=45, loose=0.010, seed=3):
    """Points of the sleeve as an array (rings, around, 3)."""
    scene, S = bpy.context.scene, SCALE
    body = tube('body', np.linspace(start - 0.03, end + 0.03, 40) * S, 32, lambda z: [S * r for r in arm(z / S)])
    body.modifiers.new('c', 'COLLISION')
    body.collision.thickness_outer, body.collision.cloth_friction = 0.01, 5
    place = lambda z: start + (z / S - start) / SLACK
    slack = lambda z: loose * float(np.interp(z - start, (0, 0.012, 0.035), (0.35, 0.40, 1)))   # the cuff is tight
    cloth = tube('cloth', (start + np.linspace(0, end - start, rings) * SLACK) * S, around, lambda z: [S * (r + slack(place(z))) for r in arm(place(z))])
    noise = np.random.default_rng(seed)
    for v in cloth.data.vertices:
        v.co.x += noise.normal() * 0.004
        v.co.y += noise.normal() * 0.004
    ends = cloth.vertex_groups.new(name='ends')
    ends.add([*range(around), *range(around * (rings - 1), around * rings)], 1, 'REPLACE')
    cloth.shape_key_add(name='long')
    short = cloth.shape_key_add(name='short')
    for i, v in enumerate(cloth.data.vertices):
        short.data[i].co.z = place(v.co.z) * S
    for value, frame in ((0, 1), (1, int(frames * 0.6))):
        short.value = value
        short.keyframe_insert('value', frame=frame)
    m = cloth.modifiers.new('cloth', 'CLOTH')
    s = m.settings
    s.vertex_group_mass, s.quality, s.mass = 'ends', 6, 0.35
    s.tension_stiffness = s.compression_stiffness = 20
    s.shear_stiffness, s.bending_stiffness = 8, 10
    s.effector_weights.gravity = 0.25
    scene.gravity = (0, -9.81, 0)
    m.collision_settings.use_self_collision = True
    m.collision_settings.self_distance_min = m.collision_settings.distance_min = 0.012
    scene.frame_end = frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
    mesh = bpy.data.meshes.new_from_object(cloth.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    points = np.array([v.co[:] for v in mesh.vertices]).reshape(rings, around, 3) / S
    for o in (body, cloth):
        bpy.data.objects.remove(o)
    scene.frame_set(1)
    return points
