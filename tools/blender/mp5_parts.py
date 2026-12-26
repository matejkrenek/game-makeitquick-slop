"""Every part of the MP5 with a fixed stock and the wide handguard, a game model by its looks. The inside is made up and simplified so that it reads well when cut open, it is not a drawing of the real one.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the back of the chamber.
Outlines are written as points of the side view they were measured on: "MP5.jpg" on Wikimedia Commons by Dybdal and Mattes, CC BY-SA 3.0, seen 1024 pixels wide. `at` turns them into millimetres by the overall length. The picture itself is not used, its sliding stock is replaced by a fixed one."""
import math

import fast_simplification
import numpy as np
import shapely
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter
from shapely.geometry import LineString, Polygon

from sdf import Field, blend, ease, rounded, without
from shapes import *

K = 0.703                           # millimetres in one point of the picture
BREECH, BORE = 665, 293             # the origin in the picture
SIGHT = 57.0                        # height of the line of sight
TUBE = 28.0                         # height of the cocking tube
WIDE = 16.5                         # half of the width of the receiver
MUZZLE = 225.0
HANDLE = 92.0                       # the cocking handle at rest
TRAVEL, NOTCH = 78.0, 74.0         # how far back it goes, and where a hand can hang it up

Y = lambda x: (x - BREECH) * K
Z = lambda y: (BORE - y) * K


def at(*points):
    return [(Y(x), Z(y)) for x, y in points]


def side(points, a, b=None, name='part'):
    """An outline of the side view from x = a to b, or the same width on both sides."""
    return prism(at(*points), -a if b is None else a, a if b is None else b, 'x', name)


def both(points, a, b):
    """The same thing on the left and on the right side."""
    return [side(points, *sorted((s * a, s * b))) for s in (-1, 1)]


def curve(points, steps=8):
    p = np.array(points, float)
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    return [tuple(v) for v in CubicSpline(t, p)(np.linspace(0, t[-1], len(p) * steps))]


def window(x, y, r=0.0):
    if not r:
        return [(x[0], y[0]), (x[1], y[0]), (x[1], y[1]), (x[0], y[1])]
    return list(shapely.box(x[0] + r, y[0] + r, x[1] - r, y[1] - r).buffer(r, 6).exterior.coords)[:-1]


def field(x, a, b, step):
    (y0, z0), (y1, z1) = at(a, b)
    return Field(x, (min(y0, y1), max(y0, y1)), (min(z0, z1), max(z0, z1)), step)


def moulded(f, d, faces, name, pivot=(0, 0, 0), smooth=38):
    v, t = f.mesh(d)
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=faces)
    return finish(add(name, v, t), name, pivot, smooth)


def sanded(d, points):
    return gaussian_filter(np.ascontiguousarray(d), points)


def heads(c, r, up, x):
    """Heads of a pin on both sides."""
    out = []
    for s in (-1, 1):
        o = lathe([(0, 0), (r, 0), (r, up * 0.5), (r * 0.86, up), (r * 0.45, up), (r * 0.38, up * 0.5), (0, up * 0.5)], 36)
        o.data.transform(Matrix.Translation((s * (x - 0.03), *c)) @ Matrix.Rotation(-s * math.pi / 2, 4, 'Z'))
        out.append(o)
    return out


# --- Magazine. Everything in it follows two arcs, `place` turns (depth 0 front to 1 back, way down in mm) into the side view

FRONT = at((663.5, 309), (668, 372), (679, 410), (693, 450), (710, 495), (734, 552))
BACK = at((613, 309), (621, 372), (633, 420), (645, 455), (660, 497), (680, 538), (697, 570))


def arc(points):
    p = np.array(points)
    a = np.c_[2 * p, np.ones(len(p))]
    cy, cz, k = np.linalg.lstsq(a, (p ** 2).sum(1), rcond=None)[0]
    return np.array([cy, cz]), math.sqrt(k + cy ** 2 + cz ** 2)


(CF, RF), (CB, RB) = arc(FRONT), arc(BACK)
TOP = -5.0                          # the top of the lips


