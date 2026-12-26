"""Every part of the M249, a light machine gun fed by a belt from a box under it. A game model by its looks. The inside is made up and simplified so that it reads well when the feed cover is open.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the back of the chamber.
Outlines are written as points of a side view 1420 pixels wide, muzzle to the right, `at` turns them into millimetres. The weapon is 90 % of the real size and its stock is shorter still, in the hands of the game the real one was far too long."""
import math

import numpy as np
from shapely.geometry import LineString, Polygon

from ak47_parts import curve, moulded, sanded, tube
from sdf import Field, blend, ease, without
from shapes import *
from svd_parts import on, smooth

K = 0.7308                          # millimetres in one point of the picture, 0.812 is the real size
BREECH, BORE = 790, 468             # the origin in the picture
WIDE, LOW = 19.0, 17.0              # half of the width of the receiver, above and below the step in its side
EYE = 58.0                          # height of the line of sight over the bore
TRAY = 25.5                         # height of the rounds in the feed tray
BASE = -66.0                        # the base of the rounds in the belt
PITCH, SHOWN = 11.6, 14             # from one round of the belt to the next, how many of them are outside of the box or just under its lid
LID = -63.0                         # the top of the box
HINGE = (-213.0, 27.0)              # of the feed cover

Y = lambda x: (x - BREECH) * K
Z = lambda y: (BORE - y) * K
GAS = Z(507)                        # height of the gas tube


def at(*points):
    return [(Y(x), Z(y)) for x, y in points]


def side(points, a, b=None, name='part'):
    """An outline of the side view from x = a to b, or the same width on both sides."""
    return prism(at(*points), -a if b is None else a, a if b is None else b, 'x', name)


def window(x, y, r=0.0):
    """A rectangle of the side view with round corners, in points of the picture."""
    points = [(x[0], y[0]), (x[1], y[0]), (x[1], y[1]), (x[0], y[1])]
    return smooth(points, r) if r else points


def outline(points, r, holes=()):
    """Points of the picture as a shape in millimetres, with holes, all corners round."""
    return Polygon(at(*points), [at(*h) for h in holes]).buffer(-r, 24).buffer(2 * r, 24).buffer(-r, 24)


def field(x, a, b, step):
    """Space over a rectangle of the side view, corners a and b in points of the picture."""
    (y0, z0), (y1, z1) = at(a, b)
    return Field(x, (min(y0, y1), max(y0, y1)), (min(z0, z1), max(z0, z1)), step)


both = lambda a, b: [sorted((s * a, s * b)) for s in (-1, 1)]


def rivet(s, x, at_, r=2.6, up=0.7):
    return on(lathe([(0, 0), (r, 0), (r, up * 0.5), (r * 0.75, up), (0, up)], 20), s, x - 0.02, *at_)


def ring(outer, inner, a, b, c=(0, 0), n=56):
    return lathe([(inner, a), (outer, a), (outer, b), (inner, b), (inner, a)], n, c)


# --- Receiver

def receiver():
    upper = side([(468, 500), (483, 441), (836, 441), (836, 500)], WIDE)
    lower = side([(457, 553), (469, 498), (836, 498), (836, 545), (828, 553)], LOW)
    body = join(upper, lower)
    # Inside: a channel for the bolt, open under the feed cover, and holes for the barrel and the gas tube
    cut(body, side(window((490, 798), (420, 536)), 13.2), cyl(10.6, -20, 60, n=56), cyl(9.4, -20, 60, c=(0, GAS), n=48))
    cut(body, side(window((560, 625), (520, 570)), 9))
    # The port on the right, over it the slot of the charging handle
    cut(body, side(window((692, 782), (474, 503), 5), 8, 30), side(window((655, 834), (452, 459), 2), WIDE - 3.4, 30))
    for lo, hi in both(WIDE - 0.7, 30):   # a long groove pressed into the sheet
        cut(body, side(window((505, 650), (471, 489), 6), lo, hi))
    for lo, hi in both(LOW - 0.6, 30):
        cut(body, side(window((505, 556), (512, 542), 5), lo, hi))
    # A thick frame around the port and the plate that ends the receiver
    frame = cut(side(window((684, 790), (466, 511), 7), WIDE - 1, WIDE + 1.3), side(window((692, 782), (474, 503), 5), 8, 30))
    end = side([(452, 556), (476, 434), (488, 434), (466, 556)], WIDE + 1.4)
    cut(end, side(window((400, 520), (452, 540)), 12.4))
    rails = [soften(side(window((655, 830), a), WIDE - 1, WIDE + 1.8), 0.4) for a in ((447.5, 451), (460, 463.5))]
    return finish(merge('receiver', soften(body, 0.5, 2, 30), soften(frame, 0.4), soften(end, 0.6), *rails), 'receiver', smooth=40)


