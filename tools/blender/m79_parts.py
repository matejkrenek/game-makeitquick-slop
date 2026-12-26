"""Every part of the M79, a single shot grenade launcher that breaks open, a game model by its looks. The inside is made up and simplified so that it reads well when cut open.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the face the barrel closes against.
Drawn by hand from its known measures: 731 mm long, a barrel of 356 mm, a 40 x 46 mm grenade. No picture was traced."""
import math

import numpy as np
import shapely
from shapely.geometry import Polygon

from ak47_parts import curve, moulded, sanded
from sdf import Field, blend, ease, rounded, without
from shapes import *

MUZZLE = 356
HINGE = (45, -40)                   # [forward, up] of the pin the barrel turns on
WALL = 23.6                         # radius of the barrel
BACK, PAD, BUTT = -78, -354, -373   # where the wood begins, where the rubber begins, its end
LEAF, POST = 150, 338               # the sights along the barrel
SIGHT = 47.0                        # height of the line of sight


def side(points, a, b=None, name='part'):
    return prism(points, -a if b is None else a, a if b is None else b, 'x', name)


def window(y, z, r=0.0):
    if not r:
        return [(y[0], z[0]), (y[1], z[0]), (y[1], z[1]), (y[0], z[1])]
    return list(shapely.box(y[0] + r, z[0] + r, y[1] - r, z[1] - r).buffer(r, 8).exterior.coords)[:-1]


def pin(y, z, r, x, up=0.5):
    out = []
    for s in (-1, 1):
        head = lathe([(0, -2), (r, -2), (r, up * 0.6), (r * 0.8, up), (r * 0.72, up * 0.5), (0, up * 0.5)], 32)
        head.data.transform(Matrix.Translation((s * x, y, z)) @ Matrix.Rotation(-s * math.pi / 2, 4, 'Z'))
        out.append(head)
    return out


# --- What stays with the hands: receiver, latch, trigger, stock

def receiver():
    f = Field(28, (-86, 66), (-60, 32), 0.45)
    # The face behind the barrel is round as the barrel and falls to the wood behind it
    fall = 1.5 + 21.0 * ease(-24, -80, f.y)
    face = np.maximum(np.hypot(f.x, f.z + 0.5) - 25.6 + 0.36 * np.maximum(-24 - f.y, 0), np.maximum(f.y + 0.6, -78 - f.y))
    face = np.maximum(face, f.z - 25.4 + fall - 1.5)
    low = rounded([(BACK, -51), (BACK, 3), (-46, 14), (-24, 20), (-0.6, 12), (-0.6, -18), (62, -20), (62, -40), (54, -54), (40, -56), (8, -52)], 3.0)
    body = f.slab(low, 17.6 + 2.6 * ease(-60, -10, f.y), 3.4)
    d = blend(face, np.maximum(body, np.where(f.y > -30, -1e3, f.z - 25.4 + fall)), 5.0)
    d = np.maximum(d, np.where(f.y > -3, f.y + 0.6 - 200 * (f.z < -13), -1e3))
    d = np.maximum(d, BACK - f.y)
    # The barrel lies in it and its end needs room when it swings up
    d = without(d, np.maximum(np.hypot(f.x, f.z) - 25.8, -0.6 - f.y), 0.0)
    d = without(d, np.maximum(np.hypot(f.y - HINGE[0], f.z - HINGE[1]) - 50.4, np.maximum(-24.9 - f.z, -5.4 - f.y)), 0.0)
    body = moulded(f, d, 12000, 'receiver')
    cut(body, side(window((14, 80), (-52.5, -10)), 8.6))                                  # the slot of the hinge
    cut(body, side(window((-60, -24), (-70, -24)), 4.2))                                  # room for the trigger
    cut(body, cyl(2.0, -14, 4, n=24))                                                     # the hole of the firing pin
    ring = lathe([(2.0, -0.5), (5.4, -0.5), (5.4, -0.15), (2.0, -0.15), (2.0, -0.5)], 32)
    needle = lathe([(0, -10), (1.5, -10), (1.5, -1.6), (1.0, -0.9), (0, -0.7)], 20)
    return finish(merge('receiver', body, ring, needle, *pin(*HINGE, 7.0, 20.0, 1.2), *pin(-46, -30, 2.6, 18.2), *pin(-66, -34, 2.6, 17.4)), 'receiver', smooth=40)


