"""Every part of the Saiga-12, a self-loading 12 gauge shotgun on the action of the AK, a game model by its looks. The inside is made up and simplified.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the back of the chamber.
What it shares with the AK-47 (hammer, trigger, guard, sights, spring) comes from ak47_parts.py, so hands of the AK fit it. Its own are the wide barrel, the long port, the box for eight shells and the black polymer.
Not measured on a picture, the proportions are those of the AK here around a 12 gauge shell. Outlines are in points of the side view of the AK, see `at` there."""
import math

import fast_simplification
import numpy as np
import shapely
from shapely.geometry import Polygon

from ak47_parts import COVER, GAS, STOCK, Y, Z, WIDE, at, curve, field, moulded, sanded, side, tube, window
from sdf import blend, ease, rounded, without
from shapes import *

MUZZLE, BORE, THICK = 430, 9.25, 11.6   # end of the barrel, radius of its hole, its outside in the handguard
SHELLS, PITCH = 8, 21.6                  # in the magazine, from one to the next along its back
BASE = -65.0                             # base of the top shell


# --- Receiver and cover

def receiver():
    outline = [(770, 186), (806, 186), (806, 203), (882, 204), (890, 220), (1262, 221), (1263, 260), (1241, 299), (1130, 296), (1080, 291), (1040, 290), (770, 290)]
    body = side(outline, WIDE)
    cut(body, side(window((862, 1232), (150, 274)), 11.7), side(window((858, 993), (225, 320)), 14.0), side([(1078, 260), (1122, 260), (1122, 320), (1078, 320)], 4.4),
        side(window((760, 1232), (150, 219)), 11.7), cyl(12.0, -1, 60, n=64), side(window((1000, 1026), (270, 320)), 5))
    cut(body, side([(806, 180), (994, 180), (994, 226), (988, 232), (870, 232), (862, 226), (806, 222)], 11, 20))   # lower on the right, where hulls fly out
    for s in (-1, 1):
        lo = lambda a, b: sorted((s * a, s * b))
        if s < 0:
            cut(body, side(window((1010, 1270), (227.6, 229.6)), *lo(WIDE - 0.5, WIDE + 2)))          # line under the rail of the cover
        cut(body, side(window((890, 905), (262, 277), 5), *lo(WIDE - 0.9, WIDE + 2)))                 # dimple of a stamped receiver over the magazine
    rivets = []
    for x, y in ((786, 214), (786, 262), (820, 262), (1192, 238), (1232, 238), (1222, 280)):
        for s in (-1, 1):
            head = lathe([(0, -1), (2.9, -1), (2.8, 0.35), (2.0, 0.85), (0, 1.0)], 24)
            head.data.transform(Matrix.Translation((s * (WIDE - 0.02), *at((x, y))[0])) @ Matrix.Rotation(-s * math.pi / 2, 4, 'Z'))
            rivets.append(head)
    return finish(merge('receiver', soften(body, 0.45, 2, 30), *rivets), 'receiver', smooth=40)


def dust_cover():
    top, step, low = Z(158), Z(185), Z(224)
    def shape(k):   # half of the cross section from the bottom up, k mm further in
        arch = [((13.7 - k) * math.cos(t) ** 0.62, step + 2 + (top - step - 2 - k) * math.sin(t) ** 0.8) for t in np.linspace(0, math.pi / 2, 12)]
        half = [(WIDE - 0.3 - k, low - 3), (WIDE - 0.3 - k, step - 2.0), (WIDE - 0.9 - k, step - 0.7), (14.4 - k, step - 0.1), (13.7 - k, step + 0.6), *arch[:-1]]
        return half + [(-x, z) for x, z in reversed(half)]
    body, space = prism(shape(0), Y(1262), Y(806), 'y'), prism(shape(1.15), Y(1265), Y(800), 'y')
    for x in range(1016, 1200, 26):   # pressed ribs make the thin steel stiff
        rib = prism(shape(-0.75), Y(x + 9), Y(x), 'y')
        keep(rib, side([(800, 140), (1206, 140), (1206, 183), (800, 183)], 30))
        join(body, rib)
    keep(body, side([(x, y - 2 if y == 158 else y) for x, y in COVER], 30))
    inner = Polygon(at(*COVER)).buffer(-1.15, join_style=2).union(shapely.box(Y(1234), low - 5, Y(790), Z(197))).union(shapely.box(Y(860), low - 5, Y(790), top - 1.15))
    keep(space, prism(list(inner.exterior.coords)[:-1], -30, 30))
    cut(body, space)
    cut(body, side([(800, 176), (984, 176), (992, 183), (992, 203), (1168, 203), (1172, 207), (1172, 226), (800, 226)], 4, 30))   # port for a whole shell and the way of the handle
    cut(body, side(window((1238, 1254), (188, 199)), 3.2))
    return finish(soften(body, 0.3, 2, 32), 'dust_cover', smooth=42)


