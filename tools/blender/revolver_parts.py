"""Every part of the R8 revolver in .357 Magnum with eight chambers and a 5 inch barrel, a game model by its looks. The inside is made up and simplified so that it reads well when the cylinder is out.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the face the rounds stand on.
Drawn from published sizes: 267 mm long, a cylinder for eight .357 rounds, a 127 mm barrel in a slab sided shroud with a rail under it. No picture was traced."""
import math

import numpy as np
import shapely
from scipy.interpolate import CubicSpline
from shapely.geometry import Polygon
from skimage.measure import marching_cubes

from sdf import Field, blend, ease, rounded, without
from shapes import *
from sights_parts import PITCH

CHAMBERS, CIRCLE, AXIS = 8, 15.2, -15.2     # the chambers stand on a circle, its middle is under the bore
ROUND, LENGTH = 21.8, 41.0                  # radius and length of the cylinder
CRANE = (-7.0, -36.0)                       # the pin the crane swings on (x, z)
OPEN = (CRANE[0] - (AXIS - CRANE[1]), CRANE[1] - CRANE[0])   # the axis of the cylinder when it is out, a quarter of a turn
HAMMER, TRIGGER = (-27.0, -24.0), (1.0, -40.0)
MUZZLE, STROKE = 170.0, 27.0
SIGHT = 19.6


def curve(points, steps=8):
    p = np.array(points, float)
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    return [tuple(v) for v in CubicSpline(t, p)(np.linspace(0, t[-1], len(p) * steps))]


def outline(shape):
    return list(shape.exterior.coords)[:-1]


def spot(i, r=CIRCLE):
    """Middle of a chamber (x, z). Number 0 is on top, the next ones follow clockwise as the shooter sees them."""
    a = 2 * math.pi * i / CHAMBERS
    return r * math.sin(a), AXIS + r * math.cos(a)


class Whole(Field):
    """A field where the two sides may differ: `side` is the real x, `x` only how far from the middle."""
    def __init__(self, x, y, z, step):
        super().__init__(x, y, z, step)
        line = np.arange(-math.ceil(x / step), math.ceil(x / step) + 1, dtype=np.float32) * step
        self.first, self.shape = float(line[0]), (len(line), *self.shape[1:])
        self.side = line.reshape(-1, 1, 1)
        self.x = np.abs(self.side)

    def mesh(self, d):
        verts, faces, _, _ = marching_cubes(np.array(np.broadcast_to(d, self.shape), order='C'), 0.0, spacing=(self.step,) * 3)
        verts += np.array([self.first, self.low[1], self.low[2]], np.float32)
        return verts, faces[:, ::-1]

    def bar(self, polygon, a, b):
        """An (x, z) outline pulled along the barrel."""
        shapely.prepare(polygon)
        xx, zz = np.meshgrid(self.side.ravel(), self.z.ravel(), indexing='ij')
        points = shapely.points(xx.ravel(), zz.ravel())
        edge = shapely.distance(polygon.boundary, points)
        flat = np.where(shapely.contains(polygon, points), -edge, edge).astype(np.float32).reshape(len(xx), 1, -1)
        return np.maximum(flat, np.abs(self.y - (a + b) / 2) - (b - a) / 2)

    def tube(self, r, a, b, x=0.0, z=0.0):
        return np.maximum(np.hypot(self.side - x, self.z - z) - r, np.abs(self.y - (a + b) / 2) - (b - a) / 2)


# --- Frame

BACK = curve([(-14, 14.5), (-17, 9), (-25, 3.5), (-36, -2.5), (-47, -9), (-55.5, -15.5)], 6) + curve([(-57, -19.5), (-56, -27), (-57.5, -36), (-62, -56), (-69, -80), (-76, -104)], 6)
BODY = [(55.5, 14.5), *BACK, (-64, -110), (-46, -62), (-33, -48), (0, -45.5), (40, -45.5), (50, -43.5), (55.5, -38)]
WINDOW = [(0, 7.4), (42.8, 7.4), (42.8, -37.6), (0, -37.6)]
# The guard: outside, inside
GUARD = curve([(50, -40), (49, -50), (43, -61), (32, -69), (18, -72.5), (0, -72.5), (-16, -70.5), (-28, -65)], 6) + [(-38, -60), (-30, -42)]
HOLE = curve([(40, -46.5), (43.2, -50), (38.5, -58.5), (29, -65.2), (17, -68.6), (0, -68.8), (-14, -67), (-23, -61), (-24.5, -54), (-20, -48), (-6, -46), (18, -46), (40, -46.5)], 6)[:-1]
YOKE = [(-9.2, -41.0), (-3, -41.4), (2.5, -36.5), (7.4, -17), (6.4, -10), (0, -7.6), (-6, -9), (-9.2, -13.5)]   # (x, z)


