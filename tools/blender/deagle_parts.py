"""Every part of the Desert Eagle Mark XIX in .50 AE with a 6 inch barrel, a game model by its looks. The inside is made up and simplified so that it reads well when cut open.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the back of the chamber.
Outlines are written as points of the side view they were measured on: "Desert-Eagle-p1030134.jpg" by Rama on Wikimedia Commons (CC BY-SA 2.0 FR), 1280 pixels wide. `at` turns them into millimetres by the published overall length of 273 mm."""
import math

import numpy as np
import shapely
from scipy.interpolate import CubicSpline
from shapely.geometry import Polygon

from sdf import Field, blend, ease, rounded, without
from shapes import *
from sights_parts import PITCH, RAIL

K = 273 / 1168                      # millimetres in one point of the picture
BREECH, BORE, TILT = 556, 143, 0.0052   # the origin in the picture, and how much the picture is turned
WIDE = 15.9                         # half of the width of the slide
SEAT = -13.6                        # the line where the slide sits on the frame
SIGHT = 19.6                        # height of both sights
HAMMER, TRIGGER = (-85.5, -20.0), (-9.6, -22.6)   # pins they turn on
LEAN = math.degrees(math.atan(0.231))
MAG = (0, -36.5, -15.0)             # the middle of the top round, zero of the magazine
PISTON = -17.4
SPRINGS = (5.4, -24.0)


def at(*points):
    return [((x - BREECH + (BORE - y) * TILT) * K, (BORE - y - (x - BREECH) * TILT) * K) for x, y in points]


Y = lambda x: at((x, BORE))[0][0]


def side(points, a, b=None, name='part'):
    """An outline of the side view from x = a to b, or the same width on both sides."""
    return prism(at(*points), -a if b is None else a, a if b is None else b, 'x', name)


def curve(points, steps=8):
    p = np.array(points, float)
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    return [tuple(v) for v in CubicSpline(t, p)(np.linspace(0, t[-1], len(p) * steps))]


def across(half, a, b, name='part'):
    """A symmetric cross section (x, z) given by its right half from the bottom up, pulled along the barrel."""
    return prism(half + [(-x, z) for x, z in reversed(half)], a, b, 'y', name)


def both(make):
    """The same thing on both sides."""
    o = make()
    return [o, mirrored(o)]


# --- Slide

SLIDE = [(168, 205), (170, 200), (218, 100), (250, 74), (551, 72), (552, 112), (555, 124), (562, 131), (574, 133.4), (1091, 132), (1099, 150), (1106, 205)]


def slide():
    low = SEAT
    block = across([(WIDE, low), (WIDE, 9.8), (11.2, 16.1)], -92, 20)
    arms = across([(WIDE, low), (WIDE, -2.8), (12.9, 2.45)], -20, 131)
    keep(block, box((-20, 20), (-95, -0.9), (-30, 30)))
    body = join(block, arms)
    keep(body, prism(at(*SLIDE[:1], *SLIDE[1:]), -20, 20, 'x'))
    join(body, box((-10.6, 10.6), (104, 125.5), (-20.6, -12.9)), box((-9.4, 9.4), (104.5, 109.5), (-27.4, -12.9)))   # carries the piston and presses the springs
    # Room for the barrel, the bolt and the magazine
    cut(body, cyl(12.45, -0.9, 140, n=96), box((-12.45, 12.45), (-0.9, 104), (-30, 0)), box((-20, 20), (-0.9, 140), (2.4, 30)))
    cut(body, cyl(10.2, -62, 5, n=64), box((-10.1, 10.1), (-64, 5), (-30, 0)))
    cut(body, cyl(2.6, -100, -50, n=24), box((-5.7, 5.7), (-100, -60), (-30, -5.5)), box((-5.7, 5.7), (-100, -82.4), (-30, 7.0)))
    cut(body, prism([(-6.5, 30), (-6.5, 10), (-4.0, 5), (5, 5), (5, 30)], 9.0, 30))                                  # lower on the right, where cases fly out
    # Serrations lean forward. The front ones are tall, those behind them end under the safety
    for i in range(14):
        x = 214 + i * 22.2
        top = 104 if x > 392 else 154
        points = [(x, 199), (x + 11.5, 199), (x + 11.5 + (199 - top) * 0.33, top), (x + (199 - top) * 0.33, top)]
        for s in (-1, 1):
            cut(body, side(points, *sorted((s * (WIDE - 0.75), s * 20))))
    for s in (-1, 1):
        cut(body, side(list(Polygon([(272, 116), (352, 116), (352, 124), (272, 116.5)]).buffer(33, 10).exterior.coords)[:-1], *sorted((s * (WIDE - 1.3), s * 20))))   # seat of the safety
    cut(body, prism([(Y(262), 12.6), (Y(311), 12.6), (Y(307), 20), (Y(266), 20)], -20, 20))                    # dovetail of the rear sight
    return finish(soften(body, 0.45, 3, 28), 'slide', smooth=40)


