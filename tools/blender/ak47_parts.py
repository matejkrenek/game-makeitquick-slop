"""Every part of the AK-47 (type II, milled receiver, wooden furniture), a game model by its looks. The inside is made up and simplified so that it reads well when cut open.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the back of the chamber.
Outlines are written as points of the side view they were drawn over: "AK-47 type II noBG.png" on Wikimedia Commons, 1800 pixels wide, public domain. `at` turns them into millimetres by the overall length of 870 mm."""
import math

import fast_simplification
import numpy as np
import shapely
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter
from shapely.geometry import LineString, Polygon

from sdf import Field, blend, ease, rounded, without
from shapes import *

K = 870 / 1648                      # millimetres in one point of the picture
BREECH, BORE = 860, 222             # the origin in the picture
GAS = (BORE - 176) * K              # height of the gas tube over the bore
WIDE = 16.0                         # half of the width of the receiver


def at(*points):
    return [((BREECH - x) * K, (BORE - y) * K) for x, y in points]


Y = lambda x: (BREECH - x) * K
Z = lambda y: (BORE - y) * K


def side(points, a, b=None, name='part'):
    """An outline of the side view from x = a to b, or the same width on both sides."""
    return prism(at(*points), -a if b is None else a, a if b is None else b, 'x', name)


def curve(points, steps=8):
    p = np.array(points, float)
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    return [tuple(v) for v in CubicSpline(t, p)(np.linspace(0, t[-1], len(p) * steps))]


def window(x, y, r=0.0):
    """A rectangle of the side view with round corners, in points of the picture."""
    if not r:
        return [(x[0], y[0]), (x[1], y[0]), (x[1], y[1]), (x[0], y[1])]
    return list(shapely.box(x[0] + r, y[0] + r, x[1] - r, y[1] - r).buffer(r, 6).exterior.coords)[:-1]


def tube(path, r, sides=12, closed=False, name='part'):
    """A bent wire along points in space."""
    p = [Vector(v) for v in path]
    n, verts, faces, up = len(p), [], [], None
    for i in range(n):
        a, b = p[i - 1] if i or closed else p[0], p[(i + 1) % n] if i < n - 1 or closed else p[-1]
        d = (b - a).normalized()
        up = (up - d * up.dot(d)).normalized() if up else d.orthogonal().normalized()
        w = d.cross(up)
        verts += [p[i] + (up * math.cos(t) + w * math.sin(t)) * r for t in (2 * math.pi * s / sides for s in range(sides))]
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        faces += [(i * sides + s, i * sides + (s + 1) % sides, j * sides + (s + 1) % sides, j * sides + s) for s in range(sides)]
    if not closed:
        faces += [range(sides), range((n - 1) * sides, n * sides)]
    return add(name, verts, faces)


def field(x, a, b, step):
    """Space over a rectangle of the side view, corners a and b in points of the picture."""
    (y0, z0), (y1, z1) = at(a, b)
    return Field(x, (min(y0, y1), max(y0, y1)), (min(z0, z1), max(z0, z1)), step)


def moulded(f, d, faces, name, pivot=(0, 0, 0), smooth=38):
    v, t = f.mesh(d)
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=faces)
    return finish(add(name, v, t), name, pivot, smooth)


# --- Receiver and what is on top of it

def receiver():
    outline = [(770, 186), (806, 186), (806, 203), (882, 204), (890, 220), (1262, 221), (1263, 260), (1241, 299), (1130, 296), (1080, 291), (1032, 289), (1024, 295), (996, 297), (984, 290), (974, 286), (930, 282), (770, 276)]
    body = side(outline, WIDE)
    # Inside: a channel under the cover, room for the magazine and the trigger, a hole for the barrel
    cut(body, side(window((862, 1232), (150, 274)), 11.6), side(window((866, 984), (230, 320)), 13.5), side([(1078, 260), (1122, 260), (1122, 320), (1078, 320)], 4.4),
        side(window((760, 1232), (150, 219)), 11.6), cyl(9.6, -1, 60, n=64), side(window((1000, 1026), (270, 320)), 5))
    cut(body, side([(806, 180), (892, 180), (892, 220), (806, 220)], 11, 20))                     # lower on the right, where cases fly out
    for s in (-1, 1):
        lo = lambda a, b: sorted((s * a, s * b))
        cut(body, side(window((781, 932), (240, 271), 5), *lo(WIDE - 1.6, WIDE + 2)))             # hollow over the magazine that saves weight
        cut(body, side(window((760, 1270), (227.6, 229.6)), *lo(WIDE - 0.55, WIDE + 2)))          # line under the rail of the cover
    return finish(soften(body, 0.45, 2, 30), 'receiver', smooth=40)


def pins():
    out = []
    for x, y, r, up in ((998, 274, 8.3, 0.7), (1026, 267, 8.8, 0.7), (1100, 281, 8.8, 0.7), (1145, 243, 5.6, 0.6), (1256, 247, 4.2, 0.35)):
        c, r = at((x, y))[0], r * K
        for s in (-1, 1):
            head = lathe([(0, 0), (r, 0), (r, up * 0.55), (r * 0.82, up), (r * 0.42, up), (r * 0.36, up * 0.6), (0, up * 0.6)], 36)
            head.data.transform(Matrix.Translation((s * (WIDE - 0.02), *c)) @ Matrix.Rotation(-s * math.pi / 2, 4, 'Z'))
            out.append(head)
    axles = [cyl(2.4, -15, 15, 'x', at(c)[0], 24) for c in ((1026, 267), (1100, 281))]
    return finish(merge('pins', *out, *axles), 'pins', smooth=40)


