"""The polymer frame of the Glock 19 Gen5, a game model by its looks. Millimetres, origin on the bore axis at the breech."""
import numpy as np
from scipy.interpolate import CubicSpline
from shapely.geometry import Polygon

from sdf import Field, rounded, blend, without, ease

LEAN = 0.404   # how much the grip runs back for every millimetre down


def curve(points, steps=10):
    p = np.array(points, float)
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    return [tuple(v) for v in CubicSpline(t, p)(np.linspace(0, t[-1], len(p) * steps))]


BACK = curve([(-81.5, -17.5), (-74.5, -20.5), (-69.2, -26), (-67, -33), (-67, -42), (-69.2, -54), (-73.8, -67), (-79.6, -80), (-83.8, -91), (-86, -101.5)])
FRONT = curve([(-33.4, -101.5), (-30.6, -94), (-25.2, -80), (-19.2, -65), (-14.2, -53), (-11.8, -46.5)])
GRIP = Polygon([(-78, -11.8), (-83.4, -15.5), *BACK, *FRONT, (-6, -38), (-2.6, -30), (0.4, -22), (2, -11.8)])
UPPER = rounded([(-76.5, -11.8), (-81.8, -13.2), (-84.2, -15.6), (-81.5, -18), (-70, -24.5), (-10, -25.5), (44, -25.2), (51, -24.4), (99.2, -23.6), (99.6, -11.8)], 0.8)
GUARD_OUT = curve([(-15, -45.2), (-9, -46.6), (4, -48.6), (20, -50.6), (34, -52), (41, -52), (44.4, -50.2), (45.3, -46.5), (44.4, -41), (44.4, -34), (46.6, -28.5), (52, -24.8)])
GUARD = Polygon([(-15, -20), *GUARD_OUT, (52, -20)])
HOLE = rounded([(-1.2, -25.5), (-3.5, -31), (-6.2, -38), (-3.4, -42.4), (8, -44.6), (24, -46.6), (36, -47.8), (39.4, -45.2), (39.2, -36), (40.5, -29), (37, -25), (6, -23.8)], 3.2)
WELL = Polygon([(-36.1, -8), (1.7, -8), (1.7 - LEAN * 97, -105), (-36.1 - LEAN * 97, -105)])


def panels(y, z):
    """1 on the textured side fields of the grip, 0 elsewhere."""
    across = y - LEAN * z   # constant along the grip
    side = ease(-56, -54.5, across) * ease(-1.5, -3, across)
    return side * ease(-43, -44.5, z) * ease(-97.5, -96, z)


def build(step=0.3):
    f = Field(18, (-89, 103), (-106, -9), step)
    y, z = f.y, f.z
    # Outside: the grip is a soft oval, the upper part a box as wide as the slide, the trigger guard a thin rounded loop
    wide = 14.6 + 0.5 * ease(-70, -84, z) + 1.5 * ease(-95, -101, z) - 0.9 * ease(-46, -34, z)
    grip = f.slab(GRIP, wide, 9.2 - 1.7 * ease(-60, -98, z) - 4 * ease(-34, -22, z))
    upper = f.slab(UPPER, 13.1 + 0.5 * ease(20, -20, y), 1.5)
    guard = f.slab(GUARD, 5.4 + 1.6 * ease(-10, -20, y) + 5.0 * ease(-30, -23, z), 2.6)
    d = blend(blend(upper, grip, 6.0), guard, 5.0)
    d = without(d, f.flat(HOLE), 1.6)
    d = np.maximum(d, z + 11.8)   # the line where the slide sits
    # Thumb rests on the upper grip, textured fields lie a touch lower than their smooth border
    rest = np.sqrt(((y + 34) / 21) ** 2 + ((z + 31) / 9) ** 2) - 1
    d = d + 0.55 * ease(0.25, -0.35, rest) * ease(9, 12, f.x)
    d = d + 0.28 * panels(y, z) * ease(8.5, 10, f.x)
    # Dust cover: rail with one slot
    d = without(d, f.box((12.0, 20), (46, 110), (-19.6, -16.4), 0.2), 0.3)
    d = without(d, f.box((-1, 20), (68, 73.3), (-30, -21.4), 0.3), 0.4)
    d = without(d, f.box((9.6, 20), (46, 110), (-30, -21.6), 0.3), 0.4)
    # Recesses for the slide lock and slide stop
    d = without(d, f.box((12.3, 20), (12.3, 23.5), (-18.9, -12.3), 0.7), 0.6)
    d = without(d, f.box((12.9, 20), (-41, 10), (-18.2, -5), 0.9), 0.5)
    # Magazine catch: a dished seat around the button
    seat = np.hypot(y + 17.6, z + 40.8)
    d = np.maximum(d, -np.maximum(seat - 7.2, 13.4 - f.x + 0.03 * seat ** 2))
    d = np.maximum(d, -(z + 101.2))
    # Inside
    d = without(d, f.box((-1, 9.6), (-74, 92), (-20.2, 0), 0.8), 0.3)      # channel under the slide
    d = without(d, f.box((-1, 7.0), (26, 92), (-21.8, 0), 0.8), 0.3)
    d = without(d, f.box((-1, 9.8), (86, 110), (-22.0, 0), 0.6), 0.2)     # open front around the lug of the slide
    d = without(d, f.box((-1, 6.4), (-7, 24), (-27, -10), 1.0), 0.4)       # trigger
    d = without(d, f.box((-1, 7.6), (-62, -40), (-36, -10), 0.8), 0.3)     # trigger housing
    funnel = 1.3 * ease(-94.5, -102, z)
    d = without(d, f.slab(WELL, 11.7 + funnel, 2.2) , 0.3)   # magazine well
    d = np.maximum(d, -np.maximum(np.maximum(np.abs(y + 17.6) - 4.0, np.abs(z + 40.8) - 3.85), 9 - f.x))
    for py, pz, r in ((3.0, -18.8, 1.6), (-55.5, -28.6, 1.6)):             # pins
        d = np.maximum(d, -(np.hypot(y - py, z - pz) - r))
    return f.mesh(d)


def texture_mask(v):
    """Where the grip pattern is, for every point of the mesh: both sides, the front and the back of the grip."""
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]
    height = ease(-43.5, -45, z) * ease(-97.5, -96, z)
    across = y - LEAN * z
    middle = (across < -8) & (across > -50)
    ends = ease(9.6, 8.8, x) * height * np.where(middle, 0, 1)
    back = ease(-34, -36, z) * ease(-97.5, -96, z) * ease(9.6, 8.8, x) * (across < -50)
    return {'grip_side': panels(y, z) * ease(11.2, 12, x), 'grip_strap': np.maximum(ends, back)}