# --- Barrel and gas

def barrel():
    profile = [(BORE, MUZZLE - 1.0), (BORE + 1.0, MUZZLE), (11.3, MUZZLE), (11.3, 300), (THICK, 260), (THICK, Y(764)), (12.6, Y(766)), (12.0, Y(770)), (12.0, 0.4), (11.6, 0), (11.2, 0), (10.4, 1.8), (10.3, 66), (BORE, 72), (BORE, MUZZLE - 1.0)]
    n, m = 80, len(profile) - 1
    verts = [(r * math.cos(2 * math.pi * i / n), y, r * math.sin(2 * math.pi * i / n)) for r, y in profile[:-1] for i in range(n)]
    faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) % m * n + (i + 1) % n, (j + 1) % m * n + i) for j in range(m) for i in range(n)]
    return finish(add('barrel', verts, faces), 'barrel', smooth=32)


def muzzle_nut():
    """The ring over the thread for a choke."""
    body = lathe([(11.0, 404), (13.2, 404), (13.7, 404.6), (13.7, 424), (13.0, 425.4), (11.0, 425.4), (11.0, 404)], 64)
    for i in range(16):
        a = 2 * math.pi * i / 16
        cut(body, cyl(1.1, 407, 422, c=(14.1 * math.cos(a), 14.1 * math.sin(a)), n=12))
    return finish(soften(body, 0.2), 'muzzle_nut', smooth=40)


def front_base():
    f = field(16, (95, 118), (164, 256), 0.32)
    tower = f.slab(rounded(at((101, 146), (130, 146), (150, 192), (158, 212), (158, 226), (102, 226), (101, 200)), 1.0), 5.6 + 3.6 * ease(Z(172), Z(202), f.z), 1.0)
    collar = np.maximum(np.hypot(f.x, f.z) - 14.2, np.abs(f.y - Y(130)) - 28 * 0.528)
    d = blend(tower, collar, 2.4)
    d = without(d, f.slab(rounded(at((110, 170), (128, 170), (137, 188), (110, 188)), 1.4), 30, 0.5), 0.7)
    d = np.maximum(d, 11.2 - np.hypot(f.x, f.z))
    return moulded(f, d, 5500, 'front_base')


def gas_block():
    f = field(17, (258, 150), (376, 256), 0.36)
    collar = np.maximum(np.hypot(f.x, f.z) - 14.4, np.abs(f.y - Y(306)) - 17)
    top = np.maximum(np.hypot(f.x, f.z - GAS) - 9.6, np.maximum(f.y - Y(292), Y(366) - f.y))
    web = f.slab(rounded(at((278, 206), (290, 172), (340, 172), (340, 206)), 1.5), 8.6, 3.0)
    d = blend(blend(collar, web, 3.0), top, 2.6)
    d = np.maximum(d, 11.5 - np.hypot(f.x, f.z))
    d = np.maximum(d, -np.maximum(np.hypot(f.x, f.z - GAS) - 7.3, f.y - Y(322)))
    body = moulded(f, d, 6500, 'gas_block')
    # The plug in front is turned for light and for heavy shells
    plug = lathe([(0, Y(296)), (8.4, Y(296)), (8.8, Y(292) + 0.6), (8.8, Y(276)), (8.0, Y(274)), (0, Y(274))], 40, (0, GAS))
    for i in range(10):
        a = 2 * math.pi * i / 10
        cut(plug, cyl(1.5, Y(290), Y(260), c=(9.2 * math.cos(a), GAS + 9.2 * math.sin(a)), n=12))
    cut(plug, box((-0.9, 0.9), (Y(278), Y(270)), (GAS - 6, GAS + 6)))
    return finish(merge('gas_block', body, soften(plug, 0.3)), 'gas_block', smooth=40)


def gas_tube():
    body = lathe([(7.3, Y(362)), (8.7, Y(362)), (8.7, Y(378)), (8.2, Y(380)), (8.2, Y(446)), (8.9, Y(448)), (8.9, Y(470)), (7.9, Y(472)), (7.9, Y(690)), (7.3, Y(690))], 56, (0, GAS))
    cut(body, cyl(7.0, -300, 400, c=(0, GAS), n=56))
    for i in range(3):
        cut(body, side(window((388 + i * 18, 400 + i * 18), (165, 174), 2.5), 12))
    return finish(soften(body, 0.2, 2, 35), 'gas_tube', smooth=40)