COVER = [(806, 158), (1207, 158), (1229, 184), (1241, 188), (1259, 219), (1255, 221.5), (890, 221), (880, 204), (806, 203)]


def dust_cover():
    top, step, low = Z(158), Z(185), Z(224)
    def shape(k):   # half of the cross section from the bottom up, k mm further in
        arch = [((13.7 - k) * math.cos(t) ** 0.62, step + 2 + (top - step - 2 - k) * math.sin(t) ** 0.8) for t in np.linspace(0, math.pi / 2, 12)]
        half = [(WIDE - 0.3 - k, low - 3), (WIDE - 0.3 - k, step - 2.0), (WIDE - 0.9 - k, step - 0.7), (14.4 - k, step - 0.1), (13.7 - k, step + 0.6), *arch[:-1]]
        return half + [(-x, z) for x, z in reversed(half)]
    body, space = prism(shape(0), Y(1262), Y(806), 'y'), prism(shape(1.15), Y(1265), Y(800), 'y')
    keep(body, side(COVER, 30))
    inner = Polygon(at(*COVER)).buffer(-1.15, join_style=2).union(shapely.box(Y(1234), low - 5, Y(790), Z(197))).union(shapely.box(Y(860), low - 5, Y(790), top - 1.15))
    keep(space, prism(list(inner.exterior.coords)[:-1], -30, 30))
    cut(body, space)
    cut(body, side([(800, 174), (928, 174), (934, 180), (934, 204), (1168, 204), (1172, 208), (1172, 226), (800, 226)], 4, 30))   # port and the way of the handle, right side
    cut(body, side(window((1238, 1254), (188, 199)), 3.2))                                                                 # button of the spring
    return finish(soften(body, 0.3, 2, 32), 'dust_cover', smooth=42)


def rear_block():
    body = side([(690, 201), (690, 148), (693, 142), (700, 138), (712, 138), (718, 144), (726, 149), (740, 151.5), (812, 151.5), (815, 153), (813, 166), (808, 168), (806, 186), (808, 207), (764, 207), (764, 201)], 13.2)
    cut(body, side([(708, 120), (830, 120), (830, 157), (735, 157), (708, 152)], 7.2), cyl(8.0, -400, 400, c=(0, GAS), n=48))
    join(body, side(window((700, 806), (196, 206)), 12.6))
    lever = join(cyl(4.2, 12.6, 14.6, 'x', at((699, 150))[0], 32), side([(696, 146), (703, 146), (706, 196), (700, 199), (695, 196)], 12.8, 14.2))
    return finish(merge('rear_block', soften(body, 0.4, 2, 30), soften(lever, 0.3)), 'rear_block', smooth=40)


def rear_sight():
    leaf = side([(712, 141), (716, 138), (735, 137.5), (812, 139), (816, 131), (820, 131), (820, 142), (735, 143), (716, 144)], 5.9)
    cut(leaf, prism([(-0.95, Z(136)), (0.95, Z(136)), (0.95, Z(120)), (-0.95, Z(120))], Y(830), Y(800), 'y'))
    for i in range(8):   # lines of the scale
        cut(leaf, box((-6, -2.4), (Y(782 - i * 5.4), Y(782 - i * 5.4) + 0.5), (Z(138.6), Z(120))))
    slider = cut(cyl(8.2 * K, -10.5, 10.5, 'x', at((791, 141))[0], 36), side(window((770, 812), (120, 143.6)), 6.1))   # open on top, so that the notch is free
    for i in range(24):
        a = 2 * math.pi * i / 24
        c = Vector((0, Y(791), Z(141))) + Vector((0, math.cos(a), math.sin(a))) * 8.2 * K
        for s in (-1, 1):
            cut(slider, box(sorted((s * 7.6, s * 12)), (c.y - 0.2, c.y + 0.2), (c.z - 0.2, c.z + 0.2)))
    pivot = (0, *at((716, 141))[0])
    o = merge('rear_sight', soften(leaf, 0.2), slider)
    turned(o, 2.5, 'X', pivot)   # the top of the notch is level with the top of the front post, 45.7 mm over the bore
    return finish(o, 'rear_sight', pivot, 40)


