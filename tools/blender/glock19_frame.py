"""The polymer frame of the Glock 19 Gen5, a game model by its looks. Millimetres, origin on the bore axis at the breech.
The outlines follow the side view the maker shows with the outside sizes of the pistol, the inside is made up."""
import numpy as np
import shapely
from scipy.interpolate import CubicSpline
from shapely.geometry import LineString, Polygon

from sdf import Field, rounded, blend, without, ease

LEAN = 0.404   # how much the grip runs back for every millimetre down
PIN = (9.4, -21.9)   # the pin the trigger and the slide stop turn on
CATCH = (-17.6, -44.5)


def curve(points, steps=10):
    p = np.array(points, float)
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    return [tuple(v) for v in CubicSpline(t, p)(np.linspace(0, t[-1], len(p) * steps))]


BACK = curve([(-70.4, -19.7), (-65.4, -22.2), (-61.5, -25.3), (-59.1, -29.2), (-58.2, -33.9), (-58.7, -39.5), (-60.2, -45), (-62.8, -51.3), (-67.2, -60), (-71.9, -69.5), (-76.7, -79.8), (-80.5, -87.7), (-82.4, -92.7), (-82.4, -95.7), (-80.2, -98.6), (-75.4, -101.2)])
FRONT = curve([(-27.6, -104.6), (-27.1, -101.9), (-25.9, -93.2), (-23.2, -82.1), (-19.6, -69.5), (-16, -61), (-12.7, -56), (-9.5, -53.4), (-6.4, -52.1)])
GRIP = Polygon([(-70, -16), *BACK, (-29.3, -105.3), *FRONT, (-3, -46), (-1.5, -36), (4, -28), (8, -16)])
UPPER = rounded([(-74.4, -11.8), (-75.4, -13.4), (-75.4, -16.8), (-74.2, -18.7), (-70.4, -19.7), (-64, -23), (-55, -27.5), (12, -27.2), (50, -26.6), (60.8, -26.1), (95, -25.4), (97.4, -24), (98.6, -21), (99, -11.8)], 0.8)
GUARD = Polygon([(-14, -24), *curve([(-14, -54.6), (-6.4, -52.4), (-2.4, -53.7), (2.3, -55.4), (7.1, -56.1), (26, -55.6), (43.1, -54.9)]), *curve([(44.3, -53.9), (43.7, -51.8), (42.3, -47.4), (41.5, -41.1), (41.8, -35.5), (43.4, -31.6), (45.8, -28.7), (49.7, -26.8), (54, -26)]), (54, -24)])
HOLE = Polygon(curve([(33.2, -28), (24, -26.9), (12, -27.2), (4, -29.7), (-2.4, -33.7), (-4.5, -39.5), (-4.1, -44), (-1.6, -48), (3.4, -50.9), (10, -51.5), (24, -51.6), (31, -51.1), (35, -48.4), (36.8, -43.4), (37.4, -37), (36.4, -31.4), (33.2, -28)], 8)[:-1]).buffer(0)
WELL = Polygon([(-36.1, -8), (1.7, -8), (1.7 - LEAN * 104, -112), (-36.1 - LEAN * 104, -112)])
HOUSING = Polygon([(-62, -8), (-40, -8), (-40, -20), (-49, -41.6), (-56.7, -41.6), (-56.7, -31), (-60.4, -24)])
SEAM = LineString(curve([(-52.6, -30), (-52.9, -41.1), (-54.9, -52.1), (-59.3, -61.6), (-67.2, -77.4), (-73.4, -90), (-75.1, -96.4), (-75.4, -103)]))
BADGE = shapely.box(-61.4, -86, -50, -75.6).buffer(-1.8).buffer(1.8)


def panels(y, z):
    """1 on the textured side fields of the grip, 0 elsewhere."""
    across = y - LEAN * z   # constant along the grip
    side = ease(-34.6, -33.8, across) * ease(-2.2, -3.0, across)
    return side * ease(-47.2, -47.8, z + 0.12 * (y + 35)) * ease(-95, -94.4, z)


def field(step):
    return Field(18.5, (-86, 103), (-107, -9), step)


def shell(f, upper=UPPER, grip=GRIP, guard=GUARD, hole=HOLE):
    """The outside: the grip is a soft oval that opens at the bottom, the upper part a box as wide as the slide, the trigger guard a thin loop.
    Other pistols pass their own outlines. What is under the hands stays the same, so that they fit the grips of the Glock."""
    y, z = f.y, f.z
    wide = 14.7 + 2.3 * ease(-86, -101, z) - 0.7 * ease(-50, -36, z)
    grip = f.slab(grip, wide, 8.2 - 5.2 * ease(-78, -101, z) - 3 * ease(-34, -22, z))
    upper = f.slab(upper, 12.9 + 1.2 * ease(22, 0, y) - 0.9 * ease(60.2, 61.4, y), 1.6 + 2.2 * ease(-50, -70, y))
    guard = f.slab(guard, 5.6 + 1.6 * ease(4, -10, y) + 6.4 * ease(-31, -24.5, z), 1.5)
    d = blend(blend(upper, grip, 5.0), guard, 3.0)
    d = without(d, f.flat(hole), 1.3)
    return np.maximum(d, z + 11.8)   # the line where the slide sits