def pins():
    out = []
    for x, y, r in ((520, 447, 2.0), (590, 447, 2.0), (640, 447, 2.0), (520, 494, 2.0), (580, 494, 2.0), (650, 494, 2.0), (485, 460, 2.4)):
        out += [rivet(s, WIDE + (1.38 if x < 488 else 0), at((x, y))[0], r) for s in (-1, 1)]
    for x, y, r, up in ((468, 540, 5.6, 1.8), (681, 527, 5.6, 1.8), (586, 531, 3.0, 0.8), (640, 540, 2.4, 0.6)):   # the lower ones hold the trigger group
        for s in (-1, 1):
            head = on(lathe([(0, 0), (r, 0), (r, up * 0.7), (r * 0.86, up), (r * 0.46, up), (r * 0.4, up * 0.4), (0, up * 0.4)], 32), s, (WIDE + 1.38 if x < 470 else LOW) - 0.02, *at((x, y))[0])
            out.append(head)
    return finish(merge('pins', *out, cyl(3.2, -14, 14, 'x', at((681, 527))[0], 24)), 'pins', smooth=40)


def feed_tray():
    """The belt lies on it, its left end hangs out over the side. A slot in the middle for the bolt."""
    left, right = -29.5, WIDE + 1.6
    plate = box((left, right), (Y(684), Y(803)), (17.0, 19.6))
    cut(plate, box((-5.4, 5.4), (Y(640), Y(782)), (0, 40)))
    lip = box((left - 1.6, left + 3), (Y(690), Y(797)), (12.4, 19.6))
    turned(lip, 24, 'Y', (left + 2, 0, 19))
    ribs = [box((left + 1, right - 1), (Y(x), Y(x) + 2.0), (19, 20.4)) for x in (690, 776, 794)]
    for r in ribs:
        cut(r, box((-5.4, 5.4), (Y(640), Y(782)), (0, 40)))
    posts = [box((x - 1.6, x + 1.6), (Y(800), Y(806)), (17, 26)) for x in (-15, 15)]
    return finish(merge('feed_tray', soften(plate, 0.35), soften(lip, 0.5), *[soften(o, 0.3) for o in (*ribs, *posts)]), 'feed_tray', smooth=40)


def mag_well():
    """The door for ordinary magazines, low on the left."""
    body = side([(690, 505), (800, 505), (806, 540), (800, 549), (694, 549), (688, 540)], -LOW - 4.6, -LOW + 1)
    cut(body, side(window((700, 792), (513, 541), 4), -40, -LOW - 3.2))
    flap = side(window((702, 790), (515, 539), 3), -LOW - 4.2, -LOW - 2.4)
    hinge = cyl(1.8, Y(700), Y(792), c=(-LOW - 4.0, Z(511)), n=20)
    return finish(merge('mag_well', soften(body, 0.8, 3), soften(flap, 0.5), hinge), 'mag_well', smooth=40)


COVER = [(497, 440.5), (497, 426), (505, 416), (520, 409), (788, 409), (806, 415), (818, 428), (818, 440.5)]


def feed_cover():
    def shape(k):
        half = [(WIDE - k, 10), (WIDE - k, 34), (WIDE - 2.2 - k, 38.4 - k * 0.5), (12.5 - k * 0.6, 43.4 - k)]
        return half + [(-x, z) for x, z in reversed(half)]
    body, space = prism(shape(0), Y(480), Y(830), 'y'), prism(shape(2.0), Y(500), Y(812), 'y')
    keep(body, side(COVER, 40))
    cut(body, space)
    # Where the belt comes in on the left and its links go out on the right
    cut(body, box((-40, -5), (Y(686), Y(800)), (0, 32.4)), box((5, 40), (Y(706), Y(782)), (0, 29.6)))
    for lo, hi in both(WIDE - 0.7, 40):
        cut(body, side(window((530, 672), (423, 435), 4), lo, hi))
    bulge = side([(676, 424), (684, 413), (804, 413), (812, 424), (812, 427), (676, 427)], -WIDE - 2.6, WIDE + 1.6)
    cut(bulge, prism(shape(1.0), Y(600), Y(840), 'y'))
    # The feed lever and two pawls inside, they press the belt to the right
    lever = prism([(-6, Y(560)), (-2, Y(560)), (5, Y(700)), (4, Y(770)), (-3, Y(770)), (-3, Y(700))], 33.4, 36.6, 'z')
    pawls = [box((x, x + 5), (Y(a), Y(a + 26)), (31.4, 36)) for x, a in ((-13, 700), (-13, 744), (7, 722))]
    latch = [soften(side([(800, 418), (815, 418), (822, 427), (822, 434), (804, 434)], lo, hi), 0.6) for lo, hi in both(WIDE - 1, WIDE + 3)]
    knuckle = cyl(4.6, -WIDE - 1.6, WIDE + 1.6, 'x', HINGE, 28)
    return finish(merge('feed_cover', soften(body, 0.5, 2, 30), soften(bulge, 0.5), soften(lever, 0.4), *[soften(p, 0.6) for p in pawls], *latch, knuckle), 'feed_cover', (0, *HINGE), 40)