def selector():
    """The long lever on the right side: safe, automatic, single shots. It stands on automatic, in the middle."""
    c = (1145, 243)
    outline = Polygon([(1149, 229), (1132, 230), (1110, 234), (925, 236), (917, 240), (917, 251), (925, 255), (1110, 252), (1132, 256), (1149, 257), (1158, 250), (1158, 236)]).buffer(-3, 6).buffer(3, 6)
    plate = side(list(outline.exterior.coords)[:-1], WIDE + 0.5, WIDE + 1.9)
    rib = side(window((945, 1112), (241, 247), 2.9), WIDE + 1.6, WIDE + 2.6)
    tab = side(window((917, 929), (237, 254), 3), WIDE + 0.5, WIDE + 6.2)
    knob = lathe([(0, 0), (6.6, 0), (6.6, 1.5), (5.8, 2.1), (2.8, 2.1), (2.6, 1.6), (0, 1.6)], 40)
    knob.data.transform(Matrix.Translation((WIDE + 1.0, *at(c)[0])) @ Matrix.Rotation(-math.pi / 2, 4, 'Z'))
    axle = cyl(3.2, -9, WIDE + 1, 'x', at(c)[0], 24)
    o = merge('selector', soften(join(plate, rib, tab), 0.35, 2, 30), knob, axle)
    turned(o, -1.2, 'X', (0, *at(c)[0]))
    return finish(o, 'selector', (WIDE, *at(c)[0]), 40)


# --- Barrel, gas and front sight

def barrel():
    body = lathe([(3.95, Y(76) - 0.6), (4.6, Y(76)), (7.0, Y(76)), (7.0, Y(300)), (7.35, Y(330)), (7.35, Y(440)), (8.4, Y(470)), (8.8, Y(690)), (11, Y(760)), (11, Y(764)), (9.5, Y(766)), (9.5, 0.4), (8.6, 0), (6.2, 0), (5.7, 1), (5.2, 28), (4.4, 33), (3.95, 37), (3.95, 60)], 72)
    # Close the bore between the mouth and the chamber
    bm = bmesh.new()
    bm.from_mesh(body.data)
    ends = [f for f in bm.faces if len(f.verts) == 72]
    bmesh.ops.delete(bm, geom=ends, context='FACES_ONLY')
    rings = [e for e in bm.edges if len(e.link_faces) == 1]
    bmesh.ops.bridge_loops(bm, edges=rings)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(body.data)
    bm.free()
    return finish(body, 'barrel', smooth=32)


def muzzle_nut():
    r = [(4.2, 97), (8.0, 97), (8.0, 92), (6.6, 91), (6.6, 88), (7.6, 87), (7.6, 80), (7.0, 78), (7.6, 77), (7.6, 75), (7.0, 73.6), (4.8, 73.6)]
    body = lathe([(a, Y(b)) for a, b in r], 48)
    cut(body, cyl(4.5, -500, 500, n=40))
    for i in range(4):
        a = math.radians(45 + 90 * i)
        cut(body, cyl(1.5, Y(99), Y(90), c=(8.0 * math.cos(a), 8.0 * math.sin(a)), n=16))
    return finish(soften(body, 0.2), 'muzzle_nut', smooth=40)


def front_base():
    f = field(13, (92, 120), (164, 258), 0.3)
    tower = f.slab(rounded(at((101, 146), (130, 146), (156, 200), (157, 214), (157, 226), (100, 226), (100, 200)), 1.0), 5.6 + 2.4 * ease(Z(170), Z(205), f.z), 1.0)
    collar = np.maximum(np.hypot(f.x, f.z) - 9.0, np.abs(f.y - Y(128.5)) - 28.5 * K)
    lug = f.slab(rounded(at((103, 230), (146, 230), (128, 252), (112, 252), (104, 246)), 1.2), 4.6, 1.2)
    d = blend(blend(tower, collar, 2.2), lug, 1.5)
    d = without(d, f.slab(rounded(at((109, 178), (131, 178), (139, 189), (139, 198), (109, 198)), 1.6), 30, 0.5), 0.8)
    drum = np.hypot(f.y - Y(115), f.z - Z(158))
    d = blend(d, np.maximum(drum - 4.6, f.x - 6.7), 0.5)
    d = without(d, np.maximum(np.abs(drum - 3.2) - 0.22, 6.3 - f.x), 0.2)
    d = np.maximum(d, 6.95 - np.hypot(f.x, f.z))
    return moulded(f, d, 5500, 'front_base')


def front_sight():
    """Two ears around the post, almost closed on top. A part of its own, so that it can be hidden under other sights."""
    f = field(11, (94, 118), (142, 154), 0.25)
    c = Z(141)
    away = np.hypot(f.x, f.z - c)
    hood = np.maximum(np.maximum(away - 8.0, 6.2 - away), np.abs(f.y - Y(117) - 0.18 * (f.z - c)) - 8.6)
    hood = np.maximum(hood, f.slab(rounded(at((99, 146), (100, 136), (106, 129), (116, 126), (127, 128), (134, 135), (136, 141), (133, 148), (99, 160)), 1.0), 20, 0.1))
    hood = without(hood, np.maximum(np.hypot(f.x, f.y - Y(115)) - 2.3, c - f.z), 0.3)
    foot = f.slab(Polygon(at((102, 145), (130, 145), (134, 150), (102, 150))), 5.6, 0.6)
    d = blend(hood, foot, 1.2)
    post = np.maximum(np.hypot(f.x, f.y - Y(115)) - 1.05, np.abs(f.z - Z(146)) - 5.6)
    base = np.maximum(np.hypot(f.x, f.y - Y(115)) - 2.6, np.abs(f.z - Z(148)) - 1.9)
    return moulded(f, blend(np.minimum(d, base), post, 0.4), 5500, 'front_sight')


