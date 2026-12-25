"""Every part of the Dragunov SVD, a self-loading sniper rifle in a wooden skeleton stock with its PSO-1 scope. A game model by its looks. The inside is made up and simplified so that it reads well when cut open.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the back of the chamber.
Outlines are written as points of a side view 1280 pixels wide that they were drawn over (its address is in README.md), `at` turns them into millimetres. The rifle is 90 % of the real size, in the hands of the game the real one was far too long."""
import math

import numpy as np
from shapely.geometry import LineString, Polygon

from ak47_parts import curve, moulded, sanded, tube
from sdf import Field, blend, ease, without
from shapes import *

K = 0.905                           # millimetres in one point of the picture, 1.006 is the real size
BREECH, BORE = 563, 368.5           # the origin in the picture
WIDE = 15.2                         # half of the width of the receiver
EYE = 60.0                          # height of the scope over the bore
ROUNDS = 10
BASE = -83.0                        # the base of the rounds in the magazine

Y = lambda x: (x - BREECH) * K
Z = lambda y: (BORE - y) * K
GAS = Z(348)                        # height of the gas piston


def at(*points):
    return [(Y(x), Z(y)) for x, y in points]


def side(points, a, b=None, name='part'):
    """An outline of the side view from x = a to b, or the same width on both sides."""
    return prism(at(*points), -a if b is None else a, a if b is None else b, 'x', name)


def smooth(points, r):
    """The same outline with round corners."""
    return list(Polygon(points).buffer(-r, 1).buffer(2 * r, 5).buffer(-r, 5).simplify(0.01).exterior.coords)[:-1]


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


def on(o, s, x, y, z):
    """Puts something made around the Y axis on the side s, so that it points away from the rifle."""
    o.data.transform(Matrix.Translation((s * x, y, z)) @ Matrix.Rotation(-s * math.pi / 2, 4, 'Z'))
    return o


# --- Receiver and what is on top of it

def receiver():
    body = side([(285, 371.5), (583, 371.5), (583, 395), (547, 396), (547, 402), (536, 408), (345, 408), (344, 394), (292, 391), (285, 384)], WIDE)
    # Inside: a channel under the cover, room for the magazine and the trigger, a hole for the barrel
    cut(body, side(window((292, 552), (340, 388)), 12.9), side(window((466.6, 548.6), (375, 430)), 13.4), side(window((352, 448), (380, 430)), 5))
    cut(body, cyl(10.4, -12, 60, n=64))
    for s in (-1, 1):
        lo = lambda a, b: sorted((s * a, s * b))
        cut(body, side(window((280, 590), (376.6, 378.0)), *lo(WIDE - 0.5, WIDE + 2)))                 # line under the rail of the cover
        cut(body, side(window((300, 338), (381, 387), 1.6), *lo(WIDE - 0.7, WIDE + 2)))
    # A raised panel over the magazine and ribs that make the sheet of the receiver stiff
    join(body, soften(side(window((470, 537), (380.5, 393.5), 1.4), WIDE - 1, WIDE + 0.9), 0.4), soften(side(window((470, 537), (380.5, 393.5), 1.4), -WIDE - 0.9, -WIDE + 1), 0.4))
    # The rail for the scope on the left side
    rail = side([(404, 379), (520, 379), (520, 390), (404, 390)], -WIDE - 4.4, -WIDE + 1)
    cut(rail, side([(380, 387.4), (540, 387.4), (540, 395), (380, 395)], -WIDE - 2.2, -WIDE - 0.1), side([(380, 374), (540, 374), (540, 381.4), (380, 381.4)], -WIDE - 2.2, -WIDE - 0.1))
    join(body, soften(rail, 0.35))
    return finish(soften(body, 0.4, 2, 30), 'receiver', smooth=40)


def pins():
    out = []
    for x, y, r, up in ((307, 383.6, 4.4, 0.7), (339, 382, 3.4, 0.7), (371, 391, 5.6, 0.9), (419, 398, 3.4, 0.7), (549.5, 380, 2.2, 0.4)):
        c, r = at((x, y))[0], r * K
        for s in (-1, 1):
            if x == 371 and s > 0:
                continue   # there is the selector
            out.append(on(lathe([(0, 0), (r, 0), (r, up * 0.55), (r * 0.82, up), (r * 0.42, up), (r * 0.36, up * 0.6), (0, up * 0.6)], 32), s, WIDE - 0.02, *c))
    axles = [cyl(2.2, -14.6, 14.6, 'x', at(c)[0], 20) for c in ((390, 400), (419, 398))]
    return finish(merge('pins', *out, *axles), 'pins', smooth=40)


COVER = [(285, 372), (285, 363), (289, 356), (300, 347), (309, 343.6), (583, 343.6), (583, 372)]


