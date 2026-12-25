"""Every part of the MAC-10, a game model by its looks. The inside is made up and simplified so that it reads well when cut open, it is not a drawing of the real one.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the back of the chamber.
Outlines are written as points of the side view they were measured on: "MAC10.jpg" on Wikimedia Commons, 1280 pixels wide. `at` turns them into millimetres. Its wire stock is left out, the hands hold it as a pistol."""
import math

import shapely
from shapely.geometry import LineString

from shapes import *

K = 0.457                           # millimetres in one point of the picture
BREECH, BORE = 384, 137             # the origin in the picture
UPPER, LOWER = 20.9, 22.2           # halves of the widths, the upper half slides into the lower one
TOP, SEAM, BOTTOM = 32.4, -4.0, -31.0
BACK, FRONT = -123.0, 107.0
WELL = (-49.2, -8.6, 15.3)          # the grip around the magazine: from, to, half of its width. A little thinner than in the picture, so that a hand gets around it
HEEL = -121.0                       # the bottom of the grip
MUZZLE = 146.0
KNOB = 5.0
SIGHT = 41.0                        # height of the line of sight


def at(*points):
    return [((x - BREECH) * K, (BORE - y) * K) for x, y in points]


def plate(points, a, b=None, name='part'):
    """An outline in mm, (y, z), from x = a to b or the same on both sides."""
    return prism(points, -a if b is None else a, a if b is None else b, 'x', name)


def around(y, z, r=0.0):
    return list(shapely.box(y[0] + r, z[0] + r, y[1] - r, z[1] - r).buffer(r, 6).exterior.coords)[:-1] if r else [(y[0], z[0]), (y[1], z[0]), (y[1], z[1]), (y[0], z[1])]


def smooth_line(points, steps=6):
    """A round line through the points, for outlines of what a hand holds."""
    out = []
    p = [points[0], *points, points[-1]]
    for i in range(1, len(p) - 2):
        for k in range(steps):
            t = k / steps
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p[i - 1], p[i], p[i + 1], p[i + 2])))
    return [*out, points[-1]]


def head(r, up, c, sides=(-1, 1), x=LOWER):
    """Heads of a pin on both sides."""
    out = []
    for s in sides:
        o = lathe([(0, 0), (r, 0), (r, up * 0.5), (r * 0.86, up), (r * 0.4, up), (r * 0.34, up * 0.7), (0, up * 0.7)], 32)
        o.data.transform(Matrix.Translation((s * (x - 0.02), *c)) @ Matrix.Rotation(-s * math.pi / 2, 4, 'Z'))
        out.append(o)
    return out


# --- The two halves of the box

PORT = ((-46.5, -1.0), (-3.0, 27.0))


def upper_receiver():
    r = 3.2
    arch = [(UPPER - r + r * math.cos(a), TOP - r + r * math.sin(a)) for a in (math.pi / 2 * i / 6 for i in range(7))]
    def section(k, low):
        s = (UPPER - k) / UPPER
        half = [(UPPER - k, low)] + [(x * s, z - k) for x, z in arch]
        return half + [(-x, z) for x, z in reversed(half)]
    body = prism(section(0, -14.0), BACK + 2.2, FRONT, 'y')
    cut(body, prism(section(1.9, -20.0), BACK + 4.4, FRONT - 5.5, 'y'))
    cut(body, cyl(10.6, FRONT - 20, FRONT + 5, n=64), box((-30, 30), (FRONT - 2.05, FRONT + 5), (-30, SEAM + 0.02)))   # below is the front of the lower half
    cut(body, plate(around(*PORT, 2.6), 6, 30))                                                          # cases fly out here
    cut(body, prism(list(LineString([(0, KNOB - 72), (0, KNOB + 2)]).buffer(3.7, 12).exterior.coords)[:-1], TOP - 6, TOP + 5, 'z'))   # the way of the cocking knob
    for z in (25.5,):                                                                                      # a long bead that stiffens the sheet
        for s in (-1, 1):
            cut(body, box(sorted((s * (UPPER - 0.45), s * (UPPER + 2))), (12, 96), (z, z + 1.1)))
    return finish(soften(body, 0.35, 2, 32), 'upper_receiver', smooth=40)