def rear_sight():
    body = prism([(Y(264), 12.7), (Y(309), 12.7), (Y(306), 16.4), (Y(316), 16.4), (Y(300), 18.4), (Y(290), SIGHT), (Y(268), SIGHT), (Y(267), 16.4)], -11.2, 11.2)
    cut(body, box((-1.7, 1.7), (-90, -40), (16.2, 30)))
    for i in range(5):
        cut(body, box((-20, 20), (Y(267) - 1, Y(267) + 0.35), (16.9 + i * 0.5, 17.1 + i * 0.5)))
    return finish(soften(body, 0.25), 'rear_sight', smooth=40)


def safety():
    """Levers on both sides, up = it shoots."""
    def lever():
        c = (274, 115)
        arm = Polygon([(258, 92), (352, 88), (352, 122), (300, 133), (262, 140)]).buffer(-6, 6).buffer(6, 8).union(shapely.Point(c).buffer(25, 24))
        plate = side(list(arm.exterior.coords)[:-1], WIDE - 1.2, WIDE + 1.1)
        thumb = hull([(x, *at(p)[0]) for x, points in ((WIDE - 1.0, [(326, 148), (336, 145), (373, 94), (369, 80), (353, 79)]), (WIDE + 3.6, [(330, 144), (341, 135), (370, 95), (367, 82), (355, 82)]), (WIDE + 4.8, [(345, 121), (366, 95), (364, 84), (357, 85)])) for p in points])
        for i in range(6):
            a, b = at((330, 108 - i * 5.0), (380, 102 - i * 5.0))
            cut(thumb, prism([a, b, (b[0], b[1] + 0.5), (a[0], a[1] + 0.5)], WIDE + 3.9, WIDE + 8))
        screw = lathe([(0, 0), (16.5 * K, 0), (16.5 * K, 0.7), (15 * K, 1.1), (0, 1.1)], 40)
        cut(screw, box((-9, 9), (0.5, 3), (-0.55, 0.55)))
        screw.data.transform(Matrix.Translation((WIDE + 1.0, *at(c)[0])) @ Matrix.Rotation(-math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.radians(24), 4, 'Y'))
        return merge('lever', soften(plate, 0.45, 3), soften(thumb, 0.5, 2), screw)
    return finish(merge('safety', *both(lever)), 'safety', (0, *at((274, 115))[0]), 40)


# --- Bolt

def bolt():
    body = lathe([(0, -1.0), (7.0, -1.0), (7.0, 0), (9.7, 0), (9.7, -9), (8.6, -10), (8.6, -46), (7.6, -48), (0, -48)], 64)
    for i in range(4):   # three lugs and the claw between them
        a = math.radians(45 + 90 * i)
        cut(body, cyl(2.0, -9.2, 2, c=(10.2 * math.cos(a), 10.2 * math.sin(a)), n=20))
    cut(body, cyl(1.1, -60, 2, n=20), cyl(2.4, -60, -8, n=24))
    cut(body, hull([(x, y, z) for x in (-2, 2) for y, z in ((-14, -9.5), (-30, -9.5), (-14, -7), (-30, -7))]))   # the pin that turns it runs here
    eject = cyl(1.2, -2, -0.3, c=(-4.4, -3.4), n=16)
    return finish(merge('bolt', soften(body, 0.35, 2, 30), eject), 'bolt', smooth=40)


def extractor():
    body = box((6.9, 9.2), (-22, 0.6), (-2.1, 2.1))
    cut(body, box((5, 8.0), (-1.1, 0), (-3, 3)))
    return finish(soften(body, 0.3), 'extractor', (8, -20, 0))