def frame(step=0.3):
    f = Whole(23, (-80, 60), (-114, 18), step)
    y, z = f.y, f.z
    around = np.hypot(f.side, z - AXIS)
    body = f.slab(rounded(BODY, 1.2), 8.6 - 1.6 * ease(-45, -55, y) - 1.2 * ease(9, 13, z), 2.0)
    guard = f.slab(rounded(GUARD, 1.2), 5.6 + 2.4 * ease(-52, -43, z), 2.4)
    d = blend(body, guard, 3.0)
    # The shield behind the cylinder, round like it, flows back into the frame
    back = ease(-3, -22, y)
    shield = np.maximum(around - (20.6 - 9.5 * back ** 1.4), np.maximum(y, -24 - y))
    shield = np.maximum(shield, z - 9.5)
    d = blend(d, shield, 3.2)
    # Scooped out on the left, so that cases and the speedloader get past it when the cylinder is out
    d = without(d, np.maximum(np.hypot(f.side - OPEN[0], z - OPEN[1]) - 21.4, y + 1.6 - 1.6 * ease(-9, -7, f.side)), 0.8)
    d = without(d, f.flat(Polygon(WINDOW)), 0.3)
    d = without(d, f.flat(rounded(HOLE, 1.0)), 1.6)
    d = np.maximum(d, y - 55.4)
    # The crane lies in the front, open to the left
    yoke = Polygon(YOKE).buffer(0.2).union(shapely.box(-30, -41.2, -8, -13.3))
    d = without(d, f.bar(yoke, 42, 53.6), 0.1)
    d = without(d, f.tube(4.7, 40, 57, CRANE[0], CRANE[1]), 0.1)
    d = without(d, f.tube(4.6, 40, 60, 0, AXIS), 0.1)                     # the rod goes through
    # Behind the cylinder: the ratchet, the firing pin and a slope the ratchet slides over when the cylinder comes in
    d = without(d, f.tube(7.4, -3.2, 2, 0, AXIS), 0.2)
    ramp = np.maximum(np.maximum(np.abs(z - AXIS) - 7.2, f.side), np.maximum(-(y + 0.4 - f.side * -0.13 + 2.6), y - 2))
    d = without(d, ramp, 0.2)
    d = without(d, f.tube(1.3, -20, 2, 0, 0), 0.1)
    # The slot of the hammer, the opening for the trigger
    slot = np.maximum(f.x - 3.7, np.maximum(f.flat(Polygon([(-13, 40), (-13, -6), (-20, -34), (-33, -34), (-46, -12), (-46, 40)])), -100))
    d = without(d, slot, 0.3)
    d = without(d, f.slab(Polygon([(-10, -30), (18, -30), (18, -52), (-10, -52)]), 3.3, 0.6), 0.3)
    # A channel for the sight on the strap, a flat side plate seam on the right
    d = without(d, f.box((-1, 1.2), (-20, 60), (13.6, 20)), 0.1)
    seam = np.abs(f.flat(rounded([(-8, 2), (-22, -4), (-40, -17), (-44, -30), (-30, -40), (-3, -43), (-3, -10)], 3)))
    d = np.maximum(d, -np.maximum(seam - 0.16, np.maximum(8.15 - f.side, -20)))
    return f.mesh(d)


# --- Rubber grip with a place for every finger

GRIP = curve([(-53, -18), (-59, -25), (-61.5, -35), (-63.5, -46), (-68.5, -60), (-75.5, -79), (-83, -98), (-90, -113), (-95, -121)], 6) + curve([(-94.5, -126.5), (-86, -131), (-72, -134.5), (-58, -135), (-48, -132)], 5) \
    + curve([(-44, -127), (-45, -119), (-42, -111), (-38.5, -104.5), (-40, -96), (-37, -88), (-33.5, -82), (-35, -74), (-32.5, -67.5), (-28.5, -61), (-27.5, -54), (-30, -48)], 6) + curve([(-35, -43), (-42, -37), (-46.5, -29), (-49, -21)], 5)


