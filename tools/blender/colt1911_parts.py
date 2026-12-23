"""Every part of the Colt 1911 (the A1 pattern with brown checkered grips), a game model by its looks. The inside is made up and simplified so that its movement reads well when cut open.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the back of the chamber.
Outlines are our own points over a side view, written in points of the picture and turned into millimetres by `at`. Only proportions were read from it: "M1911A1.png" on Wikimedia Commons, 1280 pixels wide."""
import math

import fast_simplification
import numpy as np
from scipy.interpolate import CubicSpline
from shapely.geometry import LineString, Polygon

from sdf import Field, blend, ease, rounded, without
from shapes import *

K = 0.1685                          # millimetres in one point of the picture, by the length of the slide
BREECH, BORE = 760, 92              # the origin in the picture
SIDE, ROD = 11.7, -14.6             # half of the width of the slide, height of the recoil spring
LEAN = 17.0                         # of the magazine
STOP = (16.8, -19.5)                # the slide stop turns here
HAMMER = (-56.1, -22.9)             # the hammer turns here
Y = lambda x: (BREECH - x) * K
Z = lambda y: (BORE - y) * K
SIGHT = 14.8                        # the top of both sights


def at(*points):
    return [(Y(x), Z(y)) for x, y in points]


def side(points, a, b=None, name='part'):
    """An outline of the side view from x = a to b, or the same width on both sides."""
    return prism(at(*points), -a if b is None else a, a if b is None else b, 'x', name)


def curve(points, steps=8):
    p = np.array(points, float)
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    return [tuple(v) for v in CubicSpline(t, p)(np.linspace(0, t[-1], len(p) * steps))]


def moulded(f, d, faces, name, pivot=(0, 0, 0), smooth=38):
    v, t = f.mesh(d)
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=faces)
    return finish(add(name, v, t), name, pivot, smooth)


def field(x, a, b, step):
    """Space over a rectangle of the side view, corners a and b in points of the picture."""
    (y0, z0), (y1, z1) = at(a, b)
    return Field(x, (min(y0, y1), max(y0, y1)), (min(z0, z1), max(z0, z1)), step)


# --- Slide and what is in it

BACK = [(1096, 22), (1110, 42), (1122, 72), (1131, 105), (1138, 140), (1142, 178)]


def slide():
    top = [(11.6 * math.cos(t), 11.6 * math.sin(t)) for t in np.linspace(0.325, math.pi - 0.325, 40)]
    body = prism([(-SIDE, Z(170)), (SIDE, Z(170)), (SIDE, 3.7), *top, (-SIDE, 3.7)], Y(1160), Y(22), 'y')
    keep(body, side([(0, 0), *BACK, (1142, 300), (0, 300)], 30))
    # In front the lower half is narrow: a tube around the recoil spring that runs in the frame
    line = curve([(160, 135), (190, 138), (218, 148), (243, 162), (268, 168)], 6)
    low = [(-20, 135), *line, (275, 172), (275, 300), (-20, 300)]
    cut(body, side(low, 8.6, 20), side(low, -20, -8.6))
    tunnel = prism([(-9.4, -6)] + [(9.5 * math.cos(t), ROD + 9.5 * math.sin(t)) for t in np.linspace(math.pi, 2 * math.pi, 28)] + [(9.4, -6)], Y(326), Y(22), 'y')
    join(body, tunnel)
    # Inside: the barrel with its lugs, the spring, the channel over the frame, the hammer
    cut(body, cyl(7.9, -1, 140, n=64), cyl(9.1, -0.2, 48, n=64), box((-8.9, 8.9), (-0.2, 72), (-30, 0)), cyl(6.5, 30, 140, c=(0, ROD), n=48),
        box((-9.5, 9.5), (-90, 70), (-30, -8.0)), box((-7.4, -3.2), (-52, 1), (-9, -4.4)), box((3.2, 7.4), (-52, 1), (-9, -4.4)),
        box((-4.4, 4.4), (-90, -47), (-12, -5.0)), box((-5.8, 5.8), (-2.4, 1), (3.6, 9.0)),
        cyl(1.2, -10, 1, n=20), cyl(2.7, -90, -8, n=32), box((-5.7, 5.7), (-90, -59.6), (-4.7, 5.5)))
    # Ejection port, over the top and down on the right side
    cut(body, prism([(-3.6, 20), (-3.6, 6.4), (5, 6.4), (5, -2.4), (20, -2.4), (20, 20)], 0.4, 33.6, 'y'))
    for i in range(18):   # grips at the back
        x = 853 + i * 10.75
        for s in (-1, 1):
            cut(body, side([(x, 60), (x + 5.2, 60), (x + 5.2, 180), (x, 180)], *sorted((s * (SIDE - 0.65), s * 14))))
    cut(body, side([(516, 180), (516, 163), (522, 157), (544, 157), (550, 163), (550, 180)], -14, -10.8))      # the slide stop goes up into it
    cut(body, cyl(3.2, -80, -56, c=(7.0, 2.2), n=28), box((-15, 15), (Y(1052), Y(1006)), (10.2, 14)))     # end of the extractor, dovetail of the sight
    return finish(soften(body, 0.3, 2, 30), 'slide', smooth=40)