def firing_pin():
    pin = lathe([(0, 0.6), (0.6, 0.4), (0.95, -0.4), (0.95, -8.8), (2.2, -9.4), (2.2, -83.2), (1.8, -83.7), (0, -83.7)], 28)
    return finish(pin, 'firing_pin', smooth=40)


def piston():
    rod = lathe([(0, 143.5), (3.0, 143.5), (3.6, 142.9), (3.6, 139), (3.1, 138.7), (3.1, 137.6), (3.6, 137.3), (3.6, 135.6), (3.1, 135.3), (3.1, 134.2), (3.6, 133.9), (3.6, 124), (0, 124)], 40, (0, PISTON))
    return finish(rod, 'piston', smooth=40)


# --- Barrel

def barrel():
    round_part = lathe([(0, 0), (11.6, 0), (12.2, 0.6), *[(12.2, 3 * i) for i in range(1, 14)], (12.2, 150), (0, 150)], 96)
    front = [(1040, 92), (1201, 91), (1203, 105), (1223, 135), (1220, 180), (1213, 220), (1201, 252), (1190, 264)]
    # The upper part has flat sides that go on in the slanted edge of the slide, and starts with a scoop
    upper = across([(6, -4), (12.9, 2.45), (10.6, 8.6), (9.0, 12.2)], 20, 170)
    keep(upper, side(curve([(696, 86), (704, 95), (716, 111), (730, 124), (748, 131), (772, 133.6)], 6) + [(772, 190), (1224, 190), (1223, 135), (1203, 105), (1201, 84)], 30))
    join(round_part, upper)
    # The block under the muzzle holds the piston. It is as wide as the slide and ends in the frame
    section = [(4, -30.2), (8.8, -30.2), (12.2, -28.4), (14.6, -25.0), (15.6, -20.5), (WIDE, -16), (WIDE, -2.8), (12.9, 2.45)]
    lug = across(section, 100, 170)
    keep(lug, side([(1094, 128), (1102, 150), (1109, 204.6), (1155, 204.6), (1150, 235), (1141, 290), (1190, 290)] + front[:1:-1] + [(1203, 105)], 30))
    join(round_part, lug)
    keep(round_part, side([(400, 60), (400, 300)] + front[::-1][:0] + [(1141, 300), (1186, 270), (1201, 252), (1213, 220), (1220, 180), (1223, 135), (1203, 105), (1201, 60)], 30))
    # Rail for sights
    rail = across([(x, 15.7 + z) for x, z in reversed(RAIL)][1:], Y(716), Y(1112))
    join(round_part, rail, box((-7.8, 7.8), (Y(716), Y(1112)), (8, 13)))
    for i in range(-4, 5):
        cut(round_part, box((-20, 20), (RAIL_AT + i * PITCH - 2.62, RAIL_AT + i * PITCH + 2.62), (12.7, 30)))
    join(round_part, box((-4.6, 4.6), (5, 16), (-21, -10)))                                                        # lug that the lever of the frame locks
    cut(round_part, cyl(2.4, -10, 10, 'x', (10.5, -17), 24))
    cut(round_part, cyl(3.8, 100, 145, c=(0, PISTON), n=40))
    cut(round_part, lathe([(0, -5), (7.4, -5), (7.05, 0.6), (7.0, 32.6), (6.55, 33.4), (6.55, 200), (0, 200)], 72))
    cut(round_part, moved(turned(cyl(7.0, -16, 7, n=48), 34, 'X'), 0, 0.5, -5.8))                                   # ramp for the rounds
    muzzle = lathe([(6.0, 160), (9.4, 160), (6.5, Y(1223) - 2.6), (0, Y(1223) - 2.6), (0, 160)], 64)
    cut(round_part, muzzle)
    for s in (-1, 1):
        cut(round_part, cyl(9 * K, *sorted((s * (WIDE - 1.6), s * 20)), 'x', at((1166, 211))[0], 28))
    # Polygonal rifling turned along the barrel
    n, m, verts, faces = 48, 60, [], []
    end = Y(1223) - 2.8
    for j in range(m + 1):
        y, twist = 33.4 + (end - 33.4) * j / m, 2 * math.pi * 0.31 * j / m
        for i in range(n):
            a = 2 * math.pi * i / n
            r = 6.5 - 0.26 * (0.5 + 0.5 * math.cos(6 * a))
            verts.append((r * math.cos(a + twist), y, r * math.sin(a + twist)))
    for j in range(m):
        for i in range(n):
            p, q = j * n, (j + 1) * n
            faces.append((p + i, q + i, q + (i + 1) % n, p + (i + 1) % n))
    bore = add('bore', verts, faces)
    p = bore.data.polygons[0]
    if p.normal.dot(Vector((p.center.x, 0, p.center.z))) > 0:
        bore.data.flip_normals()
    return finish(merge('barrel', soften(round_part, 0.45, 3, 28), bore), 'barrel', smooth=40)