def bands():
    """Steel caps that hold the handguard."""
    def cap(a, b, w, top, low, r, hole):
        points = list(shapely.box(-w + r, low + r, w - r, top - r).buffer(r, 8).exterior.coords)[:-1]
        return soften(cut(prism(points, Y(b), Y(a), 'y'), hole), 0.55, 3, 32)
    return finish(merge('bands', cap(469, 484, 19.0, Z(198), Z(271), 9, cyl(THICK + 0.1, -300, 400, n=56)), cap(471, 486, 14.6, Z(148), Z(197.6), 11.5, cyl(7.8, -300, 400, c=(0, GAS), n=48)),
                        cap(756, 771, WIDE + 0.6, Z(203), Z(287), 3, cyl(THICK + 0.1, -300, 400, n=56))), 'bands', smooth=40)


# --- Moving parts

def bolt_carrier():
    c, r = GAS, 11.3
    section = [(-r, Z(219)), (r, Z(219)), (r, c - 1)] + [(r * math.cos(t), c - 1 + 7.6 * math.sin(t)) for t in np.linspace(0.15, math.pi - 0.15, 14)] + [(-r, c - 1)]
    body = prism(section, Y(1010), Y(822), 'y')
    cut(body, cyl(9.7, Y(958), 60, n=48), cyl(11.0, -0.3, 60, n=48), side([(962, 230), (1020, 230), (1020, 205), (988, 200), (962, 212)], 20), cyl(5.2, -200, Y(930), c=(0, GAS), n=32))
    for i in range(5):   # grooves on its side
        cut(body, side(window((858 + i * 16, 864 + i * 16), (181, 196), 2.4), 10.5, 13))
    rod = lathe([(0, Y(372)), (6.6, Y(372)), (6.8, Y(373)), (6.8, Y(396)), (4.4, Y(402)), (4.4, Y(640)), (5.6, Y(660)), (5.6, Y(815)), (7.2, Y(824)), (0, Y(824))], 40, (0, GAS))
    join(body, side(window((938, 962), (201, 216), 4), 8, 13.8))
    h = at((950, 209))[0]
    handle = tube([(11, *h), (18, *h), (24, h[0] - 0.6, h[1] + 0.6), (30, h[0] - 2.4, h[1] + 2.0), (35, h[0] - 4.4, h[1] + 3.6), (38, h[0] - 5.6, h[1] + 4.6)], 3.9, 20)
    tip = lathe([(0, -2.6), (2.2, -2.2), (3.6, -0.8), (3.9, 0.6), (3.9, 3), (0, 3)], 20)
    tip.data.transform(Matrix.Translation((38.6, h[0] - 5.9, h[1] + 4.8)) @ Matrix.Rotation(math.radians(66), 4, 'Z'))
    return finish(merge('bolt_carrier', soften(body, 0.4, 2, 30), rod, handle, tip), 'bolt_carrier', smooth=40)


def bolt():
    body = lathe([(0, 0.2), (8.6, 0.2), (9.3, -0.4), (9.3, -20), (7.4, -21), (7.4, -54), (6, -56), (0, -56)], 48)
    join(body, box((-11.2, -7), (-17, -5), (-3.4, 3.0)), box((7, 11.2), (-17, -5), (-1.2, 4.6)))
    claw = box((8.2, 10.4), (-15, 1.2), (-2.3, 1.1))
    return finish(merge('bolt', soften(body, 0.3), soften(claw, 0.2)), 'bolt', smooth=40)


# --- Black polymer

def handguard_lower():
    f = field(27, (478, 194), (762, 300), 0.45)
    outline = rounded(at((481, 199), (759, 202), (759, 284), (748, 291), (730, 289), (700, 283), (600, 279), (481, 270)), 1.6)
    wide = 18.6 + 2.4 * ease(Y(500), Y(590), f.y) + 1.0 * ease(Y(640), Y(715), f.y) - 4.4 * ease(Y(738), Y(760), f.y)
    d = sanded(f.slab(outline, wide, 9.5 - 5.5 * ease(Y(735), Y(759), f.y)), 1.8)
    for x in range(530, 722, 24):   # grooves for the fingers
        d = without(d, np.maximum(np.abs(f.y - Y(x)) - 1.5, 17.0 + 2.2 * ease(Y(500), Y(590), f.y) - np.hypot(np.abs(f.x), np.maximum(-f.z - 12, 0) * 0.86)), 0.7)
    d = without(d, np.hypot(f.x, f.z) - THICK - 0.2, 0.4)
    d = without(d, np.maximum(f.x - THICK - 0.2, -f.z), 0.4)
    d = without(d, np.maximum(-f.x - THICK - 0.2, -f.z), 0.4)
    return moulded(f, d, 14000, 'handguard_lower', smooth=45)