def latch():
    """The lever on the top that locks the barrel, the thumb pushes it aside. Behind it the safety."""
    f = Field(14, (-72, -8), (8, 38), 0.35)
    # It lies on the slope behind the face
    lie = 25.6 - 21.0 * ease(-24, -80, f.y)
    arm = f.flat(Polygon([(-14, 0), (-14, 60), (-60, 60), (-60, 0)]))
    d = np.maximum(np.maximum(np.abs(f.x) - (5.0 + 3.6 * ease(-44, -58, f.y)), arm), np.maximum(f.z - lie - 4.4 - 2.4 * ease(-46, -58, f.y), lie - 1.4 - f.z))
    hub = np.maximum(np.hypot(f.x, f.y + 20) - 8.6, np.maximum(f.z - 30.6, 22 - f.z))
    d = sanded(blend(d, hub, 2.0), 1.4)
    way = (f.y + 59) / 2.4
    d = d + 0.7 * ease(0.5, 0.95, np.cos(2 * math.pi * way)) * ease(-46, -48, f.y) * ease(-61, -59, f.y) * ease(lie + 3, lie + 4.5, f.z)
    lever = moulded(f, d, 5000, 'latch', (0, -20, 25))
    return lever


def safety():
    f = Field(7, (-80, -58), (-4, 20), 0.3)
    lie = 25.6 - 21.0 * ease(-24, -80, f.y)
    d = np.maximum(np.maximum(np.abs(f.x) - 4.2, np.abs(f.y + 69) - 5.0), np.maximum(f.z - lie - 2.6, lie - 3 - f.z))
    d = sanded(d, 0.7) + 0.5 * ease(0.4, 0.95, np.cos(2 * math.pi * f.y / 2.2)) * ease(lie + 1, lie + 2.4, f.z)
    return moulded(f, d, 1600, 'safety')


GUARD = [(10, -51), (6, -57), (-2, -68), (-16, -81), (-34, -88), (-54, -87.5), (-70, -80), (-80, -68), (-90, -61.5), (-104, -62)]


def trigger_guard():
    path = shapely.geometry.LineString(curve(GUARD, 8))
    f = Field(9.5, (-108, 16), (-94, -44), 0.4)
    strap = path.buffer(1.7).union(Polygon([(12, -49), (4, -49), (2, -60), (8, -58)])).buffer(0)
    d = f.slab(strap, 7.4 - 1.4 * ease(-60, -80, f.z), 1.2)
    return moulded(f, d, 5000, 'trigger_guard')


def trigger():
    front = curve([(-36, -44), (-39.5, -53), (-40.5, -62), (-37, -73)], 6)
    back = curve([(-40, -73.5), (-45, -63), (-45.5, -53), (-46, -44)], 6)
    shoe = side(front + back + [(-50, -32), (-42, -27), (-36, -32)], 3.5)
    return finish(soften(shoe, 0.9, 3, 40), 'trigger', (0, -46, -30), 50)


def hammer():
    body = side([(-60, -14), (-34, -14), (-22, -4), (-16, -4), (-16, 5), (-24, 6), (-40, -2), (-62, -4)], 3.6)
    return finish(soften(body, 0.5), 'hammer', (0, -58, -9), 45)


STOCK_TOP = curve([(BACK, 3.6), (-96, -4.5), (-120, -16), (-146, -24.5), (-180, -28.5), (-260, -32), (PAD, -36.5)], 7)
STOCK_LOW = curve([(BACK, -51.5), (-96, -57), (-114, -68), (-126, -82), (-137, -95), (-150, -99.5), (-163, -94), (-178, -88), (-200, -92), (-260, -118), (PAD, -158)], 7)