def lower_receiver():
    shell = [(BACK, TOP - 1.4), (-91, TOP - 1.4), (-57, SEAM), (FRONT, SEAM), (FRONT, BOTTOM), (-112, BOTTOM), (BACK, BOTTOM + 7)]
    body = plate(shell, LOWER)
    # The bottom edges are folded, so they are round
    r = 4.0
    fold = [(LOWER - r + r * math.cos(a), BOTTOM + r - r * math.sin(a)) for a in (math.pi / 2 * i / 6 for i in range(7))]
    half = [(LOWER, 60)] + fold
    keep(body, prism(half + [(-x, z) for x, z in reversed(half)], BACK - 5, FRONT + 5, 'y'))
    cut(body, plate([(BACK + 2, 60), (BACK + 2, BOTTOM + 8), (-111, BOTTOM + 2), (FRONT - 2, BOTTOM + 2), (FRONT - 2, 60)], UPPER + 0.05))
    cut(body, cyl(11.6, FRONT - 6, FRONT + 5, n=64))
    a, b, w = WELL
    corner = lambda k, r: list(shapely.box(-w + k + r, a + k + r, w - k - r, b - k - r).buffer(r, 6).exterior.coords)[:-1]
    grip = prism(corner(0, 3.6), HEEL, BOTTOM + 1, 'z')
    cut(body, prism(corner(1.8, 2.2), HEEL - 5, BOTTOM + 12, 'z'))
    cut(grip, prism(corner(1.8, 2.2), HEEL - 5, BOTTOM + 12, 'z'))
    join(body, grip)
    for s in (-1, 1):                                                                                      # stamped inwards, it presses on the magazine
        cut(body, plate(around((-41, -24.5), (-200, -84.5), 1.2), *sorted((s * (w - 0.75), s * (w + 3)))))
    cut(body, box((-4.6, 4.6), (4, 24), (BOTTOM - 5, BOTTOM + 5)), box((-5.2, 5.2), (31, 45), (BOTTOM - 5, BOTTOM + 5)))   # the trigger and the safety go through
    return finish(soften(body, 0.35, 2, 32), 'lower_receiver', smooth=40)


def trigger_guard():
    line = LineString([*at((377, 204), (377, 258))] + smooth_line(at((377, 258), (380, 268), (390, 273), (430, 273.5), (478, 270.5), (489, 262), (493, 246), (494, 204)), 5))
    strap = plate(list(line.buffer(1.4, 4, cap_style=2, join_style=1).exterior.coords)[:-1], 5.4)
    return finish(soften(strap, 0.5, 3, 40), 'trigger_guard', smooth=45)


def grip_back():
    """The plastic half of the grip that fills the palm."""
    back = smooth_line(at((211, 199), (240, 205), (254, 218), (259, 238), (258, 264), (251, 296), (242, 330), (238, 366), (237, 402)), 5)
    body = plate([*back, (-30, HEEL), (-30, -28.4)], 15.5)
    soften(body, 6.5, 6, 50)
    cut(body, box((-30, 30), (WELL[0] + 0.02, 0), (-150, 0)))
    for i in range(15):                                                                                    # low ribs across the back
        z = -50 - i * 4.4
        y = min(p[0] for p in back if abs(p[1] - z) < 4) if any(abs(p[1] - z) < 4 for p in back) else -70
        near = min(back, key=lambda p: abs(p[1] - z))
        cut(body, box((-8, 8), (y - 6, near[0] + 0.7), (z - 0.7, z + 0.7)))
    return finish(body, 'grip_back', smooth=42)


def end_plate():
    """Closes the box at the back, where the stock would be."""
    body = prism(around((-19.5, 19.5), (BOTTOM + 9, TOP - 3.5), 3.0), BACK - 2.6, BACK + 0.4, 'y')
    boss = cyl(8.5, BACK - 6.5, BACK - 1, 'y', (0, -4), 40)
    cut(boss, box((-9, 9), (BACK - 8, BACK - 4.8), (-5.4, -2.6)))
    lugs = [box(sorted((s * 11, s * 16.5)), (BACK - 5.5, BACK - 1), (BOTTOM + 11, BOTTOM + 21)) for s in (-1, 1)]
    for o in lugs:
        cut(o, cyl(1.9, BACK - 9, BACK - 3, 'y', (13.75 if o.data.vertices[0].co.x > 0 else -13.75, BOTTOM + 16), 24))
    return finish(merge('end_plate', soften(body, 0.5, 2, 30), soften(boss, 0.6, 3, 30), *(soften(o, 0.7, 3, 30) for o in lugs)), 'end_plate', smooth=40)