def front_sight():
    post = side([(34, 28), (40, 15), (50, 8), (62, (BORE - SIGHT / K)), (74, (BORE - SIGHT / K)), (80, 28)], 1.45)
    return finish(soften(post, 0.25), 'front_sight')


def rear_sight():
    t = BORE - SIGHT / K
    body = side([(1006, 32), (1007, 20), (1018, 12), (1026, t), (1036, t), (1046, 14), (1052, 20), (1053, 32)], 6.4)
    join(body, box((-8.2, 8.2), (Y(1050), Y(1008)), (10.2, 12.2)))
    cut(body, box((-1.55, 1.55), (Y(1100), Y(990)), (SIGHT - 1.9, 20)))
    return finish(soften(body, 0.25), 'rear_sight', smooth=40)


def extractor():
    body = join(cyl(3.1, -61.6, -6, c=(7.0, 2.2), n=24), box((6.4, 9.4), (-8, 1.2), (0.2, 4.0)))
    cut(body, box((4, 7.4), (-0.2, 0.7), (-2, 6)))
    return finish(soften(body, 0.2), 'extractor')


def firing_pin():
    pin = lathe([(0, 0.6), (0.7, 0.3), (0.95, -0.5), (0.95, -10), (2.3, -11), (2.3, -14), (1.5, -15), (1.5, -56), (1.9, -57), (1.9, -61.9), (1.5, -62.2), (0, -62.2)], 28)
    plate = box((-5.6, 5.6), (-61.6, -59.7), (-4.6, 5.4))
    cut(plate, cyl(2.0, -70, -50, n=24))
    return (finish(pin, 'firing_pin'), finish(coil(2.0, 0.28, -34, -14.2, 13), 'firing_pin_spring', smooth=180), finish(soften(plate, 0.3), 'firing_pin_stop'))


# --- Barrel and recoil spring

def barrel():
    tube = lathe([(5.72, 26), (7.35, 26), (7.35, 126.6), (6.9, 127.5), (6.2, 127.6), (5.72, 127.0)], 96)
    block = lathe([(0, 0), (8.6, 0), (8.6, 32.6), (7.7, 32.8), (7.7, 35.2), (8.6, 35.4), (8.6, 39.4), (7.7, 39.6), (7.7, 42.0), (8.6, 42.2), (8.6, 46), (7.35, 47), (7.35, 60), (0, 60)], 96)
    cut(block, prism([(-20, -20), (20, -20), (20, 1), (8.0, 1), (7.35, 0)] + [(7.36 * math.cos(t), -7.36 * math.sin(t)) for t in np.linspace(0, math.pi, 30)] + [(-7.35, 0), (-8.0, 1), (-20, 1)], 32.7, 61, 'y'))   # lugs only on top
    join(block, box((-5.4, 5.4), (-2.0, 1), (4.2, 8.2)))
    lug = prism([(2, -5), (4, -13.0), (8.5, -14.8), (19.5, -14.8), (20.5, -5)], -4.6, 4.6)
    cut(lug, prism([(9, -20), (9, -11.4), (17.5, -11.4), (17.5, -20)], -2.2, 2.2))
    join(block, lug)
    cut(block, lathe([(0, -5), (6.12, -5), (6.05, 22.9), (5.75, 23.4), (5.75, 70), (0, 70)], 64))
    cut(block, moved(turned(cyl(5.9, -14, 6, n=48), 32, 'X'), 0, 0.6, -5.4))
    # Six grooves that turn to the left
    n, m, verts, faces = 72, 50, [], []
    for j in range(m + 1):
        y, twist = 24 + 102.8 * j / m, -2 * math.pi * 0.25 * j / m
        for i in range(n):
            r = 5.72 - 0.17 * ease(0.1, -0.1, math.cos(6 * 2 * math.pi * i / n))
            verts.append((r * math.cos(2 * math.pi * i / n + twist), y, r * math.sin(2 * math.pi * i / n + twist)))
    for j in range(m):
        for i in range(n):
            p, q = j * n, (j + 1) * n
            faces.append((p + i, q + i, q + (i + 1) % n, p + (i + 1) % n))
    bore = add('bore', verts, faces)
    if bore.data.polygons[0].normal.dot(Vector(bore.data.polygons[0].center) * Vector((1, 0, 1))) > 0:
        bore.data.flip_normals()
    cut(tube, cyl(5.76, 0, 140, n=72))
    keepers = keep(tube, box((-20, 20), (59.98, 140), (-20, 20)))
    return finish(merge('barrel', soften(block, 0.25, 2, 30), keepers, bore), 'barrel', (0, 13, -13), 40)