def gas_block():
    f = field(14, (258, 150), (376, 260), 0.32)
    collar = np.maximum(np.hypot(f.x, f.z) - 9.8, np.abs(f.y - Y(302)) - 34.5 * K)
    top = np.maximum(np.hypot(f.x, f.z - GAS) - 8.9, np.maximum(f.y - Y(308), Y(366) - f.y))
    web = f.slab(rounded(at((268, 212), (274, 205), (298, 191), (308, 178), (314, 166), (323, 160), (350, 160), (350, 180), (337, 194), (337, 226), (268, 226)), 1.5), 7.4, 3.0)
    lug = f.slab(rounded(at((269, 228), (335, 228), (335, 245), (270, 243)), 0.8), 5.4, 1.0)
    knob = f.slab(rounded(at((310, 240), (331, 240), (328, 253), (315, 253)), 1.0), 3.6, 1.0)
    d = blend(blend(blend(collar, web, 3.0), top, 3.0), blend(lug, knob, 1.0), 1.4)
    d = np.maximum(d, f.y - Y(268))
    d = np.maximum(d, 7.2 - np.hypot(f.x, f.z))
    d = np.maximum(d, -np.maximum(np.hypot(f.x, f.z - GAS) - 7.3, f.y - Y(322)))
    return moulded(f, d, 6500, 'gas_block')


def gas_tube():
    body = lathe([(7.3, Y(362)), (8.7, Y(362)), (8.7, Y(378)), (8.2, Y(380)), (8.2, Y(446)), (8.9, Y(448)), (8.9, Y(470)), (7.9, Y(472)), (7.9, Y(690)), (7.3, Y(690))], 56, (0, GAS))
    cut(body, cyl(7.0, -300, 400, c=(0, GAS), n=56))
    for i in range(4):   # openings and flutes along both sides
        cut(body, side(window((386 + i * 15.5, 397 + i * 15.5), (165, 174), 2.5), 12))
    for s in (-1, 1):
        cut(body, side(window((380, 461), (177, 184), 3), *sorted((s * 7.45, s * 12))))
    return finish(soften(body, 0.2, 2, 35), 'gas_tube', smooth=40)


def cleaning_rod():
    body = lathe([(0, Y(108)), (2.2, Y(108)), (2.6, Y(110)), (2.6, Y(118)), (1.55, Y(121)), (1.55, Y(690)), (0, Y(690))], 20)
    turned(body, -0.25, 'X', (0, Y(108), 0))
    return finish(moved(body, 0, 0, Z(247.6)), 'cleaning_rod', smooth=40)


def bands():
    """Steel caps that hold the wood: at the front, on the upper wood and at the receiver."""
    out = []
    cap = lambda a, b, points, hole: cut(prism(points, Y(b), Y(a), 'y'), hole)
    def oval(w, top, low, r):
        return list(shapely.box(-w + r, low + r, w - r, top - r).buffer(r, 8).exterior.coords)[:-1]
    out.append(cut(join(cap(469, 484, oval(17.6, Z(200), Z(261.5), 9), cyl(7.3, -300, 400, n=48)), lathe([(0, Y(470)), (11.0, Y(470)), (11.0, Y(446)), (10.4, Y(443)), (0, Y(443))], 48)), cyl(7.3, -300, 400, n=48)))
    out.append(side(window((446, 466), (201, 214), 3), 4, 11.4))
    out.append(side(window((446, 466), (201, 214), 3), -11.4, -4))
    for a, b, w, t in ((471, 486, 14.6, 148), (667, 682, 15.4, 143.5)):
        out.append(cap(a, b, oval(w, Z(t), Z(199.4), 11.5), cyl(7.8, -300, 400, c=(0, GAS), n=48)))
    out.append(cap(756, 771, oval(WIDE + 0.6, Z(203), Z(275), 3), cyl(9.4, -300, 400, n=48)))
    return finish(merge('bands', *[soften(o, 0.55, 3, 32) for o in out]), 'bands', smooth=40)


# --- Moving parts

def bolt_carrier():
    c, r = GAS, 10.4
    section = [(-r, Z(219)), (r, Z(219)), (r, c - 1)] + [(r * math.cos(t), c - 1 + 7.6 * math.sin(t)) for t in np.linspace(0.15, math.pi - 0.15, 14)] + [(-r, c - 1)]
    body = prism(section, Y(1010), Y(822), 'y')
    cut(body, cyl(8.4, Y(948), 60, n=40), cyl(9.8, -0.3, 60, n=48), side([(955, 230), (1020, 230), (1020, 205), (985, 200), (955, 212)], 20), cyl(5.2, -200, Y(930), c=(0, GAS), n=32))
    cut(body, side(window((850, 925), (180, 192), 3), 9.4, 12), side(window((850, 925), (180, 192), 3), -12, -9.4))
    rod = lathe([(0, Y(372)), (6.6, Y(372)), (6.8, Y(373)), (6.8, Y(396)), (4.4, Y(402)), (4.4, Y(640)), (5.6, Y(660)), (5.6, Y(815)), (7.2, Y(824)), (0, Y(824))], 40, (0, GAS))
    for i in range(3):
        cut(rod, cut(cyl(9, Y(380 + i * 5), Y(378 + i * 5), c=(0, GAS), n=40), cyl(5.9, Y(382 + i * 5), Y(376 + i * 5), c=(0, GAS), n=40)))
    join(body, side(window((938, 962), (201, 216), 4), 8, 13.5))
    h = at((950, 209))[0]
    handle = tube([(11, h[0], h[1]), (18, h[0], h[1]), (24, h[0] - 0.6, h[1] + 0.6), (30, h[0] - 2.4, h[1] + 2.0), (35, h[0] - 4.4, h[1] + 3.6), (38, h[0] - 5.6, h[1] + 4.6)], 3.9, 20)
    tip = lathe([(0, -2.6), (2.2, -2.2), (3.6, -0.8), (3.9, 0.6), (3.9, 3), (0, 3)], 20)
    tip.data.transform(Matrix.Translation((38.6, h[0] - 5.9, h[1] + 4.8)) @ Matrix.Rotation(math.radians(66), 4, 'Z'))
    return finish(merge('bolt_carrier', soften(body, 0.4, 2, 30), rod, handle, tip), 'bolt_carrier', smooth=40)