def grips(step=0.3):
    f = Whole(20, (-100, -10), (-139, -12), step)
    along = (f.y + 60) * 0.42 - (f.z + 80) * 0.9          # down along the grip
    wide = 12.6 + 3.6 * ease(-32, 10, along) - 1.2 * ease(22, 44, along) + 1.0 * ease(44, 54, along)
    d = f.slab(rounded(GRIP, 1.0), wide, 7.0)
    # A palm swell and a flat field with grains
    swell = np.hypot((f.y + 60) / 17, (f.z + 82) / 26)
    d = d - 1.1 * ease(1, 0, swell)
    field = ease(0, -0.6, f.flat(FIELD))
    d = d + 0.35 * field * ease(9, 11, f.x)
    return f.mesh(d)


FIELD = rounded([(-52, -42), (-58, -48), (-67, -66), (-78, -92), (-84, -108), (-55, -114), (-50, -96), (-44, -74), (-40, -58), (-43, -48)], 4)
MEDAL = (-47.5, -52.0)


def grains(v):
    p = shapely.points(v[:, 1], v[:, 2])
    return {'grip_side': ease(0.1, 0.9, np.where(shapely.contains(FIELD, p), shapely.distance(FIELD.boundary, p), 0)) * (np.abs(v[:, 0]) > 10)}


def screw(c, x, r=2.4):
    """A slotted head on the right side."""
    head = lathe([(0, 0), (r, 0), (r, 0.4), (r * 0.86, 0.75), (0, 0.75)], 32)
    cut(head, box((-r, r), (0.35, 2), (-0.35, 0.35)))
    head.data.transform(Matrix.Translation((x, *c)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.radians(20 + c[0] * 7), 4, 'Y'))
    return head


def pins():
    out = [screw(c, 8.3) for c in ((-33, -14), (-8, -37))] + [screw((49, -41), 7.4, 1.9), cyl(1.5, -8.7, 8.7, 'x', (-13.5, -34), 20), cyl(1.4, -6.5, 6.5, 'x', (24, -43), 20)]
    return finish(merge('pins', *out), 'pins', smooth=40)


# --- Barrel in its shroud

def barrel():
    half = [(3.0, -27.4), (6.6, -26.2), (7.6, -23.5), (7.6, -11), (9.3, -6.5), (9.3, 6.5), (7.4, 11.2), (5.2, 14.5)]
    body = prism(half + [(-x, z) for x, z in reversed(half)], 55.3, MUZZLE, 'y')
    side = [(55, 15), (163, 15), (MUZZLE - 0.6, 10), (MUZZLE - 0.6, -9), (166, -13), (152, -27.6), (60, -27.6), (55, -24)]
    keep(body, prism(side, -20, 20))
    # Long hollows along both sides make it lighter, the rod lies in a channel that is open to the left
    for s in (-1, 1):
        for a, b in ((66, 92), (98, 124), (130, 153)):
            hollow = Polygon([(a, 9.4), (b, 9.4), (b + 3, 4.4), (a + 3, 4.4)]).buffer(-0.9, 6).buffer(0.9, 6)
            cut(body, prism(outline(hollow), *sorted((s * 7.6, s * 14))))
    cut(body, cyl(4.9, 50, 97, c=(0, AXIS), n=48), box((-20, 0), (50, 97), (AXIS - 4.9, AXIS + 4.9)))
    # A rail for a light under the front
    rail = [(5.0, -26), (5.0, -28.2), (7.6, -30.0), (7.6, -31.0), (5.6, -33.0)]
    rail = prism(rail + [(-x, z) for x, z in reversed(rail)], 104, 150, 'y')
    for i in range(4):
        cut(rail, box((-20, 20), (109.5 + i * PITCH, 109.5 + i * PITCH + 5.2), (-40, -30.0)))
    join(body, rail)
    # Grooves on top against glare
    for i in range(5):
        cut(body, box((-3.2 + i * 1.6 - 0.35, -3.2 + i * 1.6 + 0.35), (56, 149), (14.0, 20)))
    tube = lathe([(5.4, 42.0), (8.2, 42.0), (8.2, 60), (5.4, 60)], 64)   # its end is seen in the window
    muzzle = lathe([(0, 160), (6.9, 160), (6.9, MUZZLE - 0.2), (6.3, MUZZLE + 0.4), (0, MUZZLE + 0.4)], 64)
    for part in (body, muzzle):
        cut(part, cyl(4.62, 30, 200, n=64))
    cut(body, lathe([(0, MUZZLE - 2.2), (6.9, MUZZLE - 2.2), (8.6, MUZZLE + 1), (0, MUZZLE + 1)], 64))
    n, m, verts, faces = 60, 60, [], []
    for j in range(m + 1):
        y, twist = 42 + (MUZZLE - 0.6 - 42) * j / m, 2 * math.pi * 0.27 * j / m
        for i in range(n):
            a = 2 * math.pi * i / n
            r = 4.62 - 0.2 * (0.5 + 0.5 * math.tanh(6 * math.cos(5 * a)))
            verts.append((r * math.cos(a + twist), y, r * math.sin(a + twist)))
    faces = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(m) for i in range(n)]
    bore = add('bore', verts, faces)
    p = bore.data.polygons[0]
    if p.normal.dot(Vector((p.center.x, 0, p.center.z))) > 0:
        bore.data.flip_normals()
    cut(tube, cyl(4.62, 30, 70, n=64))
    return finish(merge('barrel', soften(body, 0.6, 3, 28), soften(tube, 0.4), soften(muzzle, 0.4), bore), 'barrel', smooth=40)


