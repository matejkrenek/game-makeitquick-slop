"""Holes in a glove and the bare hand seen through them. Millimetres, axes as in arms.py.

A glove is a sheet, so a hole in it needs an edge: `cut_open` cuts the sheet exactly along the line where the attribute `open` is 0 and turns the edge down to the hand.
The hand below is a mesh of its own, `skin`: veins, tendons, wrinkles over the joints, nails. Its picture is a light grey without a tone, 0.6, so that the game can give it any colour (3d/dye.js of the engine).
"""
import bmesh
import numpy as np

from hand import FINGERS, J, ease, groove, noise3, palm_side, places, rounded
from surface import attr, make

UNDER = 3.0           # mm of the hand that reach under the glove around a hole


def cut_open(o, deep=1.3):
    """Cuts the mesh o where its attribute `open` is below 0. deep = mm the edge goes down."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    field = bm.verts.layers.float['open']
    # Every edge across the line is split there. Triangles, so that the line goes through each of them only once
    near = [f for f in bm.faces if min(v[field] for v in f.verts) < 0 < max(v[field] for v in f.verts)]
    bmesh.ops.triangulate(bm, faces=near)
    split = []
    for e in [e for e in bm.edges if (e.verts[0][field] < 0) != (e.verts[1][field] < 0)]:
        a, b = e.verts
        x, y = a[field], b[field]
        if abs(x) > 50 or abs(y) > 50 or x == 0 or y == 0:
            continue
        v = bmesh.utils.edge_split(e, a, x / (x - y))[1]
        v[field] = 0.0
        split.append(v)
    bmesh.ops.connect_verts(bm, verts=split)
    inside = [f for f in bm.faces if sum(v[field] for v in f.verts) / len(f.verts) < -1e-5]
    bmesh.ops.delete(bm, geom=inside, context='FACES')
    bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if abs(v[field]) < 1e-6], dist=0.05)
    bm.normal_update()
    edges = [e for e in bm.edges if e.is_boundary and all(abs(v[field]) < 1e-4 for v in e.verts)]
    ways = {}
    for e in edges:
        f = e.link_faces[0]
        way = (e.verts[1].co - e.verts[0].co).cross(f.normal)
        way = way if way.dot(e.verts[0].co - f.calc_center_median()) > 0 else -way
        for v in e.verts:
            ways.setdefault(v.index, [v.normal.copy(), way * 0])[1] += way.normalized()
    if edges:
        bm.verts.index_update()
        before = {v: (v.co.copy(), *ways[i]) for i, v in ((v.index, v) for e in edges for v in e.verts) if i in ways}
        # Round over the edge, then straight down
        for out, down in ((0.22, 0.10), (0.36, 0.34), (0.34, 0.7), (0.20, deep)):
            made = bmesh.ops.extrude_edge_only(bm, edges=edges)['geom']
            fresh = [g for g in made if isinstance(g, bmesh.types.BMVert)]
            after = {}
            for v in fresh:
                old = next(w for e in v.link_edges for w in [e.other_vert(v)] if w in before)
                at, normal, way = before[old]
                v.co = at + way.normalized() * out - normal * down
                after[v] = (at, normal, way)
            edges = [g for g in made if isinstance(g, bmesh.types.BMEdge)]
            before = after
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    o.data.shade_smooth()


def nail(P, f):
    """How far a point is from the edge of the nail, mm, negative on it."""
    _, t, length, phi, _ = P[f, 2]
    wide = {'thumb': 7.0, 'little': 4.6}.get(f, 5.6)
    across = np.radians(phi) * (9.5 if f == 'thumb' else 7.6 if f != 'little' else 6.6)
    return np.where(np.abs(phi) < 90, rounded(across, t - length * 0.70, wide, length * 0.27, 4.4), 99.0)


def skin_details(v, n, w):
    """(v, n, w) -> height in the simple shape, in the detailed one, and masks for the material."""
    P = places(v, n, w)
    x, y, z = v.T
    fingers = np.clip(sum(P[f, 0][4] for f in FINGERS), 0, 1)
    dorsal, palm = ease(0.1, 0.5, n[:, 1]), ease(-0.2, 0.4, palm_side(v, n, P))
    low, fine, red, nails, fold, vein = (np.zeros(len(v)) for _ in range(6))
    # Tendons from the wrist to every knuckle, hollows between them
    for f in FINGERS[1:]:
        k = J[f][0]
        line = x - np.interp(z, (k[2], 0), (k[0], k[0] * 0.25))
        low += 1.3 * np.exp(-(line / 3.0) ** 2) * dorsal * (1 - fingers) * ease(-4, -30, z) * ease(k[2] - 2, k[2] + 16, z)
        d = np.hypot(x - k[0], (z - k[2] - 1.5) * 0.9)
        red = np.maximum(red, np.exp(-(d / 9) ** 2) * dorsal)
        # Skin over a knuckle lies in small folds even when the hand is half closed
        near = np.exp(-(d / 7.5) ** 2) * dorsal
        fold = np.maximum(fold, 0.55 * near * ease(0.3, 0.7, noise3(v * 0.28, 12)) * np.abs(np.sin((z - k[2]) * 1.0 + 9 * noise3(v * 0.13, 3) + 0.05 * line ** 2)) ** 7)
    # Veins branch over the back
    wander = 9 * (noise3(v * 0.045, 41) - 0.5)
    for a, b, c in ((-14, 0.10, 0.6), (3, -0.14, 0.9), (16, 0.16, 0.7), (-4, 0.42, 0.6)):
        d = x - a - b * (z + 45) - wander * (1 + c)
        vein = np.maximum(vein, np.exp(-(d / 1.5) ** 2) * dorsal * (1 - fingers) * ease(-88, -72, z) * ease(0.25, 0.5, noise3(v * 0.05, 44 + int(a))))
    low += 0.9 * vein
    for f in FINGERS:
        for k in (1, 2):
            _, t, length, phi, share = P[f, k]
            back, inner = ease(95, 50, np.abs(phi)), ease(85, 130, np.abs(phi))
            near = np.exp(-((t - 0.5) / (5.0 if k == 1 else 3.2)) ** 2) * share
            bow = t + 0.022 * (np.radians(phi) * 8) ** 2 * np.sign(t)
            fold = np.maximum(fold, near * back * np.abs(np.sin(bow * 1.75 + 1.3 * noise3(v * 0.3, 6 + k) * 2)) ** 5)
            fold = np.maximum(fold, 1.2 * inner * share * np.maximum(groove(t + 0.6, 0.45), 0.7 * groove(t - 1.9, 0.35)))
            red = np.maximum(red, 0.7 * near)
        weight, t, length, phi, _ = P[f, 2]
        red = np.maximum(red, 0.55 * weight * ease(length * 0.5, length, t))
        on = weight > 0.5
        d = np.where(on, nail(P, f), 99.0)
        plate_ = ease(0.15, -0.15, d)
        nails = np.maximum(nails, plate_)
        # The nail lies in a small wall of skin, its end stands free
        end = ease(length * 0.90, length * 0.95, t)
        fine += -0.45 * groove(d - 0.05, 0.28) * (1 - end) + 0.30 * np.exp(-((d - 1.1) / 0.8) ** 2) * (1 - end) * (d < 5)
        low += 0.25 * ease(0.5, -0.8, d)
    fine -= 0.45 * fold * (1 - nails)
    return low, fine, {'red': red, 'nail': nails, 'fold': fold, 'vein': vein, 'palm': palm}


# Light grey as all clothes of the fighter, the game multiplies it by the colour of the skin
GREY = (0.60, 0.60, 0.60)
TONE = (0.546, 0.260, 0.167)      # #9b6e59 divided by it, the skin of somebody who has not chosen


def flesh(n, p):
    red, nail_, fold, vein, palm, shade = (attr(n, a) for a in ('red', 'nail', 'fold', 'vein', 'palm', 'shade'))
    times = lambda a, b: n.math('MULTIPLY', a, b)
    less = lambda a: n.math('SUBTRACT', 1.0, a)
    # Fine lines cross each other and make small fields of skin, pores lie where they meet
    bent = n.node('ShaderNodeVectorMath', settings={'operation': 'ADD'}, _0=n.at, _1=n.node('ShaderNodeTexNoise', 'Color', Vector=n.at, Scale=0.7, Detail=2.0))
    lines = lambda scale, wide: n.ramp(n.node('ShaderNodeTexVoronoi', 'Distance', settings={'feature': 'DISTANCE_TO_EDGE'}, Vector=bent, Scale=scale), 0.0, wide)
    fields = n.math('ADD', times(lines(0.85, 0.22), 0.6), times(lines(1.9, 0.25), 0.4))
    pores = n.ramp(n.node('ShaderNodeTexVoronoi', 'Distance', Vector=n.at, Scale=0.75), 0.05, 0.20)
    soft = less(nail_)
    blotch = n.ramp(n.noise(0.11, 5), 0.35, 0.72)
    colour = n.colour(GREY, (0.60, 0.48, 0.456), times(blotch, 0.6))
    colour = n.colour(colour, (0.60, 0.36, 0.32), times(red, 0.62))
    colour = n.colour(colour, (0.36, 0.44, 0.48), times(vein, 0.60))
    colour = n.colour(colour, (0.66, 0.54, 0.50), times(palm, 0.5))
    colour = n.colour(colour, (0.36, 0.23, 0.19), n.math('ADD', times(fold, 0.85), times(times(less(fields), soft), 0.50), clamp=True))
    colour = n.colour(colour, (0.42, 0.29, 0.25), times(n.ramp(n.noise(0.75, 2), 0.70, 0.78), 0.5))       # freckles
    colour = n.colour(colour, (0.76, 0.61, 0.57), times(nail_, 0.9))
    p['colour'] = colour
    r = n.math('ADD', 0.50, times(n.math('SUBTRACT', n.noise(0.5, 4), 0.5), 0.18))
    r = n.math('ADD', r, times(less(fields), 0.16))
    p['rough'] = n.node('ShaderNodeMix', _0=nail_, _2=r, _3=0.30)
    height = n.math('ADD', times(fields, 0.11), times(pores, 0.08))
    p['normal'] = n.bump(times(height, n.math('ADD', times(soft, 0.96), 0.04)), 1.0, p['normal'])
    p['shade'] = shade


def skin_material():
    return make('skin', GREY, GREY, rough=0.5, wear=0, edge=0, smudge=0, extra=flesh)