RAIL_AT = (Y(716) + Y(1112)) / 2


def front_sight():
    post = prism([(Y(1118), 11.9), (Y(1184), 11.9), (Y(1184), 13.0), (Y(1160), SIGHT - 0.9), (Y(1156), SIGHT), (Y(1144), SIGHT), (Y(1140), 14.2), (Y(1118), 13.4)], -1.55, 1.55)
    foot = across([(3.4, 11.8), (3.4, 12.8), (2.6, 13.6)], Y(1118), Y(1186))
    return finish(soften(join(foot, post), 0.25), 'front_sight', smooth=40)


def recoil():
    x, z = SPRINGS
    rods = [lathe([(0, 20), (3.6, 20), (3.6, 21.6), (1.5, 21.8), (1.5, 126), (1.0, 126.6), (0, 126.6)], 28, (s * x, z)) for s in (-1, 1)]
    springs = [coil(2.7, 0.5, 21.6, 104.5, 23, c=(s * x, z), sides=8, steps=22) for s in (-1, 1)]
    return finish(merge('recoil_rods', *rods), 'recoil_rods', smooth=40), finish(merge('recoil_springs', *springs), 'recoil_springs', (0, 21.6, z), 180)


# --- Frame. One soft shape, so it is a distance field

TANG = curve([(166, 204), (156, 213), (142, 220), (124, 222.5), (102, 227), (76, 238), (51, 252)], 6) + curve([(59, 276), (70, 298)], 4) + curve([(104, 299.5), (140, 300), (168, 305), (188, 317), (200, 334), (206, 352)], 6) + [(300, 352), (330, 204)]
CORE = [(330, 190), (232, 330), (219, 352), (172, 452), (120, 537), (106, 566), (98, 600), (98, 640), (400, 640)] + curve([(420, 610), (432, 556), (446, 496), (456, 446), (462, 424), (474, 411), (494, 405)], 6) + [(520, 380), (500, 300), (540, 190)]
SKIRT = [(97, 613), (87, 621), (82, 636), (83, 655), (433, 657), (433, 650), (425, 628), (417, 612.5)]
UPPER = [(170, 195), (170, 208), (186, 226), (220, 262), (300, 330), (470, 330), (484, 292), (520, 274), (600, 276), (652, 292), (690, 296)] + curve([(706, 290), (722, 282.5), (742, 277), (790, 274)], 6) + [(1140, 269), (1149, 235), (1156, 203), (1156, 195)]
GUARD = [(430, 330), (456, 440), (474, 411), (494, 404.5), (560, 406), (664, 404)] + curve([(673, 400), (677, 390), (676, 374), (671, 356), (670, 338), (676, 320), (692, 302), (714, 285), (742, 276)], 6) + [(742, 230), (480, 230)]
HOLE = curve([(500, 297), (540, 296.5), (600, 297), (624, 303.5), (640, 320), (649, 343), (647.5, 360), (636, 366.5), (600, 367.5), (540, 367.5), (506, 365), (487, 350), (481, 325), (488, 305), (500, 297)], 8)[:-1]
GRIP = curve([(318, 218), (296, 217), (283, 219), (273, 228), (260, 258), (243, 294), (226, 325), (206, 344), (197, 365), (180, 402), (158, 448), (130, 494), (105, 536), (92, 562), (86, 590), (81, 618), (80, 634)], 6) + curve([(86, 623), (98, 615), (116, 612.5)], 4) + [(355, 612), (366, 590), (383, 520), (396, 460), (409, 400), (419, 358), (409, 342), (423, 328), (438, 312), (444, 284), (449, 257), (441, 252), (390, 249), (331, 246), (326, 240), (322, 219)]
FIELD = [(276, 266), (424, 265), (417, 306), (396, 326), (393, 346), (401, 364), (388, 430), (372, 500), (350, 583), (300, 575), (225, 568), (128, 572), (150, 520), (190, 450), (222, 380), (248, 326)]
BADGE = at((293, 410))[0]
WELL = [(y + MAG[1] + z * 0.231, MAG[2] + z) for y, z in ((-24.2, 14), (24.2, 14), (24.2, -120), (-24.2, -120))]