RAIL_TOP = 49.4


def cover_rail():
    y0, y1 = Y(566), Y(786)
    low = prism([(-8, 42), (8, 42), (8, 45.2), (10.6, 46.4), (10.6, 47.6), (8.8, RAIL_TOP), (-8.8, RAIL_TOP), (-10.6, 47.6), (-10.6, 46.4), (-8, 45.2)], y0, y1, 'y')
    count = int((y1 - y0 - 4) / 10)
    for i in range(count):
        cut(low, box((-20, 20), (y0 + 5 + i * 10, y0 + 10.2 + i * 10), (46.4, 60)))
    return finish(soften(low, 0.25), 'cover_rail', smooth=40)


def rear_sight():
    """A ring between two knobs, on a foot of its own."""
    c = Y(527)
    foot = box((-9.5, 9.5), (c - 11, c + 13), (41, 46.5))
    ears = [box(x, (c - 6, c + 8), (44, 53)) for x in both(7.6, 10.4)]
    leaf = join(box((-6.4, 6.4), (c - 1.5, c + 1.5), (45, EYE - 3)), cyl(6.3, c - 1.5, c + 1.5, c=(0, EYE), n=48))
    cut(leaf, cyl(4.1, c - 5, c + 5, c=(0, EYE), n=48), box((-3, 3), (c - 5, c + 5), (47, 50.4)))
    knobs = []
    for s, r in ((-1, 6.4), (1, 5.4)):
        k = lathe([(0, 0), (r, 0), (r, 4.2), (r * 0.86, 5), (r * 0.5, 5), (0, 4.6)], 40)
        for i in range(20):
            a = 2 * math.pi * i / 20
            cut(k, box((r * math.cos(a) - 0.35, r * math.cos(a) + 0.35), (0.5, 7), (r * math.sin(a) - 0.35, r * math.sin(a) + 0.35)))
        knobs.append(on(k, s, 10.3, c + 2, 48.4))
    return finish(merge('rear_sight', soften(foot, 0.6), *[soften(e, 0.6) for e in ears], soften(leaf, 0.35, 2, 40), *knobs), 'rear_sight', (0, c, 41), 40)


# --- Barrel and what is around it

def barrel():
    end = Y(1306)
    inside = [(2.95, end), (2.95, 46), (3.4, 44), (4.6, 36), (4.95, 1), (5.4, 0)]
    out = [(9.6, 0), (9.6, 34), (11.6, 35), (11.6, 48), (9.4, 50), (9.0, Y(1000)), (8.2, Y(1100)), (8.2, Y(1165)), (7.0, Y(1172)), (6.7, end), (2.95, end)]
    return finish(lathe([*inside[::-1][:0], (5.4, 0), *out, *inside[1:]], 56), 'barrel', smooth=32)


def flash_hider():
    a, b = Y(1290), Y(1357)
    body = lathe([(6.6, a), (8.0, a), (8.2, a + 1), (8.2, a + 5), (7.4, a + 6), (7.4, a + 8), (8.6, a + 9), (9.2, a + 12), (9.2, b - 2), (8.6, b), (6.2, b), (5.4, b - 14), (5.0, a + 14), (5.0, a + 6), (6.6, a + 5), (6.6, a)], 60)
    for i in range(6):
        g = math.radians(30 + 60 * i)
        slot = box((3, 14), (b - 25, b - 6), (-1.4, 1.4))
        slot.data.transform(Matrix.Rotation(g, 4, 'Y'))
        cut(body, slot)
    return finish(soften(body, 0.25), 'flash_hider', smooth=36)


def gas_block():
    """Holds the barrel, the front sight and the front end of the gas tube."""
    f = field(17, (1104, 452 - 48), (1172, 536), 0.4)
    c = (Y(1112) + Y(1164)) / 2
    d = np.maximum(np.hypot(f.x, f.z) - 12.0, np.abs(f.y - c) - 17)
    low = np.maximum(np.hypot(f.x, f.z - GAS) - 12.4, np.abs(f.y - Y(1134)) - 12.6)
    web = f.slab(outline([(1118, 470), (1152, 470), (1148, 505), (1120, 505)], 1.0), 7.0, 1.6)
    tower = f.slab(outline([(1116, 465), (1160, 465), (1154, 440), (1149, 408), (1124, 408), (1121, 440)], 1.2), 6.4, 1.6)
    d = blend(blend(blend(d, web, 3), low, 3), tower, 3)
    d = without(d, f.slab(outline([(1130, 446), (1147, 446), (1142, 424), (1130, 424)], 1.4), 30, 0.3), 0.8)
    d = np.maximum(d, 7.6 - np.hypot(f.x, f.z))
    d = np.maximum(d, 9.0 - np.hypot(f.x, f.z - GAS))
    return moulded(f, d, 6500, 'gas_block')