def front_sight():
    post = prism([(136, 13.6), (162, 13.6), (161, 15.4), (158, SIGHT - 0.4), (156.6, SIGHT), (153.5, SIGHT), (140, 15.2), (136, 14.8)], -1.6, 1.6)
    return finish(soften(post, 0.25), 'front_sight', smooth=40)


def insert():
    """The coloured part of the front sight that looks at the shooter."""
    a, b = (141.5, 15.9), (152.6, 19.35)
    return finish(soften(prism([a, b, (b[0] + 0.3, b[1] - 1.4), (a[0] + 0.3, a[1] - 1.0)], -1.28, 1.28), 0.12), 'sight_insert', smooth=40)


def rear_sight():
    leaf = prism([(-14.5, 13.4), (22, 13.4), (24, 14.2), (22, 15.6), (-6, 16.2), (-14.5, 16.2)], -4.6, 4.6)
    blade = prism([(-13.8, 15), (-9.6, 15), (-9.2, 17), (-11.2, SIGHT), (-13.2, SIGHT), (-13.8, 18)], -9.0, 9.0)
    cut(blade, box((-1.75, 1.75), (-30, 0), (16.6, 30)))
    drum = cyl(1.9, 8.4, 9.9, 'x', (-11.6, 16.9), 24)
    top = cyl(1.9, 15.0, 16.4, 'z', (0, 14), 24)
    cut(top, box((-3, 3), (13.6, 14.4), (16.0, 20)))
    return finish(merge('rear_sight', soften(leaf, 0.35), soften(blade, 0.3), soften(drum, 0.2), top), 'rear_sight', smooth=40)


# --- Cylinder, crane and ejector

def cylinder():
    body = lathe([(0, 0.4), (20.9, 0.4), (ROUND, 1.2), (ROUND, 35.5), (20.4, 40.2), (19.4, LENGTH), (0, LENGTH)], 144, (0, AXIS))
    for i in range(CHAMBERS):
        x, z = spot(i)
        cut(body, cyl(4.92, -2, 60, c=(x, z), n=48), cyl(5.82, -2, 1.9, c=(x, z), n=48))
        # Flutes between the chambers, round at their rear end
        u, w = spot(i + 0.5, 26.3)
        flute = lathe([(0, 13.5), (2.2, 14.0), (4.2, 15.6), (5.5, 18.4), (6.0, 22), (6.0, 60), (0, 60)], 40, (u, w))
        cut(body, flute)
        # Notches the lock falls into, at the back beside each chamber
        a = 2 * math.pi * (i + 0.16) / CHAMBERS
        notch = box((-1.7, 1.7), (5.0, 11.0), (ROUND - 1.1, ROUND + 3))
        notch.data.transform(Matrix.Translation((0, 0, AXIS)) @ Matrix.Rotation(a, 4, 'Y'))
        cut(body, notch)
    cut(body, cyl(14.0, -2, 2.0, c=(0, AXIS), n=96), cyl(3.4, -2, 60, c=(0, AXIS), n=40), cyl(5.6, 36, 60, c=(0, AXIS), n=48))
    return finish(soften(body, 0.35, 2, 32), 'cylinder', (0, 0, AXIS), 40)