def pins():
    out = []
    for p, r, up in (((166, 155), 2.4, 0.45), ((405, 158), 3.0, 0.7), ((501, 157), 4.2, 0.7), ((595, 166), 4.6, 0.8)):
        out += head(r, up, at(p)[0], (1,) if p[0] == 501 else (-1, 1))
    out += head(2.7, 0.5, at((596, 100))[0], x=UPPER)
    return finish(merge('pins', *out), 'pins', smooth=40)


# --- Sights

def front_sight():
    ears = [(86, TOP - 0.6), (90, TOP + 3), (96.5, TOP + 11.5), (99, TOP + 13), (102.5, TOP + 13), (105.4, TOP + 10.5), (106.6, TOP - 0.6)]
    sides = [soften(plate(ears, *sorted((s * 6.6, s * 8.6))), 0.45, 2, 30) for s in (-1, 1)]
    foot = soften(box((-8.6, 8.6), (86, 106.6), (TOP - 0.6, TOP + 1.6)), 0.3)
    post = soften(plate([(97.6, TOP), (98.8, SIGHT), (101, SIGHT), (102.2, TOP)], 1.15), 0.15)
    bolt = cyl(1.4, -9.3, 9.3, 'x', (101, TOP + 4), 24)
    return finish(merge('front_sight', *sides, foot, post, bolt), 'front_sight', smooth=40)


def rear_sight():
    r = 2.5
    body = prism([(-9, TOP - 0.8), (9, TOP - 0.8), (9, SIGHT + 1), (6.6, SIGHT + 6.4), (-6.6, SIGHT + 6.4), (-9, SIGHT + 1)], -117.6, -114.8, 'y')
    cut(body, lathe([(r + 1.5, -119), (r, -116.8), (r, -115.6), (r + 1.5, -113)], 40, (0, SIGHT)))
    foot = box((-9, 9), (-118.4, -103), (TOP - 0.8, TOP + 1.2))
    screw = cyl(2.2, TOP, TOP + 2.0, 'z', (0, -108), 24)
    cut(screw, box((-3, 3), (-108.4, -107.6), (TOP + 1.3, TOP + 3)))
    return finish(merge('rear_sight', soften(body, 0.4, 2, 30), soften(foot, 0.4, 2, 30), screw), 'rear_sight', smooth=40)


# --- What moves inside. Drawn with the bolt in front

def bolt():
    """It goes around the back of the barrel, that is why the whole thing is so short."""
    r = 2.0
    half = [(18.2, -7.6), (18.2, 27.0), (16.2, 29.4)]
    body = prism(half + [(-x, z) for x, z in reversed(half)], -50, 88, 'y')
    cut(body, cyl(11.2, 0, 100, n=64))
    cut(body, box((-9.8, 40), (0, 60), (-30, 24)))                                                        # open below and to the right in front of its face
    cut(body, box((-7.6, 7.6), (-60, 1), (-30, -5.6)))                                                    # over the rounds in the magazine
    cut(body, cyl(7.4, -1.6, 5, n=48))                                                                    # the head of the case sits in it
    cut(body, cyl(6.6, -60, -14, c=(0, 17), n=40))                                                         # the spring
    cut(body, box((-20, -14), (-34, -22), (-9, -3)))                                                      # the sear holds it here
    cut(body, box((17.4, 20), (-46, -6), (20.5, 22.2)), box((17.4, 20), (-46, -6), (3.6, 5.3)))
    pin = lathe([(1.0, -4), (1.0, -1.1), (0.6, -0.7), (0, -0.6)], 20)
    claw = soften(plate([(-24, 7.2), (-24, 11.4), (-1, 11.4), (0.6, 10.4), (0.6, 7.2)], 17.6, 18.9), 0.3)
    return finish(merge('bolt', soften(body, 0.5, 2, 32), pin, claw), 'bolt', smooth=40)


def cocking_knob():
    r = 7.6
    body = lathe([(0, 0), (3.2, 0), (3.2, 6.2), (r - 0.6, 6.6), (r, 7.4), (r, 13.4), (r - 0.9, 14.6), (0, 14.6)], 56)
    turned(body, 90, 'X')
    for i in range(24):
        a = 2 * math.pi * i / 24
        cut(body, cyl(0.62, 6, 16, 'z', (r * math.cos(a), r * math.sin(a)), 10))
    cut(body, box((-2.9, 2.9), (-20, 20), (8.6, 30)))                                                     # the eye looks through it over the sights
    moved(body, 0, KNOB, TOP - 5.4)
    return finish(soften(body, 0.18, 2, 40), 'cocking_knob', (0, KNOB, TOP), 40)