def front_sight():
    c = Y(1137)
    f = Field(11, (c - 9, c + 9), (43, EYE + 11), 0.25)
    away = np.hypot(f.x, f.z - EYE)
    hood = np.maximum(np.maximum(away - 9.0, 7.1 - away), np.abs(f.y - c) - 5.6 - 0.10 * (EYE - f.z))
    hood = without(hood, np.maximum(f.x - 3.4, EYE - f.z), 0.4)
    foot = f.box((-6.0, 6.0), (c - 7, c + 7), (43, EYE - 7.0), 0.8)
    d = blend(hood, foot, 1.2)
    post = np.maximum(np.hypot(f.x, f.y - c) - 1.0, np.abs(f.z - EYE + 6) - 6.0)
    base = np.maximum(np.hypot(f.x, f.y - c) - 2.8, np.abs(f.z - EYE + 8) - 2.4)
    return moulded(f, blend(np.minimum(d, base), post, 0.3), 4500, 'front_sight')


def gas_tube():
    a = Y(1190)
    tube_ = lathe([(7.4, Y(830)), (9.0, Y(830)), (9.0, Y(1124)), (7.4, Y(1124)), (7.4, Y(830))], 48, (0, GAS))
    return finish(tube_, 'gas_tube', smooth=40), finish(cut(soften(lathe([(0, Y(1106)), (8.8, Y(1106)), (8.8, Y(1150)), (11.2, Y(1151)), (11.2, Y(1157)), (10.0, Y(1158)), (10.0, a - 1), (9.2, a), (0, a)], 48, (0, GAS)), 0.2), cyl(5.6, a - 9, a + 5, c=(0, GAS), n=32), box((-14, 14), (a - 4, a + 4), (GAS - 1.4, GAS + 1.4))), 'gas_regulator', smooth=36)


def heat_shield():
    """Bent sheet over the barrel with rows of holes."""
    a, b, r = Y(842), Y(1058), 21.0
    def arch(k, low):
        pts = [((r - k) * math.cos(t), 6 + (r + 2.5 - k) * math.sin(t)) for t in np.linspace(0, math.pi, 28)]
        return [(r - k, low), *pts, (-r + k, low)]
    body = cut(prism(arch(0, -4), a, b, 'y'), prism(arch(1.5, -9), a - 5, b + 5, 'y'))
    cut(body, side([(1046, 446), (1090, 432), (1090, 500), (1040, 500)], 40))
    for g, first in ((90, 0), (55, 0.5), (125, 0.5)):
        for i in range(9):
            y = a + 14 + (i + first) * 16.5
            if y > b - 8:
                continue
            hole = cyl(3.7, 14, 40, 'z', (0, y), 18)
            hole.data.transform(Matrix.Translation((0, 0, 5)) @ Matrix.Rotation(math.radians(90 - g), 4, 'Y'))
            cut(body, hole)
    return finish(soften(body, 0.3, 2, 40), 'heat_shield', smooth=42)


def handguard():
    f = field(32, (828, 438), (1078, 580), 0.55)
    shape = outline([(834, 452), (1066, 452), (1072, 476), (1064, 490), (1042, 494), (1026, 505), (1024, 536), (1008, 556), (998, 571), (842, 571), (834, 562)], 4.0)
    wide = 24.5 + 2.0 * ease(Z(470), Z(500), f.z) - 6.5 * ease(Z(538), Z(572), f.z)
    d = f.slab(shape, wide, 6.0)
    # Long ribs pressed into both sides
    for y in (497, 515, 533):
        groove = np.maximum(np.abs(f.z - Z(y)) - 2.4, np.maximum(Y(862) - f.y, f.y - Y(1004)))
        d = without(d, np.maximum(groove, wide - 2.4 - f.x), 1.0)
    d = sanded(d, 0.9)
    # Room for the barrel, the gas tube, the sheet over them and the folded legs
    d = without(d, np.maximum(f.x - 22.0, Z(486) - f.z), 0.5)
    d = without(d, np.hypot(f.x, f.z - GAS) - 11, 0.4)
    d = without(d, np.maximum(np.abs(f.x - 9.5) - 5.2, f.z - Z(562)), 0.8)
    return moulded(f, d, 12000, 'handguard', smooth=60)


