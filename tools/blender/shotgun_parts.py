"""Every part of the Remington 870, a pump-action 12 gauge shotgun, a game model by its looks. The inside is made up and simplified so that it reads well when cut open.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the back of the chamber.
Proportions were measured on two pictures from Wikimedia Commons: "Remington 870 of Aaron Alexis right side.jpg" (public domain, it lies above a ruler) for the metal and "Remington 870.png" for the stock."""
import math

import numpy as np
import shapely
from shapely.geometry import LineString, Polygon

from ak47_parts import curve, moulded, sanded
from sdf import Field, blend, ease, rounded, without
from shapes import *

WIDE = 16.8                         # half of the width of the receiver
FRONT, REAR, LOW, TOP = 14, -187, -45, 14.6
TUBE = -29.4                        # height of the magazine tube
TRAVEL = 95                         # way of the forend
MUZZLE = 444
SIGHT = 18.8                        # height of the bead, the line of sight
FIRST, PITCH, SHELLS = 16.0, 58.5, 6   # base of the first shell in the tube, from one to the next
END = 404                           # where the spring of the magazine leans


def side(points, a, b=None, name='part'):
    return prism(points, -a if b is None else a, a if b is None else b, 'x', name)


def window(y, z, r=0.0):
    if not r:
        return [(y[0], z[0]), (y[1], z[0]), (y[1], z[1]), (y[0], z[1])]
    return list(shapely.box(y[0] + r, z[0] + r, y[1] - r, z[1] - r).buffer(r, 8).exterior.coords)[:-1]


def pin(y, z, r, up=0.5):
    out = []
    for s in (-1, 1):
        head = lathe([(0, -2), (r, -2), (r, up * 0.6), (r * 0.8, up), (0, up)], 28)
        head.data.transform(Matrix.Translation((s * WIDE, y, z)) @ Matrix.Rotation(-s * math.pi / 2, 4, 'Z'))
        out.append(head)
    return out


# --- Receiver and trigger group

def receiver():
    slope = curve([(-122, TOP), (-140, TOP - 0.9), (-160, TOP - 4.4), (-176, TOP - 8.6), (REAR, 3.0)], 6)
    outline = Polygon([(FRONT, LOW), (FRONT, TOP)] + slope + [(REAR - 3, -30), (REAR - 2, LOW - 6), (-178, LOW - 6), (-173, LOW)]).buffer(0)
    # Round on the top, almost flat on the sides
    f = Field(WIDE + 1, (REAR - 5, FRONT + 6), (LOW - 8, TOP + 2), 0.4)
    longer = outline.union(shapely.box(FRONT - 1, LOW, FRONT + 20, TOP))   # so that the front edge stays sharp
    d = np.maximum(f.slab(longer, WIDE, 1.6 + 8.4 * ease(-6, 9, f.z + 0.12 * np.maximum(-122 - f.y, 0))), f.y - FRONT)
    body = moulded(f, d, 9000, 'receiver')
    # Inside: the way of the bolt, the lifter and the action bars, holes for the barrel and the tube
    room = outline.buffer(-2.6).intersection(shapely.box(-166, LOW + 3, FRONT - 9, 11.9))
    cut(body, side(list(room.exterior.coords)[:-1], 12.4), side(window((-164, FRONT + 5), (-36, -20)), 15.4))
    cut(body, cyl(13.3, -30, 60, n=64), cyl(12.7, -20, 60, c=(0, TUBE), n=56))
    cut(body, side(window((-83, 9), (LOW - 5, LOW + 8), 0), 11.6))                       # loading port
    cut(body, side(window((-160, -84), (LOW - 12, LOW + 8)), 9.0))                       # room for the trigger group
    cut(body, side(window((-77, -2), (-13.6, 8.2), 6.5), 4, 30))                         # ejection port, right side
    return finish(merge('receiver', body, *pin(-97, -36, 3.0), *pin(-163, -38, 3.0)), 'receiver', smooth=40)


GUARD = [(-79, LOW + 0.2), (-79, LOW - 2.6), (-98, LOW - 4.2), (-108, LOW - 9), (-118, LOW - 21), (-129, LOW - 31), (-143, LOW - 35.5), (-157, LOW - 33.5), (-168, LOW - 25), (-174, LOW - 13), (-178, LOW - 7), (-178, LOW + 0.2)]