def build(step=0.3):
    f = field(step)
    y, z = f.y, f.z
    d = shell(f)
    # A dent for the thumb on the upper grip, a ledge under the slide stop, the edge of the swapped back piece
    rest = np.sqrt(((y + 31) / 22) ** 2 + ((z + 32) / 8) ** 2) - 1
    d = d + 0.7 * ease(0.3, -0.5, rest) * ease(9, 12, f.x)
    d = blend(d, f.box((-1, 14.9), (-26, -12.6), (-20.6, -18.8), 0.7), 1.2)
    edge = shapely.distance(SEAM, f.plane).astype(np.float32).reshape(1, *f.shape[1:])
    d = d + 0.45 * ease(0.42, 0.12, edge) * ease(8, 9, f.x)
    d = d + 0.3 * panels(y, z) * ease(8.5, 10, f.x)
    badge = f.flat(BADGE)
    d = d - 0.3 * ease(0.15, -0.15, badge) * ease(-1.0, -0.8, badge) * ease(9, 11, f.x)
    # Dust cover: rail with one slot
    d = without(d, f.box((10.6, 20), (62, 110), (-22.8, -20.0), 0.2), 0.3)
    d = without(d, f.box((-1, 20), (85.8, 88.9), (-30, -23.0), 0.3), 0.4)
    return f.mesh(inside(f, seats(f, d)))


def seats(f, d):
    """Places for the levers. Scoop for the slide lock, window for the slide stop and a slot for its arm, covered by the slide"""
    y, z = f.y, f.z
    d = without(d, f.box((12.2, 20), (17.0, 24.6), (-23.6, -13.4), 1.2), 2.0)
    d = without(d, f.box((12.3, 20), (-25.2, -12.2), (-18.3, -5), 0.5), 0.4)
    d = without(d, f.box((11.95, 13.1), (-25.2, 12.6), (-24.5, -5), 0.3), 0.2)
    # Magazine catch: a dished seat around the button
    seat = np.hypot(y - CATCH[0], z - CATCH[1])
    return np.maximum(d, -np.maximum(seat - 8.2, 13.7 - f.x + 0.022 * seat ** 2))


def inside(f, d):
    y, z = f.y, f.z
    d = without(d, f.box((-1, 9.6), (-59, 92), (-20.2, 0), 0.8), 0.3)      # channel under the slide
    d = without(d, f.box((-1, 9.6), (-68, 92), (-17.0, 0), 0.8), 0.3)
    d = without(d, f.box((-1, 7.0), (26, 92), (-21.8, 0), 0.8), 0.3)
    d = without(d, f.box((-1, 9.8), (86, 110), (-22.0, 0), 0.6), 0.2)     # open front around the lug of the slide
    d = without(d, f.box((-1, 5.4), (-3, 17), (-31, -10), 1.0), 0.4)       # trigger
    d = without(d, f.slab(HOUSING, 7.6, 0.6), 0.3)                         # trigger housing
    funnel = 1.3 * ease(-97, -105, z)
    d = without(d, f.slab(WELL, 11.7 + funnel, 2.2), 0.3)   # magazine well
    d = np.maximum(d, -np.maximum(np.maximum(np.abs(y - CATCH[0]) - 4.0, np.abs(z - CATCH[1]) - 3.85), 9 - f.x))
    for py, pz, r in ((*PIN, 1.7), (-53.4, -38.2, 1.7)):             # pins
        d = np.maximum(d, -(np.hypot(y - py, z - pz) - r))
    return d


def straps(v):
    """The front and the back of the grip, 0 to 1."""
    y, z = v[:, 1], v[:, 2]
    front = np.interp(z, [p[1] for p in FRONT], [p[0] for p in FRONT])
    line = np.array([p for p in SEAM.coords][::-1])
    back = np.interp(z, line[:, 1], line[:, 0])
    on = ease(front - 5.0, front - 4.6, y) * ease(-57.4, -58, z) * ease(-99.6, -99, z) + ease(back - 1.4, back - 1.8, y) * ease(-43.6, -44.2, z) * ease(-88.6, -88, z)
    return on * ((y > front - 6) | (y < back))


def texture_mask(v):
    """Where the grip pattern is, for every point of the mesh: both sides, the front and the back of the grip."""
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]
    badge = shapely.contains(BADGE.buffer(0.9), shapely.points(y, z))
    strap = straps(v)
    return {'grip_side': np.maximum(panels(y, z) * ease(11.2, 12, x) * ~badge, strap * (x >= 12.2)), 'grip_strap': strap * (x < 12.2)}