def shape(points, r=0.0):
    p = Polygon(at(*points)).buffer(0)
    return rounded(list(p.exterior.coords)[:-1], r) if r else p


def space(step):
    return Field(19, (Y(40), Y(1170)), (at((556, 670))[0][1], SEAT + 1.5), step)


def core(f):
    """What lies inside the rubber grips: it is narrower than they are."""
    return f.slab(shape(CORE, 1.0), 10.9, 1.2)


def frame(step=0.3):
    f = space(step)
    y, z = f.y, f.z
    low = ease(-22, -30, z)
    upper = f.slab(shape(UPPER, 1.2), 15.6 - 0.9 * ease(Y(760), Y(840), y) * low, 1.4 + 6.4 * ease(Y(680), Y(760), y))
    tang = f.slab(shape(TANG, 1.2), 15.6 - 4.8 * ease(Y(215), Y(70), y), 1.6 + 5.0 * ease(Y(235), Y(150), y))
    grip = f.slab(shape(CORE, 1.0), 14.6, 6.8)
    skirt = f.slab(shape(SKIRT, 1.0), 16.6, 3.2)
    guard = f.slab(shape(GUARD, 1.4), 7.6 + 5.0 * ease(Y(520), Y(470), y) + 7 * ease(-29, -23, z), 2.2)
    d = blend(blend(upper, grip, 5.0), tang, 4.0)
    d = blend(d, guard, 4.5)
    d = without(d, f.flat(shape(HOLE)), 2.4)
    d = blend(d, skirt, 2.2)
    # The rubber lies in a pocket on both sides and behind the core
    pocket = np.maximum(f.flat(shape(GRIP)), -np.maximum(core(f), -(z - at((556, 612))[0][1])))
    d = np.maximum(d, -(pocket - 0.05))
    d = np.maximum(d, z - SEAT)
    # Plates by the magazine catch and at the front of the guard
    for c, r in (((470, 342), 20), ((660, 253), 18)):
        p = at(c)[0]
        d = blend(d, np.maximum(np.hypot(y - p[0], z - p[1]) - r * K, f.x - 14.4), 2.4)
    # Inside
    d = without(d, f.box((-1, 11.0), (30, 160), (-21.2, 5), 0.8), 0.3)        # tongue of the slide and of the barrel
    d = without(d, f.box((-1, 9.9), (19.5, 160), (-28.2, 5), 1.2), 0.3)      # springs
    d = without(d, f.box((-1, 10.3), (-66, 40), (-17.4, 5), 0.8), 0.3)
    d = without(d, f.box((-1, 6.0), (2, 20), (-23, 5), 0.8), 0.3)            # lug of the barrel
    d = without(d, f.box((-1, 6.2), (-104, -58), (-27.5, 5), 1.0), 0.5)      # hammer
    d = without(d, f.box((-1, 5.0), (-20, 4), (-52, 5), 1.0), 0.5)           # trigger
    d = without(d, f.slab(Polygon(WELL), 10.1 + 1.2 * ease(-112, -120, z), 1.6), 0.4)
    p = at((470, 342))[0]
    d = np.maximum(d, -np.maximum(np.maximum(np.hypot(y - p[0], z - p[1]) - 3.2, 8 - f.x), f.x - 30))
    return f.mesh(d)