def ejector():
    """The star under the rims, the ratchet the hand of the lockwork turns, and the rod."""
    star = cyl(13.8, 0.3, 1.95, c=(0, AXIS), n=96)
    for i in range(CHAMBERS):
        cut(star, cyl(4.95, -2, 6, c=spot(i), n=40))
    teeth = []
    for i in range(CHAMBERS):
        a, b = 2 * math.pi * i / CHAMBERS, 2 * math.pi * (i + 0.72) / CHAMBERS
        teeth += [(6.0 * math.sin(a), AXIS + 6.0 * math.cos(a)), (4.3 * math.sin(b), AXIS + 4.3 * math.cos(b))]
    ratchet = prism(teeth, -2.1, 0.6, 'y')
    rod = lathe([(0, -2.6), (1.6, -2.6), (2.0, -2.2), (2.0, 0), (2.6, 0), (2.6, 80), (3.6, 80.6), (3.8, 81.2), (3.8, 91.4), (3.2, 92), (0, 92)], 36, (0, AXIS))
    for i in range(14):   # grip for a finger
        a = 2 * math.pi * i / 14
        cut(rod, cyl(0.45, 82, 91, c=(3.9 * math.sin(a), AXIS + 3.9 * math.cos(a)), n=10))
    return finish(merge('ejector', soften(star, 0.2), soften(ratchet, 0.25), rod), 'ejector', (0, 0, AXIS), 40)


def crane():
    shape = rounded(YOKE, 1.0)
    plate = prism(outline(shape), 43.2, 53.4, 'y')
    cut(plate, cyl(3.0, 30, 70, c=(0, AXIS), n=40))
    keep(plate, prism([(-8.6, -50), (12, -50), (12, 0), (-8.6, 0)], 40, 56, 'y'))
    hub = lathe([(2.9, 36.4), (5.3, 36.4), (5.3, 43.6), (2.9, 43.6)], 48, (0, AXIS))
    pin = keep(cyl(4.4, 44, 55.2, c=CRANE, n=40), box((-8.5, 20), (40, 60), (-60, 0)))
    return finish(merge('crane', soften(plate, 0.5, 3), hub, pin), 'crane', (CRANE[0], 0, CRANE[1]), 40)


# --- Lockwork

def trigger():
    front = curve([(9.4, -44), (9.2, -49), (7.6, -54.5), (7.4, -59), (9.6, -63.4), (12.2, -65.6)], 6)
    back = curve([(10.4, -66.3), (6.2, -64.4), (3.0, -60.6), (1.8, -55.5), (2.0, -50), (-0.5, -45)], 6)
    blade = prism(front + back, -3.0, 3.0)
    body = prism([(9.4, -44), (-0.5, -45), (-3.5, -40), (-1, -35.5), (4, -35.5), (8, -38)], -2.8, 2.8)
    shoe = soften(join(blade, body), 0.9, 4, 40)
    return finish(shoe, 'trigger', (0, *TRIGGER), 50)


def hammer():
    side = [(-13.4, 5.5), (-13.4, -4.5), (-17.5, -9), (-21, -20), (-22.5, -27.5), (-27, -29.5), (-31.8, -27), (-32.5, -20), (-30.5, -10), (-29.5, -3)] + curve([(-30.5, 2.6), (-34, 5.0), (-38, 5.8), (-42.5, 8.2)], 5) + curve([(-41.8, 10.9), (-37, 11.0), (-31, 11.6), (-25, 11.8), (-18.5, 9.8)], 5)
    body = soften(prism(side, -3.2, 3.2), 0.6, 3, 35)
    spur = hull([(x, y, z) for y, z, w in ((-31, 7.6, 3.4), (-31, 10.6, 3.4), (-41, 9.0, 5.4), (-43, 8.8, 4.8), (-42, 11.2, 4.8), (-35, 11.5, 5.0)) for x in (-w, w)])
    for i in range(6):   # ribs for the thumb
        cut(spur, box((-9, 9), (-41.7 + i * 1.6, -41.1 + i * 1.6), (10.75, 14)))
    pin = cyl(3.2, -3.6, 3.6, 'x', HAMMER, 28)
    nose = lathe([(0, -11.6), (0.8, -11.8), (1.1, -13.6), (0, -13.6)], 20)
    return finish(merge('hammer', body, soften(spur, 0.5, 2), pin, nose), 'hammer', (0, *HAMMER), 45)