def place(u, s):
    """The arcs have their middle far in front of the weapon."""
    angle = START + s / RB
    d = np.array([-math.cos(angle), -math.sin(angle)])
    back = CB + RB * d
    o = CB - CF
    front = CB + d * (-(o @ d) + math.sqrt((o @ d) ** 2 - o @ o + RF ** 2))
    return front + (back - front) * u, angle


START = math.asin((CB[1] - TOP) / RB)
LONG = float((math.atan2(CB[1] - BACK[-1][1], CB[0] - BACK[-1][0]) - START) * RB)


# --- Receiver and what is on it

def outline_of(k, low):
    """Half of the cross section from the bottom up, k mm further in: a box for the bolt and a round tube on it."""
    r = 9.6 - k
    top = [(r * math.cos(t), 29.1 + r * math.sin(t)) for t in np.linspace(0, math.pi / 2, 9)]
    half = [(WIDE - 2.4 - k, low), (WIDE - 0.7 - k, low + 0.8), (WIDE - k, low + 2.6), (WIDE - k, 19.5), (WIDE - 0.8 - k, 22.6), (WIDE - 3 - k, 24.9), (r + 1.0, 26.2), (r, 27.6), *top[:-1]]
    return half + [(0, 29.1 + r)] + [(-x, z) for x, z in reversed(half)]


def receiver():
    a, b = Y(404), Y(713)
    body = prism(outline_of(0, -11.3), a, b, 'y')
    cut(body, prism(outline_of(1.4, -14.0), a - 5, -1.0, 'y'))
    cut(body, cyl(9.4, -5, b + 5, n=64), cyl(8.3, -5, b + 5, c=(0, TUBE), n=64))
    for s in (-1, 1):
        lo = lambda p, q: sorted((s * p, s * q))
        groove = [(WIDE - 1.1, -0.6), (WIDE + 3, -2.4), (WIDE + 3, 10.4), (WIDE - 1.1, 8.8)]
        cut(body, prism([(s * x, z) for x, z in groove][::s], Y(408), Y(634), 'y'))                      # the long press that guides the bolt
        cut(body, side(window((642, 683), (245, 254), 2), *lo(8.9, 12)))                                # where a claw holds on
    # The well of the magazine leans with it
    well = [(608, 300), (669, 300), (670.5, 352), (668, 357), (618, 376), (614.5, 373)]
    house = soften(side(well, 13.6), 1.6, 3, 40)
    lip = soften(side([(616, 370.5), (671, 350.5), (672.5, 355), (617.5, 376.8)], 14.6), 0.5, 2, 30)
    join(body, house, lip)
    for o in both([(618, 318), (658, 318), (658, 340), (632, 351), (622, 349)], 12.5, 14.3):
        join(body, soften(o, 0.6, 2, 30))
    hole = prism([tuple(place(u, s)[0]) for u, s in ((-0.012, -2), (-0.012, 20), (-0.012, 60), (1.012, 60), (1.012, 20), (1.012, -2))], -11.9, 11.9)
    cut(body, hole)
    cut(body, side(window((581, 634), (250, 275.5), 6), 3, 30))                                         # cases fly out here
    lugs = []
    for x0, x1 in ((547, 573), (640, 652), (690, 704)):                                                   # little steps on the top for a mount
        lugs.append(soften(box((-4.6, 4.6), (Y(x0), Y(x1)), (36.4, 39.9)), 0.6, 2, 30))
    buffer = [soften(o, 0.4) for o in both(window((536, 570), (264, 267.4), 1.4), WIDE - 0.4, WIDE + 0.7)]  # two welds behind the port
    return finish(merge('receiver', soften(body, 0.4, 2, 34), *lugs, *buffer), 'receiver', smooth=42)


def pins():
    out = [*heads(*at((602, 343)), 3.6, 1.1, 15.4), *heads(*at((602, 365)), 2.9, 0.9, 15.4), *heads(*at((383, 323)), 3.9, 1.1, 15.6), *heads(*at((659, 286)), 3.0, 0.5, WIDE), *heads(*at((902, 273)), 3.2, 0.9, 17.2)]
    return finish(merge('pins', *out), 'pins', smooth=40)