def bipod():
    """Folded back under the handguard, its legs lie in two grooves of it."""
    c = Y(1090)
    collar = ring(12.4, 9.2, c - 8, c + 8, (0, GAS), 40)
    yoke = side([(1080, 520), (1101, 520), (1104, 562), (1096, 574), (1082, 574), (1076, 562)], 12.6)
    cut(yoke, cyl(9.2, c - 20, c + 20, c=(0, GAS), n=40), side([(1060, 545), (1120, 545), (1120, 590), (1060, 590)], 3.2))
    bolts = cyl(2.6, -14.2, 14.2, 'x', at((1090, 564))[0], 24)
    parts = [collar, soften(yoke, 0.8, 3), bolts]
    for s in (-1, 1):
        leg = side(window((890, 1092), (563.5, 575)), *sorted((s * 5.8, s * 13.2)))
        cut(leg, side(window((900, 1070), (571.5, 580)), *sorted((s * 7.4, s * 11.6))))   # a channel of bent sheet
        inner = side(window((872, 990), (565.5, 573)), *sorted((s * 7.6, s * 11.4)))
        foot = side([(866, 560), (884, 562), (884, 577), (874, 581), (864, 579)], *sorted((s * 4.6, s * 14.4)))
        button = cyl(1.8, *sorted((s * 12, s * 14.4)), 'x', at((902, 569))[0], 16)
        parts += [soften(leg, 0.6), soften(inner, 0.4), soften(foot, 0.8), button]
    return finish(merge('bipod', *parts), 'bipod', smooth=40)


def carry_handle():
    """On the barrel, laid over to the right so that it is out of the way of the sights."""
    a, b, high = Y(842), Y(925), 72.0
    clamp = ring(14.6, 11.4, Y(841), Y(856), n=40)
    foot = box((-4, 4), (Y(841), Y(856)), (12, 24))
    wire = tube(curve([(0, Y(848), 20), (0, Y(858), 31), (0, Y(880), 34), (0, b - 10, 35), (0, b, 42), (0, b + 2, 56), (0, b - 3, high - 4), (0, b - 14, high), (0, b - 26, high)], 5), 2.9, 14)
    r = [(0, a - 8), (5.4, a - 8), (7.2, a - 6), (7.6, a - 2)]
    span = b - 14 - a
    for i in range(4):
        y = a + span * (i + 0.5) / 4
        r += [(8.4, y - 4), (8.6, y), (8.4, y + 4), (7.5, a + span * (i + 1) / 4)]
    handle = finish(lathe([*r, (7.0, b - 12), (5.2, b - 10), (0, b - 10)], 32, (0, high)), 'carry_grip', smooth=50)
    arm = finish(merge('carry_handle', clamp, soften(foot, 0.8), wire), 'carry_handle', smooth=45)
    for o in (arm, handle):
        o.data.transform(Matrix.Rotation(math.radians(72), 4, 'Y'))
    return arm, handle


# --- Moving parts

def bolt():
    """The bolt with the carrier under it and the piston that gas pushes back."""
    body = lathe([(0, 0.2), (5.0, 0.2), (5.4, -0.4), (8.6, -0.8), (8.6, -9), (7.4, -10), (7.4, -46), (9.0, -47), (9.0, -84), (0, -84)], 40)
    horn = side([(778, 459), (786, 459), (786, 440), (781, 439), (772, 446), (762, 459)], 3.4)   # pushes the round out of the belt
    carrier = side([(786, 482), (786, 524), (668, 524), (664, 516), (664, 462), (690, 462), (696, 470), (716, 482)], 10.4)
    cut(carrier, cyl(8.9, -60, 5, n=40))
    rod = lathe([(0, Y(780)), (5.4, Y(780)), (5.4, Y(980)), (7.1, Y(982)), (7.1, Y(1000)), (0, Y(1000))], 32, (0, GAS))
    return finish(merge('bolt', soften(body, 0.3), soften(horn, 0.6), soften(carrier, 0.6), rod), 'bolt', smooth=40)


def recoil():
    z = Z(492)
    rod = lathe([(0, Y(492)), (2.6, Y(492)), (2.6, Y(690)), (0, Y(690))], 20, (0, z))
    base = side(window((490, 496), (466, 520), 2), 9)
    return (finish(merge('recoil_guide', rod, soften(base, 0.5)), 'recoil_guide', smooth=40),
            finish(coil(5.6, 0.75, Y(496), Y(664), 21, c=(0, z), sides=8, steps=18), 'recoil_spring', (0, Y(496), z), 180))