def link():
    plate = LineString([(13.2, -13), STOP]).buffer(3.1, 12)
    body = prism(list(plate.exterior.coords)[:-1], -2.0, 2.0)
    cut(body, cyl(2.3, -9, 9, 'x', STOP, 28))
    pin = cyl(1.4, -4.4, 4.4, 'x', (13.2, -13), 24)
    return finish(merge('link', soften(body, 0.25), pin), 'link', (0, 13.2, -13))


def bushing():
    ring = lathe([(7.45, 108), (7.85, 108), (7.85, Y(24)), (9.6, Y(24)), (9.6, Y(13)), (9.0, Y(11)), (7.45, Y(11))], 72)
    skirt = prism([(-6.2, -5), (-6.2, -11), (-4.4, -15), (4.4, -15), (6.2, -11), (6.2, -5)], Y(21.8), Y(13), 'y')
    cut(skirt, cyl(7.5, 90, 140, n=64), cyl(5.2, 90, 140, c=(0, ROD), n=48))
    return finish(merge('bushing', soften(ring, 0.25, 2, 35), soften(skirt, 0.3)), 'bushing', smooth=40)


def recoil():
    plug = lathe([(5.2, 92), (6.2, 92), (6.2, Y(23)), (5.0, Y(22)), (5.0, Y(10)), (4.4, Y(8)), (0, Y(7.4)), (0, Y(13)), (5.2, Y(16))], 48, (0, ROD))
    for i in range(-4, 5):   # checkered face
        cut(plug, box((i * 1.0 - 0.18, i * 1.0 + 0.18), (Y(9.6), Y(0)), (ROD - 6, ROD + 6)), box((-6, 6), (Y(9.6), Y(0)), (ROD + i - 0.18, ROD + i + 0.18)))
    guide = lathe([(0, 21.4), (7.6, 21.4), (7.6, 23.2), (3.6, 23.4), (3.6, 64), (3.0, 65), (0, 65)], 40, (0, ROD))
    return (finish(plug, 'recoil_plug', smooth=40), finish(guide, 'recoil_guide', smooth=40),
            finish(coil(4.4, 0.55, 23.3, Y(17), 30, c=(0, ROD), sides=8, steps=26), 'recoil_spring', (0, 23.3, ROD), 180))


# --- Frame. Edges flow into each other, so it is a distance field

FRONT_STRAP = [(790, 417), (822, 422), (846, 436), (866, 460), (882, 495), (900, 548), (926, 638), (950, 722), (968, 786)]
HOLE = curve([(700, 402), (662, 401), (630, 389), (605, 364), (592, 330), (594, 300), (611, 275), (640, 263)], 6) + [(740, 262), (778, 266)] + curve([(792, 282), (799, 315), (796, 352), (780, 382), (752, 399)], 6)
GUARD = curve([(546, 262), (564, 278), (574, 306), (575, 345), (585, 376), (607, 402), (645, 416), (700, 419), (770, 419), (830, 427), (850, 440)], 5)


def in_well(f, half, deep, soft=1.5):
    """The hole for the magazine, as the magazine leans."""
    c, s = math.cos(math.radians(LEAN)), math.sin(math.radians(LEAN))
    u = (f.y - MAG[1]) * c - (f.z - MAG[2]) * s
    a, b = f.x - half + soft, np.abs(u) - deep + soft
    return np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - soft