def cocking_tube():
    a, b = Y(705), Y(912)
    body = lathe([(7.0, a), (8.25, a), (8.25, Y(713)), (9.0, Y(714)), (9.0, Y(748)), (8.3, Y(750)), (8.3, b), (7.0, b), (7.0, a)], 56, (0, TUBE))
    way = prism(list(LineString([(HANDLE - TRAVEL, 0), (HANDLE, 0)]).buffer(2.7, 8).exterior.coords)[:-1], 2, 14, 'x')
    notch = prism(window((HANDLE - TRAVEL - 2.7, HANDLE - NOTCH + 2.7), (-2.6, 9.5), 2.4), 2, 14, 'x')
    for o in (way, notch):   # they are cut into the upper left side
        o.data.transform(Matrix.Translation((0, 0, TUBE)) @ Matrix.Rotation(-math.pi + LEAN, 4, 'Y') @ Matrix.Scale(1, 4))
        cut(body, o)
    ring = cut(lathe([(8.2, Y(880)), (9.1, Y(880)), (9.1, Y(884)), (8.2, Y(884))], 48, (0, TUBE)), cyl(8.0, 0, 300, c=(0, TUBE), n=48))
    return finish(merge('cocking_tube', soften(body, 0.25, 2, 35), ring), 'cocking_tube', smooth=40)


LEAN = math.radians(34)             # the handle sticks out to the left and this much up


def cocking_handle():
    """A stalk with a knob, it goes back only with a hand."""
    stalk = lathe([(0, 3), (2.4, 3), (2.4, 12), (3.4, 13), (3.6, 15), (3.3, 17), (4.6, 20), (5.2, 25), (5.2, 33), (4.4, 35.6), (2.6, 36.6), (0, 36.8)], 40)
    turned(stalk, 90, 'Z')          # from +Y to -X
    foot = box((-7.4, 7.4), (-7, 9), (-5, 3.4))
    keep(foot, cyl(6.8, -20, 20, n=40))
    o = merge('cocking_handle', stalk, foot)
    o.data.transform(Matrix.Rotation(LEAN, 4, 'Y'))
    moved(o, 0, HANDLE, TUBE)
    return finish(soften(o, 0.2, 2, 40), 'cocking_handle', (0, HANDLE, TUBE), 42)


# --- Sights

def front_base():
    f = field(13, (893, 224), (946, 312), 0.3)
    tube, bore = np.hypot(f.x, f.z - TUBE), np.hypot(f.x, f.z)
    along = lambda a, b: np.maximum(Y(a) - f.y, f.y - Y(b))
    d = np.maximum(tube - 10.0, along(905, 937))
    low = np.maximum(bore - 10.4, along(913, 934))
    web = f.slab(rounded(at((909, 236), (931, 236), (935, 250), (933, 300), (914, 300), (907, 262)), 1.2), 6.6, 2.0)
    d = blend(blend(d, low, 3), web, 3)
    d = blend(d, f.slab(rounded(at((910, 226), (930, 226), (932, 246), (909, 246)), 1), 5.0, 1.4), 2)
    d = without(d, bore - 8.2, 0.3)
    d = without(d, np.maximum(tube - 7.9, f.y - Y(931)), 0.3)
    nose = np.maximum(tube - 5.4, along(934, 940))
    return moulded(f, np.minimum(d, nose), 6500, 'front_base')


def front_sight():
    """A ring that protects the post. A part of its own, so that it can be hidden under other sights."""
    f = field(12, (900, 194), (936, 234), 0.22)
    away = np.hypot(f.x, f.z - SIGHT)
    lean = f.y - Y(918) + 0.12 * (f.z - SIGHT)
    hood = np.maximum(np.maximum(away - 9.0, 7.3 - away), np.abs(lean) - 7.6 - 0.10 * (f.z - SIGHT))
    foot = np.maximum(f.slab(rounded(at((909, 222), (930, 222), (931, 232), (909, 232)), 0.8), 5.2, 1.2), 7.3 - away)
    d = blend(hood, foot, 1.6)
    post = np.maximum(np.maximum(np.abs(f.x) - 0.95, np.abs(lean) - 1.2), np.maximum(f.z - SIGHT, SIGHT - 9 - f.z))
    base = np.maximum(np.maximum(np.abs(f.x) - 2.2, np.abs(lean) - 2.2), np.maximum(f.z - SIGHT + 4.6, SIGHT - 9 - f.z))
    return moulded(f, np.minimum(d, blend(post, base, 0.8)), 6000, 'front_sight')