def stock():
    f = Field(26, (PAD - 2, BACK + 1), (-162, 8), 0.6)
    outline = rounded(STOCK_TOP + STOCK_LOW[::-1], 1.2)
    wide = 17.4 - 0.9 * ease(-84, -112, f.y) + 4.0 * ease(-170, -340, f.y)
    d = f.slab(outline, wide, 13.0 - 7.0 * ease(-96, BACK, f.y) - 3.0 * ease(-320, PAD, f.y))
    d = np.maximum(sanded(d, 2.2), np.maximum(f.y - BACK + 0.3, PAD - f.y))
    # Pressed diamonds on the grip
    zone = ease(-100, -106, f.y) * ease(-160, -154, f.y) * ease(-34, -39, f.z) * ease(-93, -87, f.z)
    k = 2 * math.pi / 4.4
    cuts = np.maximum(np.cos(k * (0.8 * f.y + 0.6 * f.z)), np.cos(k * (0.8 * f.y - 0.6 * f.z)))
    d = d + 0.5 * zone * ease(0.72, 1.0, cuts)
    return moulded(f, d, 17000, 'stock', smooth=60)


def recoil_pad():
    f = Field(26, (BUTT - 3, PAD + 2), (-168, -28), 0.5)
    outline = rounded([(PAD - 0.4, -36.2), (BUTT + 4, -35.6), (BUTT, -42), (BUTT + 3, -98), (BUTT - 1, -158), (BUTT + 4, -164), (PAD - 0.4, -158.4)], 2)
    d = f.slab(outline, 21.6, 8.5)
    for y in (PAD - 6, PAD - 11):
        d = without(d, np.maximum(np.maximum(np.abs(f.y - y) - 0.9, 17.5 - np.abs(f.x)), np.abs(f.z + 98) - 48), 0.3)
    return moulded(f, d, 6000, 'recoil_pad', smooth=50)


# --- What swings: barrel, sights, forend, extractor

def barrel():
    outside = [(20.6, MUZZLE - 0.4), (21.2, MUZZLE), (24.2, MUZZLE), (24.9, MUZZLE - 0.7), (24.9, MUZZLE - 9), (WALL, MUZZLE - 11), (WALL, 66), (25.2, 58), (25.2, 0.6), (24.8, 0)]
    inside = [(22.9, 0), (22.9, 1.9), (22.1, 2.2), (21.9, 48), (20.4, 51), (20.4, MUZZLE - 0.6)]
    body = lathe(outside + inside, 96)
    bm = bmesh.new()                 # lathe closes both ends, but this outline is already closed
    bm.from_mesh(body.data)
    bmesh.ops.delete(bm, geom=[g for g in bm.faces if len(g.verts) == 96], context='FACES_ONLY')
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.001)
    ends = [e for e in bm.edges if len(e.link_faces) == 1]
    if ends:
        bmesh.ops.bridge_loops(bm, edges=ends)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(body.data)
    bm.free()
    lands = []
    for i in range(6):
        verts, faces, steps = [], [], 48
        for k in range(steps + 1):
            y = 52 + (MUZZLE - 1.5 - 52) * k / steps
            a = 2 * math.pi * (i / 6 + (y - 52) / 1220)
            for da, r in ((-0.26, 20.5), (-0.23, 19.8), (0.23, 19.8), (0.26, 20.5)):
                verts.append((r * math.cos(a + da), y, r * math.sin(a + da)))
        for k in range(steps):
            faces += [(4 * k + j, 4 * k + (j + 1) % 4, 4 * k + 4 + (j + 1) % 4, 4 * k + 4 + j) for j in range(4)]
        faces += [(0, 1, 2, 3), tuple(4 * steps + j for j in range(4))]
        lands.append(add('land', verts, faces))
    # The block that hangs on the pin
    lug = side(list(Polygon(window((16, 62), (-38, -22))).union(shapely.Point(*HINGE).buffer(9.5, 16)).difference(shapely.Point(*HINGE).buffer(4.6, 16)).exterior.coords)[:-1], 8.2)
    return finish(merge('barrel', body, *lands, soften(lug, 0.5)), 'barrel', smooth=36)