def handguard_upper():
    f = field(21, (480, 134), (674, 204), 0.42)
    outline = rounded(at((482, 149), (560, 147), (668, 144.5), (672, 146), (672, 197), (482, 197)), 0.8)
    d = sanded(f.slab(outline, 14.6 + 1.2 * ease(Y(490), Y(640), f.y), 10.5), 1.4)
    for x in range(516, 650, 22):   # openings for the heat
        d = without(d, f.slab(rounded(at((x, 160), (x + 10, 160), (x + 10, 180), (x, 180)), 2.2), 40, 0.4), 0.5)
    d = without(d, np.hypot(f.x, f.z - GAS) - 8.6, 0.3)
    return moulded(f, d, 10000, 'handguard_upper', smooth=45)


def stock():
    """The outside of the wooden one, hollow panels on its sides."""
    f = field(26, (1294, 218), (1722, 492), 0.6)
    outline = rounded(at(*STOCK, (1684, 480), (1672, 479.5), (1560, 424), (1292, 307)), 1.5)
    wide = 12.6 + 5.4 * ease(Y(1330), Y(1640), f.y)
    d = f.slab(outline, wide, 7.0 + 4.0 * ease(Y(1330), Y(1600), f.y) - 8 * ease(Y(1690), Y(1712), f.y - 0.2 * (f.z - Z(276))))
    d = sanded(d, 1.8)
    panel = f.slab(rounded(at((1420, 268), (1660, 292), (1640, 436), (1560, 392), (1420, 330)), 6), 60, 0.2)
    d = without(d, np.maximum(panel, wide - 1.8 - np.abs(f.x)), 0.8)
    for i in range(6):   # ribs in the panel
        d = blend(d, np.maximum(np.maximum(np.abs(f.y - Y(1452 + i * 34) - 0.25 * (f.z - Z(340))) - 1.3, panel + 3), np.abs(f.x) - wide + 0.5), 0.5)
    d = np.maximum(d, f.y - Y(1302) + 0.13 * (f.z - Z(226)))
    return moulded(f, d, 14000, 'stock', smooth=45)


def stock_metal():
    """The hinge at the receiver and the rubber pad."""
    tang = side([(1258, 221), (1267, 219.5), (1304, 226), (1293, 307), (1246, 299), (1240, 290), (1240, 240)], 13.4)
    hinge = cyl(4.4, Z(300), Z(232), 'z', (-13.2, Y(1284)), 32)
    return finish(merge('stock_metal', soften(tang, 0.7, 3, 30), soften(hinge, 0.5)), 'stock_metal', smooth=40)


def recoil_pad():
    f = field(26, (1662, 262), (1740, 500), 0.45)
    outline = rounded(at((1692, 273), (1716, 275), (1727, 285), (1726, 300), (1700, 463), (1693, 479), (1676, 482), (1663, 478)), 1.8)
    d = f.slab(outline, 18.6, 3.0)
    corner = np.hypot(np.maximum(np.abs(f.x) - 11, 0), np.maximum(np.abs(f.z - Z(378)) - 46, 0))
    d = np.maximum(d, corner - 8.0)
    for i in range(9):
        d = without(d, np.maximum(np.abs(f.z - Z(300 + i * 20)) - 1.1, f.y - Y(1710) - 0.158 * (Z(300) - f.z)), 0.4)
    return moulded(f, d, 8000, 'recoil_pad', smooth=40)


# --- Magazine: a gentle arc, `place` turns (depth 0 front to 1 back, way down in mm) into the side view

BACK, FRONT = -67.6, -4.4                # its outside at the top
ROUND = 760                              # radius of the arc of its back, the front has the same middle
TOP = Z(235)
MIDDLE = np.array([BACK + ROUND, TOP - 40.0])
LONG = 202.0


def place(u, s):
    angle = (s - 40.0) / ROUND
    d = np.array([-math.cos(angle), -math.sin(angle)])
    return MIDDLE + d * (ROUND - (1 - u) * (FRONT - BACK)), -angle