def frame():
    f = field(13, (262, 150), (1262, 806), 0.32)
    upper = f.slab(rounded(at((267, 170), (1140, 170), (1160, 200), (1140, 255), (1090, 300), (850, 300), (820, 262), (575, 262), (548, 256), (515, 249), (267, 248)), 0.8), 11.3, 0.8)
    round_front = np.maximum(np.hypot(f.x, np.minimum(f.z - ROD, 0)) - 11.72, Y(700) - f.y)   # the dust cover is round below
    k = ease(Y(585), Y(505), f.y)
    upper = upper * (1 - k) + np.maximum(upper, round_front) * k
    grip = f.slab(rounded(at((760, 240), (1130, 240), (1118, 300), (1116, 345), (1130, 395), (1152, 445), (1166, 474), (1192, 552), (1226, 648), (1243, 735), (1240, 760), (968, 786), *FRONT_STRAP[::-1], (770, 417)), 1.0), 9.55, 3.4)
    guard = f.slab(rounded(at((900, 440), (900, 250), (540, 250), *GUARD), 0.6), 5.0, 2.2)
    d = blend(blend(upper, grip, 2.5), guard, 2.5)
    d = without(d, f.slab(rounded(at(*HOLE), 1.5), 30, 0.3), 1.6)
    d = without(d, np.maximum(f.slab(rounded(at((810, 262), (850, 262), (846, 395), (800, 420), (770, 330)), 3), 30, 0.3), 8.75 - f.x), 0.6)   # hollow behind the trigger, for the finger
    # Rails under the slide
    d = np.minimum(d, f.box((-9.1, 9.1), (Y(1075), Y(630)), (-16, -8.6), 0.3))
    # Inside
    channel = np.maximum(np.where(f.z > ROD, f.x, np.hypot(f.x, f.z - ROD)) - 9.9, Y(628) - f.y)
    d = without(d, channel, 0.2)
    d = without(d, in_well(f, 7.35, 18.4, 2.4), 0.3)
    d = without(d, f.box((-5.0, 5.0), (4.0, 40), (-24.6, 0), 0.3), 0.2)                                    # link and the lug of the barrel
    d = without(d, f.slab(at_polygon((760, 128), (660, 170), (720, 176), (800, 195)), 5.9, 0.4), 0.5)         # ramp
    d = without(d, f.slab(at_polygon((1010, 130), (1200, 130), (1200, 330), (1115, 330), (1062, 300)), 5.0, 0.4), 0.2)    # hammer and sear
    d = without(d, f.slab(at_polygon((1055, 280), (1130, 280), (1160, 440), (1260, 740), (1250, 800), (1155, 800)), 6.2, 0.6), 0.2)   # main spring
    d = without(d, f.slab(at_polygon((785, 302), (1075, 302), (1075, 372), (785, 372)), 7.9, 0.2), 0.2)        # bow of the trigger
    d = without(d, np.maximum(np.hypot(f.y - Y(843), f.z - Z(372)) - 4.0, 0 * f.x - 1), 0.4)              # magazine catch
    d = without(d, np.maximum(np.hypot(f.y - STOP[0], f.z - STOP[1]) - 2.5, 0 * f.x - 1), 0.2)
    return moulded(f, d, 42000, 'frame', smooth=40)


def at_polygon(*points):
    return Polygon(at(*points))


def across(f):
    """How far a place is from the middle line of the grip, along the depth of the magazine."""
    c, s = math.cos(math.radians(LEAN)), math.sin(math.radians(LEAN))
    return (f.y - Y(1008)) * c - (f.z - Z(450)) * s


SCREWS = ((958, 277), (1113, 708))


def grips():
    f = field(18, (840, 190), (1232, 800), 0.3)
    outline = rounded(at((851, 232), (870, 212), (900, 203), (950, 201), (1000, 204), (1022, 214), (1036, 252), (1062, 306), (1098, 384), (1138, 478), (1182, 586), (1224, 706), (1206, 738), (1130, 762), (1016, 786), (1003, 762), (962, 640), (921, 510), (882, 372), (856, 262)), 1.2)
    bulge = 11.4 + 5.0 * np.sqrt(np.maximum(1 - (across(f) / 25.5) ** 2, 0.0))
    d = f.slab(outline, bulge, 1.1)
    for p in SCREWS:
        (y, z), = at(p)
        d = without(d, np.maximum(np.hypot(f.y - y, f.z - z) - 3.9, 12.6 - f.x), 0.4)
    d = np.maximum(d, 9.6 - f.x)
    grips = moulded(f, d, 22000, 'grips', smooth=45)
    # Where the checkering is: not on the rim and around the screws
    import shapely
    p = np.empty(len(grips.data.vertices) * 3)
    grips.data.vertices.foreach_get('co', p)
    p = p.reshape(-1, 3)
    inside = shapely.distance(outline.boundary, shapely.points(p[:, 1], p[:, 2]))
    for q in SCREWS:
        inside = np.minimum(inside, np.hypot(*(p[:, 1:] - at(q)[0]).T) - 5.0)
    mask = np.clip((inside - 1.6) / 0.6, 0, 1) * (np.abs(p[:, 0]) > 11)
    grips.data.attributes.new('checkered', 'FLOAT', 'POINT').data.foreach_set('value', mask.astype(np.float32))
    return grips