def front_sight():
    f = Field(14, (POST - 14, POST + 12), (18, 52), 0.3)
    band = np.maximum(np.maximum(np.hypot(f.x, f.z) - 26.6, 23.3 - np.hypot(f.x, f.z)), np.maximum(np.abs(f.y - POST) - 9, 21 - f.z))
    foot = f.slab(rounded([(POST - 10, 23.6), (POST + 9, 23.6), (POST + 7, 30), (POST - 8, 30)], 0.8), 9.4, 1.0)
    blade = f.slab(rounded([(POST - 7, 27), (POST + 5, 27), (POST + 3.5, SIGHT), (POST + 0.5, SIGHT)], 0.3), 1.0, 0.2)
    ear = rounded([(POST - 8, 27), (POST + 7, 27), (POST + 5.5, 46), (POST + 1, 50), (POST - 3, 46)], 1.4)
    lean = f.x - 7.6 - 0.09 * (f.z - 28)
    ears = np.maximum(f.flat(ear), np.abs(lean) - 1.2)
    d = blend(np.minimum(band, foot), np.minimum(ears, blade), 0.8)
    return moulded(f, np.maximum(d, 23.3 - np.hypot(f.x, f.z)), 4200, 'front_sight')


def rear_sight():
    """Its foot on the barrel."""
    f = Field(17, (LEAF - 12, LEAF + 48), (14, 40), 0.35)
    band = np.maximum(np.hypot(f.x, f.z) - 26.4, np.maximum(np.abs(f.y - LEAF - 18) - 26, 16 - f.z))
    bed = f.slab(rounded([(LEAF - 9, 22), (LEAF + 44, 22), (LEAF + 42, 27.4), (LEAF + 9, 28.2), (LEAF + 7, 32), (LEAF - 6, 32)], 0.8), 10.5, 1.0)
    d = blend(band, bed, 2.0)
    d = without(d, np.maximum(np.abs(f.x) - 7.6, np.maximum(LEAF - 1.8 - f.y, 28.4 - f.z)), 0.0)
    d = np.maximum(d, 23.4 - np.hypot(f.x, f.z))
    return moulded(f, d, 4200, 'rear_sight')


def leaf():
    """The frame that stands up, with a slide and its notch. Its top is the line of sight."""
    f = Field(14, (LEAF - 4, LEAF + 8), (24, 54), 0.25)
    frame = rounded([(-11.6, 27), (11.6, 27), (11.6, SIGHT + 5), (-11.6, SIGHT + 5)], 2.2)
    outer = np.maximum(np.abs(f.x) - 11.6, np.maximum(27 - f.z, f.z - SIGHT - 4.6))
    hole = np.maximum(np.abs(f.x) - 9.0, np.maximum(31.5 - f.z, f.z - SIGHT - 2.6))
    thick = np.abs(f.y - LEAF - 2) - 1.3
    d = np.maximum(np.maximum(outer, -hole), thick)
    bar = np.maximum(np.maximum(np.abs(f.x) - 12.8, np.abs(f.z - SIGHT + 3.6) - 3.6), np.abs(f.y - LEAF - 2) - 2.2)
    notch = np.maximum(np.maximum(np.abs(f.x) - 1.9, SIGHT - 3.4 - f.z), -1e3)
    d = np.minimum(d, np.maximum(bar, -notch))
    return moulded(f, sanded(d, 0.6), 4200, 'leaf')