def magazine():
    across = np.unique(np.r_[np.linspace(0, 0.05, 6), np.linspace(0.05, 0.95, 46), np.linspace(0.95, 1, 6)])
    bar = lambda a, b, soft, u: ease(a - soft, a, u) * ease(b + soft, b, u)
    def half(s):
        """Half of the width over the depth: narrow in the receiver, thicker below it, with long ribs between two bands."""
        u, below = across, ease(31, 34, s)
        ribs = sum(bar(c - 0.022, c + 0.022, 0.014, u) for c in (0.2, 0.32, 0.44, 0.56, 0.68, 0.8)) * ease(48, 50, s) * ease(LONG - 26, LONG - 28, s)
        return 13.3 + 0.9 * below - 0.8 * ribs
    def loft(ways, k, r, wide, name='mag'):
        verts, n = [], 2 * len(across)
        for s in ways:
            deep = float(np.linalg.norm(place(1, s)[0] - place(0, s)[0]))
            edge = np.minimum(across, 1 - across) * (deep - 2 * k)
            w = wide(s) - k - r + np.sqrt(np.maximum(r * r - np.maximum(r - edge, 0) ** 2, 0))
            pts = [place((k + v * (deep - 2 * k)) / deep, s)[0] for v in across]
            verts += [(x, *p) for x, p in zip(w, pts)] + [(-x, *p) for x, p in zip(w[::-1], pts[::-1])]
        faces = [range(n), range((len(ways) - 1) * n, len(ways) * n)]
        faces += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(ways) - 1) for i in range(n)]
        return add(name, verts, faces)
    flat = lambda w: lambda s: np.full(len(across), w)
    ways = np.unique(np.r_[np.linspace(-1, 30, 8), np.linspace(31, 34, 4), np.linspace(47, 51, 5), np.linspace(52, LONG - 29, 24), np.linspace(LONG - 28, LONG - 25, 4), LONG - 12, LONG])
    body = loft(ways, 0, 2.6, half)
    cut(body, loft(np.r_[-4, 3, np.linspace(9, LONG + 4, 24)], 1.3, 1.6, lambda s: np.full(len(across), 13.0 if s > 6 else 9.2)))   # the lips lean in over the shells
    cut(body, prism([tuple(place(u, s)[0]) for u, s in ((-0.3, -8), (0.42, -8), (0.42, 4), (0.12, 13), (-0.3, 13))], -30, 30))       # open in front
    # The lugs at the front and at the back that lock it
    join(body, side([(858, 262), (868, 262), (868, 276), (858, 272)], 6), side([(984, 288), (993, 290), (992, 300), (984, 308)], 5))
    body = finish(body, 'mag_body', smooth=42)

    def slab_at(a, b, wide, u0, u1, name):
        return hull([(wide * x, *place(u, s)[0]) for x in (-1, 1) for s in (a, b) for u in np.linspace(u0, u1, 9)], name)
    floor = finish(soften(join(slab_at(LONG - 0.2, LONG + 3.2, 15.4, -0.02, 1.02, 'floor'), slab_at(LONG - 5, LONG + 3, 14.9, -0.01, 1.01, 'floor')), 0.9, 3, 30), 'mag_floor', smooth=40)
    top = 5.0
    follower = slab_at(top + 1.0, top + 8, 10.6, 0.08, 0.95, 'follower')
    join(follower, slab_at(top + 7, top + 24, 10.4, 0.08, 0.15, 'follower'), slab_at(top + 7, top + 24, 10.4, 0.88, 0.95, 'follower'))
    follower = finish(soften(follower, 0.8, 3, 30), 'mag_follower', (0, *place(0.5, top)[0]), 40)
    path, turns, a, b = [], 9, top + 9, LONG - 1.6
    for i in range(turns * 26 + 1):
        t = i / (turns * 26)
        g = 2 * math.pi * turns * t
        h = min(max((t * turns - 0.8) / (turns - 1.6), 0), 1)
        k = max(abs(math.cos(g)), abs(math.sin(g))) ** 0.6
        path.append((9.4 * math.cos(g) / k, *place(0.5 + 0.36 * math.sin(g) / k, a + (b - a) * h)[0]))
    return body, floor, follower, finish(tube(path, 0.8, 7), 'mag_spring', (0, *place(0.5, LONG)[0]), 180)


def stack():
    """Places of the shells in a full magazine, the first on top: the base of the shell as (x, y, z) and how far it is turned about X."""
    deep, out = FRONT - BACK, []
    for i in range(SHELLS):
        p, angle = place(1 - (BASE - BACK) / deep, 12.4 + PITCH * i)
        out.append(((0, *p), -angle))
    return out


def markings():
    out, x = [], WIDE + 0.02
    put = lambda string, size, s, p: out.append(on_side(text(string, size), s, s * x, *at(p)[0]))
    put('MIQ-12', 5.2, -1, (1010, 250))
    put('12/70', 4.0, -1, (1090, 250))
    return finish(merge('markings_receiver', *out), 'markings_receiver', smooth=0)