def trigger_guard():
    f = Field(9.5, (-184, -74), (LOW - 40, LOW + 4), 0.4)
    hole = rounded([(-115, LOW - 5), (-122, LOW - 17), (-131, LOW - 27), (-143, LOW - 31.6), (-155, LOW - 29.4), (-163, LOW - 20), (-166, LOW - 5)], 3)
    outer = rounded(curve(GUARD[2:10], 5) + GUARD[10:] + GUARD[:2], 0.8)
    d = f.slab(outer, 8.4 - 2.6 * ease(LOW - 6, LOW - 22, f.z), 1.5)
    d = without(d, f.slab(hole, 30, 0.1), 1.0)
    return moulded(f, d, 6500, 'trigger_guard')


def trigger():
    front = curve([(-139, LOW - 3), (-143, LOW - 11), (-143, LOW - 19), (-139, LOW - 26)], 6)
    back = curve([(-142, LOW - 26.5), (-147.5, LOW - 19), (-148.5, LOW - 11), (-149, LOW - 3)], 6)
    shoe = side(front + back + [(-150, LOW + 6), (-138, LOW + 6)], 3.6)
    return finish(soften(shoe, 1.0, 3, 40), 'trigger', (0, -145, LOW + 3), 50)


def hammer():
    body = side([(-139, -39), (-134, -28), (-119, -12), (-114, -3), (-121, 2), (-128, -6), (-141, -25), (-147, -36), (-144, -41)], 4.6)
    return finish(merge('hammer', soften(body, 0.5), cyl(4.4, -8, 8, 'x', (-142, -36), 32)), 'hammer', (0, -142, -36), 45)


def safety():
    """The button across the back of the guard."""
    knob = lathe([(0, -10.2), (3.4, -10.2), (3.9, -9.7), (3.9, 9.7), (3.4, 10.2), (0, 10.2)], 32)
    turned(knob, 90, 'Z')
    return finish(moved(knob, 0, -171, LOW - 7), 'safety', smooth=40)


def slide_release():
    lever = side(window((-104, -88), (LOW - 9.5, LOW - 1), 2.2), -8.6, -5)
    return finish(soften(lever, 0.6, 3), 'slide_release', smooth=40)


# --- Bolt, action bars, lifter

def bolt():
    body = lathe([(0, 0.2), (9.2, 0.2), (11.2, -0.5), (11.6, -3), (11.6, -76), (10.6, -78), (0, -78)], 56)
    cut(body, box((-20, 20), (-80, 5), (-20, -9.4)))                                     # flat below
    cut(body, side(window((-74, -14), (-4.2, -2.8)), 11.0, 13), side(window((-76, -40), (5.4, 20)), 20))
    claw = side(window((-30, 1.2), (-2.5, 3.5), 1.0), 9.6, 12.1)
    lock = side([(-22, -11.5), (-22, -7), (-60, -7), (-60, -11.5)], 8.4)
    ring = lathe([(0, 0.45), (1.6, 0.45), (1.6, 0.1), (0, 0.1)], 16)
    return finish(merge('bolt', soften(body, 0.4), soften(claw, 0.4), soften(lock, 0.4), ring), 'bolt', smooth=40)


GRIP = (113, 285)                   # the forend when the action is closed


def action_bars():
    """Two flat bars from the forend to the bolt, and the sleeve they are welded to."""
    bars = []
    for s in (-1, 1):
        lo, hi = sorted((s * 13.4, s * 15.2))
        bars.append(soften(side([(GRIP[1] - 6, -34), (GRIP[1] - 6, -24), (-14, -24), (-20, -21.5), (-58, -21.5), (-58, -30), (-24, -34)], lo, hi), 0.3))
        lo, hi = sorted((s * 8.5, s * 15.2))
        bars.append(soften(side(window((-58, -26), (-23, -14.5)), lo, hi), 0.3))          # the slide under the bolt
    sleeve = lathe([(12.6, GRIP[0] + 4), (15.4, GRIP[0] + 4), (15.4, GRIP[1] - 3), (14.6, GRIP[1] + 6), (12.6, GRIP[1] + 6), (12.6, GRIP[0] + 4)], 56, (0, TUBE))
    return finish(merge('action_bars', *bars, sleeve), 'action_bars', smooth=40)


