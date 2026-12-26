"""Every part of the M4 carbine (flat top, rail handguard, sliding stock), a game model by its looks. The inside is made up and simplified so that it reads well when cut open.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the back of the chamber.
Drawn from the outside sizes everybody publishes: 838 mm long with the stock out, a barrel of 368 mm, the line of sight 66 mm over the bore."""
import math

import fast_simplification
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter
from shapely.geometry import LineString, Polygon

from sdf import Field, blend, ease, rounded, without
from shapes import *

RAIL = 30.2                         # top of the rail over the bore
SIGHT = 66.0                        # line of the iron sights
SEAM = -12.7                        # where the upper receiver lies on the lower one
WIDE = 14.4                         # half of the width of the lower receiver
FRONT, REAR = 22.0, -176.0          # ends of the upper receiver
GUARD = (39.0, 206.0)               # the handguard
STOCK = -433.0                      # end of the stock
DEEP, WELL = 60.0, -33.5            # the magazine from its front to its back, its middle along the barrel


def curve(points, steps=8):
    p = np.array(points, float)
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    return [tuple(v) for v in CubicSpline(t, p)(np.linspace(0, t[-1], len(p) * steps))]


def side(points, a, b=None, name='part'):
    """An outline of the side view (y, z) from x = a to b, or the same width on both sides."""
    return prism(points, -a if b is None else a, a if b is None else b, 'x', name)


def ring(polygon):
    return list(polygon.exterior.coords)[:-1]


def oval(y0, y1, z0, z1, r):
    """A rectangle of the side view with round corners."""
    return ring(Polygon([(y0 + r, z0 + r), (y1 - r, z0 + r), (y1 - r, z1 - r), (y0 + r, z1 - r)]).buffer(r, 8))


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


def moulded(f, d, faces, name, pivot=(0, 0, 0), smooth=38):
    v, t = f.mesh(d)
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=faces)
    return finish(add(name, v, t), name, pivot, smooth)


def sanded(d, points):
    return gaussian_filter(np.ascontiguousarray(d), points)