def dust_cover():
    top, low = Z(343.6), Z(372)
    def shape(k):   # half of the cross section from the bottom up, k mm further in
        arch = [((13.9 - k) * math.cos(t) ** 0.55, 6 + (top - 6 - k) * math.sin(t) ** 0.7) for t in np.linspace(0, math.pi / 2, 14)]
        half = [(14.6 - k, low - 3), (14.6 - k, 1.0), *arch[:-1], (2, top - k)]
        return half + [(-x, z) for x, z in reversed(half)]
    body, space = prism(shape(0), Y(280), Y(590), 'y'), prism(shape(1.2), Y(270), Y(600), 'y')
    keep(body, side(COVER, 30))
    inner = Polygon(at(*COVER)).buffer(-1.2, join_style=2).union(Polygon(at((292, 385), (590, 385), (590, 360), (292, 360)))).union(Polygon(at((560, 385), (600, 385), (600, 345), (560, 345))))
    keep(space, prism(list(inner.exterior.coords)[:-1], -30, 30))
    cut(body, space)
    # The opening on the right: cases fly out and the handle goes along it
    cut(body, prism(smooth(at((461, 384), (461, 357), (467, 350.5), (474, 349), (538, 349), (548, 352), (572, 364), (600, 364), (600, 384)), 1.2), 5, 30))
    ribs = [soften(side(window(x, (346.6, 349.4), 1.2), 11.6, 13.4), 0.3) for x in ((318, 446),)] + [soften(side(window((318, 560), (346.6, 349.4), 1.2), -13.4, -11.6), 0.3)]
    knob = cyl(2.6, Y(281), Y(291), 'y', (0, Z(356)), 20)
    return finish(merge('dust_cover', soften(body, 0.3, 2, 32), *ribs, knob), 'dust_cover', smooth=42)


def rear_block():
    """Holds the wood at the back, the rear sight stands on it."""
    band = prism(smooth([(-17.2, Z(397.5)), (17.2, Z(397.5)), (17.2, Z(352)), (12.5, Z(340.5)), (-12.5, Z(340.5)), (-17.2, Z(352))], 2.4), Y(582.5), Y(598), 'y')
    cut(band, cyl(10.4, -50, 80, n=56), cyl(5.0, -50, 80, c=(0, GAS), n=32))
    foot = side([(580, 345), (580, 337.5), (590, 336), (640, 334.5), (643, 337), (643, 345)], 6.6)
    cut(foot, side([(575, 330), (575, 336.4), (632, 335.6), (632, 330)], 4.6))
    return finish(merge('rear_block', soften(band, 0.6, 2, 30), soften(foot, 0.5)), 'rear_block', smooth=40)


def rear_sight():
    leaf = side([(582, 334.4), (586, 332.4), (640, 332.8), (640, 335), (586, 335.2)], 5.2)
    notch = side([(577.6, 328), (580, 327.6), (584, 332.8), (584, 335.2), (580, 334.6)], 5.8)
    cut(notch, prism([(-0.9, Z(331)), (0.9, Z(331)), (0.9, Z(320)), (-0.9, Z(320))], Y(570), Y(590), 'y'))
    for i in range(9):   # lines of the scale
        cut(leaf, box((-5, -2.0), (Y(597 + i * 4.2), Y(597 + i * 4.2) + 0.5), (Z(333.2), Z(320))))
    slider = cut(soften(side(window((588, 595), (329.8, 336.4), 1.2), 8.0), 0.4), box((-30, 30), (Y(589.4), Y(590.2)), (Z(330.6), Z(320))), box((-30, 30), (Y(592.4), Y(593.2)), (Z(330.6), Z(320))))
    hinge = cyl(1.9, -6.2, 6.2, 'x', at((638, 334.4))[0], 20)
    return finish(merge('rear_sight', soften(leaf, 0.2), soften(notch, 0.25), slider, hinge), 'rear_sight', (0, *at((638, 334.4))[0]), 40)


def selector():
    """The long lever on the right side: up is safe, down it fires."""
    c = (371, 391)
    shape = outline([(364, 386), (374, 384), (396, 387), (410, 379), (428, 377), (450, 381.5), (457, 383), (457, 387.5), (446, 387), (428, 382.5), (412, 384), (398, 393), (376, 397.5), (366, 396.5), (362, 391)], 1.4)
    plate = prism(list(shape.exterior.coords)[:-1], WIDE + 0.45, WIDE + 1.9)
    tab = side(window((450, 458), (380.5, 390), 1.2), WIDE + 0.45, WIDE + 5.6)
    knob = on(lathe([(0, 0), (6.0, 0), (6.0, 1.6), (5.2, 2.3), (2.6, 2.3), (2.4, 1.7), (0, 1.7)], 40), 1, WIDE + 0.8, *at(c)[0])
    axle = cyl(3, -9, WIDE + 1, 'x', at(c)[0], 24)
    return finish(merge('selector', soften(join(plate, tab), 0.35, 2, 30), knob, axle), 'selector', (WIDE, *at(c)[0]), 40)


# --- Barrel, gas and front sight

LAST = 622.0                        # the muzzle