def grips(step=0.3):
    f = space(step)
    inside = ease(0, -0.5, f.flat(shape(FIELD)))
    lean = f.y - 0.231 * f.z
    d = f.slab(shape(GRIP, 0.3), 17.2 + 0.8 * ease(-85, -112, f.z) - 0.9 * ease(-40, -22, f.z), 2.0 + 7.0 * ease(-34, -46, lean) * ease(-26, -40, f.z))
    d = without(d, core(f) - 0.3, 0.1)
    d = d + 0.35 * inside * ease(11, 13, f.x)
    arc = f.flat(shape(curve([(92, 616), (130, 597), (178, 584.5), (225, 582), (270, 586), (315, 597), (352, 611)], 6) + [(352, 640), (92, 640)]))
    d = d + 1.0 * ease(0.5, -0.8, arc) * ease(11, 13, f.x)
    disc = np.hypot(f.y - BADGE[0], f.z - BADGE[1])
    d = d - 0.35 * ease(9.6, 9.2, disc) * ease(11, 13, f.x) + 0.4 * ease(0.55, 0.3, abs(disc - 8.4)) * ease(11, 13, f.x)
    return f.mesh(np.maximum(d, -(f.z - at((556, 640))[0][1])))


def pebbles(v):
    """Where the rubber is rough, for every point of the mesh."""
    p = shapely.points(v[:, 1], v[:, 2])
    disc = np.hypot(v[:, 1] - BADGE[0], v[:, 2] - BADGE[1])
    return {'grip_side': ease(0.1, 0.9, np.where(shapely.contains(shape(FIELD), p), shapely.distance(shape(FIELD).boundary, p), 0)) * ease(9.7, 10.3, disc) * (np.abs(v[:, 0]) > 12)}