def rail(a, b, top, turn=0, c=(0, 0), low=9.0, name='rail'):
    """A rail with its grooves from y = a to b, `top` over the middle c, turned around the barrel by degrees."""
    outline = [(-7.8, top - low), (7.8, top - low), (7.8, top - 5.6), (10.6, top - 2.8), (10.6, top - 2.2), (9.0, top), (-9.0, top), (-10.6, top - 2.2), (-10.6, top - 2.8), (-7.8, top - 5.6)]
    o = prism(outline, a, b, 'y', name)
    n = int((b - a - 5) // 10)
    first = (a + b) / 2 - (n - 1) * 5
    for i in range(n):
        y = first + i * 10
        cut(o, box((-20, 20), (y - 2.6, y + 2.6), (top - 3, top + 5)))
    turned(o, turn, 'Y')
    return moved(o, c[0], 0, c[1])


# --- Upper receiver and what is on top of it

def upper():
    def shape(r, wide, low, top):
        """Round like a tube, flat below, with walls that go up to the rail."""
        a0, a1 = math.asin(low / r) if abs(low) < r else -math.pi / 2, math.acos(wide / r)
        right = [(r * math.cos(t), r * math.sin(t)) for t in np.linspace(max(a0, -0.86), a1, 14)]
        half = [(WIDE - 0.2, low), *right, (wide, top)]
        return half + [(-x, z) for x, z in reversed(half)]
    body = prism(shape(16.6, 9.6, SEAM, RAIL - 6), REAR, FRONT, 'y')
    join(body, cyl(17.6, 6, FRONT, n=64))
    join(body, side([(REAR, SEAM), (REAR, -21), (-168, -26), (-160, -26), (-156, -21), (-156, SEAM)], 6), side([(1, SEAM), (3, -21), (7, -25), (12, -25), (16, -21), (18, SEAM)], 6))   # feet with holes for the two pins
    cut(body, cyl(12.9, REAR - 5, 2, n=64), cyl(10, 0, FRONT + 5, n=48))
    cut(body, box((-6.4, 6.4), (REAR - 5, -4), (0, 24.6)), box((-11.2, 11.2), (-150, -2), (-30, -6)))                    # the way of the charging handle and the gas key, open to the magazine below
    cut(body, side(oval(-69, -4, -9.5, 10.5, 2.5), 5, 30))                                                             # port, right side
    # Behind the port a wedge throws cases away from the face, behind it is the forward assist
    wedge = hull([(15, -71, -9), (15, -71, 9), (15, -93, -9), (15, -93, 9), (24.5, -80, -6), (24.5, -80, 5), (23.6, -77.5, -6), (23.6, -77.5, 5)])
    join(body, wedge)
    house = lathe([(0, -6), (8.4, -6), (8.4, 22), (7.6, 23), (0, 23)], 40)
    turned(house, 180, 'Z')
    turned(house, 17, 'Z')
    join(body, moved(house, 15.5, -101, 4))
    soften(body, 0.5, 2, 32)
    knob = lathe([(0, 0), (5.4, 0), (5.4, 5), (7.0, 5.6), (7.0, 10), (6.2, 11), (0, 11)], 32)
    turned(knob, 197, 'Z')
    moved(knob, 15.5 + 22 * math.sin(math.radians(17)), -101 - 22 * math.cos(math.radians(17)), 4)
    lips = [side(oval(-71.5, -1.5, 10.8, 13.4, 1.2), 12.5, 16.9), side(oval(-71.5, -1.5, -11.6, -9.8, 0.8), 13, 17)]
    # The number of every second groove as on real ones is only paint, see markings()
    top = rail(REAR + 3, FRONT - 1, RAIL)
    return finish(merge('upper', body, soften(top, 0.25, 2, 30), knob, *[soften(o, 0.4) for o in lips]), 'upper', smooth=40)


def port_cover():
    """The door of the port. The first shot opened it, so it hangs down."""
    plate = side(oval(-69, -3.5, -20.5, 0, 1.6), -0.7, 0.7)
    rib = side(oval(-62, -10, -15, -5, 2), 0.4, 1.5)
    latch = side(oval(-42, -31, -17, -11, 1.4), -2.6, 0)
    pin = cyl(1.3, -74, 0, n=16)
    o = merge('port_cover', soften(plate, 0.3), soften(rib, 0.3), soften(latch, 0.3), pin)
    turned(o, -20, 'Y')
    moved(o, 18.2, 0, -10.8)
    return finish(o, 'port_cover', smooth=40)


def charging_handle():
    shaft = box((-5.4, 5.4), (-172, -14), (19.0, 24.0))
    cut(shaft, box((-3.4, 3.4), (-168, -10), (10, 22.4)))
    y = REAR - 1
    head = prism([(-9, y), (-36, y - 1.5), (-39.5, y - 4), (-39.5, y - 9), (-37, y - 11.5), (-12, y - 13.5), (12, y - 13.5), (37, y - 11.5), (39.5, y - 9), (39.5, y - 4), (36, y - 1.5), (9, y)], 16.6, 24.4, 'z')
    for s in (-1, 1):
        for i in range(6):   # grooves for the fingers
            x = s * (22 + i * 2.9)
            cut(head, box((x - 0.55, x + 0.55), (y - 20, y - 9.6), (10, 30)))
    neck = box((-6.2, 6.2), (y - 3, -168), (17, 24.0))
    latch = prism([(-14, y + 0.6), (-31, y - 0.4), (-34, y - 3), (-34, y - 6), (-14, y - 6)], 17.6, 23.4, 'z')
    return finish(merge('charging_handle', soften(shaft, 0.3), soften(join(head, neck), 0.6, 3), soften(latch, 0.5)), 'charging_handle', smooth=40)


def rear_sight():
    """Folds up from the rail: a base with a screw and an arm with a ring at its end."""
    y = -160.0
    base = side([(y - 13, RAIL - 4.6), (y + 13, RAIL - 4.6), (y + 13, RAIL + 5), (y + 9, RAIL + 8), (y - 8, RAIL + 8), (y - 13, RAIL + 5)], 12.6)
    cut(base, prism([(-8.0, RAIL - 6), (8.0, RAIL - 6), (10.9, RAIL - 2.8), (10.9, RAIL - 2.2), (9.2, RAIL + 0.2), (-9.2, RAIL + 0.2), (-10.9, RAIL - 2.2), (-10.9, RAIL - 2.8)], y - 20, y + 20, 'y'), box((-6.2, 6.2), (y - 20, y + 20), (RAIL + 3, RAIL + 20)))
    arm = prism([(-5.9, RAIL + 3.2), (5.9, RAIL + 3.2), (5.9, RAIL + 15), (4.2, SIGHT - 9), (4.2, SIGHT), (-4.2, SIGHT), (-4.2, SIGHT - 9), (-5.9, RAIL + 15)], y - 2.4, y + 2.4, 'y')
    cut(arm, prism(circle(2.4, 24, (0, RAIL + 12)), y - 9, y + 9, 'y'))
    join(arm, cyl(7.1, y - 2.0, y + 2.0, c=(0, SIGHT), n=48))
    cut(arm, cyl(5.3, y - 9, y + 9, c=(0, SIGHT), n=48))
    wheel = cyl(5.2, 6.2, 12.4, 'x', (y - 0.0, RAIL + 17), 28)
    for i in range(14):
        a = 2 * math.pi * i / 14
        cut(wheel, cyl(0.6, 5, 14, 'x', (y + 5.3 * math.cos(a), RAIL + 17 + 5.3 * math.sin(a)), 8))
    axle = cyl(2.2, -13.2, 13.2, 'x', (y, RAIL + 5.4), 24)
    screw = cyl(3.8, -15.4, -12, 'x', (y, RAIL - 1.4), 28)
    cut(screw, box((-20, -14.4), (y - 5, y + 5), (RAIL - 2.0, RAIL - 0.8)))
    return finish(merge('rear_sight', soften(base, 0.5), soften(arm, 0.4), soften(wheel, 0.2), axle, screw), 'rear_sight', (0, y, RAIL + 5.4), 40)


# --- Lower receiver

def receiver():
    top = SEAM - 0.12
    outline = [(20, top), (20, -22), (15, -28), (8.5, -30), (6.5, -36), (6.5, -69), (4.5, -71.5), (-66, -75.5), (-71, -74), (-73.5, -46), (-79, -42.5), (-137, -42.5), (-141, -47), (-150, -52), (-168, -52), (-178, -44), (-184, -36), (-187, -24), (-187, top)]
    body = side(outline, WIDE)
    # The well of the magazine is wider than the rest
    well = side([(7.5, -31), (7.5, -70), (5, -72.6), (-66.5, -76.6), (-71.5, -74.5), (-73.5, -47), (-70, -31)], WIDE + 1.3)
    join(body, soften(well, 1.0, 3, 30))
    tower = cyl(18.0, -196, REAR - 0.3, n=64)
    join(body, tower, side([(-196, 2), (-196, -16), (-186, -31), (-176.3, -31), (-176.3, 2)], 13))
    cut(body, cyl(17.2, REAR - 0.2, 30, n=64), cyl(12.6, -210, -170, n=48))
    # Inside: the well, room for the trigger and the hammer
    cut(body, box((-11.8, 11.8), (WELL - DEEP / 2 - 1.2, WELL + DEEP / 2 + 1.2), (-90, 0)), box((-8.8, 8.8), (-168, -76), (-37.5, 5)), box((-6.4, 6.4), (-60, -168), (-24, 5)), box((-3.8, 3.8), (-132, -104), (-60, -20)), box((-6.6, 6.6), (4, 30), (-40, 5)))
    for s in (-1, 1):
        lo = lambda a, b: sorted((s * a, s * b))
        cut(body, side(oval(-168, -80, -41, -38.8, 0.9), *lo(WIDE - 0.5, WIDE + 3)))          # a line along the bottom
    fence = join(side(oval(-83, -64, -44, -29, 6), WIDE - 1, WIDE + 3.4))                      # around the button of the magazine
    cut(fence, side(oval(-80, -67, -41.6, -31.4, 5), WIDE - 3, WIDE + 6))
    join(body, fence, side([(-66, -31.5), (-52, -31.5), (-40, -28), (-40, -25.4), (-66, -25.4)], WIDE - 1, WIDE + 1.6))
    cut(body, cyl(5.1, WIDE - 4, WIDE + 9, 'x', (-73.5, -36.5), 32))
    soften(body, 0.55, 2, 32)
    # Trigger guard, a flat bar between the well and the grip
    bar = LineString([(-69, -70.5), (-73, -73.6), (-128, -74.4), (-136, -73), (-141, -67), (-146, -54)]).buffer(1.7, 6, cap_style=2)
    guard = side(ring(bar), 6.2)
    nut = lathe([(14.8, -205), (17.9, -205), (17.9, -197.4), (14.8, -197.4)], 48)
    for i in range(8):
        a = 2 * math.pi * i / 8
        cut(nut, box((-2, 2), (-204, -198.4), (16.6, 22)) if i == 0 else turned(box((-2, 2), (-204, -198.4), (16.6, 22)), math.degrees(a), 'Y'))
    plate = side([(-197.6, 16), (-197.6, -30), (-195.8, -32), (-195.8, 16)], 14.4)
    cut(plate, cyl(14.7, -210, -190, n=48))
    return finish(merge('receiver', body, soften(guard, 0.7, 3), soften(nut, 0.3), soften(plate, 0.4)), 'receiver', smooth=40)


def pins():
    out = []
    for (y, z), r, up in (((9.5, -20.2), 4.2, 1.2), ((-164, -20.6), 4.2, 1.2), ((-99, -25.0), 2.5, 0.35), ((-121, -33.0), 2.5, 0.35)):
        for s in (-1, 1):
            head = lathe([(0, 0), (r, 0), (r, up * 0.6), (r * 0.84, up), (r * 0.4, up), (r * 0.34, up * 0.5), (0, up * 0.5)], 32)
            head.data.transform(Matrix.Translation((s * (WIDE - 0.04), y, z)) @ Matrix.Rotation(-s * math.pi / 2, 4, 'Z'))
            out.append(head)
        out.append(cyl(min(r, 2.4), -14, 14, 'x', (y, z), 20))
    return finish(merge('pins', *out), 'pins', smooth=40)


def selector():
    """Stands on automatic, where it points back. Forward is safe, up is single shots."""
    c = (-150.0, -27.0)
    lever = Polygon([(c[0] + 6, c[1] + 5.2), (c[0] - 6, c[1] + 4.6), (c[0] - 21, c[1] + 3.2), (c[0] - 22.5, c[1]), (c[0] - 21, c[1] - 3.2), (c[0] - 6, c[1] - 4.6), (c[0] + 6, c[1] - 5.2)]).buffer(-1, 6).buffer(1, 6)
    plate = side(ring(lever), -WIDE - 4.4, -WIDE - 0.9)
    for i in range(5):
        y = c[0] - 10 - i * 2.3
        cut(plate, box((-WIDE - 6, -WIDE - 3.8), (y - 0.5, y + 0.5), (c[1] - 8, c[1] + 8)))
    drum = cyl(6.0, -WIDE - 3.2, -WIDE + 1, 'x', c, 36)
    axle = cyl(4.6, -WIDE, WIDE + 1.1, 'x', c, 32)
    mark = side([(c[0] - 4.4, c[1] - 0.6), (c[0] + 1, c[1] - 0.6), (c[0] + 1, c[1] + 0.6), (c[0] - 4.4, c[1] + 0.6)], WIDE + 1.0, WIDE + 1.5)
    return finish(merge('selector', soften(join(plate, drum), 0.45, 2, 30), axle, mark), 'selector', (0, *c), 40)


def bolt_catch():
    """The paddle on the left side: the thumb slaps its upper half and the bolt slams home."""
    x = -WIDE
    paddle = side(oval(-83, -72.5, -29, -15.5, 2.4), x - 5.4, x - 1.0)
    for i in range(4):
        z = -26 + i * 2.8
        cut(paddle, box((x - 7, x - 4.8), (-90, -60), (z - 0.5, z + 0.5)))
    foot = side(oval(-81, -74.5, -44, -27, 1.6), x - 3.4, x - 0.6)
    hinge = side(oval(-85, -70.5, -34.6, -29.6, 1.6), x - 3.0, x + 1)
    return finish(merge('bolt_catch', soften(join(paddle, foot), 0.5), soften(hinge, 0.4)), 'bolt_catch', (x - 1.4, -77.5, -32), 40)


def mag_catch():
    button = cyl(4.7, WIDE - 4, WIDE + 3.0, 'x', (-73.5, -36.5), 32)
    for r in (3.5, 1.9):
        cut(button, cut(cyl(r, WIDE + 2.4, WIDE + 5, 'x', (-73.5, -36.5), 28), cyl(r - 0.7, WIDE + 1, WIDE + 6, 'x', (-73.5, -36.5), 28)))
    plate = side(oval(-81, -58, -40, -33, 3), -WIDE - 2.6, -WIDE - 1.4)
    return finish(merge('mag_catch', soften(button, 0.3), soften(plate, 0.3)), 'mag_catch', smooth=40)


def trigger():
    front = curve([(-111, -36), (-112.5, -46), (-114.5, -53), (-113.5, -60), (-109.5, -66.5)], 5)
    back = curve([(-111.8, -68.2), (-117, -62), (-119, -54), (-118.5, -46), (-122, -36)], 5)
    shoe = side(front + back + [(-126, -30), (-108, -30)], 3.1)
    return finish(soften(shoe, 1.0, 4, 40), 'trigger', (0, -121, -33), 50)


def hammer():
    body = side([(-94, -27), (-95, -14), (-90, -2), (-86, 0), (-84.5, -4), (-88, -8), (-88.5, -22), (-93, -31), (-100, -33), (-105, -28), (-104, -21), (-98, -19)], 4.6)
    turned(body, 0, 'X')
    join(body, cyl(4.8, -7.4, 7.4, 'x', (-99, -25), 28))
    springs = [coil(5.2, 0.7, *sorted((s * 5.0, s * 8.0)), 3, 'z', sides=6) for s in (-1, 1)]
    for o in springs:
        o.data.transform(Matrix.Translation((0, -99, -25)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    return finish(merge('hammer', soften(body, 0.4), *springs), 'hammer', (0, -99, -25), 45)


# --- Barrel, gas and the front sight

def barrel():
    outside = [(2.85, 367.4), (4.2, 368), (6.2, 368), (6.2, 356), (8.0, 354), (9.4, 352), (9.4, 290), (7.7, 286), (7.7, 262), (9.4, 258), (9.4, 214), (8.6, 210), (8.6, 70), (11.6, 60), (11.6, 40), (15.8, 38), (15.8, FRONT + 0.2), (9.8, FRONT + 0.1), (9.8, 0.4), (8.9, 0), (5.6, 0), (4.9, 1), (4.6, 36), (3.3, 38.5), (2.85, 46), (2.85, 60)]
    body = lathe(outside, 72)
    bm = bmesh.new()   # close the bore between the mouth and the chamber
    bm.from_mesh(body.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) == 72], context='FACES_ONLY')
    bmesh.ops.bridge_loops(bm, edges=[e for e in bm.edges if len(e.link_faces) == 1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(body.data)
    bm.free()
    # The ring that presses the handguard forward
    delta = lathe([(16, FRONT + 0.4), (21.4, FRONT + 1.4), (22.2, FRONT + 4), (20.6, GUARD[0] - 1), (16, GUARD[0] - 1)], 64)
    for i in range(24):
        a = 2 * math.pi * i / 24
        cut(delta, cyl(0.9, FRONT, FRONT + 8, c=(22.4 * math.cos(a), 22.4 * math.sin(a)), n=10))
    return finish(merge('barrel', body, soften(delta, 0.25, 2, 35)), 'barrel', smooth=34)


def flash_hider():
    body = lathe([(3.9, 354.2), (9.2, 354.2), (9.8, 355), (9.8, 361), (10.9, 363), (10.9, 396.5), (9.9, 398), (8.2, 398), (7.9, 397), (7.9, 371), (3.9, 368.4)], 56)
    for i in range(5):   # closed below, so that no dust is thrown up
        a = math.radians(-54 + 54 * i)
        slot = box((-1.7, 1.7), (369, 391), (5, 16))
        cut(body, turned(slot, math.degrees(a), 'Y'))
    for s in (-1, 1):
        cut(body, box(sorted((s * 8.9, s * 14)), (355.6, 361), (-20, 20)))
    return finish(soften(body, 0.3, 2, 32), 'flash_hider', smooth=36)


def gas_block():
    f = Field(16, (200, 256), (-30, 50), 0.32)
    out = np.hypot(f.x, f.z)
    collars = np.minimum(np.maximum(out - 13.0, np.abs(f.y - 214) - 6.2), np.maximum(out - 13.0, np.abs(f.y - 240) - 5.2))
    web = f.slab(rounded([(208, 6), (246, 6), (244, 16), (237, 47), (217, 47), (212, 30), (208, 22)], 1.6), 6.9 - 1.6 * ease(16, 40, f.z), 2.0)
    d = blend(collars, web, 2.4)
    d = without(d, f.slab(rounded([(219, 17), (236, 17), (231, 38), (221, 38)], 2.5), 40, 0.5), 1.0)      # the opening of the frame
    lug = f.slab(rounded([(236, -10), (246, -10), (244, -22), (238, -22)], 1.5), 4.6, 1.2)
    d = blend(d, lug, 1.6)
    d = np.maximum(d, 8.9 - out)
    d = np.maximum(d, f.z - 45.0)
    return moulded(f, d, 8000, 'gas_block')


def front_sight():
    """Two ears around the post. A part of its own, so that it can be hidden under other sights."""
    f = Field(14, (206, 250), (40, 78), 0.25)
    wing = f.slab(rounded([(217, 44), (237, 44), (236.5, 58), (234.5, 74), (222, 74), (219.5, 60)], 1.6), 9.2, 0.9)
    inner = 5.4 - 1.8 * ease(56, 44, f.z)
    ears = np.maximum(wing, inner - f.x)
    ears = np.maximum(ears, f.x - (5.4 + 3.6 * ease(43, 60, f.z)))
    foot = f.slab(rounded([(217, 42), (237, 42), (237, 50.5), (217, 50.5)], 1.0), 6.6, 1.0)
    d = blend(ears, foot, 1.4)
    out = np.hypot(f.x, f.y - 227)
    post = np.minimum(np.maximum(out - 0.95, np.abs(f.z - (SIGHT - 7)) - 7), np.maximum(out - 2.8, np.abs(f.z - 51.5) - 1.8))
    d = np.minimum(d, post)
    d = np.maximum(d, 45.05 - f.z)
    return moulded(f, d, 6500, 'front_sight')


def gas_tube():
    return finish(tube([(0, -6, 17.4), (0, 24, 17.4), (0, 60, 17.4), (0, 90, 15.2), (0, 130, 15.2), (0, 212, 15.2)], 2.3, 16), 'gas_tube', smooth=60)


def sling_loop():
    path = [(x, y, z) for x, y, z in ((-9, 241, -21), (9, 241, -21), (12.5, 242, -24), (13, 246, -31), (10, 248, -36), (-10, 248, -36), (-13, 246, -31), (-12.5, 242, -24))]
    return finish(tube(path, 1.5, 10, True), 'sling_loop', smooth=60)


# --- Handguard: four rails, covers on both sides

def handguard():
    a, b = GUARD
    core = [(x, z + 0.8) for x, z in ((-9.6, -20), (9.6, -20), (18.4, -10.5), (18.4, 10.5), (12.6, 22), (-12.6, 22), (-18.4, 10.5), (-18.4, -10.5))]
    body = prism(core, a, b, 'y')
    cut(body, cyl(15.6, a - 5, b + 5, c=(0, 1.4), n=48))
    for s in (-1, 1):
        for i in range(8):   # holes that let the heat out, on the slopes between the rails
            y = a + 16 + i * 19.4
            for lean, z in ((47, -14.5), (-59, 16.6)):
                hole = cyl(3.0, 8, 26, 'x', (0, 0), 20)
                hole.data.transform(Matrix.Diagonal((1, 2.0, 1, 1)))
                turned(hole, lean, 'Y')
                cut(body, moved(hole, 0, y, 0) if s > 0 else moved(turned(hole, 180, 'Z'), 0, y, 0))
    soften(body, 0.5, 2, 30)
    rails = [rail(a + 0.5, b - 0.5, RAIL), rail(a + 4, b - 2, 27.0, 180), rail(a + 4, b - 2, 25.0, 90, (0, 0.8)), rail(a + 4, b - 2, 25.0, -90, (0, 0.8))]
    return finish(merge('handguard_lower', body, *[soften(o, 0.25, 2, 30) for o in rails]), 'handguard_lower', smooth=40)


def panels():
    """Covers of the side rails, so that the hand does not hold sharp edges."""
    out = []
    for s in (-1, 1):
        y0, y1 = GUARD[0] + 8, GUARD[1] - 26
        shape = [(9, -11.6), (22.0, -11.6), (26.6, -8.4), (27.6, -4), (27.6, 5.6), (26.6, 10), (22.0, 13.2), (9, 13.2)]
        o = prism(shape, y0, y1, 'y')
        cut(o, prism([(0, -7.4), (19.4, -7.4), (19.4, -10.2), (22.8, -10.2), (25.3, -8.0), (25.3, 9.6), (22.8, 11.8), (19.4, 11.8), (19.4, 9.0), (0, 9.0)], y0 - 5, y1 + 5, 'y'))
        cut(o, box((5, 19.0), (y0 - 5, y1 + 5), (-30, 30)))
        for i in range(int((y1 - y0 - 10) // 5)):   # ribs across
            y = y0 + 7 + i * 5
            cut(o, box((26.9, 30), (y - 1.1, y + 1.1), (-6.4, 8)))
        soften(o, 0.45, 2, 30)
        if s < 0:
            turned(o, 180, 'Z', (0, (y0 + y1) / 2, 0))
        out.append(o)
    return finish(merge('handguard_panels', *out), 'handguard_panels', smooth=40)


# --- Moving parts

def bolt_carrier():
    body = lathe([(9.8, -14), (11.8, -14), (12.5, -15), (12.5, -96), (11.4, -98), (11.4, -120), (12.5, -122), (12.5, -174), (11.8, -175), (0, -175)], 56)
    join(body, box((-3.6, 3.6), (-92, -30), (9, 18.0)))
    cut(body, cyl(9.7, -60, 0, n=48), box((-9, 9), (-112, 0), (-30, -8.6)), box((-4.9, 4.9), (-140, -72), (-30, 4)))
    key = lathe([(1.8, -4), (3.6, -4), (3.9, -5), (3.9, -34), (0, -34)], 24, (0, 17.0))
    for i in range(6):   # serrations for the forward assist
        cut(body, box((9.6, 14), (-104 + i * 3.4 - 0.7 - 13, -104 + i * 3.4 + 0.7 - 13), (0, 9)))
    screws = [cyl(2.0, 17, 18.7, 'z', (0, y), 16) for y in (-48, -74)]
    return finish(merge('bolt_carrier', soften(body, 0.4, 2, 32), key, *screws), 'bolt_carrier', smooth=40)


def bolt():
    body = lathe([(0, 0.2), (5.0, 0.2), (5.4, -0.4), (7.4, -0.8), (7.4, -8), (6.4, -9), (6.4, -16), (9.0, -17), (9.0, -34), (0, -34)], 40)
    for i in range(8):
        if i == 0:
            continue                                                   # the claw is there
        lug = box((6.6, 9.4), (-7.6, -0.8), (-1.75, 1.75))
        join(body, turned(lug, 45 * i, 'Y'))
    claw = box((5.4, 8.8), (-15, 0.4), (-1.9, 1.9))
    return finish(merge('bolt', soften(body, 0.25), soften(claw, 0.25)), 'bolt', smooth=40)


def recoil():
    """The buffer behind the carrier and its spring in the tube of the stock."""
    buffer = lathe([(0, -176), (11.6, -176), (12.2, -177), (12.2, -181), (9.0, -182.5), (9.0, -246), (8.2, -248), (0, -248)], 40)
    return (finish(buffer, 'recoil_buffer', smooth=40), finish(coil(10.9, 0.85, -360, -182, 25, sides=8, steps=26), 'recoil_spring', (0, -360, 0), 180))


# --- Stock and grip

def buffer_tube():
    body = lathe([(12.6, -190), (14.5, -190), (14.5, -363), (13.6, -365), (0, -365), (0, -362.5), (12.6, -362.5)], 56)
    keel = side([(-206, -10), (-206, -17.6), (-364, -17.6), (-364, -10)], 4.6)
    cut(keel, cyl(13.8, -400, -100, n=48))
    for i in range(6):   # holes for the pin of the stock
        cut(keel, cyl(2.6, -30, -16.2, 'z', (0, -232 - i * 17), 20))
    return finish(merge('buffer_tube', body, soften(keel, 0.4)), 'buffer_tube', smooth=38)


def stock():
    f = Field(28, (-437, -238), (-126, 26), 0.6)
    out = np.hypot(f.x, f.z)
    sleeve = np.maximum(out - 18.0 - 0.6 * ease(-300, -400, f.y), np.maximum(f.y + 246, -430 - f.y))
    keel = f.slab(rounded([(-246, -8), (-246, -24), (-252, -27), (-420, -30), (-420, -8)], 2), 9.0, 3.5)
    # The web narrows between the tube and the heel
    web = f.slab(rounded([(-262, -14), (-268, -29), (-330, -42), (-392, -92), (-404, -116), (-428, -116), (-428, -14)], 3.0), 9.6 + 5.4 * ease(-350, -418, f.y), 4.0)
    plate = f.slab(rounded([(-414, 18), (-433, 18), (-433, -112), (-428, -119), (-408, -119), (-404, -108), (-414, -80)], 2.4), 17.6 + 1.0 * ease(-20, 10, f.z) - 1.8 * ease(-60, -115, f.z), 5.0)
    d = blend(blend(blend(sleeve, keel, 5.0), web, 7.0), plate, 6.0)
    d = sanded(d, 1.2)
    # Hollows of the sides, a slot for the sling and the opening for the tube
    dent = f.slab(rounded([(-300, -23), (-396, -23), (-396, -78), (-340, -36)], 4.0), 60, 0.5)
    d = without(d, np.maximum(dent, 7.4 + 3.4 * ease(-350, -400, f.y) - f.x), 1.2)
    d = without(d, f.slab(rounded([(-399, -84), (-409, -84), (-411, -106), (-405, -106)], 2.6), 60, 0.5), 1.2)
    d = without(d, f.slab(rounded([(-377, -23), (-392, -23), (-392, -29), (-377, -29)], 2.6), 60, 0.5), 1.0)
    d = without(d, np.maximum(out - 14.8, -366 - f.y), 0.5)
    d = without(d, np.maximum(np.maximum(f.x - 5.0, -18.0 - f.z), np.maximum(f.z, -366 - f.y)), 0.4)
    return moulded(f, d, 15000, 'stock', smooth=55)


def stock_metal():
    """The lever that lets the stock slide, and the grooved pad at its end."""
    lever = side(ring(rounded([(-262, -26), (-318, -33), (-322, -38), (-316, -39.5), (-268, -33.5), (-260, -30.5)], 1.2)), 6.4)
    pin = cyl(1.7, -10.4, 10.4, 'x', (-296, -31.5), 20)
    pad = Field(24, (-442, -428), (-122, 24), 0.45)
    d = pad.slab(rounded([(-431, 18.5), (-436.4, 17), (-437.2, 10), (-437.2, -106), (-435, -116), (-431, -118)], 1.4), 17.8, 3.4)
    groove = np.abs(((pad.z + 200) % 5.0) - 2.5) - 0.9
    d = without(d, np.maximum(np.maximum(groove, pad.y + 436.2), np.maximum(pad.z - 12, -108 - pad.z)), 0.3)
    v, t = pad.mesh(d)
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=9000)
    return finish(merge('stock_metal', soften(lever, 0.5), pin, add('pad', v, t)), 'stock_metal', smooth=42)


def grip():
    f = Field(22, (-238, -128), (-152, -36), 0.42)
    front = curve([(-145, -50), (-146.5, -58), (-150.5, -70), (-153.5, -80), (-155, -85), (-161.5, -92), (-167.5, -106), (-175, -124), (-180.5, -139)], 6)
    back = curve([(-225, -138.5), (-220.5, -124), (-212, -103), (-203, -82), (-195.5, -66), (-191.5, -57), (-192.5, -49), (-198, -43.5)], 6)
    outline = Polygon([(-150, -44), *front, *back, (-190, -40)]).buffer(0)
    wide = 13.4 + 1.4 * ease(-70, -100, f.z) - 0.8 * ease(-120, -140, f.z)
    d = f.slab(outline, wide, 9.0 - 5.0 * ease(-126, -138, f.z))
    d = sanded(d, 1.8)
    d = np.maximum(d, -139.5 - f.z)
    d = without(d, np.maximum(f.x - WIDE - 0.15, np.maximum(-52.2 - f.z, -(f.y + 178.5))), 0.0)    # under the receiver
    # Shallow lines across the back and a step between the fingers in front
    groove = np.abs(((f.z + 0.35 * f.y + 400) % 4.4) - 2.2) - 0.7
    area = f.slab(rounded([(-186, -66), (-196, -66), (-222, -132), (-210, -132)], 3), 60, 0.5)
    d = without(d, np.maximum(np.maximum(groove, area), -(d + 0.7)), 0.3)
    return moulded(f, d, 14000, 'grip', smooth=45)


# --- Magazine: straight in the well, then it bends forward. `place` turns (depth 0 front to 1 back, way down in mm) into the side view

TOP, STRAIGHT, BEND, LONG = -8.6, 78.0, 330.0, 180.0


def place(u, s):
    a = max(0.0, s - STRAIGHT) / BEND
    y, z = WELL, TOP - min(s, STRAIGHT)
    if a:
        y, z = y + BEND * (1 - math.cos(a)), z - BEND * math.sin(a)
    return np.array([y + DEEP * (0.5 - u) * math.cos(a), z + DEEP * (0.5 - u) * math.sin(a)]), a


def magazine():
    bar = lambda a, b, soft, u: ease(a - soft, a, u) * ease(b + soft, b, u)
    across = np.unique(np.r_[np.linspace(0, 0.05, 6), np.linspace(0.05, 0.95, 60), np.linspace(0.95, 1, 6)])

    def half(s):
        """Half of the width over the depth: long ribs pressed into the sides, narrow lips."""
        ribs = sum(bar(c - 0.022, c + 0.022, 0.025, across) for c in (0.24, 0.42, 0.6, 0.78)) * ease(72, 78, s) * ease(LONG - 8, LONG - 14, s)
        return 11.1 + 0.8 * ribs + 0.5 * bar(0.86, 0.93, 0.02, across) * ease(14, 18, s)

    def loft(ways, k, r, wide):
        verts, n = [], 2 * len(across)
        for s in ways:
            edge = np.minimum(across, 1 - across) * (DEEP - 2 * k)
            w = wide(s) - k - r + np.sqrt(np.maximum(r * r - np.maximum(r - edge, 0) ** 2, 0))
            pts = [place((k + v * (DEEP - 2 * k)) / DEEP, s)[0] for v in across]
            verts += [(x, *p) for x, p in zip(w, pts)] + [(-x, *p) for x, p in zip(w[::-1], pts[::-1])]
        faces = [range(n), range((len(ways) - 1) * n, len(ways) * n)]
        faces += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(ways) - 1) for i in range(n)]
        return add('mag', verts, faces)
    ways = np.unique(np.r_[np.linspace(-1, 20, 7), np.linspace(20, 70, 6), np.linspace(70, 80, 8), np.linspace(80, LONG - 16, 24), np.linspace(LONG - 16, LONG - 6, 9), LONG])
    body = loft(ways, 0, 1.8, half)
    cut(body, loft(np.r_[-4, 1, np.linspace(9, LONG + 4, 24)], 0.9, 1.2, lambda s: np.full(len(across), 11.1 if s > 5 else 5.6)))   # the lips lean in over the rounds
    front = [tuple(place(u, s)[0]) for u, s in ((-0.3, -8), (0.3, -8), (0.3, 5), (0.12, 10), (-0.3, 10))]
    cut(body, prism(front, -30, 30))                                                                                      # open in front for the bullets
    cut(body, side(oval(-62, -57, -40.5, -33, 1.5), -30, -9))                                                              # the catch goes in there
    body = finish(body, 'mag_body', smooth=48)

    def slab_at(a, b, half, u0, u1, name):
        return hull([(half * x, *place(u, s)[0]) for x in (-1, 1) for s in (a, b) for u in np.linspace(u0, u1, 9)], name)
    floor = slab_at(LONG - 0.2, LONG + 2.2, 12.6, -0.02, 1.02, 'floor')
    join(floor, slab_at(LONG - 5, LONG + 1, 12.2, -0.012, 1.012, 'floor'))
    floor = finish(soften(floor, 0.5, 2, 30), 'mag_floor', smooth=40)
    top = 5.6
    follower = slab_at(top + 4.6, top + 9, 9.2, 0.04, 0.96, 'follower')
    join(follower, slab_at(top + 0.6, top + 6, 4.2, 0.1, 0.94, 'follower'), slab_at(top + 8, top + 20, 8.4, 0.05, 0.14, 'follower'), slab_at(top + 8, top + 20, 8.4, 0.86, 0.95, 'follower'))
    follower = finish(soften(follower, 0.6, 2, 30), 'mag_follower', (0, *place(0.5, top)[0]), 40)
    path, turns, a, b = [], 12, top + 10, LONG - 1.4
    for i in range(turns * 26 + 1):
        t = i / (turns * 26)
        g = 2 * math.pi * turns * t
        h = min(max((t * turns - 0.8) / (turns - 1.6), 0), 1)
        k = max(abs(math.cos(g)), abs(math.sin(g))) ** 0.6
        path.append((7.8 * math.cos(g) / k, *place(0.5 + 0.37 * math.sin(g) / k, a + (b - a) * h)[0]))
    spring = finish(tube(path, 0.6, 7), 'mag_spring', (0, *place(0.5, LONG)[0]), 180)
    return body, floor, follower, spring


FIRST, PITCH = 4.9, 4.87


def stack(count=30):
    """Places of the rounds in a full magazine, the first on top: the base of the case as (x, y, z) and how far the round is turned about X."""
    out = []
    for i in range(count):
        s = FIRST + (0 if i == 0 else PITCH * i + 0.6)
        p, angle = place(1 - 1.5 / DEEP, s)
        out.append(((0.0 if i == 0 else (4.95 if i % 2 else -4.95) * (0.8 if i == 1 else 1), *p), angle))
    return out


def follows(count=30):
    """Where the follower is with n rounds over it, as curves for mechanics.js: down, forward in mm, turned in degrees."""
    zero, rows = place(0.5, 5.6)[0], []
    for n in range(count + 1):
        p, a = place(0.5, 5.6 + (0 if n == 0 else 1.2 if n == 1 else PITCH * (n - 1) + 1.8))
        rows.append((n, round(float(zero[1] - p[1]), 1), round(float(p[0] - zero[0]), 1), round(math.degrees(a), 1)))
    return rows


# --- The 5.56 x 45 round. Origin at the base of the case, the bullet points to the muzzle

def cartridge():
    mouth = 44.7
    outside = [(0.0, 0.35), (2.4, 0.35), (2.4, 0.0), (4.5, 0.0), (4.78, 0.35), (4.78, 1.1), (4.2, 1.6), (4.2, 2.3), (4.75, 3.1), (4.5, 36.5), (4.35, 37.2), (3.35, 39.2), (3.22, 39.9), (3.2, mouth)]
    full = lathe(outside + [(2.92, mouth), (2.9, 36), (0, 34)], 56)
    nose = [(2.86, 38), (2.86, 46.2), (2.74, 48), (2.45, 50.4), (2.05, 52.6), (1.55, 54.7), (1.0, 56.4), (0.55, 57.2), (0.3, 57.4), (0, 57.4)]
    bullet = lathe([(0, 38)] + nose, 56)
    primer = lathe([(0, 0.12), (1.9, 0.12), (2.2, 0.36), (2.2, 1.4), (0, 1.4)], 40)
    fired = lathe([(0, 0.9), (0.5, 0.75), (0.9, 0.35), (1.1, 0.18), (1.9, 0.12), (2.2, 0.36), (2.4, 0.4), *outside[2:], (2.95, mouth), (2.95, 39.8), (4.1, 36.8), (4.3, 6), (1, 4.6), (0, 4.6)], 56)
    return [finish(o, n, smooth=32) for o, n in ((full, 'case'), (primer, 'primer'), (bullet, 'bullet'), (fired, 'case_fired'))]


def markings():
    """Made up name and number, the three words by the selector."""
    out = []
    put = lambda string, size, s, y, z, x=WIDE + 0.03: out.append(on_side(text(string, size), s, s * x, y, z))
    put('DEADSTUNT', 6.0, -1, -33, -45, WIDE + 1.33)
    put('CARBINE  CAL 5.56 MM', 3.0, -1, -33, -52, WIDE + 1.33)
    put('DS 004 026', 3.4, -1, -33, -61, WIDE + 1.33)
    put('SEMI', 2.7, -1, -150, -16.6)
    put('SAFE', 2.7, -1, -134, -27)
    put('AUTO', 2.7, -1, -179, -27)
    put('AUTO', 2.6, 1, -161, -27)
    return finish(merge('markings_receiver', *out), 'markings_receiver', smooth=0)