def barrel():
    chamber = [(4.0, 60), (4.4, 58), (5.0, 48), (5.75, 45), (5.95, 1), (6.4, 0)]
    body = lathe([(10.2, 0), (10.2, 34), (9.6, 36), (9.6, Y(690)), (8.6, Y(700)), (8.2, Y(870)), (7.7, Y(880)), (7.7, Y(960)), (6.9, Y(966)), (6.5, Y(1172)), (6.5, LAST - 60), (3.6, LAST - 60), (3.6, 60), *chamber, (10.2, 0)][:-1], 64)
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) == 64], context='FACES_ONLY')
    bmesh.ops.bridge_loops(bm, edges=[e for e in bm.edges if len(e.link_faces) == 1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(body.data)
    bm.free()
    return finish(body, 'barrel', smooth=32)


def flash_hider():
    body = lathe([(0, Y(1171)), (8.0, Y(1171)), (8.6, Y(1172.5)), (8.6, Y(1179)), (7.6, Y(1183)), (7.3, Y(1186)), (7.3, Y(1236)), (7.7, Y(1239)), (7.7, LAST - 6), (7.0, LAST - 2.4), (5.6, LAST), (0, LAST)], 60)
    cut(body, cyl(6.55, Y(1160), LAST - 60, n=48), cyl(4.6, LAST - 70, LAST + 5, n=40))
    for i in range(5):   # long slots, none of them is below, so that no dust rises
        slot = prism(smooth([(-1.5, Y(1190)), (1.5, Y(1190)), (1.5, Y(1233)), (-1.5, Y(1233))], 1.4), 3, 12, 'z')
        cut(body, turned(slot, -120 + i * 60, 'Y'))
    return finish(soften(body, 0.25), 'flash_hider', smooth=40)


def front_base():
    f = field(12, (1124, 318), (1172, 392), 0.3)
    collar = np.maximum(np.hypot(f.x, f.z) - 9.2, np.abs(f.y - Y(1149.5)) - 18.5 * K)
    tower = f.slab(outline([(1131, 366), (1136, 344), (1140, 333), (1161, 333), (1160, 366)], 0.8), 4.6 + 2.6 * ease(Z(342), Z(362), f.z), 0.9)
    lug = f.slab(outline([(1130, 370), (1142, 370), (1142, 385.5), (1130, 385.5)], 0.8), 3.4, 0.7)
    d = blend(blend(collar, tower, 2.2), lug, 1.4)
    d = without(d, np.hypot(f.y - Y(1147.5), f.z - Z(352)) - 5.6, 0.7)        # a hole through it
    d = without(d, np.maximum(np.abs(f.y - Y(1136)) - 1.0, np.abs(f.z - Z(381)) - 2.6), 0.2)
    return moulded(f, np.maximum(d, 6.4 - np.hypot(f.x, f.z)), 6000, 'front_base')


def front_sight():
    """A post in a tube, a part of its own."""
    f = field(11, (1130, 312), (1168, 346), 0.25)
    c, away = Z(329), np.hypot(f.x, f.z - Z(329))
    hood = np.maximum(np.maximum(away - 7.6, 6.0 - away), np.abs(f.y - Y(1149)) - 12.4 * K)
    foot = f.slab(outline([(1141, 335), (1159, 335), (1159, 341), (1141, 341)], 0.5), 4.0, 0.6)
    post = np.maximum(np.hypot(f.x, f.y - Y(1149)) - 0.95, np.abs(f.z - (c - 4)) - 4)
    base = np.maximum(np.hypot(f.x, f.y - Y(1149)) - 2.4, np.abs(f.z - Z(335.6)) - 1.5)
    return moulded(f, blend(np.minimum(blend(hood, foot, 1.2), base), post, 0.4), 5500, 'front_sight')


def gas_block():
    f = field(13, (892, 332), (972, 390), 0.32)
    collar = np.maximum(np.hypot(f.x, f.z) - 9.4, np.abs(f.y - Y(947)) - 17.5 * K)
    top = np.maximum(np.hypot(f.x, f.z - GAS) - 6.8, np.maximum(Y(896) - f.y, f.y - Y(939)))
    web = f.slab(outline([(929, 366), (929, 345), (940, 341.5), (944, 344), (946, 352), (952, 359), (963, 362), (963, 372), (929, 372)], 1.0), 6.6, 2.4)
    d = blend(blend(collar, web, 3.0), top, 2.0)
    rings = sum(0.55 * ease(1.1, 0.5, np.abs(f.y - Y(x))) for x in (902, 913, 922))
    d = without(np.where(f.y < Y(928), d - rings * (f.z > Z(358)), d), np.maximum(np.hypot(f.x, f.z - GAS) - 4.6, f.y - Y(922)), 0.3)
    return moulded(f, np.maximum(d, 7.0 - np.hypot(f.x, f.z)), 6500, 'gas_block')


def gas_tube():
    body = lathe([(5.2, Y(590)), (5.2, Y(870)), (6.2, Y(872)), (6.2, Y(882)), (5.4, Y(884)), (5.4, Y(898)), (4.0, Y(898)), (4.0, Y(590))], 40, (0, GAS))
    lever = soften(side([(884, 344), (897, 341), (897, 338.5), (884, 341)], 3.4), 0.4)
    return finish(merge('gas_tube', soften(body, 0.2, 2, 35), lever), 'gas_tube', smooth=40)


def front_cap():
    """The cap that holds the wood in front, with its lock."""
    cap = prism(smooth([(-16.4, Z(385.5)), (16.4, Z(385.5)), (16.4, Z(350)), (12, Z(337.5)), (-12, Z(337.5)), (-16.4, Z(350))], 3.0), Y(858), Y(870), 'y')
    neck = prism(smooth([(-11, Z(380)), (11, Z(380)), (11, Z(343)), (-11, Z(343))], 3.0), Y(869), Y(878), 'y')
    join(cap, neck)
    cut(cap, cyl(8.3, 100, 400, n=48), cyl(5.5, 100, 400, c=(0, GAS), n=32))
    lock = soften(side([(866, 376), (878, 376), (877, 382), (868, 383.5)], 8), 0.6)
    return finish(merge('front_cap', soften(cap, 0.7, 3, 32), lock), 'front_cap', smooth=40)


# --- Moving parts

def bolt_carrier():
    r, top = 12.2, Z(350.5)
    section = [(-r, Z(371.4)), (r + 1.4, Z(371.4)), (r + 1.4, 4.5), (r + 0.9, 7.5)] + [(r * math.cos(t) ** 0.8, 7.5 + (top - 7.5) * math.sin(t)) for t in np.linspace(0.12, math.pi / 2, 10)]
    section += [(-x, z) for x, z in section[:3:-1]]
    body = prism(section, Y(461), Y(579), 'y')
    cut(body, side([(530, 340), (590, 340), (590, 361), (574, 361), (552, 350), (530, 348)], 30))                  # it falls towards the front
    cut(body, cyl(7.5, Y(485), 60, n=40), side(window((484, 592), (366, 384)), 7.5))                              # the bolt sits in it
    cut(body, cyl(5.4, Y(440), Y(520), c=(0, Z(356)), n=32), side(window((455, 482), (364, 380), 1), 6.0))         # the spring behind
    # The handle, one piece with it
    h = at((571.5, 367.4))[0]
    join(body, soften(side(window((562, 580.5), (362.5, 371.4), 1.6), 11, 16.4), 0.5))
    handle = tube([(13, h[0], h[1]), (19, h[0], h[1]), (24, h[0] - 0.8, h[1] + 0.4), (29, h[0] - 2.6, h[1] + 1.2), (33, h[0] - 4.6, h[1] + 2.0)], 3.7, 20)
    tip = lathe([(0, -2.4), (2.1, -2.0), (3.4, -0.8), (3.8, 0.6), (3.8, 3), (0, 3)], 20)
    tip.data.transform(Matrix.Translation((33.4, h[0] - 4.8, h[1] + 2.1)) @ Matrix.Rotation(math.radians(64), 4, 'Z'))
    return finish(merge('bolt_carrier', soften(body, 0.4, 2, 30), handle, tip), 'bolt_carrier', smooth=40)


def bolt():
    body = lathe([(0, 0.2), (5.8, 0.2), (6.6, -0.6), (7.2, -1), (7.2, -15), (6.0, -16), (6.0, -58), (4.6, -60), (0, -60)], 40)
    join(body, box((-9.4, -5), (-13, -3), (-3.2, 3.0)), box((5, 9.4), (-13, -3), (-3.0, 3.2)), box((-3, 3), (-13, -3), (5, 9.2)))
    cut(body, box((5.2, 9), (-14, 2), (4.0, 6.6)))
    claw = box((4.8, 6.6), (-13, 0.9), (4.0, 6.0))
    return finish(merge('bolt', soften(body, 0.3), soften(claw, 0.2)), 'bolt', smooth=40)


COIL = Y(466) - Y(296)


def recoil():
    z = Z(356)
    rod = lathe([(0, Y(290)), (1.5, Y(290)), (1.5, Y(410)), (0, Y(410))], 20, (0, z))
    base = side([(289, 349), (297, 349), (297, 384), (292, 384), (292, 364), (289, 364)], 7)
    return (finish(merge('recoil_guide', rod, soften(base, 0.4)), 'recoil_guide', smooth=40),
            finish(coil(3.8, 0.6, Y(296), Y(466), 30, c=(0, z), sides=8, steps=20), 'recoil_spring', (0, Y(296), z), 180))


def trigger():
    front = curve([(383, 404), (374, 411), (369.6, 419), (368.6, 427), (371, 435)], 5)
    back = curve([(367.6, 436.6), (363.6, 429), (363.6, 420), (367.4, 411), (373, 404)], 5)
    return finish(soften(side(front + back + [(376, 396), (394, 396)], 3.4), 1.0, 4, 40), 'trigger', (0, *at((390, 400))[0]), 50)


def hammer():
    body = side([(412, 400), (426, 400), (426, 390), (446, 372), (450, 362), (442, 359), (436, 364), (420, 380), (412, 390)], 4.6)
    join(body, cyl(4.6, -8, 8, 'x', at((419, 398))[0], 32))
    spring = [coil(5.6, 0.7, *sorted((s * 5.0, s * 9.4)), 3, 'z', sides=6) for s in (-1, 1)]
    for o in spring:
        o.data.transform(Matrix.Translation((0, *at((419, 398))[0])) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    return finish(merge('hammer', soften(body, 0.4), *spring), 'hammer', (0, *at((419, 398))[0]), 45)


def trigger_guard():
    path = curve([(354, 409), (349.5, 415), (348.6, 423), (352, 433), (361, 440), (376, 443), (391, 441.4), (401, 434), (405.5, 422), (409, 409)], 8)
    strap = side(list(LineString(path).buffer(1.35, 6, cap_style=2).exterior.coords)[:-1], 6.2)
    plate = side(window((348, 466), (405.6, 409.6)), 9.6)
    house = side([(450, 406), (469.5, 406), (469.5, 419), (463, 428), (450, 428)], 8.6)
    cut(house, side(window((455, 475), (404, 440)), 6.2), side(window((352, 448), (380, 430)), 5))
    pin = cyl(2.0, -9.2, 9.2, 'x', at((461, 420))[0], 20)
    cut(plate, side(window((362, 400), (390, 420)), 4.6))
    return finish(merge('trigger_guard', soften(strap, 0.45), soften(plate, 0.4), soften(house, 0.6), pin), 'trigger_guard', smooth=40)


def mag_catch():
    lever = side(curve([(463.6, 409), (464.6, 418), (463, 427), (459.6, 435), (455.4, 441)], 5) + curve([(453.6, 440), (456.6, 433), (458, 426), (457.6, 418), (458.6, 409)], 5), 5.4)
    return finish(soften(lever, 0.6, 3, 40), 'mag_catch', (0, *at((461, 420))[0]), 45)


# --- Wood. Soft shapes, so they are distance fields

def handguard():
    f = field(22, (592, 330), (864, 402), 0.45)
    shape = outline([(596, 341), (616, 339), (642, 336.4), (700, 336.8), (859, 337.6), (859, 384.6), (712, 384), (690, 386), (668, 390), (640, 395.6), (618, 398), (596, 398)], 1.2)
    wide = 16.4 + 2.0 * ease(Y(720), Y(625), f.y)
    d = sanded(f.slab(shape, wide, 9.0), 1.8)
    d = without(d, f.slab(outline([(560, 343.6), (900, 343.6), (900, 379), (700, 379), (560, 386)], 3.0), 10.8, 5.0), 0.3)
    o = moulded(f, d, 9000, 'handguard', smooth=60)
    for x, y in ((721, 353), (775, 353), (829, 353), (694, 367), (748, 367), (801, 367)):
        slot = smooth(at(*window((x, x + 25), (y, y + 7))), 3.0)
        cut(o, *[prism(slot, *sorted((s * 9, s * 30))) for s in (-1, 1)])
    return finish(o, 'handguard', smooth=50)


def stock():
    """The skeleton: a grip with a hole for the thumb, two bars and the end with a small window."""
    f = field(24, (36, 366), (352, 494), 0.55)
    outside = [(42, 373.4), (120, 373), (200, 373), (283, 372), (287, 386), (300, 391.6), (343.6, 394.6), (344.4, 432), (327, 433), (322, 440), (318.6, 462), (315, 484), (308, 488), (290, 486.6), (262, 480), (255, 469), (245, 463), (235, 461.4), (60, 485.4), (50, 485.4)]
    thumb = [*curve([(186, 393), (222, 392.6), (252, 392.8), (270, 397), (281, 406.5), (282.4, 418), (276, 435), (268, 446.6), (256, 450.4), (200, 454), (178, 456)], 4), (172, 446), (169.6, 430), (169.4, 404), (174, 398)]
    small = curve([(60, 398.6), (70, 395.2), (88, 394.6), (106, 395), (115.4, 399), (118.4, 410), (117, 423), (109, 434.6), (96, 438.8), (80, 439.4), (66, 438), (57.6, 430), (54.6, 414), (60, 398.6)], 5)[:-1]
    shape = outline(outside, 1.4, (thumb, small))
    y, z = f.y, f.z
    # Thin bars, a grip that fills the hand and a wide end
    wide = 11.6 + 5.4 * ease(Y(150), Y(60), y) + 2.6 * ease(Y(235), Y(290), y) + 1.0 * ease(Y(320), Y(344), y)
    d = f.slab(shape, wide, 6.0 + 2.5 * ease(Y(235), Y(290), y))
    d = sanded(d, 2.0)
    d = without(d, np.maximum(f.flat(outline([(121, 398), (180, 398), (184, 452), (121, 457)], 3.0)), 8.4 - f.x), 1.6)   # hollow between the windows
    d = np.maximum(d, Y(40.6) - y + 0.075 * (Z(373) - z))
    d = without(d, np.maximum(np.maximum(f.x - 12.95, Y(292) - y), Z(391) - z), 0.2)
    return moulded(f, d, 20000, 'stock', smooth=60)


def butt_pad():
    f = field(22, (24, 366), (52, 492), 0.5)
    shape = outline([(32.6, 384), (34, 376.6), (40, 373), (44, 373), (52, 485.4), (47, 485.6), (41, 480), (36, 440)], 1.2)
    d = f.slab(shape, 17.4, 4.6)
    d = np.maximum(d, f.y - Y(41.4) - 0.075 * (Z(373) - f.z))
    grooves = 0.7 * ease(0.2, 0.7, np.sin((f.z - Z(430)) * 2 * math.pi / 7.0)) * ease(Y(38) + 0.075 * (Z(373) - f.z), Y(35.5) + 0.075 * (Z(373) - f.z), f.y)
    return moulded(f, d + grooves, 6000, 'butt_pad', smooth=50)


def cheek_rest():
    f = field(20, (94, 344), (242, 392), 0.5)
    shape = outline([(100.6, 378), (102, 366), (110, 355), (121, 350.4), (216, 350.4), (227, 354.6), (233.6, 364), (232, 371), (222, 379)], 2.0)
    d = sanded(f.slab(shape, 14.6 - 2.5 * ease(Z(364), Z(350), f.z), 8.0), 2.0)
    v = moulded(f, np.maximum(d, Z(378) - f.z), 7000, 'cheek_rest', smooth=60)
    lock = soften(prism(smooth(at((157, 385), (178, 385), (179, 397), (159, 397)), 1.6), -13.4, 13.4), 0.6)
    band = soften(side(window((163, 173), (376, 398)), 12.6), 0.4)
    return finish(merge('cheek_rest', v, lock, band), 'cheek_rest', smooth=50)


# --- Magazine

def stack(count=ROUNDS):
    """Places of the rounds in a full magazine, the first on top."""
    out, z = [], -14.2
    for i in range(count):
        out.append((0.0 if i == 0 else (5.2 if i % 2 else -5.2), BASE, z))
        z -= 11.4 if i == 0 else 7.7
    return out


FLOOR = Z(490)
BACK, FRONT = Y(468), Y(547)


def magazine():
    top = Z(379.5)
    body = prism(smooth([(-13.0, BACK), (13.0, BACK), (13.0, FRONT), (-13.0, FRONT)], 1.8), FLOOR + 1.6, top, 'z')
    cut(body, box((-11.9, 11.9), (BACK + 1.1, FRONT - 1.1), (FLOOR - 1, -24)), box((-6.5, 6.5), (BACK + 1.1, FRONT + 3), (-25, 10)))
    cut(body, prism(at((520, 370), (560, 370), (560, 390), (540, 390), (520, 384)), -30, 30))                      # open in front for the bullets
    ribs = []
    for s in (-1, 1):   # stamped ribs from top to bottom
        for x in (481, 492.5, 505, 518, 532):
            ribs.append(soften(side(window((x - 2.2, x + 2.2), (417, 482), 1.6), *sorted((s * 12.4, s * 13.9))), 0.55, 3))
        ribs.append(soften(side(window((470, 545), (408.6, 412), 1.0), *sorted((s * 12.4, s * 13.7))), 0.4))
    lug = side([(464.6, 402), (470, 402), (470, 412), (466, 412)], 5)
    body = finish(merge('mag_body', soften(body, 0.4, 2, 30), *ribs, soften(lug, 0.3)), 'mag_body', smooth=40)
    floor = side([(466.6, 487), (548.4, 484), (548.4, 487.4), (466.6, 491.4)], 14.2)
    floor = finish(soften(floor, 0.7, 2, 30), 'mag_floor', smooth=40)
    t = stack()[0][2] - 6.4
    follower = box((-10.8, 10.8), (BACK + 2.4, FRONT - 2.4), (t - 5, t - 2.6))
    join(follower, prism(smooth([(-4.6, t - 4), (4.6, t - 4), (3.6, t), (-3.6, t)], 0.6), BACK + 4, FRONT - 12, 'y'), box((-9, 9), (BACK + 2.4, BACK + 6), (t - 10, t - 3)))
    follower = finish(soften(follower, 0.5, 2, 30), 'mag_follower', (0, (BACK + FRONT) / 2, t), 40)
    path, turns, a, b = [], 8, t - 5.6, FLOOR + 5.6
    for i in range(turns * 26 + 1):
        k = i / (turns * 26)
        g = 2 * math.pi * turns * k
        h = min(max((k * turns - 0.8) / (turns - 1.6), 0), 1)
        q = max(abs(math.cos(g)), abs(math.sin(g))) ** 0.7
        path.append((8.6 * math.cos(g) / q, (BACK + FRONT) / 2 + 28 * math.sin(g) / q, a + (b - a) * h))
    return body, floor, follower, finish(tube(path, 0.65, 7), 'mag_spring', (0, (BACK + FRONT) / 2, b), 180)


# --- The scope. Its axis lies EYE over the bore, a rail on the left side of the receiver carries it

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


LENS = Y(274)                       # the rear lens


def scope():
    c = (0, EYE)
    body = lathe([(0, Y(270)), (15.5, Y(270)), (15.5, Y(276)), (17, Y(277)), (17, Y(344)), (15, Y(351)), (12, Y(358)), (9.6, Y(368)), (9.6, Y(406)), (17.4, Y(407)), (18.2, Y(409)), (18.2, Y(474)), (17, Y(484)), (14.6, Y(497)), (13.4, Y(501)), (13.4, Y(513)), (12.6, Y(514)), (12.6, Y(521)), (12.0, Y(522)), (12.0, Y(546)), (13.0, Y(547)), (13.0, Y(606)), (12.4, Y(607)), (0, Y(607))], 72, c)
    house = soften(prism(smooth([(-18.6, EYE - 17), (18.6, EYE - 17), (18.6, EYE + 17), (-18.6, EYE + 17)], 5), Y(436), Y(474), 'y'), 1.0, 3)
    join(body, house)
    cut(body, lathe([(0, Y(262)), (13.2, Y(262)), (12.6, LENS), (11.6, LENS + 2), (0, LENS + 2)], 56, c), lathe([(0, Y(600)), (10.6, Y(600)), (11.4, Y(612)), (0, Y(612))], 56, c))
    finish(soften(body, 0.4, 2, 34), 'scope_body', smooth=40)
    # Around the ocular: ribs of rubber, a ring behind them
    grip = ribbed([(16.6, Y(277.4)), (18.4, Y(277.4)), (19.0, Y(279)), (19.0, Y(280)), (19.0, Y(280.1)), (19.0, Y(311.9)), (19.0, Y(312)), (18.4, Y(314)), (16.6, Y(314))], Y(280.05), Y(311.95), 16, 1.1, 128)
    ring = lathe([(16.6, Y(317)), (20.0, Y(317)), (20.6, Y(319)), (20.6, Y(330)), (20.0, Y(331)), (20.0, Y(333)), (20.6, Y(334)), (20.4, Y(341)), (19, Y(345)), (16.6, Y(345))], 64, c)
    finish(merge('scope_zoom', grip, soften(ring, 0.3)), 'scope_zoom', (0, Y(296), EYE), 35)
    # The eyecup: folds of soft rubber, one side of it reaches further back
    n, verts, rings = 72, [], [(14.2, 276, 0), (15.8, 274.6, 0), (14.6, 272.4, 0), (15.8, 270, 0.1), (14.8, 267.6, 0.2), (17.0, 265, 0.4), (21.8, 260.6, 0.7), (24.2, 254, 1), (24.0, 251.6, 1), (22.6, 251.6, 1), (19.6, 258.6, 0.7), (13.6, 265.6, 0.3), (13.2, 274, 0)]
    for r, x, lean in rings:
        for i in range(n):
            t = 2 * math.pi * i / n
            verts.append((r * math.cos(t), Y(x) - lean * 3.4 * math.sin(t) + lean * 1.5, EYE + r * math.sin(t)))
    m = len(rings)
    finish(add('cup', verts, [(j * n + i, j * n + (i + 1) % n, (j + 1) % m * n + (i + 1) % n, (j + 1) % m * n + i) for j in range(m) for i in range(n)]), 'scope_cup', (0, Y(270), EYE), 60)
    def turret(r, high, name, move, start):
        base = lathe([(0, start - 3), (r + 2.2, start - 3), (r + 2.2, start + 1.6), (r + 1.2, start + 2.4), (0, start + 2.4)], 48)
        verts, q = [], 30 * 4
        for k, y in ((r, start + 2.8), (r, start + 4), (r - 0.001, start + 4.05), (r, high - 1.6), (r - 0.001, high - 1.55), (r - 0.9, high)):
            for i in range(q):
                t = 2 * math.pi * i / q
                w = k - (0.6 if start + 4.02 <= y <= high - 1.59 and i % 4 > 1 else 0)
                verts.append((w * math.cos(t), y, w * math.sin(t)))
        cap = add('cap', verts, [*[(j * q + i, j * q + (i + 1) % q, (j + 1) * q + (i + 1) % q, (j + 1) * q + i) for j in range(5) for i in range(q)], range(q), range(5 * q, 6 * q)])
        cut(cap, *[box((-0.7, 0.7), (high - 0.7, high + 3), (-r, -r * 0.35)), cyl(1.6, high - 0.8, high + 3, 'y', (0, r * 0.45), 16), cyl(1.6, high - 0.8, high + 3, 'y', (0, -r * 0.0), 16)])
        o = merge(name, base, cap)
        o.data.transform(Matrix.Translation((0, Y(457), EYE)) @ move)
        return finish(o, name, (0, Y(457), EYE), 35)
    turret(10.4, 33, 'scope_elevation', Matrix.Rotation(math.pi / 2, 4, 'X'), 17.6)
    turret(10.2, 27.4, 'scope_windage', Matrix.Rotation(-math.pi / 2, 4, 'Z'), 18.8)
    # The battery of the light in the cross, below on the left
    lamp = lathe([(0, Y(472)), (6.0, Y(472)), (6.0, Y(492)), (6.6, Y(493)), (6.6, Y(504)), (5.8, Y(505.4)), (0, Y(505.4))], 36, (-14.5, EYE - 14))
    finish(soften(lamp, 0.3), 'scope_lamp', smooth=40)
    domes = [lathe([(0, y - s * 1.2), (r * 0.5, y - s * 0.9), (r, y), (0, y)], 48, c) for y, r, s in ((LENS + 1.0, 12.4, 1), (Y(600.6), 11.0, -1))]
    return finish(merge('scope_glass', *domes), 'scope_glass', smooth=180)


def scope_mount():
    """A bridge under the scope, an arm down its left side and the clamp on the rail."""
    pads = [side([(a, 334), (a, 322), (b, 322), (b, 334)], 11.5) for a, b in ((404, 444), (490, 516))]
    for o in pads:
        cut(o, cyl(18.0 if o is pads[0] else 13.6, Y(395), Y(525), c=(0, EYE), n=64))
    bridge = side([(404, 330), (516, 330), (516, 341), (404, 341)], -21.6, 9)
    cut(bridge, prism([(-13, Y(452)), (30, Y(452)), (30, Y(484)), (-13, Y(484))], -100, 100, 'z'))
    arm = side([(406, 330), (514, 330), (514, 384), (406, 384)], -23.4, -19.9)
    for x in (440, 480):
        cut(arm, side(window((x - 14, x + 14), (346, 370), 3), -40, -10))
    clamp = side([(406, 377), (514, 377), (514, 392), (508, 397), (412, 397), (406, 392)], -23.4, -17.4)
    cut(clamp, side([(380, 378.6), (540, 378.6), (540, 390.6), (380, 390.6)], -19.9, -10), side([(380, 384), (540, 384), (540, 392.6), (380, 392.6)], -17.3, -10))
    join(arm, clamp)
    lever = soften(side([(436, 385), (482, 389), (482, 395), (436, 395)], -28, -24.4), 0.8)
    knob = on(lathe([(0, 0), (5.4, 0), (5.4, 3.2), (4.6, 4), (0, 4)], 32), -1, 23.4, *at((441, 390))[0])
    screws = [on(cut(lathe([(0, 0), (2.6, 0), (2.6, 0.9), (2.1, 1.3), (0, 1.3)], 24), box((-3, 3), (0.8, 2), (-0.4, 0.4))), -1, 23.3, *at((x, 338))[0]) for x in (414, 506)]
    return finish(merge('scope_mount', *[soften(o, 0.6) for o in (*pads, bridge, arm)], lever, knob, *screws), 'scope_mount', smooth=40)


# --- The round with a rim, 7.62 x 54. Origin at the base of the case, the bullet points to the muzzle

def cartridge():
    mouth, length = 48.6, 69.4
    outside = [(0.0, 0.35), (2.9, 0.35), (2.9, 0.0), (6.1, 0.0), (6.45, 0.4), (6.45, 1.0), (6.1, 1.4), (5.55, 1.5), (5.5, 2.6), (5.25, 34.6), (5.05, 35.6), (3.95, 39.6), (3.85, 40.4), (3.82, mouth)]
    full = lathe(outside + [(3.5, mouth), (3.4, 40), (0, 39)], 48)
    nose = [(3.52, 41), (3.52, 53), (3.35, 55.6), (2.95, 59), (2.35, 62.6), (1.6, 66), (0.95, 68.4), (0.45, length), (0, length)]
    bullet = lathe([(0, 41)] + nose, 40)
    primer = lathe([(0, 0.12), (2.2, 0.12), (2.55, 0.38), (2.55, 1.4), (0, 1.4)], 36)
    fired = lathe([(0, 0.9), (0.6, 0.75), (1.0, 0.35), (1.3, 0.18), (2.2, 0.12), (2.55, 0.38), (2.9, 0.4), *outside[2:], (3.55, mouth), (3.55, 40.6), (4.8, 34.6), (5.0, 7), (1, 5), (0, 5)], 48)
    return [finish(o, n, smooth=32) for o, n in ((full, 'case'), (primer, 'primer'), (bullet, 'bullet'), (fired, 'case_fired'))]


def markings():
    """Made up writing."""
    out = []
    put = lambda string, size, s, x, y, z: out.append(on_side(text(string, size), s, s * x, y, z))
    put('SVD', 4.4, 1, WIDE + 0.93, Y(488), Z(387))
    put('MIQ 0417', 3.0, 1, WIDE + 0.93, Y(516), Z(387))
    put('MIQ 0417', 3.0, -1, WIDE + 0.03, Y(360), Z(385))
    return finish(merge('markings_receiver', *out), 'markings_receiver', smooth=0)