def grip_screws():
    out = []
    for p in SCREWS:
        for s in (-1, 1):
            head = lathe([(0, 0), (3.6, 0), (3.6, 1.0), (2.8, 1.7), (0, 2.0)], 36)
            cut(head, box((-5, 5), (1.0, 3), (-0.5, 0.5)))
            turned(head, 34 * s, 'Y')
            head.data.transform(Matrix.Translation((s * 12.4, *at(p)[0])) @ Matrix.Rotation(-s * math.pi / 2, 4, 'Z'))
            out.append(head)
    return finish(merge('grip_screws', *out), 'grip_screws', smooth=40)


def grip_safety():
    f = field(12, (1040, 170), (1280, 482), 0.28)
    outline = rounded(at((1128, 215), (1150, 192), (1172, 200), (1212, 222), (1246, 231), (1268, 237), (1274, 252), (1270, 270), (1250, 275), (1210, 276), (1178, 284), (1156, 300), (1146, 322), (1145, 350), (1153, 388), (1170, 432), (1184, 466), (1181, 473), (1168, 474), (1144, 445), (1122, 395), (1109, 345), (1111, 300)), 0.9)
    wide = 9.3 - 2.0 * ease(Y(1190), Y(1262), f.y)
    d = f.slab(outline, wide, 3.6)
    d = without(d, f.slab(at_polygon((1100, 100), (1215, 100), (1200, 222), (1168, 262), (1100, 300)), 4.6, 0.4), 0.5)   # the hammer comes down here
    return moulded(f, d, 8000, 'grip_safety', (0, *at((1108, 236))[0]))


def mainspring_housing():
    f = field(12, (1150, 468), (1284, 806), 0.28)
    outline = rounded(at((1158, 477), (1184, 477), (1206, 520), (1232, 580), (1256, 640), (1270, 692), (1275, 735), (1270, 756), (1244, 763), (1232, 740), (1218, 648), (1184, 552)), 0.8)
    d = f.slab(outline, 9.4, 3.4)
    return moulded(f, d, 8000, 'mainspring_housing')


def lanyard_loop():
    path = [(-4.6, -81.5, -112.0), (-4.6, -82.0, -116.0), (-4.0, -82.2, -118.4), (-2.4, -82.3, -119.6), (2.4, -82.3, -119.6), (4.0, -82.2, -118.4), (4.6, -82.0, -116.0), (4.6, -81.5, -112.0)]
    n, sides, verts, faces, r = len(path), 12, [], [], 1.0
    for i, p in enumerate(path):
        d = (Vector(path[min(i + 1, n - 1)]) - Vector(path[max(i - 1, 0)])).normalized()
        u = Vector((0, 1, 0))
        w = d.cross(u).normalized()
        verts += [Vector(p) + (u * math.cos(t) + w * math.sin(t)) * r for t in (2 * math.pi * s / sides for s in range(sides))]
    for i in range(n - 1):
        faces += [(i * sides + s, i * sides + (s + 1) % sides, (i + 1) * sides + (s + 1) % sides, (i + 1) * sides + s) for s in range(sides)]
    pin = cyl(2.0, -9.75, 9.75, 'x', at((1218, 747))[0], 24)
    return finish(merge('lanyard_loop', add('loop', verts, faces + [range(sides), range((n - 1) * sides, n * sides)]), soften(pin, 0.4)), 'lanyard_loop', smooth=50)


def main_spring():
    top, low = (-59.8, -52.0), (-75.8, -99.0)
    lean = math.degrees(math.atan2(top[0] - low[0], top[1] - low[1]))
    long = math.hypot(top[0] - low[0], top[1] - low[1])
    spring = coil(3.1, 0.6, 0, long, 15, 'z')
    cap = cyl(3.6, long, long + 5, 'z', n=28)
    o = merge('main_spring', spring, soften(cap, 0.5))
    turned(o, -lean, 'X')
    moved(o, 0, *low)
    return finish(o, 'main_spring', smooth=60)


# --- Levers

def slide_stop():
    body = side(rounded_list([(640, 206), (646, 192), (664, 185), (760, 185), (768, 190), (846, 178), (846, 200), (838, 206), (800, 206), (766, 226), (740, 232), (690, 232), (656, 226)], 0.9), -13.2, -11.45)
    thumb = hull([(-x, *p) for x, z0 in ((11.6, 0), (14.6, 0.6)) for p in at((764, 190 + z0), (846, 180 + z0), (846, 204 - z0), (768, 224 - z0))] + [(-15.6, *p) for p in at((772, 194), (840, 186), (840, 200), (774, 216))])
    for i in range(5):
        cut(thumb, side([(750, 195.5 + i * 5.4), (860, 182.5 + i * 4.4), (860, 184.3 + i * 4.4), (750, 197.5 + i * 5.4)], -20, -14.7))
    join(body, side([(812, 200), (812, 170), (830, 170), (830, 200)], -12.6, -9.8))
    pin = lathe([(0, -12), (2.45, -12), (2.45, 11.2), (2.1, 12.0), (0, 12.2)], 32)
    turned(pin, -90, 'Z')
    moved(pin, 0, *STOP)
    return finish(merge('slide_stop', soften(body, 0.4), soften(thumb, 0.3), pin), 'slide_stop', (0, *STOP), 40)