def latch():
    """The thumb piece on the left side, pushed forward it lets the cylinder out."""
    base = prism(outline(rounded([(-33, -11), (-14, -11), (-11.5, -16), (-14.5, -24.5), (-32, -24.5)], 2.2)), -10.6, -8.0)
    pad = hull([(-x, y, z) for x, a, b, c, e in ((9.6, -32.4, -17, -11.6, -23.8), (14.2, -31, -23.5, -13, -22.6)) for y in (a, b) for z in (c, e)])
    for i in range(5):
        cut(pad, box((-20, -13.7), (-30.4 + i * 1.4, -29.8 + i * 1.4), (-30, 0)))
    return finish(merge('latch', soften(base, 0.4), soften(pad, 0.6, 3)), 'latch', (0, -23, -18), 40)


# --- Speedloader. Zero in its middle where the rims are, the rounds point to +Y

def loader():
    body = lathe([(0, -0.3), (20.2, -0.3), (20.8, -1.0), (20.8, -9.5), (19.6, -11.2), (12, -12.4), (0, -12.4)], 120)
    for i in range(CHAMBERS):
        a = 2 * math.pi * (i + 0.5) / CHAMBERS
        cut(body, cyl(5.6, -20, 5, c=(24.6 * math.sin(a), 24.6 * math.cos(a)), n=32))
        b = 2 * math.pi * i / CHAMBERS   # round windows, the primers are seen in them
        cut(body, cyl(3.4, -20, 5, c=(CIRCLE * math.sin(b), CIRCLE * math.cos(b)), n=28))
    knob = lathe([(0, -12.0), (7.2, -12.0), (7.2, -13.4), (9.2, -14.6), (9.6, -16), (9.6, -26.5), (8.6, -28), (0, -28)], 72)
    for i in range(18):
        a = 2 * math.pi * i / 18
        cut(knob, cyl(0.75, -27, -15, c=(9.8 * math.sin(a), 9.8 * math.cos(a)), n=12))
    return finish(soften(body, 0.5, 3, 35), 'loader_body', smooth=40), finish(soften(knob, 0.35, 2, 35), 'loader_knob', smooth=40)


# --- The .357 Magnum round. Origin at the base of the case, the bullet points to the muzzle

def cartridge():
    mouth = 32.8
    outside = [(0.0, 0.35), (2.5, 0.35), (2.5, 0.0), (5.2, 0.0), (5.55, 0.35), (5.55, 1.35), (5.2, 1.55), (4.55, 1.8), (4.55, 2.6), (4.81, 3.0), (4.8, mouth - 0.8), (4.66, mouth)]
    full = lathe(outside + [(4.5, mouth), (4.4, 7), (0, 6)], 64)
    bullet = lathe([(0, 22), (4.52, 22), (4.52, 33.4), (4.35, 34.6), (3.7, 36.9), (2.9, 39.2), (2.3, 40.2), (1.95, 40.3), (1.6, 39.6), (1.1, 37.4), (0, 36.6)], 64)
    primer = lathe([(0, 0.12), (1.9, 0.12), (2.25, 0.35), (2.25, 1.6), (0, 1.6)], 40)
    fired = lathe([(0, 1.0), (0.5, 0.85), (0.85, 0.4), (1.15, 0.15), (1.9, 0.12), (2.25, 0.35), (2.5, 0.4), *outside[2:-2], (4.83, mouth), (4.55, mouth), (4.45, 7), (0.9, 5.6), (0.9, 4.4), (0, 4.4)], 64)
    return [finish(o, n, smooth=32) for o, n in ((full, 'case'), (primer, 'primer'), (bullet, 'bullet'), (fired, 'case_fired'))]


def markings():
    """Made up writing, on parts of its own."""
    put = lambda string, size, s, p, x: on_side(text(string, size), s, s * (x + 0.02), *p)
    shroud = [put('R8 REVOLVER', 5.0, s, (112, -2.0), 9.3) for s in (-1, 1)] + [put('.357 MAGNUM', 3.0, 1, (112, -17.5), 7.6), put('MAKE IT QUICK ARMS CO.', 2.4, -1, (126, -17.5), 7.6)]
    return finish(merge('markings_barrel', *shroud), 'markings_barrel', smooth=0)