def bolt():
    body = lathe([(0, 0.2), (5.4, 0.2), (5.8, -0.4), (7.9, -0.8), (7.9, -16), (6.2, -17), (6.2, -50), (5, -52), (0, -52)], 40)
    join(body, box((-10.4, -6), (-15, -4), (-3.4, 3.0)), box((6, 10.4), (-15, -4), (-1.2, 4.6)))
    cut(body, box((5.0, 9), (-14, 2), (-2.2, 1.0)))
    claw = box((5.4, 7.6), (-13, 0.8), (-1.9, 0.7))
    return finish(merge('bolt', soften(body, 0.3), soften(claw, 0.2)), 'bolt', smooth=40)


def recoil():
    z = GAS - 1.2
    rod = lathe([(0, Y(955)), (1.6, Y(955)), (1.6, Y(1212)), (0, Y(1212))], 20, (0, z))
    base = side([(1206, 174), (1212, 174), (1222, 188), (1236, 190), (1252, 191), (1254, 197), (1240, 200), (1226, 204), (1226, 236), (1216, 236), (1216, 200)], 2.9)
    return (finish(merge('recoil_guide', rod, soften(base, 0.4)), 'recoil_guide', smooth=40),
            finish(coil(3.7, 0.55, Y(1206), Y(935), 27, c=(0, z), sides=8, steps=22), 'recoil_spring', (0, Y(1206), z), 180))


def trigger():
    front = curve([(1086, 292), (1095, 300), (1097, 311), (1093, 323), (1086, 332), (1077, 337.5)], 4)
    back = curve([(1080, 341.5), (1091, 338), (1100, 328), (1106, 314), (1109, 304), (1120, 294)], 4)
    shoe = side(front + [(1074, 339)] + back + [(1122, 280), (1112, 270), (1082, 276)], 3.4)
    return finish(soften(shoe, 1.2, 4, 40), 'trigger', (0, *at((1100, 281))[0]), 50)