def rounded_list(points, r):
    """The same outline in points of the picture with corners rounded by r mm."""
    p = rounded(at(*points), r)
    return [(BREECH - y / K, BORE - z / K) for y, z in list(p.exterior.coords)[:-1]]


def thumb_safety():
    """Down is ready to shoot, up it locks the slide. It stands down."""
    plate = side(rounded_list([(1046, 212), (1062, 206), (1098, 200), (1136, 190), (1178, 206), (1206, 228), (1208, 248), (1190, 260), (1164, 262), (1142, 288), (1118, 308), (1086, 300), (1060, 272), (1048, 240)], 0.9), -12.7, -11.4)
    pad = hull([(-x, *p) for x, k in ((11.6, 0), (15.0, 1.0)) for p in at((1044, 192 + k), (1056, 180 + k), (1106, 200 + k), (1100, 226 - k), (1050, 212 - k))])
    for i in range(4):
        cut(pad, side([(1040, 191 + i * 6), (1110, 206 + i * 6), (1110, 208 + i * 6), (1040, 193 + i * 6)], -20, -14.6))
    pin = lathe([(0, -12), (2.0, -12), (2.0, 11.4), (1.6, 12.0), (0, 12.0)], 28)
    turned(pin, -90, 'Z')
    moved(pin, 0, *at((1108, 236))[0])
    return finish(merge('thumb_safety', soften(plate, 0.4), soften(pad, 0.5), pin), 'thumb_safety', (0, *at((1108, 236))[0]), 40)


def plunger_tube():
    a, b = at((848, 196))[0], at((1040, 196))[0]
    body = cyl(1.75, b[0], a[0], c=(-12.4, a[1]), n=24)
    join(body, box((-12.4, -11.0), (b[0] + 2, a[0] - 2), (a[1] - 1.7, a[1] + 1.7)))
    return finish(soften(body, 0.3), 'plunger_tube', smooth=40)


def magazine_catch():
    (y, z), = at((843, 372))
    button = cyl(3.7, -13.2, -8, 'x', (y, z), 36)
    for i in range(-3, 4):
        cut(button, box((-14, -12.8), (y + i - 0.15, y + i + 0.15), (z - 5, z + 5)), box((-14, -12.8), (y - 5, y + 5), (z + i - 0.15, z + i + 0.15)))
    body = join(cyl(3.6, -9, 9.7, 'x', (y, z), 36), box((-7, 8), (y - 5.4, y), (z - 2, z + 2)))
    cut(body, cyl(30, -7.6, 7.6, 'x', (y - 32.4, z), 64))
    cut(body, box((9.3, 12), (y - 3, y + 3), (z - 0.45, z + 0.45)))
    return finish(merge('mag_catch', soften(button, 0.25), soften(body, 0.2)), 'mag_catch', smooth=40)


# --- Trigger and hammer

def trigger():
    """It does not turn, it slides straight back."""
    face = curve([(733, 263), (750, 280), (760, 303), (762, 328), (755, 354), (743, 378), (727, 398)], 5)
    back = curve([(733, 404), (756, 398), (776, 382), (789, 358), (795, 330), (794, 300), (786, 263)], 5)
    shoe = side(face + back, 3.9)
    for i in range(12):
        y = 285 + i * 8.6
        cut(shoe, side([(700, y), (face_x(face, y) + 2.0, y), (face_x(face, y + 2.6) + 2.0, y + 2.6), (700, y + 2.6)], 3.0))
    bow = [side([(792, 306), (1068, 306), (1068, 366), (792, 366)], *sorted((s * 7.4, s * 7.8))) for s in (-1, 1)]
    for o in bow:
        cut(o, side([(812, 316), (1050, 316), (1050, 356), (812, 356)], 20))
    ends = [side([(1062, 306), (1068, 306), (1068, 366), (1062, 366)], 7.8), side([(788, 304), (796, 304), (796, 368), (788, 368)], 7.8)]
    return finish(merge('trigger', soften(shoe, 0.7, 3, 40), *bow, *ends), 'trigger', smooth=45)