def lifter():
    tray = side([(7, -42.6), (7, -40.6), (-60, -40.8), (-86, -38), (-98, -33), (-102, -36), (-98, -40), (-84, -42.6)], 9.6)
    cut(tray, side(window((-76, -36), (-60, -20)), 3.8))                                 # the opening of a newer one, it frees a jammed shell
    cut(tray, box((-5.2, 5.2), (0, 20), (-60, -20)))
    return finish(soften(tray, 0.5, 2, 30), 'lifter', (0, -98, -36), 40)


# --- Barrel and magazine tube

def barrel():
    outside = [(9.2, MUZZLE - 0.6), (9.7, MUZZLE), (10.6, MUZZLE), (10.9, MUZZLE - 0.5), (11.0, 250), (11.6, 130), (13.2, 60), (13.2, -9), (11.8, -9)]
    inside = [(11.8, -0.2), (11.5, 0), (10.5, 1.6), (10.4, 70), (9.25, 78), (9.2, MUZZLE - 0.6)]
    body = lathe(outside + inside, 72)
    bm = bmesh.new()             # lathe closes both ends, but this outline is already closed
    bm.from_mesh(body.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) == 72], context='FACES_ONLY')
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.001)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(body.data)
    bm.free()
    cut(body, side(window((-12, -1), (-6, 8)), 5, 30))                                   # the extractor needs room
    # The ring that holds the tube
    f = Field(16.5, (376, 408), (TUBE - 18, 12), 0.4)
    ring = np.maximum(np.hypot(f.x, f.z - TUBE) - 15.0, np.abs(f.y - 392) - 10)
    web = f.slab(rounded([(379, -20), (405, -20), (405, -6), (374, -6)], 1.5), 5.4, 1.5)
    collar = np.maximum(np.hypot(f.x, f.z) - 12.0, np.abs(f.y - 392) - 12)
    d = blend(blend(ring, web, 4.0), collar, 3.0)
    d = np.maximum(d, 10.6 - np.hypot(f.x, f.z))
    d = np.maximum(d, 12.35 - np.hypot(f.x, f.z - TUBE))
    clamp = moulded(f, d, 4500, 'ring')
    return finish(merge('barrel', body, clamp), 'barrel', smooth=36)


def front_sight():
    f = Field(5, (418, 442), (8, 22), 0.2)
    base = f.slab(rounded([(420, 9.0), (440, 9.0), (438.5, 13.4), (436, 16.6), (430.5, 16.6), (424, 12.6)], 0.8), 3.4 - 1.5 * ease(11, 16, f.z), 0.7)
    d = np.maximum(base, 10.85 - np.hypot(f.x, f.z))
    return moulded(f, d, 1600, 'front_sight')


def bead():
    o = lathe([(0, -3), (0.9, -3), (0.9, -1.4)] + [(1.75 * math.sin(t), -1.75 * math.cos(t)) for t in np.linspace(0.55, math.pi, 12)], 24)
    turned(o, 90, 'X')
    return finish(moved(o, 0, 433.5, SIGHT - 1.75), 'bead', smooth=60)


def mag_tube():
    body = lathe([(11.4, 11), (12.2, 11), (12.2, END + 1), (11.4, END + 1)], 56, (0, TUBE))
    cut(body, cyl(11.45, -20, END + 10, c=(0, TUBE), n=56))
    return finish(body, 'mag_tube', smooth=40)


def mag_cap():
    z = TUBE
    body = lathe([(0, END - 1), (12.0, END - 1), (12.0, 402.4), (15.0, 402.4), (15.0, 422), (13.6, 426), (9, 428.5), (0, 428.5)], 60, (0, z))
    for i in range(30):          # grooves for the fingers
        a = 2 * math.pi * i / 30
        cut(body, cyl(0.75, 405, 420, c=(15.3 * math.cos(a), z + 15.3 * math.sin(a)), n=8))
    stud = merge('stud', cyl(3.0, 0, 9, 'z', n=24), side(window((-3.4, 3.4), (-7, 1), 2.6), 1.8))
    turned(stud, 180, 'X')
    moved(stud, 0, 412, z - 14)
    moved(stud, 0, 0, 0)
    return finish(merge('mag_cap', soften(body, 0.25), stud), 'mag_cap', smooth=40)