def hammer():
    body = side([(1020, 262), (1032, 262), (1036, 246), (1012, 232), (1000, 212), (994, 214), (996, 236), (1016, 250), (1014, 262), (1018, 274), (1030, 274)], 5)
    join(body, cyl(5.2, -9, 9, 'x', at((1026, 267))[0], 32))
    spring = [coil(6.4, 0.8, *sorted((s * 5.6, s * 10.4)), 3, 'z', sides=6) for s in (-1, 1)]
    for o in spring:
        o.data.transform(Matrix.Translation((0, *at((1026, 267))[0])) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    return finish(merge('hammer', soften(body, 0.4), *spring), 'hammer', (0, *at((1026, 267))[0]), 45)


def trigger_guard():
    band = LineString(curve([(1027, 296), (1027, 318), (1029, 338), (1036, 348), (1052, 352), (1080, 353.5), (1106, 354), (1118, 349), (1128, 338), (1134, 324)], 8)).buffer(2.4, 6, cap_style=2)
    strap = side(list(band.exterior.coords)[:-1], 6.6)
    cheeks = [side([(993, 292), (1026, 292), (1027, 338), (1018, 340), (1002, 338), (994, 328)], *sorted((s * 6.1, s * 7.7))) for s in (-1, 1)]
    plate = side(window((990, 1034), (290, 297)), 7.7)
    pin = lathe([(0, -8.3), (2.6, -8.3), (2.9, -7.9), (2.9, 7.9), (2.6, 8.3), (0, 8.3)], 24)
    turned(pin, 90, 'Z')
    moved(pin, 0, *at((1004, 323))[0])
    ferrule = side([(1127, 292), (1242, 295), (1240, 307), (1200, 311), (1129, 319)], 14.4)
    cut(ferrule, side(window((1080, 1122), (260, 330)), 30))
    return finish(merge('trigger_guard', soften(strap, 0.5), *[soften(o, 0.35) for o in cheeks], soften(plate, 0.4), pin, soften(ferrule, 0.9, 3)), 'trigger_guard', smooth=40)


def mag_catch():
    lever = side(curve([(996, 300), (995, 318), (999, 336), (1004, 352), (1008, 362)], 5) + curve([(1010, 361), (1011, 348), (1012, 334), (1016, 318), (1014, 300)], 5), 5.6)
    return finish(soften(lever, 0.8, 3, 40), 'mag_catch', (0, *at((1004, 323))[0]), 45)


# --- Wood. Soft shapes, so they are distance fields

def sanded(d, points):
    """Takes the creases out of a shape, as sandpaper does. points = how many samples far."""
    return gaussian_filter(np.ascontiguousarray(d), points)


def handguard_lower():
    f = field(25, (478, 194), (762, 292), 0.45)
    outline = rounded(at((481, 200), (505, 200), (513, 206), (555, 206), (562, 200.5), (600, 200.5), (608, 206), (650, 206), (657, 201), (759, 202), (759, 272), (751, 283), (740, 287), (725, 283), (697, 275), (600, 271), (481, 260)), 1.2)
    wide = 17.2 + 3.6 * ease(Y(500), Y(600), f.y) + 1.4 * ease(Y(640), Y(715), f.y) - 5.0 * ease(Y(738), Y(760), f.y)
    d = f.slab(outline, wide, 10.5 - 6.5 * ease(Y(735), Y(759), f.y))
    d = sanded(d, 2.2)
    d = without(d, np.hypot(f.x, f.z) - 9.8, 0.4)
    d = without(d, np.maximum(f.x - 9.8, -f.z), 0.4)
    d = without(d, np.maximum(f.x - 3, np.abs(f.z - Z(247)) - 3.2), 0.4)
    return moulded(f, d, 10000, 'handguard_lower', smooth=60)


def handguard_upper():
    f = field(21, (480, 134), (674, 204), 0.42)
    outline = rounded(at((482, 149), (560, 147), (668, 144.5), (672, 146), (672, 198), (656, 198), (650, 194.5), (608, 194.5), (600, 196.5), (562, 196.5), (555, 194.5), (513, 194.5), (505, 198), (482, 198)), 0.8)
    d = f.slab(outline, 14.4 + 1.2 * ease(Y(490), Y(640), f.y), 11.5)
    d = sanded(d, 1.8)
    d = without(d, np.hypot(f.x, f.z - GAS) - 8.4, 0.3)
    return moulded(f, d, 9000, 'handguard_upper', smooth=60)


def grip():
    f = field(22, (1114, 294), (1284, 502), 0.42)
    points = curve([(1131, 317), (1125, 325), (1127, 335), (1139, 346), (1151, 363), (1164, 394), (1176, 425), (1187, 453), (1192, 473), (1195, 485), (1203, 490.5), (1218, 492)]) + curve([(1222, 492), (1240, 488), (1256, 478), (1268, 464), (1272.5, 450), (1267, 428), (1252, 398), (1239, 367), (1234.5, 343), (1238, 325), (1241, 300)])
    outline = Polygon(at(*points, (1132, 300))).buffer(0)
    waist = np.hypot((f.y - Y(1190)) / 60, (f.z - Z(395)) / 60)
    d = f.slab(outline, 14.4 + 2.2 * ease(Z(420), Z(480), f.z) + 0.6 * ease(1, 0, waist), 9.5 - 5.5 * ease(Z(465), Z(490), f.z) - 6 * ease(Z(328), Z(312), f.z))
    d = sanded(d, 2.5)
    d = np.maximum(d, f.z - Z(309) + 0.105 * (f.y - Y(1185)))
    return moulded(f, d, 8000, 'grip', smooth=60)


STOCK = curve([(1303, 226), (1360, 237), (1400, 243.4), (1420, 243.2), (1436, 236), (1453, 231.2), (1476, 233.4)], 8) + [(1712, 276), (1708, 330), (1690, 470)]


def stock():
    f = field(26, (1294, 218), (1722, 492), 0.6)
    outline = rounded(at(*STOCK, (1684, 480), (1672, 479.5), (1560, 424), (1292, 307)), 1.5)
    wide = 12.6 + 6.2 * ease(Y(1330), Y(1640), f.y)
    d = f.slab(outline, wide, 8.5 + 5.0 * ease(Y(1330), Y(1600), f.y) - 10 * ease(Y(1690), Y(1712), f.y - 0.2 * (f.z - Z(276))))
    d = sanded(d, 2.5)
    d = np.maximum(d, f.y - Y(1302) + 0.13 * (f.z - Z(226)))
    return moulded(f, d, 10000, 'stock', smooth=60)


def stock_metal():
    tang = side([(1258, 221), (1267, 219.5), (1304, 226), (1293, 307), (1246, 299), (1240, 290), (1240, 240)], 13.4)
    f = field(26, (1662, 262), (1732, 496), 0.45)
    outline = rounded(at((1700, 273.5), (1714, 275), (1721, 284), (1720, 299), (1694, 462), (1688, 477), (1676, 480.8), (1668, 478), (1683, 466), (1707, 310), (1709, 290)), 1.4)
    plate = f.slab(outline, 19.4, 2.0)
    corner = np.hypot(np.maximum(f.x - 12, 0), np.maximum(np.abs(f.z - Z(378)) - 47, 0) * 1.0)
    v, t = f.mesh(np.maximum(plate, corner - 7.6))
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=7000)
    x = -17.0   # a sling loop on the left side
    foot = side(window((1342, 1399), (270, 299), 9), x - 0.6, x + 4)
    turned(foot, -9, 'X', (0, *at((1370, 285))[0]))
    screws = [cyl(4.6 * K, x - 1.5, x, 'x', at(p)[0], 20) for p in ((1387, 288), (1343, 276))]
    eye = turned(side(window((1362, 1370), (272, 298), 2), x - 3.6, x), -9, 'X', (0, *at((1366, 285))[0]))
    path = curve([(1348, 262), (1354, 250), (1362, 249), (1369, 256), (1367, 272), (1364, 290), (1356, 304), (1344, 317), (1334, 318), (1327, 308), (1331, 292), (1340, 276), (1348, 262)], 4)[:-1]
    loop = tube([(x - 2.4, *p) for p in at(*path)], 1.45, 10, True)
    return finish(merge('stock_metal', soften(tang, 0.7, 3, 30), add('plate', v, t), soften(foot, 0.4), *screws, soften(eye, 0.3), loop), 'stock_metal', smooth=40)