def rear_sight():
    """A drum on a ramp. Its widest ring looks forward, it is a little larger than the real one so that the eye finds the post."""
    c, r = Y(445), 4.3
    base = soften(side([(420, 243), (420, 234), (426, 229), (462, 229), (467, 235), (467, 243)], 7.6), 0.9, 3, 30)
    rails = [soften(o, 0.4) for o in both([(422, 241.5), (466, 241.5), (466, 238.5), (422, 238.5)], 7.2, 9.0)]
    drum = lathe([(0, 44), (8.6, 44), (9.0, 44.6), (9.0, 48.6), (8.2, 49.6), (0, 49.6)], 48)
    drum.data.transform(Matrix(((1, 0, 0, 0), (0, 0, 1, c), (0, 1, 0, 0), (0, 0, 0, 1))))
    for i in range(24):
        a = 2 * math.pi * i / 24
        cut(drum, cyl(0.55, 43, 48.0, 'z', (9.1 * math.cos(a), c + 9.1 * math.sin(a)), 8))
    drum.data.flip_normals()
    ring = lathe([(r + 0.5, c - 3), (r, c - 2.2), (r, c + 2.2), (r + 0.5, c + 3), (r + 1.4, c + 3), (r + 1.8, c + 2.4), (r + 1.8, c - 2.4), (r + 1.4, c - 3), (r + 0.5, c - 3)], 56, (0, SIGHT))
    neck = cut(box((-4.4, 4.4), (c - 2.6, c + 2.6), (48.8, 54.5)), cyl(r + 0.6, c - 9, c + 9, c=(0, SIGHT), n=48))
    stub = [soften(cyl(2.4, *sorted((s * 3.6, s * 8.6)), 'x', (c, 51.2), 24), 0.4) for s in (-1, 1)]      # the smaller holes of the drum, seen from their sides
    return finish(merge('rear_sight', base, *rails, drum, ring, soften(neck, 0.4), *stub), 'rear_sight', smooth=42)


# --- Barrel and what moves inside. Drawn with the bolt in front