def charging_handle():
    c = Y(816)
    slide = box((WIDE - 3, WIDE + 4.4), (c - 16, c + 10), (Z(458.6), Z(452.4)))
    arm = prism([(WIDE + 2, c - 8), (WIDE + 2, c + 8), (WIDE + 14, c + 3), (WIDE + 24, c + 1), (WIDE + 24, c - 7), (WIDE + 12, c - 8)], Z(461), Z(453), 'z')
    knob = lathe([(0, -9.0), (3.4, -9.0), (4.7, -7.6), (4.7, 14.4), (3.6, 16), (0, 16)], 28)
    knob.data.transform(Matrix.Translation((WIDE + 22, c - 3, Z(457))) @ Matrix.Rotation(math.radians(-82), 4, 'X'))
    return finish(merge('charging_handle', soften(slide, 0.4), soften(arm, 0.9, 3), knob), 'charging_handle', (WIDE, c, Z(455.5)), 45)


def trigger():
    front = curve([(655, 553), (663, 562), (665, 573), (662, 584), (656, 592)], 4)
    back = curve([(649, 594), (654, 586), (656, 575), (653, 565), (640, 556)], 4)
    shoe = side(front + [(652, 596)] + back + [(636, 545), (660, 545)], 3.6)
    return finish(soften(shoe, 1.1, 3, 40), 'trigger', (0, *at((644, 548))[0]), 50)


def sear():
    body = side([(610, 540), (648, 544), (654, 536), (622, 526), (612, 516), (604, 518)], 5)
    return finish(soften(body, 0.5), 'sear', (0, *at((640, 540))[0]), 45)


def trigger_guard():
    band = LineString(at(*curve([(630, 600), (640, 607), (660, 610), (686, 609), (698, 601), (702, 586), (702, 560)], 8))).buffer(1.7, 6, cap_style=2)
    strap = prism(list(band.exterior.coords)[:-1], -6.6, 6.6, 'x')
    plate = side([(548, 550), (706, 550), (708, 558), (548, 558)], 12.4)
    cut(plate, side(window((634, 676), (520, 570)), 5))
    return finish(merge('trigger_guard', soften(strap, 0.5), soften(plate, 0.7)), 'trigger_guard', smooth=40)


def safety():
    c = at((612, 540))[0]
    return finish(merge('safety', cyl(3.8, -LOW - 2.6, LOW + 2.6, 'x', c, 28), *[on(lathe([(0, 0), (4.6, 0), (4.6, 0.8), (0, 0.8)], 28), s, LOW - 0.1, *c) for s in (-1, 1)]), 'safety', (0, *c), 40)


def grip():
    f = field(19, (520, 548), (650, 706), 0.45)
    front = curve([(628, 556), (627, 580), (632, 594), (627, 606), (621, 640), (613, 672), (609, 694)], 6)
    back = curve([(556, 700), (560, 674), (566, 640), (570, 606), (566, 584), (556, 566), (552, 556)], 6)
    shape = Polygon(at(*front, *back)).buffer(0)
    d = f.slab(shape, 13.4 + 1.8 * ease(Z(620), Z(690), f.z) - 0.8 * ease(Z(600), Z(570), f.z), 9.0 - 6 * ease(Z(688), Z(698), f.z) - 4 * ease(Z(575), Z(560), f.z))
    d = sanded(d, 1.8)
    # Grooves around it that hold the hand
    lean = f.z + 0.10 * f.y
    waves = np.cos(lean * 2 * math.pi / 5.2)
    d = d + 0.42 * np.clip(waves, 0.2, 1) * ease(Z(604), Z(612), f.z) * ease(Z(690), Z(682), f.z)
    return moulded(f, d, 11000, 'grip', smooth=60)


back_ = lambda x: 450 - (450 - x) * 0.845    # the stock is shorter than the real one


def stock():
    top = curve([(118, 453), (165, 455), (203, 459), (224, 472), (243, 488), (264, 494), (292, 490), (335, 479), (390, 460), (430, 441), (452, 432), (474, 428)], 6)
    low = curve([(456, 551), (400, 548), (348, 551), (312, 562), (296, 576), (293, 590), (299, 604), (297, 617), (283, 626), (250, 629), (118, 635)], 6)
    points = [(back_(x) if x < 450 else x, y) for x, y in top + low]
    f = field(22, (back_(108), 420), (482, 644), 0.6)
    d = f.slab(Polygon(at(*points)).buffer(0), 13.0 + 5.4 * ease(Z(500), Z(440), f.z) * ease(Y(400), Y(456), f.y) + 4.6 * ease(Y(back_(330)), Y(back_(200)), f.y), 8.0 - 4.5 * ease(Y(420), Y(462), f.y))
    d = sanded(d, 2.0)
    d = np.maximum(d, f.y - Y(472) + 0.20 * (f.z - Z(434)))
    # A shallow field in both sides
    dent = f.flat(outline([(back_(x), y) for x, y in ((140, 480), (200, 482), (232, 510), (268, 522), (268, 600), (140, 606))], 5))
    d = without(d, np.maximum(dent, 16.7 - f.x), 1.2)
    return moulded(f, d, 10000, 'stock', smooth=60)