def mag_follower():
    body = lathe([(0, 17), (8.6, 17), (10.8, 18.4), (10.8, 37), (9.4, 37), (9.4, 20.5), (0, 20.5)], 48, (0, TUBE))
    return finish(soften(body, 0.3), 'mag_follower', (0, 17, TUBE), 40)


def mag_spring():
    return finish(coil(9.0, 0.7, 21, END - 1, 34, c=(0, TUBE), sides=7, steps=20), 'mag_spring', (0, END - 1, TUBE), 180)


# --- Wood

def forend():
    a, b = GRIP
    f = Field(25, (a - 2, b + 2), (-58, 0), 0.45)
    c = TUBE - 0.5
    # Round below, straight sides, open on the top where the barrel lies
    near = 1.6 * ease(a + 14, a, f.y) + 1.6 * ease(b - 14, b, f.y)
    r = np.hypot(np.maximum(np.abs(f.x) - 3.0, 0), np.minimum(f.z - c, 0)) - (19.6 - near)
    d = blend(r, np.maximum(np.abs(f.x) - (22.6 - near) - 0.06 * (f.z - c), 0) + np.maximum(np.abs(f.x) - (22.6 - near), r), 0.1)
    d = np.maximum(np.maximum(d, f.z + 9.0), np.maximum(a - f.y, f.y - b))
    d = sanded(d, 1.6)
    # Ribs all around for the hand
    way = (f.y - (a + 24)) / 7.6
    dip = np.abs(way - np.round(way)) * 7.6
    ribs = np.where((np.round(way) >= 0) & (np.round(way) <= 16), 1.9 * ease(2.3, 0.4, dip), 0) * ease(-11.5, -15, f.z)
    d = d + ribs
    d = without(d, np.hypot(f.x, f.z) - 13.4, 0.5)
    d = without(d, np.hypot(f.x, f.z - TUBE) - 15.5, 0.3)
    d = without(d, np.maximum(np.abs(f.x) - 11.4, -20 - f.z), 0.5)
    return moulded(f, d, 15000, 'forend', smooth=60)


STOCK_TOP = curve([(-186, 3.2), (-208, -7), (-235, -21.5), (-262, -34.5), (-285, -39.5), (-304, -37.5), (-322, -34)], 7)
STOCK_LOW = curve([(-194, -52), (-212, -54.5), (-238, -64), (-259, -84), (-273, -108), (-281, -124)], 7)
PAD = -541
# The picture of the stock was larger than that of the metal: from the trigger to its end it would be 42 cm, no arm reaches the forend then. Behind SHORT it is made shorter, to 36 cm as on the real one
SHORT, LESS = -330, 0.74


def shorter(o):
    for v in o.data.vertices:
        y = v.co.y
        v.co.y = y + (SHORT - PAD) * (1 - LESS) if y <= PAD else SHORT + (y - SHORT) * LESS if y < SHORT else y
    return o


def stock():
    f = Field(27, (PAD - 2, -184), (-194, 12), 0.62)
    outline = rounded(STOCK_TOP + [(PAD, -53.5), (PAD - 3, -190)] + [(-475, -164), (-345, -110), (-330, -108), (-312, -117), (-290, -126)] + STOCK_LOW[::-1], 1.6)
    wide = 16.4 - 1.2 * ease(-205, -240, f.y) + 5.0 * ease(-320, -500, f.y)
    wide = wide + 1.6 * ease(-70, -105, f.z) * ease(-330, -290, f.y)
    d = f.slab(outline, wide, 11.5 - 4.5 * ease(-200, -186, f.y) - 3.5 * ease(-500, PAD, f.y))
    d = sanded(d, 2.6)
    d = np.maximum(d, f.y + 187.6 + 0.02 * f.z)
    # The line of the cap at the end of the pistol grip and pressed diamonds on its sides
    zone = ease(-250, -256, f.y) * ease(-300, -294, f.y) * ease(-54, -60, f.z) * ease(-114, -108, f.z)
    k = 2 * math.pi / 4.6
    cuts = np.maximum(np.cos(k * (0.8 * f.y + 0.6 * f.z)), np.cos(k * (0.8 * f.y - 0.6 * f.z)))
    d = d + 0.55 * zone * ease(0.72, 1.0, cuts)
    return shorter(moulded(f, d, 17000, 'stock', smooth=60))


