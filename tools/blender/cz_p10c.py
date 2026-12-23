"""What the CZ P-10 C has different from the Glock 19, for glock19.py: python tools/blender/glock19.py 2048 cz_p10c
Drawn over photos by Land68 on Wikimedia Commons (CZ P-10 C left.jpg and right.jpg, the pictures themselves are not used). Lengths and everything under the hands are those of the Glock,
so that its grips and moves fit. Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the breech."""
import numpy as np
import shapely
from shapely.geometry import Point, Polygon

import glock19_frame as G
from glock19_parts import FRONT, PIN, REAR, hollow, seats
from sdf import blend, ease, rounded, without
from shapes import *

LOOK = {
    'name': 'cz-p10c', 'frame': (0.105, 0.068, 0.036), 'frame_worn': (0.18, 0.126, 0.075), 'raised': (0.125, 0.083, 0.046), 'slide': (0.044, 0.045, 0.048), 'slide_worn': (0.25, 0.25, 0.26),
    'pattern': dict(pitch=3.3, edge=(0.30, 0.24), height=0.75, stagger=True), 'barrel_size': 2, 'markings': (0.24, 0.24, 0.24)
}
EDGE = [(12.75, -11.2), (12.75, -5.6), (11.75, 6.2), (11.2, 7.6), (9.3, 10.0), (8.0, 10.6)]   # one side of the slide from the bottom up
TILT = math.degrees(math.atan(1.0 / 11.8))                                                       # how much the upper part of the side leans in


# --- Slide
def slide():
    def outline(k, h):
        return [(s * (x - k), z - (h if z > 0 else 0)) for s in (-1, 1) for x, z in [(12.25, -11.7), *EDGE]]
    back = [(x, REAR + (0 if z < 7 else 1.6 * (z - 7)), z) for x, z in outline(0, 0)]
    body = hull(back + [(x, 91.5, z) for x, z in outline(0, 0)] + [(x, FRONT - 1.6, z) for x, z in outline(1.9, 1.0)] + [(x, FRONT, z) for x, z in outline(3.0, 2.2)])
    hollow(body)
    # Slanted grooves, steep on one side and shallow on the other. They stay above the plain lower edge
    for a, count in ((-69.5, 10), (45.5, 9)):
        for i in range(count):
            y = a + i * 4.35
            for s in (-1, 1):
                tooth = [(y, 9.35), (y + 0.8, 9.35), (y + 3.1, 10.85), (y + 3.1, 14.5), (y, 14.5)]
                groove = prism([(s * x, v) for v, x in tooth], -6.4, 5.2, 'z')
                for v in groove.data.vertices:   # leans forward and follows the side
                    v.co.y += 0.30 * (v.co.z + 6.4)
                    v.co.x += s * (1.95 - 0.085 * (v.co.z + 5.6))
                cut(body, groove)
    cut(body, box((10.3, 14), (-45.4, 1.5), (-0.6, 3.9)))                                  # long extractor
    cut(body, prism([(-4.0, 10.25), (-50, 10.25), (-50, 12), (-4.0, 12)], -7.2, 7.2))      # plate over the place for a sight
    join(body, prism([(-5.0, 10.0), (-49.2, 10.0), (-49.2, 10.6), (-5.0, 10.6)], -6.9, 6.9))
    return finish(soften(seats(body), 0.22, 2, 28), 'slide', smooth=40)


def extractor():
    body = prism([(10.6, -44.8), (12.0, -44.8), (12.2, -43.6), (12.2, 0.2), (10.6, 0.2)], 0.0, 3.3, 'z')
    join(body, box((8.6, 12.2), (-1.6, 0.6), (0.0, 3.3)))
    cut(body, prism([(-7.0, -1), (-6.2, -1), (-6.2, 6), (-7.0, 6)], 11.8, 14, 'x'))
    return finish(soften(body, 0.25), 'extractor', (12, -28, 2))


def front_sight():
    post = prism([(88.4, 10.45), (95.0, 10.45), (95.0, 11.2), (93.0, 14.4), (92.0, 15.2), (88.4, 15.2)], -1.85, 1.85)
    return finish(soften(post, 0.2), 'front_sight'), finish(cyl(1.15, 88.2, 88.55, c=(0, 13.35), n=32), 'front_sight_dot')


def rear_sight():
    """A step at the front, by which the slide can be pulled on an edge of a table."""
    side = [(-66.4, 9.5), (-59.4, 9.5), (-59.4, 11.9), (-60.2, 12.5), (-61.8, 12.6), (-61.8, 15.0), (-62.3, 15.4), (-66.4, 15.4)]
    body = prism(side, -9.8, 9.8)
    for s in (-1, 1):
        cut(body, prism([(s * 9.9, 12.0), (s * 7.9, 15.6), (s * 12, 15.6)], -70, -55, 'y'))
    cut(body, box((-1.95, 1.95), (-70, -55), (12.3, 20)))
    dots = [cyl(0.95, -66.7, -66.0, c=(s * 4.3, 13.45), n=28) for s in (-1, 1)]
    return finish(soften(body, 0.25), 'rear_sight'), finish(merge('dots', *dots), 'rear_sight_outline')