# --- Magazine. Everything in it follows two arcs, `place` turns (depth 0 front to 1 back, way down in mm) into the side view

FRONT = at((868, 287), (861, 322), (849, 356), (834, 387), (814, 416), (790, 444), (762, 470), (735, 492), (711, 512))
BACK = at((976, 290), (968, 330), (955, 370), (937, 407), (913, 446), (883, 485), (849, 523), (811, 562), (771, 602))


def arc(points):
    p = np.array(points)
    a = np.c_[2 * p, np.ones(len(p))]
    cy, cz, k = np.linalg.lstsq(a, (p ** 2).sum(1), rcond=None)[0]
    return np.array([cy, cz]), math.sqrt(k + cy ** 2 + cz ** 2)


(CF, RF), (CB, RB) = arc(FRONT), arc(BACK)
TOP = Z(236)                        # the top of the lips
START = math.asin((TOP - 3 - CB[1]) / RB)
END = math.atan2(BACK[-1][1] - CB[1], BACK[-1][0] - CB[0])


def along_back(angle):
    """A point of the back arc, measured from straight back (-Y)."""
    return CB + RB * np.array([-math.cos(angle), math.sin(angle)])


def place(u, s):
    angle = START - s / RB
    back = along_back(angle)
    d = (back - CB) / RB
    o = CB - CF
    front = CB + d * (-(o @ d) + math.sqrt((o @ d) ** 2 - o @ o + RF ** 2))
    return front + (back - front) * u, angle


LONG = float((START - math.atan2(BACK[-1][1] - CB[1], -(BACK[-1][0] - CB[0]))) * RB)


def magazine():
    bar = lambda a, b, soft, u: ease(a - soft, a, u) * ease(b + soft, b, u)
    across = np.unique(np.r_[np.linspace(0, 0.05, 6), np.linspace(0.05, 0.95, 60), np.linspace(0.95, 1, 6)])
    def half(s):
        """Half of the width over the depth: stamped ribs along the box, two bands at the bottom, narrow lips."""
        u = across
        ribs = sum(bar(c - 0.018, c + 0.018, 0.03, u) for c in (0.36, 0.51, 0.66, 0.81)) * ease(29, 33, s) * ease(LONG - 25, LONG - 29, s)
        bands = sum(ease(1.9, 0.7, abs(s - LONG + k)) for k in (6.5, 19.5)) * bar(0.07, 0.93, 0.03, u)
        return 12.5 + 0.7 * ease(0.17, 0.2, u) * ease(24, 28, s) + 1.1 * ribs + 0.9 * bands
    def loft(ways, k, r, wide):
        """The box k mm further in, with corners rounded by r."""
        verts, n = [], 2 * len(across)
        for s in ways:
            deep = float(np.linalg.norm(place(1, s)[0] - place(0, s)[0]))
            edge = np.minimum(across, 1 - across) * (deep - 2 * k)
            w = wide(s) - k - r + np.sqrt(np.maximum(r * r - np.maximum(r - edge, 0) ** 2, 0))
            pts = [place((k + v * (deep - 2 * k)) / deep, s)[0] for v in across]
            verts += [(x, *p) for x, p in zip(w, pts)] + [(-x, *p) for x, p in zip(w[::-1], pts[::-1])]
        faces = [range(n), range((len(ways) - 1) * n, len(ways) * n)]
        faces += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(ways) - 1) for i in range(n)]
        return add('mag', verts, faces)
    ways = np.unique(np.r_[np.linspace(-3, 24, 8), np.linspace(24, 34, 9), np.linspace(34, LONG - 30, 26), np.linspace(LONG - 30, LONG - 24, 7), np.linspace(LONG - 23, LONG - 16, 13), np.linspace(LONG - 10, LONG - 3, 13), LONG])
    body = loft(ways, 0, 2.2, half)
    cut(body, loft(np.r_[-4, 1, np.linspace(9, LONG + 4, 24)], 1.2, 1.4, lambda s: np.full(len(across), 12.5 if s > 5 else 6.6)))   # the lips lean in over the rounds
    front = [tuple(place(u, s)[0]) for u, s in ((-0.3, -8), (0.34, -8), (0.34, 5), (0.12, 9), (-0.3, 9))]
    cut(body, prism(front, -30, 30))                                                                                             # open in front for the bullets
    ring = loft([25.6, 26, 29.4, 29.8], -1.1, 1.5, lambda s: np.full(len(across), 12.7))
    cut(ring, loft([20, 35], 0.4, 1.4, lambda s: np.full(len(across), 12.5)))
    join(body, ring, side([(964, 286), (985, 289), (984, 300), (979, 312), (964, 312)], 5))
    body = finish(body, 'mag_body', smooth=48)

    def slab_at(a, b, half, u0, u1, name):
        pts = [(half * x, *place(u, s)[0]) for x in (-1, 1) for s in (a, b) for u in np.linspace(u0, u1, 9)]
        return hull(pts, name)
    floor = slab_at(LONG - 0.2, LONG + 1.7, 13.4, -0.015, 1.02, 'floor')
    join(floor, slab_at(LONG - 1.8, LONG + 1.7, 14.3, 0.03, 0.97, 'floor'))
    floor = finish(soften(floor, 0.5, 2, 30), 'mag_floor', smooth=40)
    top = 6.0
    follower = slab_at(top + 5.0, top + 9, 10.2, 0.06, 0.95, 'follower')
    join(follower, slab_at(top + 1, top + 6, 4.4, 0.1, 0.93, 'follower'), slab_at(top + 8, top + 22, 9.4, 0.06, 0.16, 'follower'), slab_at(top + 8, top + 22, 9.4, 0.85, 0.94, 'follower'))
    follower = finish(soften(follower, 0.6, 2, 30), 'mag_follower', (0, *place(0.5, top)[0]), 40)
    # The spring is bent along the arcs
    path, turns, a, b = [], 11, top + 10, LONG - 1.6
    for i in range(turns * 26 + 1):
        t = i / (turns * 26)
        g = 2 * math.pi * turns * t
        h = min(max((t * turns - 0.8) / (turns - 1.6), 0), 1)
        k = max(abs(math.cos(g)), abs(math.sin(g))) ** 0.6   # nearly a rectangle
        path.append((8.6 * math.cos(g) / k, *place(0.5 + 0.36 * math.sin(g) / k, a + (b - a) * h)[0]))
    spring = finish(tube(path, 0.65, 7), 'mag_spring', (0, *place(0.5, LONG)[0]), 180)
    return body, floor, follower, spring


