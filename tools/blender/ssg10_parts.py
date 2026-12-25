"""Every part of the SSG 10, a bolt action sniper rifle in a skeleton chassis with a scope. A game model by its looks, after photographs of an airsoft rifle. The inside is made up and simplified.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the back of the chamber.
Outlines are written as points of a side view with K millimetres in one point, `at` turns them into millimetres."""
import math

import numpy as np
from shapely.geometry import Polygon

import bpy
from ak47_parts import curve, moulded, sanded, tube
from sdf import Field, ease, rounded, without
from shapes import *
from sights_parts import PITCH, RAIL, sides, slab

K = 0.4
BREECH, BORE = 1300, 413            # the origin in the side view
TUBE = 15.5                         # radius of the receiver and of the barrel
WIDE = 19.0                         # half of the width of the chassis
HANDLE = -126                       # where the handle stands along the rifle
DOWN = -46                          # degrees: how far under the horizon the handle points when the bolt is locked
EYE = 58                            # height of the scope over the bore
ROUNDS = 5
BASE = -96                          # the base of the rounds in the magazine

Y = lambda x: (x - BREECH) * K
Z = lambda y: (BORE - y) * K


def at(*points):
    return [(Y(x), Z(y)) for x, y in points]


def side(points, a, b=None, name='part'):
    """An outline of the side view from x = a to b, or the same width on both sides."""
    return prism(at(*points), -a if b is None else a, a if b is None else b, 'x', name)


def smooth(points, r):
    """The same outline with round corners."""
    return list(Polygon(points).buffer(-r, 1).buffer(2 * r, 5).buffer(-r, 5).simplify(0.01).exterior.coords)[:-1]


def both(points, a, b):
    """The same prism on the left and on the right."""
    return [prism(points, *sorted((s * a, s * b)), 'x') for s in (-1, 1)]


def bolt_head(x, y, z, r=3.6, out=1.6):
    """A screw with a six-sided socket on the side at x, both sides alike."""
    kinds = []
    for s in (-1, 1):
        head = soften(cyl(r, *sorted((s * (x - 1), s * (x + out))), 'x', (y, z), 28), 0.4)
        kinds.append(cut(head, prism(circle(r * 0.52, 6, (y, z)), *sorted((s * (x + out - 1.3), s * (x + out + 1))), 'x')))
    return kinds


# --- Receiver, bolt and barrel

def receiver():
    body = lathe([(TUBE, -118), (TUBE, 26), (TUBE - 1.2, 28), (0, 28), (0, -118)], 72)
    # The rail for the scope is one piece with it
    foot = slab([(10.6, 24 - 3.5), (7.8, 24 - 6.3), (9.5, 10)], -116, 62)
    top = slab([(x, z + 24) for x, z in RAIL], -116, 62)
    cut(foot, cyl(TUBE + 0.4, 27.9, 80, n=72))
    for i in range(-13, 8):
        cut(top, box((-20, 20), (i * PITCH + 20 - 2.62, i * PITCH + 20 + 2.62), (21, 30)))
    join(foot, top)
    join(body, foot)
    cut(body, cyl(11.2, -130, 0.5, n=64), cyl(8, -1, 40, n=48))
    cut(body, prism(smooth([(-88, -5), (-4, -5), (-4, 11.6), (-88, 11.6)], 4), 4, 30))              # the port on the right
    cut(body, box((-8.4, 8.4), (-99, -3), (-30, 0)))                                                 # the magazine comes from below
    return finish(soften(body, 0.35, 2, 30), 'receiver', smooth=40)


def barrel():
    """A thick barrel with six flutes that turn around it."""
    n, turns, last = 120, 1 / 260, 447.0
    ways = np.unique(np.r_[26, 34, 46, np.linspace(62, 80, 9), np.linspace(80, 405, 74), np.linspace(405, 424, 9), 436, last - 5, last - 2.4, last - 0.8, last])
    verts = []
    for y in ways:
        r = TUBE - (0 if y < last - 5 else 5 - math.sqrt(max(0, 25 - (y - last + 5) ** 2)))
        deep = 1.3 * float(ease(62, 80, y) * ease(424, 405, y))
        for i in range(n):
            a = 2 * math.pi * i / n
            wave = 0.5 + 0.5 * math.cos(6 * (a - 2 * math.pi * y * turns))
            k = r - deep * float(ease(0.80, 0.97, wave))
            verts.append((k * math.cos(a), y, k * math.sin(a)))
    m = len(ways)
    faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)]
    body = add('barrel', verts, [*faces, range(n), range((m - 1) * n, m * n)])
    join(body, cyl(10.6, 1, 27, n=48))
    cut(body, lathe([(0, 0), (7.1, 0), (6.8, 1.2), (6.6, 52), (4.6, 58), (4.55, 66), (3.95, 68), (3.95, 425), (5.2, 432), (5.4, 450), (0, 450)], 40))
    return finish(body, 'barrel', smooth=42)