def forend():
    a, b = 64, 214
    f = Field(30, (a - 1, b + 2), (-56, 8), 0.5)
    near = 3.4 * ease(b - 34, b, f.y) + 6.0 * ease(b - 9, b + 1, f.y) + 1.2 * ease(a + 16, a, f.y)
    r = np.hypot(np.maximum(np.abs(f.x) - 6.0, 0), np.minimum(f.z + 20, 0)) - (22.6 - near)
    d = np.maximum(r, np.abs(f.x) - (27.8 - near * 0.7))
    # The upper edge goes down to the front, a long groove for the fingers under it
    edge = -1.5 - 9.0 * ease(b - 70, b, f.y)
    d = np.maximum(np.maximum(d, f.z - edge), np.maximum(a - f.y, f.y - b))
    groove = np.hypot((f.x - 31.2) / 1.0, (f.z + 16.5) / 1.4) - 5.2
    d = without(d, np.maximum(groove, np.maximum(a + 22 - f.y, f.y - b + 38)), 3.0)
    d = sanded(d, 2.0)
    d = without(d, np.hypot(f.x, f.z) - 23.9, 0.3)
    return moulded(f, d, 11000, 'forend', smooth=60)


def forend_screw():
    cap = lathe([(0, -3), (6.4, -3), (6.4, 0.3), (5.6, 1.0), (0, 1.0)], 36)
    cut(cap, box((-0.8, 0.8), (0.2, 3), (-9, 9)))
    turned(cap, -90, 'X')
    return finish(moved(cap, 0, 128, -42.2), 'forend_screw', smooth=40)


def extractor():
    """A half of a ring under the rim, it lifts the case when the barrel opens."""
    out = [(math.cos(t) * r, math.sin(t) * r) for r, ts in ((24.4, np.linspace(-2.7, -0.44, 24)), (21.2, np.linspace(-0.44, -2.7, 24))) for t in ts]
    plate = prism(out, 0.1, 1.8, 'y')
    stem = cyl(2.6, 1.0, 34, c=(0, -23.0), n=20)
    return finish(merge('extractor', plate, stem), 'extractor', smooth=40)


def markings():
    out = []
    put = lambda string, size, s, x, y, z: out.append(on_side(text(string, size), s, s * x, y, z))
    put('LAUNCHER  GRENADE  40MM', 3.6, -1, 20.32, -12, -31)
    put('M79   MIQ ARMS', 4.4, -1, 20.32, -12, -38)
    put('No 079126', 3.6, 1, 20.32, -12, -35)
    return finish(merge('markings_receiver', *out), 'markings_receiver', smooth=0)


# --- The 40 mm grenade. Origin at its base, it points to the muzzle

NOSE = [(20.0, 72.0)] + [(20.0 * math.cos(t) ** 0.8, 72.0 + 27.0 * math.sin(t)) for t in np.linspace(0.08, 1.38, 16)] + [(4.0, 98.9), (0, 99.0)]


def grenade():
    rim = [(5.0, 0.0), (21.9, 0.0), (22.3, 0.4), (22.3, 1.5), (21.9, 1.9), (20.9, 2.4), (20.9, 3.6), (21.5, 4.4), (21.5, 44.6), (21.2, 45.0)]
    shell = finish(lathe([(0, 0.5), (4.6, 0.5)] + rim + [(20.4, 45.0), (20.4, 6), (0, 6)], 72), 'case', smooth=34)
    cap = finish(lathe([(0, 0.15), (4.0, 0.15), (4.4, 0.5), (4.4, 3), (0, 3)], 32), 'primer', smooth=34)
    band = [(18.6, 12), (20.0, 13), (20.0, 46.5), (20.35, 47.2), (20.35, 51.6), (19.4, 52.4), (19.4, 53.6), (20.0, 54.4), (20.0, 70.4), (19.2, 70.9), (19.2, 71.5)]
    head = finish(lathe([(0, 12)] + band + NOSE, 72), 'bullet', smooth=36)
    dent = [(0, 1.5), (1.0, 1.3), (1.7, 0.4), (4.0, 0.15), (4.5, 0.5), (5.0, 0.4)]
    fired = finish(lathe(dent + rim + [(20.5, 45.0), (20.4, 10), (9, 7), (0, 7)], 72), 'case_fired', smooth=34)
    return shell, cap, head, fired