def barrel():
    thread, y = [], 112.0
    while y < 138:
        thread += [(10.95, y), (10.95, y + 0.35), (10.35, y + 0.75), (10.35, y + 1.05)]
        y += 1.45
    profile = [(5.76, 0.0), (8.4, 0.0), (9.6, 1.2), (9.6, 86), (10.4, 88), (10.4, 109), (9.7, 109.6), (9.7, 111.4), *thread, (9.9, y), (9.9, MUZZLE - 1.2), (9.0, MUZZLE), (6.6, MUZZLE), (5.76, MUZZLE - 0.8)]
    profile += [(5.76, 60), (5.76, 0.0)]
    body = lathe(profile, 72)
    ramp = cut(cyl(9.6, 0, 6, n=48), cyl(5.76, -5, 20, n=48), box((-20, 20), (-5, 20), (-6, 40)))
    bpy.data.objects.remove(ramp)
    return finish(body, 'barrel', smooth=40)


COIL = (-118.6, -15.0)


def recoil():
    rod = lathe([(0, COIL[0]), (6, COIL[0]), (6, COIL[0] + 1.6), (2.3, COIL[0] + 1.8), (2.3, -58), (1.8, -57), (0, -57)], 32, (0, 17))
    spring = coil(4.6, 0.75, *COIL, 19, c=(0, 17), sides=8, steps=18)
    return finish(rod, 'recoil_guide', smooth=40), finish(spring, 'recoil_spring', (0, COIL[0], 17), 180)


# --- Trigger and levers

TRIGGER = at((414, 199))[0]


def trigger():
    front = smooth_line(at((430, 200), (428, 212), (421, 226), (419, 238), (421, 249), (427, 259)), 5)
    rear = smooth_line(at((421, 261), (415, 255), (410, 244), (408, 228), (404, 214), (399, 200)), 5)
    body = plate([*front, *rear, *at((399, 186), (428, 186))], 3.9)
    return finish(soften(body, 0.9, 3, 35), 'trigger', (0, *TRIGGER), 45)


def sear():
    body = plate([(-32, -26), (-32, -5), (-28, -4.4), (-24.5, -8), (-24.5, -20), (30, -20), (30, -26)], -19.4, -15.4)
    return finish(soften(body, 0.4), 'sear', (0, 26, -23), 40)


def selector():
    """A small lever on the left side, single shots or automatic."""
    c = at((470, 163))[0]
    disc = cyl(4.4, -LOWER - 1.6, -LOWER + 0.4, 'x', c, 36)
    lever = plate([(c[0] - 2.0, c[1]), (c[0] - 1.4, c[1] + 9.6), (c[0] + 1.4, c[1] + 9.6), (c[0] + 2.0, c[1])], -LOWER - 3.0, -LOWER - 0.8)
    return finish(merge('selector', soften(disc, 0.4), soften(lever, 0.6, 3, 30)), 'selector', (-LOWER, *c), 40)


def safety():
    """A slide in front of the trigger, forward is ready to shoot."""
    body = box((-4.4, 4.4), (33, 43), (BOTTOM - 1.0, BOTTOM + 3))
    grip = plate([(34, BOTTOM - 0.6), (36.6, BOTTOM - 3.6), (39.4, BOTTOM - 3.6), (42, BOTTOM - 0.6)], 4.4)
    return finish(merge('safety', soften(body, 0.3), soften(grip, 0.4)), 'safety', smooth=40)


def mag_catch():
    """A flat lever at the heel of the grip."""
    body = plate([(-66.5, HEEL - 0.4), (WELL[0] + 1.6, HEEL - 0.4), (WELL[0] + 1.6, HEEL - 2.4), (-62, HEEL - 2.6), (-68, HEEL - 5.0), (-69.4, HEEL - 4.0)], 7.4)
    return finish(soften(body, 0.5, 2, 30), 'mag_catch', (0, -56, HEEL - 1.4), 40)


# --- Magazine. Origin at the top, in the middle of the first round

COUNT = 30
MAG = (0, -29.0, -11.0)
DEEP, WIDE, LONG = 17.9, 12.9, 209.0