def screw_head(c, r, x, up, flat=6):
    """A head on the right side, `flat` corners of the hole in it, 0 = a slot."""
    head = lathe([(0, 0), (r, 0), (r, up * 0.6), (r * 0.86, up), (0, up)], 36)
    if flat:
        cut(head, prism(circle(r * 0.5, flat), up * 0.4, up + 1, 'y'))
    else:
        cut(head, box((-r, r), (up * 0.45, up + 1), (-0.45, 0.45)))
    head.data.transform(Matrix.Translation((x, *c)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z'))
    return head


def pins():
    out = []
    for c, r, x, up, flat in (((660, 253), 2.3, 14.3, 0.7, 6), ((513, 241), 1.7, 15.4, 0.5, 0)):
        out += both(lambda: screw_head(at(c)[0], r, x, up, flat))
    out += [cyl(1.6, -15, 15, 'x', TRIGGER, 24), cyl(2.0, -13, 13, 'x', HAMMER, 24)]
    return finish(merge('pins', *out), 'pins', smooth=40)


def slide_stop():
    """The long lever on the left side."""
    x = -WIDE
    bar = prism([(-19.0, -19.6), (-19.0, -23.6), (-22, -25.4), (-52.5, -25.0), (-55.6, -23.4), (-55.6, -20.4), (-54, -19.4)], x - 1.7, x + 0.5)
    pad = hull([(x - k, y, z) for k, a, b, c, e in ((0.8, -55.6, -37.5, -20.0, -25.4), (4.4, -54.8, -39.5, -20.4, -23.4)) for y in (a, b) for z in (c, e)])
    for i in range(3):
        cut(pad, box((x - 9, x - 3.9), (-60, -30), (-21.4 - i * 0.8, -21.05 - i * 0.8)))
    hook = box((x + 0.2, -9.8), (-54, -50), (-24, -14.8))
    head = cyl(2.7, x - 2.3, x + 0.4, 'x', (-22.0, -22.4), 28)
    return finish(merge('slide_stop', soften(join(bar, pad), 0.4), soften(hook, 0.3), soften(head, 0.35)), 'slide_stop', (0, -22.0, -22.4), 40)


def barrel_lock():
    """The lever on the right side that lets the barrel go, its axle comes out on the left."""
    body = side([(593, 202.5), (669, 202.5), (669, 229), (593, 229)], 15.1, WIDE + 1.9)
    for i in range(6):
        cut(body, side([(590, 206 + i * 4), (662, 206 + i * 4), (662, 207.8 + i * 4), (590, 207.8 + i * 4)], WIDE + 1.45, 20))
    axle = cyl(2.2, -WIDE - 0.7, 15.5, 'x', (10.5, -17), 28)
    return finish(merge('barrel_lock', soften(body, 0.35), soften(axle, 0.3)), 'barrel_lock', (0, 10.5, -17), 40)


def mag_catch():
    c = at((470, 342))[0]
    button = cyl(3.0, -17.6, 13.6, 'x', c, 36)
    for i in range(4):
        cut(button, box((-19, -17.2), (c[0] - 5, c[0] + 5), (c[1] - 1.9 + i * 1.1, c[1] - 1.5 + i * 1.1)))
    return finish(merge('mag_catch', soften(button, 0.3), screw_head(c, 2.7, 13.7, 0.9, 0)), 'mag_catch', smooth=40)


# --- Trigger and hammer

def trigger():
    front = curve([(551, 262), (534, 277), (521, 297), (515, 318), (518, 338), (528, 354), (544, 367)], 5)
    back = curve([(540, 369), (520, 361), (505, 345), (498, 322), (500, 300), (508, 280), (512, 262)], 5)
    shoe = side(front + back, 4.1)
    join(shoe, side([(552, 263), (508, 270), (500, 250), (506, 234), (522, 233), (540, 246)], 3.6))
    return finish(soften(shoe, 0.9, 4, 40), 'trigger', (0, *TRIGGER), 50)


def trigger_bar():
    """Runs along the left side of the magazine to the hammer."""
    bar = prism([(-14, -23.5), (-14, -26.5), (-60, -26.5), (-80, -24), (-80, -21), (-60, -23.5)], -13.0, -11.7)
    join(bar, box((-13, -2.5), (-16, -13), (-26.5, -23.5)), box((-13, -3), (-80, -77), (-24.5, -21)))
    return finish(soften(bar, 0.25), 'trigger_bar', smooth=40)


def hammer():
    outline = curve([(143, 142), (147, 134), (157, 130), (172, 133.5), (188, 137), (200, 137)], 5) + [(202, 150), (200, 175), (205, 205), (206, 225), (196, 238), (180, 236), (174, 222), (175, 205), (168, 186), (154, 164)]
    body = side(outline, 4.6)
    for i in range(6):   # ribs for the thumb
        a = at((158 + i * 6.2, 131 + i * 1.1))[0]
        cut(body, cyl(0.4, -9, 9, 'x', (a[0], a[1] + 0.12), 12))
    return finish(merge('hammer', soften(body, 0.6, 3, 35), soften(cyl(4.0, -5.4, 5.4, 'x', HAMMER, 32), 0.3)), 'hammer', (0, *HAMMER), 45)


# --- Magazine. Built upright, its node leans with the grip

STEP, FIRST = 14.25, 3.0            # from one round to the next one along the magazine, from the top one to the follower of an empty one
BOTTOM = -106.5                     # the end of the box


def in_magazine(o):
    return turned(moved(o, *(-v for v in MAG)), LEAN)


def magazine():
    def ring(z, half, k=0.0, r=2.2):
        b, f, pts = -23.2 + k, 23.2 - k, []
        w = half - k
        for cx, cy, a in ((w - r, f - r, 0), (r - w, f - r, 90), (r - w, b + r, 180), (w - r, b + r, 270)):
            pts += [(cx + r * math.cos(math.radians(a + t)), cy + r * math.sin(math.radians(a + t)), z) for t in (0, 22.5, 45, 67.5, 90)]
        return pts
    def loft(rings):
        n = len(rings[0])
        faces = [range(n), range((len(rings) - 1) * n, len(rings) * n)] + [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)]
        return add('mag', [p for q in rings for p in q], faces)
    body = loft([ring(BOTTOM, 9.6), ring(-1, 9.6), ring(3.5, 8.0), ring(16, 5.4)])
    cut(body, loft([ring(BOTTOM - 1, 9.6, 1.1, 1.4), ring(-1.4, 9.6, 1.1, 1.4), ring(3.2, 8.0, 1.1, 1.4), ring(16.5, 5.2, 1.1, 1.4)]))
    lean = lambda o: turned(o, LEAN, 'X')   # level with the bore
    cut(body, lean(box((-20, 20), (-60, 60), (4.4, 60))), lean(box((-20, 20), (4.0, 60), (-3.0, 60))), lean(box((-5.2, 5.2), (-60, 60), (1.5, 60))))
    for s in (-1, 1):                                                                             # slots to count the rounds
        cut(body, prism(list(shapely.box(-13.4, -88, -9.6, -24).buffer(1.6, 6).exterior.coords)[:-1], *sorted((s * 7, s * 12))))
        cut(body, prism([(5, -100), (9, -100), (9, -14), (5, -14)], *sorted((s * 9.25, s * 12))))
    cut(body, box((-12, -8), (15.4, 21.2), (-34.4, -29.4)))                                      # notch for the catch
    body = finish(soften(body, 0.3, 2, 40), 'mag_body', smooth=40)

    plate = shape([(152, 659), (177, 723), (384, 722), (400, 717), (426, 713), (440, 702), (440, 688), (430, 659)], 1.6)
    plate = prism(list(plate.exterior.coords)[:-1], -14.8, 14.8)
    cut(plate, cyl(1.9, -30, 30, 'x', at((347, 702))[0], 28))
    for i in range(3):                                                                            # grooves to pull it by
        cut(plate, *[prism([at((176, 680 + i * 11))[0], at((300, 680 + i * 11))[0], at((300, 684 + i * 11))[0], at((178, 684 + i * 11))[0]], *sorted((s * 14.2, s * 17))) for s in (-1, 1)])
    floor = finish(in_magazine(soften(plate, 1.3, 4, 25)), 'mag_floor', smooth=40)

    top = -FIRST   # where the middle of the follower stands in an empty magazine. It lies as the rounds do
    follow = join(box((-8.0, 8.0), (-20.4, 20.4), (top - 4, top - 1.4)), box((-4.2, 4.2), (-19.8, 14), (top - 2, top)), box((-7.4, 7.4), (16.5, 20.4), (top - 10, top - 2)))
    turned(follow, LEAN + 3, 'X', (0, 0, top))
    follower = finish(soften(follow, 0.7, 3, 30), 'mag_follower', smooth=45)
    spring = finish(coil(10, 0.62, BOTTOM + 0.6, top - 6.5, 9, 'z', sides=8, steps=28), 'mag_spring', (0, 0, BOTTOM + 0.6), 180)
    for v in spring.data.vertices:   # an oval spring that fills the box
        v.co.x *= 0.66
        v.co.y *= 1.78
    return body, floor, follower, spring


def stack(count=7):
    """How far down along the magazine every round is, the first one on top."""
    return [i * STEP for i in range(count)]


# --- The .50 AE round. Origin at the base of the case, the bullet points to the muzzle

def cartridge():
    mouth = 32.6
    outside = [(0.0, 0.4), (3.3, 0.4), (3.3, 0.0), (6.0, 0.0), (6.5, 0.45), (6.5, 1.3), (5.75, 1.9), (5.75, 2.9), (6.95, 4.1), (6.85, mouth)]
    full = lathe(outside + [(6.42, mouth), (6.35, 9), (0, 8)], 72)
    bullet = lathe([(0, 22), (6.36, 22), (6.36, 33.6), (6.2, 34.6), (5.6, 36.6), (4.9, 38.7), (4.3, 40.3), (3.9, 40.9), (3.5, 40.9), (3.1, 40.1), (2.3, 37.6), (0, 36.4)], 72)
    primer = lathe([(0, 0.15), (2.4, 0.15), (2.85, 0.45), (2.85, 1.8), (0, 1.8)], 48)
    fired = lathe([(0, 1.2), (0.7, 1.0), (1.1, 0.5), (1.5, 0.2), (2.4, 0.15), (2.85, 0.45), (3.3, 0.5), *outside[2:-1], (6.95, mouth), (6.6, mouth), (6.4, 9), (1.1, 6.8), (1.1, 5), (0, 5)], 72)
    return [finish(o, n, smooth=32) for o, n in ((full, 'case'), (primer, 'primer'), (bullet, 'bullet'), (fired, 'case_fired'))]


def markings():
    """Made up writing, on parts of its own."""
    x = WIDE + 0.02
    put = lambda string, size, s, p, x: on_side(text(string, size), s, s * x, *at(p)[0])
    slide = [put('MAKE IT QUICK ARMS CO.', 4.0, 1, (820, 168), x), put('.50 ACTION EXPRESS', 3.4, 1, (820, 186), x), put('DESERT EAGLE', 5.4, -1, (800, 169), x), put('.50 AE', 3.4, -1, (800, 188), x)]
    frame = [put('MIQ 50191', 3.6, 1, (392, 231), 15.62)]
    grip = [put('.50', 7.0, s, (293, 410), 17.27) for s in (-1, 1)]
    return finish(merge('markings_slide', *slide), 'markings_slide', smooth=0), finish(merge('markings_frame', *frame), 'markings_frame', smooth=0), finish(merge('markings_grips', *grip), 'markings_grips', smooth=0)