# --- Frame and what is on it
UPPER = rounded([(-76.6, -11.8), (-77.6, -13.4), (-77.6, -16.6), (-76.0, -18.6), (-70.8, -19.7), (-64, -23), (-55, -27.5), (12, -27.4), (46, -27.4), (51, -28.6), (97.6, -28.6), (98.8, -26.4), (98.8, -23.4), (99.4, -22.6), (99.4, -11.8)], 0.7)
GUARD = Polygon([(-14, -24), *G.curve([(-14, -54.6), (-6.4, -52.4), (-2.4, -53.7), (2.3, -55.2), (7.1, -55.9), (24, -56.4), (38, -57.2)]), (42.6, -57.9), (43.9, -57.4), (43.9, -55.4), *G.curve([(42.7, -53.4), (41.3, -46), (41.0, -39), (41.6, -33), (43.4, -29.6)]), (47, -27), (47, -24)])
HOLE = rounded([(35.9, -28.2), (12, -28.0), (3.6, -30.2), (-2.2, -34.2), (-4.4, -39.5), (-4.0, -44), (-1.6, -48), (3.4, -50.9), (10, -51.7), (24, -52.3), (35.6, -52.9)], 2.2)
PANEL = Polygon([(-27.5, -48.5), (-44, -47.4), (-52, -53), (-56.5, -62), (-65.5, -88), (-60, -91), (-44, -91), (-40.5, -88)]).buffer(-1.5).buffer(1.5)
SIGN = Point(-53.6, -92.6).buffer(6.2, 32)
PATCH = Polygon([(46.5, -13.8), (24.6, -13.8), (28.5, -25.2), (43.6, -25.2)])


def field_of(polygon, y, z, soft=0.4):
    """1 inside of an outline, 0 outside."""
    p = shapely.points(np.asarray(y), np.asarray(z))
    d = shapely.distance(polygon.boundary, p) * np.where(shapely.contains(polygon, p), -1, 1)
    return ease(soft, -soft, d)


def build(step=0.3):
    f = G.field(step)
    y, z = f.y, f.z
    d = G.shell(f, UPPER, guard=GUARD, hole=HOLE)
    # The edge of the swapped back piece, sunk panels with studs and a round sign under them
    edge = shapely.distance(G.SEAM, f.plane).astype(np.float32).reshape(1, *f.shape[1:])
    d = d + 0.45 * ease(0.42, 0.12, edge) * ease(8, 9, f.x)
    sign = f.flat(SIGN)
    d = d + 0.45 * ease(0.2, -0.2, np.maximum(f.flat(PANEL), -sign - 0.9 + 1.8)) * ease(8.5, 10, f.x)
    d = d - 0.45 * ease(0.15, -0.15, sign) * ease(-1.1, -0.9, sign) * ease(9, 11, f.x)
    d = d + 0.35 * ease(0.2, -0.2, f.flat(PATCH)) * ease(9, 10, f.x)
    # A step in the side in front of the patch, a groove of the rail and its slot
    d = without(d, f.box((12.0, 20), (47.6, 110), (-24.2, -11), 0.4), 0.5)
    d = without(d, f.box((10.2, 20), (52, 110), (-25.6, -22.8), 0.2), 0.3)
    d = without(d, f.box((-1, 20), (84.6, 89.2), (-32, -26.2), 0.3), 0.4)
    # Ribs across the front of the guard
    ribs = 0.5 - 0.5 * np.cos(2 * np.pi * z / 1.9)
    d = d + 0.35 * ribs * ease(40.4, 41.0, y) * ease(44.6, 44.2, y) * ease(-31, -32, z) * ease(-54, -53, z) * ease(5, 4.4, f.x)
    return f.mesh(G.inside(f, G.seats(f, d)))


def texture_mask(v):
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]
    side = np.maximum(field_of(PANEL.difference(SIGN.buffer(1.6)).buffer(-1.0), y, z), field_of(PATCH.buffer(-1.0), y, z))
    strap = G.straps(v)
    return {'grip_side': np.maximum(side * ease(10.6, 11.2, x), strap * (x >= 12.2)), 'grip_strap': strap * (x < 12.2)}