def butt_plate():
    a = back_(118)
    f = field(23, (a - 40, 418), (a + 12, 648), 0.5)
    d = f.slab(outline([(a + 4, 448), (a + 5, 638), (a - 14, 636), (a - 19, 600), (a - 16, 540), (a - 20, 480), (a - 24, 452), (a - 12, 444)], 2.0), 18.6, 3.0)
    waves = np.cos(f.z * 2 * math.pi / 5.0)
    d = d + 0.7 * np.clip(waves, 0.1, 1) * ease(Y(a - 4), Y(a - 12), f.y) * ease(Z(630), Z(624), f.z) * ease(Z(462), Z(468), f.z)
    pad = moulded(f, d, 6500, 'pad', smooth=50)
    # The strap that folds up over the shoulder lies along the back
    strap = tube(curve([(-13, *at((a - 2, 446))[0]), (-13, *at((a - 12, 432))[0]), (-9, *at((a - 22, 425))[0]), (0, *at((a - 24, 424))[0]), (9, *at((a - 22, 425))[0]), (13, *at((a - 12, 432))[0]), (13, *at((a - 2, 446))[0])], 5), 2.0, 10)
    return finish(merge('butt_plate', pad, strap), 'butt_plate', smooth=50)


# --- The box, seen from the front it is a wide case with one corner cut off, and the belt that comes up out of it on the left

BOX_X, BOX_Y = (-78.0, 27.0), (-74.0, 6.0)
CASE = [(-78, LID), (27, LID), (27, -104), (4, -152), (-70, -152), (-78, -144)]


def magazine():
    y0, y1 = BOX_Y
    shape = lambda k, r: list(Polygon(CASE).buffer(-k - r, 1, join_style=2).buffer(r, 8).exterior.coords)[:-1]
    body = prism(shape(0, 5), y0, y1, 'y')
    soften(body, 2.4, 4, 40)
    inner = prism([(x, z + (6 if z > LID - 12 else 0)) for x, z in shape(2, 3)], y0 + 2, y1 - 2, 'y')
    cut(body, inner, box((-120, 60), (-120, 60), (LID - 5, 0)))
    for lo, hi in ((y0 - 3, y0 + 0.8), (y1 - 0.8, y1 + 3)):   # a pressed panel in both large sides
        panel = prism(shape(12, 5), lo, hi, 'y')
        cut(body, panel)
    body = finish(body, 'mag_body', smooth=48)
    lid = box((-79.2, 28.2), (y0 - 1.2, y1 + 1.2), (LID - 6, LID))
    cut(lid, box((-77, 26), (y0 + 1.6, y1 - 1.6), (LID - 9, LID - 2)), box((-46.5, -28), (BASE - 2, BASE + 60), (LID - 9, LID + 3)))
    soften(lid, 1.2, 3, 40)
    lips = [box((a, b), (BASE - 1, BASE + 59), (LID - 3, LID + 2.4)) for a, b in ((-49, -46.8), (-28.4, -26.2))]
    clasp = box((-83, -78), (-48, -20), (LID - 22, LID - 2))
    lid = finish(merge('mag_lid', lid, *[soften(o, 0.5) for o in lips], soften(clasp, 1.2, 3)), 'mag_lid', smooth=45)
    # What holds it under the receiver
    hook = [box(x, (-60, -8), (LID - 1, LID + 6.2)) for x in ((-14, -9.6), (9.6, 14))]
    lever = side([(806, 552), (812, 552), (816, 575), (812, 590), (806, 590)], 6)
    catch = finish(merge('mag_hooks', *[soften(o, 0.6) for o in hook]), 'mag_hooks', smooth=40)
    return body, lid, catch, finish(soften(lever, 0.8, 3), 'mag_catch', (0, *at((809, 553))[0]), 45)


def path(points, first, count, pitch=PITCH):
    """Places along a line in the front view (x, z), `pitch` apart, and how far each is turned about the bore so that the next round lies on its left."""
    p = np.array(points, float)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    spot = lambda t: np.array([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])])
    out = []
    for i in range(count):
        a, b = spot(first + i * pitch), spot(first + (i + 1) * pitch)
        d = b - a
        out.append(((float(a[0]), BASE, float(a[1])), math.atan2(d[1], -d[0])))
    return out


arc = lambda cx, cz, r, a, b, n=14: [(cx + r * math.cos(math.radians(t)), cz + r * math.sin(math.radians(t))) for t in np.linspace(a, b, n)]


def belt():
    """In the feed tray, the first round over the bore. Then over the edge of the tray and down into the box."""
    return path([(0, TRAY), (-25, TRAY), *arc(-25, TRAY - 12.4, 12.4, 90, 180), (-37.4, -160)], 0, SHOWN)