def magazine():
    ring = lambda k, r: list(shapely.box(-WIDE + k + r, -DEEP + k + r, WIDE - k - r, DEEP - k - r).buffer(r, 6).exterior.coords)[:-1]
    # Straight and narrower at the top, where the lips hold the round
    def loft(rows):
        n = len(rows[0])
        verts = [p for q in rows for p in q]
        return add('mag', verts, [range(n), range((len(rows) - 1) * n, len(rows) * n)] + [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rows) - 1) for i in range(n)])
    row = lambda k, r, z, s=1.0: [(x * s, y, z) for x, y in ring(k, r)]
    body = loft([row(0, 3, -LONG), row(0, 3, -13), row(0, 3, -4, 0.66), row(0, 3, 3.4, 0.52)])
    cut(body, loft([row(0.85, 2.2, -LONG - 1), row(0.85, 2.2, -13.3), row(0.85, 2.2, -4.2, 0.66), row(0.85, 2.2, 4.6, 0.52)]))
    cut(body, box((-20, 20), (6, 40), (-3.5, 20)), box((-4.4, 4.4), (-40, 40), (-1, 20)))
    for s in (-1, 1):                                                                                      # two long presses on each side
        for y in (-7.5, 7.5):
            cut(body, plate(around((y - 2.2, y + 2.2), (-LONG + 14, -22), 2.1), *sorted((s * (WIDE - 0.5), s * (WIDE + 2)))))
    for i in range(3):                                                                                     # holes to count the rounds, on the back
        cut(body, cyl(2.0, -DEEP - 2, -DEEP + 3, 'y', (0, -118 - i * 30.75), 24))
    body = finish(soften(body, 0.2, 2, 40), 'mag_body', smooth=40)
    floor = prism(list(shapely.box(-WIDE + 2, -DEEP + 2, WIDE - 2, DEEP - 2).buffer(2.9, 6).exterior.coords)[:-1], -LONG - 2.4, -LONG + 0.6, 'z')
    button = cyl(3.4, -LONG - 3.1, -LONG - 1, 'z', n=32)
    floor = finish(merge('mag_floor', soften(floor, 0.6, 3, 30), soften(button, 0.3)), 'mag_floor', smooth=40)
    top = -3.2
    shelf = plate([(-15.6, top - 3), (-15.6, top - 0.8), (-12, top), (13, top), (15.6, top - 1.6), (15.6, top - 3)], 6.0)
    skirt = box((-6.0, 6.0), (-15.6, 15.6), (top - 10, top - 2))
    cut(skirt, box((-4.8, 4.8), (-14.4, 14.4), (top - 20, top - 3)))
    follower = finish(merge('mag_follower', soften(shelf, 0.4), skirt), 'mag_follower', smooth=40)
    bottom, up, turns, r, sides, path, verts, faces = -LONG + 0.7, top - 9, 15, 0.7, 7, [], [], []
    for i in range(turns * 20 + 1):
        g = 2 * math.pi * i / 20
        k = max(abs(math.cos(g)), abs(math.sin(g))) ** 0.55
        path.append(Vector((5.2 * math.cos(g) / k, 13.6 * math.sin(g) / k, bottom + (up - bottom) * i / (turns * 20))))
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
    """Places of the rounds in a full magazine, the first on top: the base of the case as (x, y, z) in the magazine. They lie in two columns, the top one is in the middle."""
    out, z = [], 0.0
    for i in range(COUNT):
        z += (0, 11.4, 7.0)[i] if i < 3 else 6.15
        out.append(((0 if i == 0 else (5.7 if i % 2 else -5.7) * (0.75 if i == 1 else 1)), -16.2, -z))
    return out


def markings():
    """Made up writing, no name of a maker."""
    out = []
    put = lambda string, size, s, p: out.append(on_side(text(string, size), s, s * (LOWER + 0.02), *at(p)[0]))
    for i, line in enumerate(('MIQ MODEL 10   CAL .45 AUTO', 'SUBMACHINE GUN', 'MAKE IT QUICK ARMS INC.')):
        put(line, 2.6, 1, (312, 155 + i * 8))
    put('SAFE', 2.5, 1, (437, 171))
    put('FIRE', 2.5, 1, (468, 171))
    put('No. 100264', 2.6, 1, (560, 141))
    put('SEMI', 2.4, -1, (447, 150))
    put('AUTO', 2.4, -1, (494, 150))
    put('MIQ 10', 5.0, -1, (300, 160))
    return finish(merge('markings_receiver', *out), 'markings_receiver', smooth=0)