def slide_stop():
    """A thick ribbed block, the arm hides under the slide."""
    out = []
    for s in (-1, 1):
        arm = prism([(12.2, -21.9), (10.8, -19.4), (4, -17.2), (-10, -13.2), (-24.0, -12.4), (-24.0, -17.0), (-12, -17.4), (2, -22.0), (8.2, -24.4), (11.2, -23.8)], s * 12.05, s * 12.95)
        thumb = prism([(-26.2, -12.0), (-10.8, -12.0), (-10.2, -13.4), (-11.4, -17.6), (-13.4, -18.6), (-24.6, -18.6), (-26.2, -17.4)], s * 11.6, s * 15.9)
        for i in range(5):
            z = -12.9 - i * 1.12
            cut(thumb, prism([(s * 15.1, z), (s * 17, z + 0.1), (s * 17, z - 0.62), (s * 15.1, z - 0.5)], -30, -5, 'y'))
        join(arm, thumb)
        if s < 0:
            join(arm, box((-12.6, -10.6), (-22.0, -18.0), (-13.2, -11.0)))
        out.append(arm)
    pin = cyl(1.6, -13.9, 13.9, 'x', PIN, 32)
    return finish(merge('slide_stop', *[soften(o, 0.22) for o in out], soften(pin, 0.3)), 'slide_stop', (0, *PIN))


def magazine_catch():
    """A slanted plate with fine squares."""
    button = prism([(-23.4, -46.8), (-12.4, -48.2), (-11.6, -47.4), (-12.6, -41.2), (-22.6, -40.4), (-23.6, -41.2)], -16.0, -12.6)
    for i in range(9):
        cut(button, box((-17, -15.6), (-23.0 + i * 1.25, -22.6 + i * 1.25), (-50, -39)))
    for i in range(6):
        cut(button, box((-17, -15.6), (-26, -9), (-47.6 + i * 1.25, -47.2 + i * 1.25)))
    join(button, box((-13.4, 13.6), (-21.45, -13.75), (-48.2, -40.8)))
    return finish(soften(button, 0.25), 'mag_catch')


def trigger():
    """Almost straight, with its front where the finger already is."""
    def line(p):
        return G.curve(p, 5)
    face = line([(15.6, -48.6), (13.4, -43.6), (11.9, -37.0), (11.1, -30.0), (11.6, -23.0)])
    back = line([(11.6, -50.4), (8.0, -45.0), (4.6, -39.0), (1.6, -32.0), (1.6, -23.0)])
    shoe = prism(back + face[::-1], -4.3, 4.3)
    join(shoe, cyl(2.7, -4.6, 4.6, 'x', PIN, 40))
    cut(shoe, box((-1.75, 1.75), (-10, 24), (-47.2, -26.0)), cyl(1.65, -9, 9, 'x', PIN, 24))
    middle = [p for p in face if -46.8 < p[1] < -26.5]
    blade = prism([(y - 3.4, z) for y, z in middle] + [(y + 0.75, z) for y, z in middle[::-1]], -1.4, 1.4)
    return finish(soften(shoe, 0.6, 3, 40), 'trigger', (0, *PIN), 50), finish(soften(blade, 0.4, 3, 40), 'trigger_safety', (0, 8.6, -28.0), 50)


def floor_plate(under):
    outline = Polygon([(-30.0, under(-30)), (-28.8, -107.0), (-29.4, -112.0), (-32.6, -113.4), (-71.4, -111.8), (-73.4, -109.4), (-70.6, -102.2)]).buffer(-0.8, 4).buffer(0.8, 6)
    plate = prism(list(outline.exterior.coords)[:-1], -14.2, 14.2)
    for s in (-1, 1):
        cut(plate, hull([(s * x, y, under(y) + z) for x in (13.7, 16) for y in (-74, -26) for z in (-1.2, -1.8)]))
    return plate


def magazine():
    from glock19_parts import magazine as shared
    return shared(floor_plate)


def markings():
    """Made up, no sign of the maker."""
    def on_slide(what, size, side, y, z):
        o = on_side(text(what, size), side, side * (12.75 - (z + 5.6) / 11.8 + 0.03), y, z)
        return turned(o, -side * TILT, 'Y', (side * (12.75 - (z + 5.6) / 11.8), y, z))
    left = [on_slide('MIQ', 4.6, -1, 36.5, -1.2), on_slide('P-10 C', 5.2, -1, 18.5, -1.2), on_slide('9x19', 2.9, -1, -8.5, -1.2), on_slide('MIQ 010', 2.6, 1, 38, -3.4)]
    slide_marks = finish(merge('markings_slide', *left), 'markings_slide', smooth=0)
    barrel_marks = finish(merge('markings_barrel', on_side(text('9x19', 2.8), 1, 9.33, 15, 3.8)), 'markings_barrel', (0, 10, -14.5), 0)
    frame_marks = finish(merge('markings_frame', *[turned(on_side(text('P-10', 3.3), s, s * 15.79, -53.6, -92.6), -s * 12.7, 'Y', (s * 15.79, -53.6, -92.6)) for s in (-1, 1)], *[on_side(text('MIQ ARMS', 2.4), s, s * 12.05, 72, -16.5) for s in (-1, 1)]), 'markings_frame', smooth=0)
    return slide_marks, barrel_marks, frame_marks