def bolt():
    body = lathe([(0, 0), (6.9, 0), (8.2, -1), (8.2, -132), (0, -132)], 56)
    join(body, *[box((-3.2, 3.2), (-13, -1.2), sorted((s * 6, s * 10.7))) for s in (-1, 1)])
    cut(body, cyl(6.95, -2.2, 1, n=40), cyl(1.1, -8, 1, n=16))
    cut(body, *[turned(box((-1.0, 1.0), (-116, -30), (7.4, 9)), a, 'Y') for a in (60, 180, 300)])
    claw = prism([(-24, 5.8), (-24, 8.9), (-2.2, 8.9), (-0.4, 7.4), (-2.0, 6.6), (-3.4, 7.4), (-14, 7.4)], -2.2, 2.2)
    turned(claw, 100, 'Y')
    return finish(merge('bolt', soften(body, 0.3, 2, 35), claw), 'bolt', (0, HANDLE, 0), 38)


def bolt_handle():
    """The arm that turns the bolt, straight up here and turned down at the end, and its long knob."""
    root = lathe([(0, HANDLE - 6.5), (10.8, HANDLE - 6.5), (11.4, HANDLE - 5.8), (11.4, HANDLE + 5.4), (10.8, HANDLE + 6), (0, HANDLE + 6)], 48)
    arm = hull([(x, HANDLE + y, z) for y, x, z in ((-5, 4.6, 6), (5, 4.6, 6), (-3.6, 3.6, 50), (3.6, 3.6, 50)) for x in (-x, x)])
    join(root, arm)
    knob = lathe([(0, 44), (5.4, 44), (6.6, 45.4), (7.2, 50), (8.2, 62), (9.6, 76), (10.2, 84), (10.0, 87.6), (8.6, 90), (0, 90)], 48)
    for i in range(8):
        a = 2 * math.pi * (i + 0.5) / 8
        groove = turned(cyl(1.7, 53, 100, 'y', (0, 9.6), 14), 4.6, 'X', (0, 60, 9.6))
        cut(knob, turned(groove, math.degrees(a), 'Y'))
    cut(knob, cyl(3.6, 86, 95, n=6))
    knob.data.transform(Matrix.Translation((0, HANDLE, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    out = [turned(finish(soften(o, 0.35, 2, 30), name, smooth=40), 90 - DOWN, 'Y') for o, name in ((root, 'bolt_handle'), (knob, 'bolt_knob'))]
    for o in out:
        o.data.transform(Matrix.Translation((0, -HANDLE, 0)))
        o.location = (0, HANDLE, 0)
    return out


def bolt_shroud():
    body = lathe([(0, HANDLE - 7), (10.6, HANDLE - 7), (11, HANDLE - 7.6), (11, HANDLE - 12), (10.2, HANDLE - 13), (9.2, HANDLE - 31), (8.2, HANDLE - 32.5), (0, HANDLE - 32.5)], 56)
    cut(body, cyl(4.4, HANDLE - 40, HANDLE - 24, n=32))
    cut(body, *[turned(cyl(2.2, HANDLE - 40, HANDLE - 15, 'y', (0, 11.6), 16), a, 'Y') for a in range(0, 360, 60)])
    finish(soften(body, 0.3, 2, 30), 'bolt_shroud', smooth=40)
    pin = lathe([(0, HANDLE - 31), (2.9, HANDLE - 31), (3.6, HANDLE - 30.2), (3.6, HANDLE - 10), (1.0, HANDLE - 9), (0.9, -4), (0, -3)], 28)
    return finish(pin, 'striker', smooth=40)


# --- Chassis

def chassis():
    outline = [(716, 446), (820, 445), (880, 446), (912, 437), (985, 435), (1000, 433), (1362, 433), (1362, 541), (1346, 561), (1044, 561), (1044, 626), (1036, 637), (886, 637), (878, 628), (872, 548), (742, 534), (716, 520)]
    body = side(outline, WIDE)
    # Narrower behind the bolt and around the trigger
    for s in (-1, 1):
        cut(body, prism([(s * 14.5, Y(700)), (s * 14.5, Y(880)), (s * WIDE, Y(960)), (s * 40, Y(960)), (s * 40, Y(700))], -200, 60, 'z'))
        cut(body, box(sorted((s * 10.5, s * 40)), (Y(700), Y(1043)), (-200, Z(550))))
    guard = [(916, 536), (1034, 536), (1034, 610), (1024, 622), (930, 622), (916, 606)]
    cut(body, prism(smooth(at(*guard), 3), -40, 40))
    cut(body, cyl(TUBE + 0.15, -119, 80, n=72), cyl(12, Y(700), -110, n=48), box((-12, 12), (Y(700), -117), (-9, 30)))
    cut(body, box((-15.3, 15.3), (-102.6, 3.6), (-80, 0)), box((-4, 4), (-164, -101), (-60, 0)))      # the magazine and the trigger
    cut(body, prism(smooth([(HANDLE - 8, -24), (HANDLE + 8.4, -24), (HANDLE + 8.4, 20), (HANDLE - 8, 20)], 3), 5, 40))   # the handle rests here
    pockets = [((730, 474), (780, 512), 3), ((826, 474), (884, 512), 3), ((806, 522), (868, 541), 2), ((900, 466), (958, 512), 3), ((1130, 466), (1242, 530), 5), ((1262, 474), (1300, 530), 3), ((1010, 466), (1112, 530), 4)]
    for a, b, r in pockets:
        x = 12.4 if a[0] < 890 else 16.2 if a[0] < 1000 else WIDE - 1.6
        cut(body, *both(smooth(at(a, (b[0], a[1]), b, (a[0], b[1])), r), x - (1.4 if a[0] < 890 else 0), 40))
    cut(body, *both(smooth(at((1046, 540), (1342, 540), (1342, 545), (1046, 545)), 0.6), WIDE - 0.8, 40))
    eye = [cut(lathe([(0, 0), (5.2, 0), (5.2, 1.4), (4.6, 2), (0, 2)], 36), cyl(3.4, -1, 5, n=24)) for _ in (0, 1)]
    for s, o in zip((-1, 1), eye):
        o.data.transform(Matrix.Translation((s * 14.2, *at((803, 493))[0])) @ Matrix.Rotation(-s * math.pi / 2, 4, 'Z'))
    return finish(merge('chassis', soften(body, 0.7, 2, 30), *eye), 'chassis', smooth=40)


def forend():
    outline = [(1360, 434), (1764, 446), (1770, 452), (1770, 540), (1752, 563), (1664, 563), (1642, 541), (1360, 541)]
    body = side(outline, WIDE + 0.6)
    for s in (-1, 1):   # the lower edges are cut off, so that a hand lies well around it
        cut(body, prism([(s * 40, Z(515)), (s * 40, -90), (s * 9, -90), (s * 12.5, Z(541) - 0.1), (s * (WIDE + 0.7), Z(515))], 0, Y(1655), 'y'))
    cut(body, cyl(TUBE + 1.6, 0, 220, n=72), box((-TUBE - 1.6, TUBE + 1.6), (0, 220), (0, 40)), box((-9, 9), (40, Y(1690)), (-45, 0)))
    for a, b in ((1385, 1455), (1475, 1545), (1565, 1635), (1655, 1725)):
        cut(body, *both(smooth(at((a - 8, 478), (b + 8, 478), (b + 8, 512), (a - 8, 512)), 3), WIDE - 0.6, 40), *both(smooth(at((a, 487), (b, 487), (b, 503), (a, 503)), 2.6), 6, 40))
        cut(body, prism(smooth([(-3.2, Y(a)), (3.2, Y(a)), (3.2, Y(b)), (-3.2, Y(b))], 2.6), -80, -45, 'z'))
    for i in range(5):   # teeth to push against something in front and below
        cut(body, box((-40, 40), (Y(1674 + i * 17), Y(1682 + i * 17)), (-80, Z(558))))
        cut(body, box((-40, 40), (Y(1766), 400), (Z(470 + i * 16), Z(462 + i * 16))))
    screws = [*bolt_head(WIDE + 0.3, *at((1748, 540))[0], 4.4, 1.2), *bolt_head(WIDE - 1.2, *at((1372, 495))[0], 2.0, 0.8)]
    return finish(merge('forend', soften(body, 0.6, 2, 30), *screws), 'forend', smooth=40)


def trigger():
    path = [(-143, -34), (-139, -46), (-136.6, -58), (-136.8, -72), (-138.4, -73), (-141, -72), (-141.4, -58), (-145, -46), (-150, -38), (-150, -34)]
    blade = prism(smooth(path, 0.7), -3.6, 3.6)
    cut(blade, *[box((-9, 9), (-137.6, -130), (-68 + i * 3.4, -67 + i * 3.4)) for i in range(4)])
    return finish(soften(blade, 0.7, 2, 30), 'trigger', (0, -146, -37), 40)


def mag_catch():
    lever = prism(smooth([(-104, -46), (-101.8, -46), (-101.8, -66), (-104.6, -78), (-109, -80), (-109.6, -78), (-106.4, -70), (-105.6, -56)], 0.6), -6, 6)
    return finish(soften(lever, 0.6, 2, 30), 'mag_catch', (0, -103, -50), 40)


def safety():
    lever = hull([(x, y, z) for x in (12.5, 16.2) for y, z in ((-152, -9), (-136, -9), (-150, -13.6), (-140, -13.6))])
    cut(lever, *[box((15.6, 20), (y, y + 1.1), (-14, -5)) for y in (-149, -146.6, -144.2, -141.8)])
    return finish(soften(lever, 0.4, 2, 30), 'safety', (0, -144, -12), 40)


def grip():
    f = Field(20, (Y(690), Y(900)), (Z(806), Z(520)), 0.45)
    front, back = [(888, 528), (884, 560), (876, 600), (862, 645), (846, 690), (832, 735), (824, 770), (822, 790)], [(742, 779), (712, 762), (702, 742), (714, 712), (738, 675), (762, 632), (776, 596), (770, 566), (752, 545), (738, 528)]
    outline = Polygon(at(*curve(front, 6), *curve(back, 6))).buffer(0)
    waist = np.hypot((f.y - Y(815)) / 55, (f.z - Z(640)) / 40)
    d = f.slab(outline, 14.6 + 1.6 * ease(Z(690), Z(770), f.z) + 0.8 * ease(1, 0, waist), 9.5 - 4.5 * ease(Z(752), Z(785), f.z))
    d = sanded(d, 2.4)
    # Ribs over the back and shallow places for fingers in front
    along = (f.z - Z(640)) + 0.45 * (f.y - Y(770))
    edge = f.flat(outline)
    ribs = 0.42 * (0.5 + 0.5 * np.cos(along * 2 * math.pi / 4.4)) * ease(Y(815), Y(770), f.y - 0.42 * (f.z - Z(640))) * ease(Z(752), Z(735), f.z) * ease(Z(572), Z(592), f.z)
    fingers = 0.9 * (0.5 - 0.5 * np.cos((f.z - Z(596)) * 2 * math.pi / 23)) * ease(-7, -1, edge) * ease(Y(815), Y(850), f.y - 0.42 * (f.z - Z(640))) * ease(Z(772), Z(750), f.z) * ease(Z(590), Z(604), f.z)
    d = np.maximum(d + ribs + fingers, f.z - Z(540))
    return moulded(f, d, 14000, 'grip', smooth=50)


def stock_hinge():
    body = side([(622, 452), (690, 452), (690, 536), (622, 536)], 15.4)
    join(body, side([(684, 446), (720, 446), (720, 534), (684, 538)], 14.5))
    knuckle = cyl(7.4, Z(538), Z(444), 'z', (-16.5, Y(690)), 40)
    latch = [soften(side([(642, 446), (668, 441), (688, 443), (690, 452), (642, 452)], 7), 0.8), soften(prism(smooth(at((650, 476), (684, 476), (684, 516), (650, 516)), 1.5), 14, 18.6), 0.6)]
    cut(body, *both(smooth(at((630, 466), (644, 466), (644, 524), (630, 524)), 1.5), 14.2, 30))
    screws = [*bolt_head(14.2, *at((702, 475))[0], 3.2, 1), *bolt_head(14.2, *at((702, 512))[0], 3.2, 1)]
    return finish(merge('stock_hinge', soften(body, 0.7, 2, 30), soften(knuckle, 0.8), *latch, *screws), 'stock_hinge', smooth=40)


def stock():
    """A skeleton: a bar with windows and the frame behind it."""
    outline = [(184, 462), (624, 460), (624, 532), (532, 533), (506, 577), (326, 606), (327, 700), (318, 737), (198, 746)]
    body = prism(smooth(at(*outline), 1.6), -12.5, 12.5)
    holes = [[(214, 487), (264, 487), (292, 549), (214, 552)], [(218, 574), (294, 572), (294, 632), (220, 638)], [(224, 660), (291, 657), (291, 708), (236, 716)],
             [(302, 487), (400, 487), (400, 517), (366, 582), (326, 590)], [(392, 562), (410, 536), (512, 533), (496, 562), (404, 580)], [(506, 480), (584, 480), (584, 512), (506, 512)]]
    for i, h in enumerate(holes):
        cut(body, prism(smooth(at(*h), 2.6 if i < 5 else 5.5), -40, 40))
    cut(body, *both(smooth(at((414, 474), (492, 474), (492, 522), (414, 522)), 3), 10.8, 40), *both(smooth(at((596, 470), (616, 470), (616, 522), (596, 522)), 2), 11, 40))
    cut(body, *[prism(at((300, 612 + i * 15), (300, 617 + i * 15), (330, 600 + i * 15), (330, 595 + i * 15)), *sorted((s * 11.6, s * 40)), 'x') for i in range(7) for s in (-1, 1)])
    plate = side([(166, 466), (200, 461), (204, 748), (170, 750)], 15.5)
    posts = [cyl(3.4, Z(466), Z(436), 'z', (0, Y(x)), 24) for x in (436, 471)]
    return finish(merge('stock', soften(body, 0.9, 2, 30), soften(plate, 1.2), *posts, *bolt_head(10.4, *at((446, 505))[0], 5.4, 2.4)), 'stock', smooth=40)


def butt_pad():
    f = Field(22, (Y(92), Y(182)), (Z(766), Z(448)), 0.5)
    outline = rounded(at((107, 482), (124, 468), (172, 463), (174, 752), (146, 753), (138, 742)), 2.2)
    d = f.slab(outline, 17, 5.5)
    d = sanded(d, 1.6)
    ribs = 1.6 * ease(0.1, 0.5, np.sin((f.z - Z(610)) * 2 * math.pi / 7.6)) * ease(9.5, 7, f.y - (Y(107) + (Z(482) - f.z) * 0.12)) * ease(17.2, 13, f.x)
    return moulded(f, d + ribs, 9000, 'butt_pad', smooth=50)


def cheek_rest():
    f = Field(20, (Y(280), Y(580)), (Z(466), Z(385)), 0.5)
    outline = rounded(at((294, 432), (304, 418), (400, 404), (540, 396), (560, 408), (566, 420), (558, 434), (500, 441), (320, 453), (296, 453)), 2.5)
    d = sanded(f.slab(outline, 17.5, 9), 2.4)
    return moulded(f, d, 5000, 'cheek_rest', smooth=60)


# --- Magazine

def stack(count=ROUNDS):
    """Places of the rounds in a full magazine, the first on top."""
    out, z = [], -15.4
    for i in range(count):
        out.append((0.0 if i == 0 else (4.9 if i % 2 else -4.9), BASE, z))
        z -= 12.7 if i == 0 else 9.4
    return out


FLOOR = -99.0


def magazine():
    body = prism(smooth([(-14.6, -101.5), (14.6, -101.5), (14.6, 2.6), (-14.6, 2.6)], 2.0), FLOOR + 3, -10, 'z')
    cut(body, box((-12.9, 12.9), (-99.8, 1), (FLOOR - 1, -22)), box((-7.2, 7.2), (-99.8, 1), (-24, 0)))
    cut(body, prism([(-60, -4), (10, -4), (10, -26), (-40, -26), (-60, -16)], -30, 30))
    for y in (-78, -50, -22):
        cut(body, *both(smooth([(y - 9, -90), (y + 9, -90), (y + 9, -64), (y - 9, -64)], 2), 14.0, 30))
    body = finish(soften(body, 0.4, 2, 30), 'mag_body', smooth=40)
    floor = box((-15.6, 15.6), (-103, 4), (FLOOR, FLOOR + 5))
    cut(floor, *[box((-40, 40), (y, y + 1.6), (FLOOR - 1, FLOOR + 0.8)) for y in range(-90, 0, 9)])
    floor = finish(soften(floor, 0.8, 2, 30), 'mag_floor', smooth=40)
    top = stack()[0][2] - 7.4
    follower = box((-11.6, 11.6), (-97, -4), (top - 6, top - 3))
    join(follower, prism(smooth([(-5.4, top - 5), (5.4, top - 5), (4, top), (-4, top)], 0.6), -96, -10, 'y'), box((-10, 10), (-96, -92), (top - 18, top - 4)))
    follower = finish(soften(follower, 0.5, 2, 30), 'mag_follower', (0, -50, top), 40)
    path, turns, a, b = [], 7, top - 7, FLOOR + 5.4
    for i in range(turns * 28 + 1):
        t = i / (turns * 28)
        g = 2 * math.pi * turns * t
        h = min(max((t * turns - 0.8) / (turns - 1.6), 0), 1)
        k = max(abs(math.cos(g)), abs(math.sin(g))) ** 0.7
        path.append((9.6 * math.cos(g) / k, -50 + 38 * math.sin(g) / k, a + (b - a) * h))
    return finish(tube(path, 0.7, 7), 'mag_spring', (0, -50, FLOOR + 5.4), 180)


# --- The scope. Its axis lies EYE over the bore

def ribbed(profile, a, b, teeth, deep, n=None):
    """A lathe around the scope with ribs along it between a and b."""
    n = n or teeth * 4
    verts = []
    for r, y in profile:
        for i in range(n):
            t = 2 * math.pi * i / n
            k = r - (deep if a <= y <= b and i % 4 > 1 else 0)
            verts.append((k * math.cos(t), y, EYE + k * math.sin(t)))
    m = len(profile)
    faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)]
    return add('ribbed', verts, [*faces, range(n), range((m - 1) * n, m * n)])


def scope():
    c = (0, EYE)
    body = lathe([(0, -188), (20.6, -188), (21.4, -187.2), (21.4, -177), (20.4, -176), (20.4, -152), (19.6, -148), (16.6, -136), (15, -135), (15, 52), (16, 56), (26.6, 92), (28, 98), (28, 126), (29.2, 127), (29.2, 145), (28.4, 146), (0, 146)], 80, c)
    saddle = soften(slab([(12, 17.5), (18, 11), (18, -11), (12, -17.5)], -66, -24), 2.4, 3, 20)
    moved(saddle, 0, 0, EYE)
    join(body, saddle)
    cut(body, lathe([(0, -192), (17.8, -192), (17.4, -182), (16.4, -178), (0, -178)], 64, c), lathe([(0, 134), (25, 134), (26.4, 150), (0, 150)], 64, c))
    finish(soften(body, 0.4, 2, 34), 'scope_body', smooth=40)
    zoom = ribbed([(15.2, -134.6), (18.6, -134.6), (19.2, -134), (19.2, -132), (19.2, -131.9), (19.2, -119.1), (19.2, -119), (18.6, -118), (15.2, -117.4)], -131.95, -119.05, 30, 0.8)
    fin = soften(hull([(x, y, EYE + z) for x, z in ((-3, 17), (3, 17), (-2, 25), (2, 25)) for y in (-131, -120)]), 0.8)
    turned(fin, -35, 'Y', (0, 0, EYE))
    finish(merge('scope_zoom', zoom, fin), 'scope_zoom', (0, -126, EYE), 35)
    def turret(r, high, name, move):
        base = lathe([(0, 14), (r + 1.4, 14), (r + 1.4, 19), (r + 0.6, 20), (0, 20)], 48)
        n = 26 * 4
        verts = []
        for k, y in ((r, 20.4), (r, 22), (r - 0.001, 22.05), (r, high - 2), (r - 0.001, high - 1.95), (r - 0.9, high)):
            for i in range(n):
                t = 2 * math.pi * i / n
                q = k - (0.7 if 22.02 <= y <= high - 1.99 and i % 4 > 1 else 0)
                verts.append((q * math.cos(t), y, q * math.sin(t)))
        cap = add('cap', verts, [*[(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(5) for i in range(n)], range(n), range(5 * n, 6 * n)])
        cut(cap, cyl(r * 0.45, high - 1, high + 5, n=32))
        o = merge(name, base, cap)
        o.data.transform(Matrix.Translation((0, -45, EYE)) @ move)
        return finish(o, name, (0, -45, EYE), 35)
    turret(12.4, 40, 'scope_elevation', Matrix.Rotation(math.pi / 2, 4, 'X'))
    turret(11.2, 37, 'scope_windage', Matrix.Rotation(-math.pi / 2, 4, 'Z'))
    turret(12.6, 32, 'scope_focus', Matrix.Rotation(math.pi / 2, 4, 'Z'))
    domes = [lathe([(0, y - s * 1.6), (r * 0.5, y - s * 1.2), (r, y), (0, y)], 56, c) for y, r, s in ((-180.4, 17.2, 1), (136.6, 25.4, -1))]
    return finish(merge('scope_glass', *domes), 'scope_glass', smooth=180)


def scope_mount():
    """Two rings on the rail."""
    pieces = []
    for y in (-92, 20):
        a, b = y - 11, y + 11
        ring = soften(join(cyl(19, a, b, 'y', (0, EYE), 64), box((-11.5, 11.5), (a, b), (30, 44)), *[box(sorted((s * 14, s * 23)), (a, b), (EYE - 5, EYE + 5)) for s in (-1, 1)]), 0.7)
        cut(ring, cyl(15.05, a - 5, b + 5, 'y', (0, EYE), 64), box((-40, 40), (a - 5, b + 5), (EYE - 0.4, EYE + 0.4)))
        foot = slab([(9, 34), (14.5, 28), (14.5, 18.4), (13, 17), (8.6, 17)], a, b)
        cut(foot, slab([(x + 0.12, z + 24.02) for x, z in RAIL] + [(8, 10)], a - 5, b + 5))
        nut = soften(cyl(5.2, 13.5, 20.5, 'x', (y, 21), 6), 0.5)
        screws = [soften(cut(cyl(2.4, EYE + 3, EYE + 6.6, 'z', (s * 20, y + k), 24), cyl(1.3, EYE + 5.4, EYE + 9, 'z', (s * 20, y + k), 6)), 0.2) for s in (-1, 1) for k in (-6, 6)]
        pieces += [ring, soften(foot, 0.6), nut, *screws]
    return finish(merge('scope_mount', *pieces), 'scope_mount', smooth=40)


# --- The .300 round. Origin at the base of the case, the bullet points to the muzzle

def cartridge():
    mouth, length = 66.5, 84.5
    outside = [(0.0, 0.4), (3.0, 0.4), (3.0, 0.0), (6.3, 0.0), (6.75, 0.45), (6.75, 1.3), (5.9, 1.9), (5.9, 2.9), (6.76, 3.5), (6.76, 5.4), (6.5, 5.8), (6.22, 54.0), (6.05, 55.2), (4.45, 58.6), (4.32, 59.6), (4.3, mouth)]
    full = lathe(outside + [(3.98, mouth), (3.9, 58), (0, 57)], 56)
    nose = [(3.92, 58), (3.92, 67.6), (3.8, 70), (3.45, 73.4), (2.85, 77), (2.1, 80.4), (1.3, 83.2), (0.85, 84.2), (0.4, length), (0, length)]
    bullet = lathe([(0, 58)] + nose, 48)
    primer = lathe([(0, 0.15), (2.3, 0.15), (2.65, 0.42), (2.65, 1.6), (0, 1.6)], 40)
    fired = lathe([(0, 1.0), (0.6, 0.85), (1.0, 0.4), (1.3, 0.2), (2.3, 0.15), (2.65, 0.42), (3.0, 0.46), *outside[2:], (4.0, mouth), (4.0, 59.4), (5.8, 54), (6.0, 8), (1, 6), (0, 6)], 56)
    return [finish(o, n, smooth=32) for o, n in ((full, 'case'), (primer, 'primer'), (bullet, 'bullet'), (fired, 'case_fired'))]


def markings():
    """Made up writing."""
    out = []
    put = lambda string, size, s, x, y, z: out.append(on_side(text(string, size), s, s * x, y, z))
    put('SSG 10', 4.2, -1, WIDE + 0.03, -72, -56.0)
    put('MIQ  .300', 3.2, 1, WIDE + 0.03, -88, -56.0)
    put('S', 3.0, 1, 14.55, -157, -11)
    return finish(merge('markings_chassis', *out), 'markings_chassis', smooth=0)