def closed_bore(o, sides):
    """Closes the wall between both ends of a turned tube."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) == sides], context='FACES_ONLY')
    bmesh.ops.bridge_loops(bm, edges=[e for e in bm.edges if len(e.link_faces) == 1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def barrel():
    profile = [(5.1, 0.6), (5.6, 0), (9.2, 0), (9.2, 34), (8.0, 36), (8.0, Y(937)), (7.4, Y(938)), (7.4, 215), (6.9, 216), (6.9, MUZZLE - 0.8), (6.2, MUZZLE), (5.0, MUZZLE), (4.55, MUZZLE - 0.7), (4.55, 20), (4.95, 19)]
    body = closed_bore(lathe(profile, 72), 72)
    lugs = []
    for i in range(3):                                                                                    # three lugs, something quick can be turned on them
        o = soften(box((-3.2, 3.2), (Y(944), Y(952)), (6.4, 10.2)), 0.5, 2, 30)
        turned(o, 120 * i, 'Y')
        lugs.append(o)
    return finish(merge('barrel', body, *lugs), 'barrel', smooth=35)


def bolt():
    """The head: it holds the round, two rollers in it hold the bolt shut."""
    body = lathe([(0, -30), (6.0, -30), (6.0, -16), (7.9, -15), (7.9, -1.4), (7.4, -0.8), (5.6, -0.8), (5.6, -0.1), (5.2, -0.1), (5.2, -0.2), (0, -0.2)], 56)
    cut(body, box((-4.6, 4.6), (-12, 3), (-10, -5.6)))
    rollers = [soften(cyl(2.5, -5.5, 5.5, 'z', (s * 7.0, -10), 24), 0.3) for s in (-1, 1)]
    claw = soften(box((7.6, 8.8), (-15, 0.4), (-1.6, 1.6)), 0.3)
    return finish(merge('bolt', soften(body, 0.25, 2, 34), *rollers, claw), 'bolt', smooth=40)


def bolt_carrier():
    """A heavy block under a long tube that reaches over the barrel to the cocking handle."""
    r = 1.5
    half = [(11.5, -6.4), (13.6, -4.4), (13.6, 19.0), (12.0, 21.6), (7.6, 23.6)]
    body = prism(half + [(-x, z) for x, z in reversed(half)], -98, -15.5, 'y')
    join(body, cyl(7.0, -98, 62, c=(0, TUBE), n=48))
    cut(body, cyl(8.4, -32, 5, n=48), cyl(5.6, -120, -30, c=(0, TUBE), n=40))
    cut(body, box((-7, 7), (-70, 0), (-12, -4.6)))                                                        # over the rounds and the hammer
    for s in (-1, 1):
        cut(body, box(sorted((s * 12.6, s * 16)), (-120, 0), (-1.2, 9.4)))                                # it rides on the presses of the receiver
        cut(body, box(sorted((s * 12.9, s * 16)), (-60, -20), (12.4, 13.6)))
    return finish(soften(body, 0.5, 2, 32), 'bolt_carrier', smooth=40)


COIL = (-178.0, -52.0)


def recoil():
    rod = lathe([(0, COIL[0]), (6.4, COIL[0]), (6.4, COIL[0] + 2), (2.4, COIL[0] + 2.2), (2.4, -62), (1.8, -61), (0, -61)], 32, (0, TUBE))
    spring = coil(4.2, 0.65, *COIL, 26, c=(0, TUBE), sides=7, steps=16)
    return finish(rod, 'recoil_guide', smooth=40), finish(spring, 'recoil_spring', (0, COIL[0], TUBE), 180)


# --- The lock

TRIGGER, HAMMER, CATCH, SELECTOR = at((524, 362))[0], at((560, 356))[0], at((601, 365))[0], at((497, 335))[0]


def trigger():
    front = curve([(530, 372), (526, 384), (525, 396), (528, 408), (534, 418)], 5)
    back = curve([(531, 420), (522, 412), (518, 402), (517, 390), (515, 378), (512, 366)], 5)
    body = side([*front, *back, (516, 354), (532, 354)], 3.6)
    return finish(soften(body, 1.1, 4, 40), 'trigger', (0, *TRIGGER), 48)


def hammer():
    """Drawn as it stands after a shot, up against the carrier."""
    body = side([(566, 362), (554, 362), (549, 340), (548, 312), (553, 303), (562, 303), (564, 312), (561, 338)], 4.6)
    join(body, cyl(4.6, -8, 8, 'x', HAMMER, 32))
    return finish(soften(body, 0.5, 2, 32), 'hammer', (0, *HAMMER), 42)


def selector():
    """One lever for each thumb: safe, single shots, automatic fire. It stands on single shots."""
    out = []
    for s in (-1, 1):
        c = SELECTOR
        plate = LineString([(c[0], c[1]), (c[0] + 14.0, c[1] + 4.0)]).buffer(3.4, 8).union(shapely.Point(*c).buffer(6.4, 16)).buffer(1.6, 6).buffer(-1.6, 6)
        o = soften(prism(list(plate.exterior.coords)[:-1], *sorted((s * 15.6, s * 17.6))), 0.5, 2, 32)
        rib = soften(prism(list(LineString([(c[0] + 5, c[1] + 1.4), (c[0] + 14, c[1] + 4.0)]).buffer(1.5, 6).exterior.coords)[:-1], *sorted((s * 17.2, s * 19.6))), 0.5, 2, 32)
        out += [o, rib]
    out.append(cyl(4.4, -15.8, 15.8, 'x', SELECTOR, 32))
    return finish(merge('selector', *out), 'selector', (0, *SELECTOR), 40)


def mag_catch():
    """The paddle behind the magazine, the thumb pushes it forward."""
    lever = side([*curve([(606, 362), (606, 376), (603, 388), (602, 398)], 4), *curve([(594, 398), (596, 386), (597, 374), (596, 362)], 4)], 2.6)
    paddle = side([(602.5, 384), (602, 399), (594, 399), (596, 384)], 8.5)
    return finish(soften(join(lever, paddle), 0.7, 3, 38), 'mag_catch', (0, *CATCH), 45)


# --- What the hands and the shoulder hold. Soft shapes, so they are distance fields

HOUSE = [(404, 309.5), (606, 309.5), (612, 340), (616.5, 374), (606, 377), (500, 378), (440, 378), (433, 352), (424, 345), (412, 342), (401, 336.5)]
GRIP = curve([(424, 344), (432, 351), (436.5, 363), (436, 377), (429, 394), (414, 418), (396, 446), (381, 470)], 6) + [(383, 476), (406, 490)] + curve([(430, 503), (441, 508), (447, 506), (448, 500), (447, 492), (454, 474), (466, 452), (477, 431), (486, 423)], 6) + curve([(492, 412), (490, 402), (497, 388), (504, 374)], 5) + [(500, 345), (440, 330)]


def grip():
    """The trigger group: a housing, the grip and the guard are one piece of plastic."""
    f = field(20, (372, 304), (624, 514), 0.42)
    house = f.slab(rounded(at(*HOUSE), 1.4), 15.4, 2.4)
    hand = Polygon(at(*GRIP)).buffer(0)
    low = ease(Z(372), Z(400), f.z)
    swell = 13.2 + 2.0 * ease(Z(430), Z(490), f.z) - 1.2 * ease(Z(360), Z(385), f.z) * ease(Z(420), Z(395), f.z)
    d = blend(house, f.slab(hand, swell, 4 + 5.5 * low), 5)
    strap = LineString(at((484, 414), (497, 421), (510, 429), (553, 430), (564, 424), (571, 412), (580, 384), (583, 372))).buffer(1.75, 6, join_style=1)
    d = blend(d, f.slab(strap, 6.2, 1.5), 2.0)
    d = sanded(d, 1.1)
    d = without(d, f.slab(rounded(at((424, 300), (596, 300), (596, 371), (448, 371), (446, 352), (424, 336)), 1), 9.0, 0.5), 0.4)   # room for the lock
    d = without(d, f.slab(rounded(at((508, 360), (540, 360), (540, 390), (508, 390)), 1), 4.4, 0.4), 0.3)                          # the trigger goes through
    d = without(d, f.slab(rounded(at((592, 356), (620, 356), (620, 392), (592, 392)), 1), 9.6, 0.4), 0.3)                          # and the paddle
    # Two lines on the sides of the housing
    seam = np.abs(f.flat(LineString(at((430, 370), (596, 370))).buffer(0.01))) - 0.35
    d = without(d, np.maximum(seam, 15.0 - f.x), 0.3)
    return moulded(f, d, 15000, 'grip', smooth=60)


def handguard():
    """The wide one. It is deeper at the back, where the hand is."""
    f = field(26, (708, 250), (896, 338), 0.45)
    outline = rounded(at((714.5, 266), (888, 266), (890, 270), (890, 316), (887, 319), (740, 330), (717, 331), (714.5, 328)), 1.6)
    wide = 23.2 - 2.4 * ease(Y(800), Y(888), f.y)
    d = f.slab(outline, wide, 8.5)
    # A step along both sides, the fingers stop at it
    step = f.slab(rounded(at((738, 281), (868, 281), (868, 303), (738, 306)), 3), 60, 0.1)
    d = without(d, np.maximum(step, wide - 1.3 - f.x), 1.0)
    d = sanded(d, 1.2)
    for i in range(5):                                                                                     # ribs under it
        d = without(d, f.box((-14, 14), (Y(750 + i * 24), Y(750 + i * 24) + 3), (-40, -23.2 + i * 1.05), 1.0), 0.8)
    d = without(d, np.hypot(f.x, f.z) - 11.5, 0.4)
    d = without(d, np.hypot(f.x, f.z - TUBE) - 9.8, 0.4)
    return moulded(f, d, 12000, 'handguard', smooth=60)


def front_cap():
    """Holds the front of the handguard."""
    f = field(24, (884, 252), (918, 326), 0.4)
    d = f.slab(rounded(at((888, 262), (908, 262), (911, 268), (911, 306), (905, 312), (888, 314)), 1.4), 16.8, 5.5)
    d = without(d, np.hypot(f.x, f.z) - 8.1, 0.3)
    d = without(d, np.hypot(f.x, f.z - TUBE) - 8.4, 0.3)
    return moulded(f, sanded(d, 0.8), 3500, 'front_cap', smooth=50)


STOCK_TOP = [(406, 236.5), (364, 236.5), (354, 243), (341, 262), (326, 272), (300, 276)]


def stock():
    f = field(24, (14, 228), (412, 440), 0.62)
    outline = rounded(at(*STOCK_TOP, (27, 287), (27, 428), (40, 424), (150, 384), (285, 335), (320, 326), (350, 336), (396, 338), (402, 334), (402, 311), (406, 309)), 1.6)
    back = ease(Y(330), Y(230), f.y)
    wide = 17.6 - 4.0 * ease(Y(350), Y(300), f.y) + 5.4 * ease(Y(260), Y(40), f.y)
    upper = 5.5 * ease(20, 27, f.z) * ease(Y(330), Y(352), f.y)                                           # narrow like the tube of the receiver
    d = f.slab(outline, wide - upper, 5.0 + 4.0 * back)
    d = sanded(d, 1.5)
    # A shallow hollow on both sides, and a slot for a sling
    hollow = f.slab(rounded(at((70, 312), (268, 302), (268, 318), (92, 384), (70, 384)), 7), 60, 0.1)
    d = without(d, np.maximum(hollow, wide - 2.2 - f.x), 2.5)
    d = without(d, f.slab(rounded(at((46, 318), (54, 318), (54, 372), (46, 372)), 2), 60, 0.1), 0.8)
    d = without(d, f.box((-10, 10), (Y(352), Y(420)), (Z(306), 24), 1.0), 0.4)   # the buffer of the bolt is in it
    return moulded(f, d, 12000, 'stock', smooth=60)


def butt_pad():
    f = field(26, (10, 272), (36, 444), 0.5)
    d = f.slab(rounded(at((29, 282), (29, 432), (20, 432), (16.5, 424), (18.5, 360), (16.5, 294), (20, 283)), 2.0), 20.6, 3.0)
    for i in range(13):                                                                                    # ribs across, it does not slip on the shoulder
        d = without(d, np.maximum(np.abs(f.z - Z(300 + i * 9.6)) - 0.8, f.y - Y(19.5)), 0.5)
    return moulded(f, d, 6500, 'butt_pad', smooth=50)


def magazine():
    across = np.unique(np.r_[np.linspace(0, 0.06, 6), np.linspace(0.06, 0.94, 44), np.linspace(0.94, 1, 6)])
    bar = lambda a, b, soft, u: ease(a - soft, a, u) * ease(b + soft, b, u)
    def half(s):
        """Half of the width over the depth: one wide press along each side."""
        press = bar(0.34, 0.60, 0.035, across) * ease(50, 56, s) * ease(LONG - 12, LONG - 18, s) + bar(0.80, 0.84, 0.03, across) * ease(50, 56, s) * ease(LONG - 12, LONG - 18, s)
        return 11.2 - 0.75 * press
    def loft(ways, k, r, wide):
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
    ways = np.unique(np.r_[np.linspace(0, 48, 10), np.linspace(48, 58, 8), np.linspace(58, LONG - 20, 22), np.linspace(LONG - 20, LONG - 10, 8), LONG])
    body = loft(ways, 0, 2.2, half)
    cut(body, loft(np.r_[-2, 2, np.linspace(9, LONG + 4, 22)], 1.0, 1.5, lambda s: np.full(len(across), 11.2 if s > 7 else 6.2)))   # the lips lean in over the rounds
    front = [tuple(place(u, s)[0]) for u, s in ((-0.3, -6), (0.42, -6), (0.42, 4), (0.14, 8), (-0.3, 8))]
    cut(body, prism(front, -30, 30))
    body = finish(body, 'mag_body', smooth=45)

    def slab_at(a, b, half, u0, u1, name):
        return hull([(half * x, *place(u, s)[0]) for x in (-1, 1) for s in (a, b) for u in np.linspace(u0, u1, 9)], name)
    floor = finish(soften(slab_at(LONG - 0.4, LONG + 2.2, 11.9, -0.03, 1.03, 'floor'), 0.8, 3, 30), 'mag_floor', smooth=40)
    top = 1.6
    follower = slab_at(top + 3.6, top + 6.6, 9.2, 0.06, 0.95, 'follower')
    join(follower, slab_at(top + 0.6, top + 4.6, 3.8, 0.12, 0.93, 'follower'), slab_at(top + 5.6, top + 17, 8.6, 0.06, 0.15, 'follower'), slab_at(top + 5.6, top + 17, 8.6, 0.86, 0.94, 'follower'))
    follower = finish(soften(follower, 0.5, 2, 30), 'mag_follower', (0, *place(0.5, top)[0]), 40)
    path, turns, a, b = [], 13, top + 8, LONG - 1.2
    for i in range(turns * 22 + 1):
        t = i / (turns * 22)
        g = 2 * math.pi * turns * t
        h = min(max((t * turns - 0.8) / (turns - 1.6), 0), 1)
        k = max(abs(math.cos(g)), abs(math.sin(g))) ** 0.6
        path.append(Vector((7.6 * math.cos(g) / k, *place(0.5 + 0.34 * math.sin(g) / k, a + (b - a) * h)[0])))
    verts, faces, sides = [], [], 6
    for i, p in enumerate(path):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        u = d.cross(Vector((0, 0, 1))).normalized()
        w = d.cross(u)
        verts += [p + (u * math.cos(t) + w * math.sin(t)) * 0.6 for t in (2 * math.pi * s / sides for s in range(sides))]
    for i in range(len(path) - 1):
        faces += [(i * sides + s, i * sides + (s + 1) % sides, (i + 1) * sides + (s + 1) % sides, (i + 1) * sides + s) for s in range(sides)]
    spring = finish(add('spring', verts, faces + [range(sides), range((len(path) - 1) * sides, len(path) * sides)]), 'mag_spring', (0, *place(0.5, LONG)[0]), 180)
    return body, floor, follower, spring


COUNT, FIRST, PITCH = 30, 5.4, 5.75


def ways():
    """How far down every round lies, the first on top."""
    return [FIRST + (0 if i == 0 else 7.6 + PITCH * (i - 1)) for i in range(COUNT)]


def stack():
    """Places of the rounds in a full magazine: the base of the case as (x, y, z) and how far the round is turned about X. They lie in two columns, the top one is in the middle."""
    out = []
    for i, s in enumerate(ways()):
        deep = float(np.linalg.norm(place(1, s)[0] - place(0, s)[0]))
        p, angle = place(1 - 2.2 / deep, s)
        out.append(((0.0 if i == 0 else 4.9 if i % 2 else -4.9, *p), angle))
    return out


def follower_way():
    """Where the follower is with so many rounds over it: mm down, mm forward and degrees, for mechanics.js."""
    rest, lean = place(0.5, 1.6)
    out = []
    for n in range(COUNT + 1):
        p, a = place(0.5, 1.6 + (0 if n == 0 else max(0, ways()[n - 1] + 4.6 - 1.6 - 1.4)))
        out.append((n, round(float(rest[1] - p[1]), 1), round(float(p[0] - rest[0]), 1), round(math.degrees(a - lean), 1)))
    return out


def markings():
    """Made up writing, no name of a maker. Safe is white, both ways to shoot are red."""
    put = lambda string, size, s, x, p: on_side(text(string, size), s, s * x, *at(p)[0])
    white = [put('S', 5.0, s, 15.44, (505 if s < 0 else 503, 362)) for s in (-1, 1)]
    red = [put(c, 5.0, s, 15.44, p) for s in (-1, 1) for c, p in (('E', (527, 345)), ('F', (524, 326)))]
    grey = [put('MIQ 5', 5.2, -1, WIDE + 0.03, (668, 270)), put('Kal. 9 mm x 19', 3.0, -1, WIDE + 0.03, (668, 303)), put('No. 26 1226', 3.4, -1, WIDE + 0.03, (470, 263)), put('MIQ 5', 4.2, 1, WIDE + 0.03, (682, 270))]
    return [finish(merge(n, *o), n, smooth=0) for n, o in (('markings_safe', white), ('markings_fire', red), ('markings_receiver', grey))]