def face_x(face, y):
    p = np.array(face)
    return float(np.interp(y, p[:, 1], p[:, 0]))


def hammer():
    """Drawn fallen, against the slide. It turns back by about 60 degrees until the sear holds it."""
    body = side(rounded_list([(1113, 56), (1133, 64), (1156, 69), (1176, 58), (1190, 50), (1206, 50), (1216, 60), (1210, 70), (1184, 82), (1162, 98), (1150, 122), (1152, 160), (1150, 200), (1136, 240), (1108, 262), (1076, 258), (1062, 236), (1068, 214), (1096, 206), (1144, 184), (1141, 150), (1134, 105)], 0.6), 3.7)
    for i in range(7):
        (y, z), = at((1172 + i * 5.6, 57 - i * 1.4 if i < 4 else 50))
        cut(body, box((-5, 5), (y - 0.2, y + 0.2), (z - 0.35, z + 4)))
    pin = cyl(2.0, -9.4, 9.4, 'x', HAMMER, 24)
    return finish(merge('hammer', soften(body, 0.5, 3), pin), 'hammer', (0, *HAMMER), 40)


def sear():
    body = side(rounded_list([(1052, 262), (1066, 256), (1078, 272), (1084, 300), (1092, 322), (1080, 326), (1066, 306), (1054, 284)], 0.3), 4.2)
    leaf = side([(1100, 300), (1104, 300), (1112, 380), (1138, 460), (1133, 460), (1106, 382)], 3.6)
    return finish(merge('sear', soften(body, 0.2), soften(leaf, 0.15)), 'sear', (0, *at((1076, 296))[0]), 40)


def disconnector():
    body = side([(1040, 160), (1048, 158), (1056, 162), (1060, 250), (1072, 262), (1072, 300), (1056, 300), (1050, 262)], 1.6)
    ejector = side([(1000, 170), (1000, 156), (1012, 150), (1064, 152), (1064, 170)], -6.0, -4.6)
    return finish(soften(body, 0.3), 'disconnector'), finish(soften(ejector, 0.2), 'ejector')


# --- Magazine. Built upright, its node leans with the grip. Origin at the top, in the middle of the first round

MAG = (0, -23.9, -10.2)
COUNT, PITCH = 7, 12.7


def in_magazine(o):
    """From the pistol into the leaning magazine."""
    return turned(moved(o, *(-v for v in MAG)), LEAN)