def stack(count=30):
    """Places of the rounds in a full magazine, the first on top: the base of the case as (x, y, z), how far the round is turned about X and its size, a little less than real so that it fits between the walls."""
    out = []
    for i in range(count):
        s = 5.0 + (0 if i == 0 else 4.2 + 5.62 * (i - 1) + 1.2 * min(i, 2))
        deep = float(np.linalg.norm(place(1, s)[0] - place(0, s)[0]))
        p, angle = place(1 - 1.7 / deep, s)
        out.append(((0.0 if i == 0 else (5.5 if i % 2 else -5.5) * (0.75 if i == 1 else 1), *p), -angle, min(1, (deep - 3.4) / 56)))
    return out


# --- The 7.62 x 39 round. Origin at the base of the case, the bullet points to the muzzle

def cartridge():
    mouth = 38.6
    outside = [(0.0, 0.4), (2.9, 0.4), (2.9, 0.0), (5.25, 0.0), (5.65, 0.4), (5.65, 1.2), (4.8, 1.7), (4.8, 2.5), (5.62, 3.4), (5.05, 30.4), (4.9, 31.1), (4.4, 33.2), (4.3, 33.9), (4.28, mouth)]
    full = lathe(outside + [(3.98, mouth), (3.9, 30), (0, 28)], 64)
    curve = [(3.92, 32), (3.92, 39.6), (3.8, 41.4), (3.55, 43.9), (3.15, 46.6), (2.6, 49.4), (1.95, 52.1), (1.35, 54.4), (0.95, 55.5), (0.5, 55.95), (0, 56)]
    bullet = lathe([(0, 32)] + curve, 64)
    primer = lathe([(0, 0.15), (2.2, 0.15), (2.55, 0.42), (2.55, 1.6), (0, 1.6)], 48)
    fired = lathe([(0, 1.0), (0.6, 0.85), (1.0, 0.4), (1.3, 0.2), (2.2, 0.15), (2.55, 0.42), (2.9, 0.46), *outside[2:], (4.0, mouth), (4.0, 33.6), (4.6, 30.6), (5.0, 7), (1, 5.2), (0, 5.2)], 64)
    return [finish(o, n, smooth=32) for o, n in ((full, 'case'), (primer, 'primer'), (bullet, 'bullet'), (fired, 'case_fired'))]


def markings():
    """Made up number and the two letters by the selector: АВ automatic, ОД single shots."""
    out, x = [], WIDE + 0.02
    put = lambda string, size, s, p: out.append(on_side(text(string, size), s, s * x, *at(p)[0]))
    put('MIQ 1947', 4.4, -1, (870, 213))
    put('АВ', 4.0, 1, (950, 237))
    put('ОД', 4.0, 1, (950, 274))
    put('1947', 3.4, 1, (1204, 262))
    return finish(merge('markings_receiver', *out), 'markings_receiver', smooth=0)