def loose():
    """The same belt while a new box comes: its end lies over the lid and hangs down on the left."""
    up = [(-37.4, -160), (-37.4, LID + 3), *arc(-46, LID + 3, 8.6, 0, 90), *arc(-78, LID - 0.4, 12, 90, 180), (-90, -200)]
    p = np.array(up)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    # The last one lies as deep in the box as in the belt above
    deep = belt()[-1][0][2]
    last = float(np.interp(deep, p[:2, 1], s[:2]))
    spot = lambda t: np.array([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])])
    out = []
    for i in range(SHOWN):
        a, b = spot(last + (SHOWN - 1 - i) * PITCH), spot(last + (SHOWN - 2 - i) * PITCH) if i < SHOWN - 1 else np.array([-37.4, deep - PITCH])
        d = b - a
        out.append(((float(a[0]), BASE, float(a[1])), math.atan2(d[1], -d[0])))
    return out


# --- The 5.56 x 45 round and a link of the belt. Origin at the base of the case, the bullet points to the muzzle

def cartridge():
    mouth, length = 44.7, 57.4
    outside = [(0.0, 0.3), (2.1, 0.3), (2.1, 0.0), (4.4, 0.0), (4.8, 0.4), (4.8, 1.1), (4.2, 1.5), (4.2, 2.4), (4.78, 3.2), (4.5, 36.5), (4.3, 37.0), (3.3, 40.0), (3.22, 40.6), (3.2, mouth)]
    full = lathe(outside + [(2.88, mouth), (2.8, 41), (0, 40)], 40)
    nose = [(2.85, 42), (2.85, 47.2), (2.7, 49.4), (2.35, 52), (1.85, 54.4), (1.2, 56.4), (0.7, 57.2), (0.3, length), (0, length)]
    bullet = lathe([(0, 42)] + nose, 32)
    primer = lathe([(0, 0.12), (1.7, 0.12), (2.0, 0.34), (2.0, 1.2), (0, 1.2)], 28)
    fired = lathe([(0, 0.8), (0.5, 0.7), (0.8, 0.35), (1.0, 0.18), (1.7, 0.12), (2.0, 0.34), (2.2, 0.36), *outside[2:], (2.95, mouth), (2.95, 40.4), (4.1, 36.6), (4.3, 6), (1, 4.4), (0, 4.4)], 40)
    return [finish(o, n, smooth=32) for o, n in ((full, 'case'), (primer, 'primer'), (bullet, 'bullet'), (fired, 'case_fired'))]


def link():
    """Two loops around its own round, between them one around the next, `PITCH` to the left."""
    def loop(c, a, b, gap):
        outer, inner = 5.5, 4.95
        n = 18
        angles = [math.radians(gap + (360 - 2 * 35) * i / n) for i in range(n + 1)]
        points = [(c + outer * math.cos(t), outer * math.sin(t)) for t in angles] + [(c + inner * math.cos(t), inner * math.sin(t)) for t in reversed(angles)]
        return prism(points, a, b, 'y')
    own = [loop(0, a, b, 215 - 180) for a, b in ((10.5, 16.5), (27, 33))]
    other = loop(-PITCH, 17.6, 25.9, 35 - 180)
    web = box((-PITCH / 2 - 1.6, -PITCH / 2 + 1.6), (10.5, 33), (4.0, 4.6))
    return finish(merge('link', *own, other, web), 'link', smooth=50)


def markings():
    """Made up writing."""
    out = []
    put = lambda string, size, s, x, y, z: out.append(on_side(text(string, size), s, s * x, y, z))
    put('M249 SAW', 3.6, -1, WIDE - 0.66, Y(560), Z(477))
    put('5.56 MM  MIQ 0249', 2.6, -1, WIDE - 0.66, Y(572), Z(484))
    put('MIQ 0249', 3.0, 1, WIDE - 0.66, Y(570), Z(481))
    return finish(merge('markings_receiver', *out), 'markings_receiver', smooth=0)


def markings_box():
    out = []
    for i, line in enumerate(('100 CARTRIDGES', '5.56 MM', 'LINKED', 'MIQ LOT 27')):
        o = text(line, 6.4 if i else 7.4)
        o.data.transform(Matrix(((-1, 0, 0, -26), (0, 0, 1, BOX_Y[1] - 0.76), (0, 1, 0, -92 - i * 9.6), (0, 0, 0, 1))))   # read from the front
        b = o.copy()
        b.data = o.data.copy()
        bpy.context.scene.collection.objects.link(b)
        b.data.transform(Matrix.Translation((-52, BOX_Y[0] + BOX_Y[1], 0)) @ Matrix.Rotation(math.pi, 4, 'Z'))   # and from behind
        out += [o, b]
    return finish(merge('markings_box', *out), 'markings_box', smooth=0)