def recoil_pad():
    f = Field(26, (PAD - 28, PAD + 2), (-196, -46), 0.5)
    outline = rounded([(PAD - 1, -53.3), (PAD - 17, -53), (PAD - 21, -60), (PAD - 17, -120), (PAD - 24, -186), (PAD - 21, -192), (PAD - 4, -190.4)], 2)
    d = f.slab(outline, 21.2, 8.5)
    for y in (PAD - 8, PAD - 13):
        d = without(d, np.maximum(np.maximum(np.abs(f.y - y + 0.02 * (f.z + 120)) - 0.9, 17.5 - np.abs(f.x)), np.abs(f.z + 122) - 58), 0.3)
    return shorter(moulded(f, d, 6000, 'recoil_pad', smooth=50))


def markings():
    out, x = [], WIDE + 0.03
    put = lambda string, size, s, y, z: out.append(on_side(text(string, size), s, s * x, y, z))
    put('MIQ  PUMP MASTER', 6.0, -1, -52, -14)
    put('MODEL 870   12 GA', 4.0, -1, -52, -22)
    put('Q 1950 870 M', 3.6, -1, -20, -39)
    return finish(merge('markings_receiver', *out), 'markings_receiver', smooth=0)


# --- The 12 gauge shell. Origin at its base, it points to the muzzle

def shell():
    rim = [(3.3, 0.0), (10.9, 0.0), (11.2, 0.3), (11.2, 1.5), (10.9, 1.8), (10.25, 2.0), (10.3, 11.6), (10.1, 12.0)]
    base = lathe([(0, 0.5), (3.3, 0.5)] + rim + [(9.6, 12.0), (9.6, 4), (0, 4)], 64, name='base')
    # Folded shut: eight folds that go down to the middle
    n, verts, rows = 96, [], []
    profile = [(9.95, 11.0), (9.95, 54.8), (9.7, 56.6), (8.9, 57.4), (8.2, 57.0), (6.0, 55.9), (3.5, 54.9), (1.4, 54.2)]
    for r, y in profile:
        fold = ease(9.2, 6.0, r) * 0.8
        rows.append(range(len(verts), len(verts) + n))
        for i in range(n):
            a = 2 * math.pi * i / n
            verts.append((r * math.cos(a), y + fold * (abs(math.sin(4 * a)) - 0.8), r * math.sin(a)))
    faces = [(p[i], p[(i + 1) % n], q[(i + 1) % n], q[i]) for p, q in zip(rows, rows[1:]) for i in range(n)] + [rows[0], rows[-1]]
    case = finish(merge('case', base, add('hull', verts, faces)), 'case', smooth=34)
    cap = finish(lathe([(0, 0.1), (2.4, 0.1), (2.8, 0.35), (2.8, 2), (0, 2)], 32), 'primer', smooth=34)
    pellet = finish(lathe([(0, 26)] + [(4.2 * math.sin(t), 30.2 - 4.2 * math.cos(t)) for t in np.linspace(0.3, math.pi - 0.3, 10)] + [(0, 34.4)], 20), 'bullet', smooth=80)
    lip = [(9.95, 11.0), (9.95, 58), (10.15, 66), (10.35, 68.4), (9.9, 68.8), (9.5, 66), (9.25, 57), (9.25, 14), (0, 13.4)]
    dent = lathe([(0, 1.0), (0.7, 0.8), (1.2, 0.2), (2.4, 0.1), (2.8, 0.35), (3.3, 0.5)] + rim + [(9.6, 12.0), (9.6, 4), (0, 4)], 64)
    fired = finish(merge('case_fired', dent, lathe([(0, 11)] + lip, 64)), 'case_fired', smooth=34)
    return case, cap, pellet, fired