def magazine():
    wide, deep, long = 6.95, 18.0, 116.0
    def ring(z, k, x=0.0, r=2.2):
        pts, w, d = [], wide - k - x, deep - k
        for cx, cy, a, rr in ((w - r, d - r, 0, r), (r - w, d - r, 90, r), (r - w, r - d, 180, r), (w - r, r - d, 270, r)):
            pts += [(cx + rr * math.cos(math.radians(a + t)), cy + rr * math.sin(math.radians(a + t)), z) for t in (0, 18, 36, 54, 72, 90)]
        return pts
    def loft(rings):
        n = len(rings[0])
        faces = [range(n), range((len(rings) - 1) * n, len(rings) * n)]
        faces += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)]
        return add('mag', [p for q in rings for p in q], faces)
    body = loft([ring(-long, 0, 0, 2.6), ring(1.5, 0, 0, 2.6), ring(4.2, 0, 0.9), ring(14, 0, 2.4)])
    cut(body, loft([ring(-long - 1, 0.75, 0, 1.6), ring(1.2, 0.75, 0, 1.6), ring(3.8, 0.75, 0.9, 1.6), ring(15, 0.75, 2.4, 1.6)]))
    # The lips follow the bore, so the top is cut at an angle and opens to the front
    cut(body, turned(box((-20, 20), (-60, 60), (4.4, 60)), LEAN, 'X'))
    cut(body, turned(box((-4.6, 4.6), (-60, 60), (-1.5, 60)), LEAN, 'X'))
    cut(body, turned(box((-20, 20), (4.5, 60), (-3.2, 60)), LEAN, 'X'))
    for i in range(5):                                                                    # holes to count the rounds
        for s in (-1, 1):
            cut(body, cyl(1.7, *sorted((s * 5, s * 9)), 'x', (-10.5, -27 - i * PITCH), 24))
    cut(body, box((5, 9), (10.5, 15.5), (-56.5, -51.5)))                                   # the catch holds it here
    under = lambda y: Z(786) + (Y(968) - y) * 0.095                                       # the bottom of the frame rises to the back
    cut(body, in_magazine(prism([(20, under(20)), (20, -170), (-120, -170), (-120, under(-120))], -20, 20)))
    body = finish(soften(body, 0.2, 2, 40), 'mag_body', smooth=40)
    edge = [(-31.4, under(-31.4) - 0.1), (-31.0, under(-31) - 1.7), (-75.8, under(-75.8) - 1.7), (-75.8, under(-75.8) - 0.1)]
    plate = prism(edge, -7.6, 7.6)
    cut(plate, prism([(9.5, -34), (9.5, -30), (4, -30)], -140, -90, 'z'), prism([(-9.5, -34), (-9.5, -30), (-4, -30)], -140, -90, 'z'))
    floor = finish(in_magazine(soften(plate, 0.5, 3, 30)), 'mag_floor', smooth=40)

    shelf = prism([(-15.6, -7.4), (-15.6, -5.9), (-13, -5.2), (8, 1.2), (15.6, 0.6), (16.2, -1.4), (16.2, -14), (14.9, -14), (14.9, -2.6), (8, -0.4)], -5.0, 5.0)
    join(shelf, prism([(-15.6, -7.4), (-14.3, -7.0), (-14.3, -14), (-15.6, -14)], -5.0, 5.0))
    follower = finish(soften(shelf, 0.4, 2, 30), 'mag_follower', smooth=40)
    # The spring is a flat zigzag that fills the box
    bottom, top, turns, verts, faces, r, sides = -100.0, -10.0, 9, [], [], 0.55, 8
    path = []
    for i in range(turns * 24 + 1):
        g = 2 * math.pi * i / 24
        k = max(abs(math.cos(g)), abs(math.sin(g))) ** 0.55
        path.append(Vector((4.9 * math.cos(g) / k, 14.6 * math.sin(g) / k, bottom + (top - bottom) * i / (turns * 24))))
    for i, p in enumerate(path):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        u = d.cross(Vector((0, 0, 1))).normalized()
        w = d.cross(u)
        verts += [p + (u * math.cos(t) + w * math.sin(t)) * r for t in (2 * math.pi * s / sides for s in range(sides))]
    for i in range(len(path) - 1):
        faces += [(i * sides + s, i * sides + (s + 1) % sides, (i + 1) * sides + (s + 1) % sides, (i + 1) * sides + s) for s in range(sides)]
    spring = finish(add('spring', verts, faces + [range(sides), range((len(path) - 1) * sides, len(path) * sides)]), 'mag_spring', (0, 0, bottom), 180)
    return body, floor, follower, spring


def stack():
    """Places of the rounds in a full magazine, the first on top: how far down along the magazine. They lie level with the barrel."""
    return [i * PITCH for i in range(COUNT)]


# --- The .45 round. Origin at the base of the case, the bullet points to the muzzle

LONG, CASE = 32.4, 22.8


def cartridge():
    outside = [(0.0, 0.4), (3.0, 0.4), (3.0, 0.0), (5.65, 0.0), (6.08, 0.4), (6.08, 1.2), (5.1, 1.7), (5.1, 2.5), (6.04, 3.5), (6.0, CASE)]
    full = lathe(outside + [(5.7, CASE), (5.65, 8.0), (0, 7.0)], 72)
    bullet = lathe([(0, 15), (5.68, 15), (5.68, 23.4), (5.6, 24.6), (5.3, 26.4), (4.8, 28.2), (4.0, 30.0), (3.0, 31.3), (1.9, 32.05), (0.9, 32.35), (0, LONG)], 72)
    primer = lathe([(0, 0.15), (2.2, 0.15), (2.6, 0.42), (2.6, 1.6), (0, 1.6)], 48)
    fired = lathe([(0, 1.0), (0.6, 0.85), (1.0, 0.45), (1.3, 0.2), (2.2, 0.15), (2.6, 0.42), (3.0, 0.46), *outside[2:], (5.72, CASE), (5.65, 7.5), (1.0, 5.4), (0, 5.4)], 72)
    return [finish(o, n, smooth=32) for o, n in ((full, 'case'), (primer, 'primer'), (bullet, 'bullet'), (fired, 'case_fired'))]


def markings():
    """Made up writing, no name of a maker."""
    x = SIDE + 0.02
    put = lambda string, size, s, p: on_side(text(string, size), s, s * x, *at(p)[0])
    marks = [put('MIQ ARMS INC.', 2.7, -1, (715, 108)), put('CAL .45  M1911A1', 2.3, -1, (715, 131)), put('MODEL 1911', 3.0, 1, (380, 108)), put('CALIBER .45 AUTO', 2.5, 1, (380, 131))]
    y = 11.32
    number = on_side(text('No. 191145', 2.6), 1, y, *at((600, 200))[0])
    return finish(merge('markings_slide', *marks), 'markings_slide', smooth=0), finish(number, 'markings_frame', smooth=0)
