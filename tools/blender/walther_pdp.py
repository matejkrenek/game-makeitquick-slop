"""What the Walther PDP Compact has different from the Glock 19, for glock19.py: python tools/blender/glock19.py 2048 walther_pdp
Drawn over photos on Wikimedia Commons (Walther PDP Compact 4".jpg by Fdik, Walther PDP.jpg by Shistorybuff, the pictures themselves are not used). Lengths and everything under the hands are those of the Glock,
so that its grips and moves fit. Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the breech."""
import numpy as np
import shapely
from shapely.geometry import Point, Polygon

import glock19_frame as G
from cz_p10c import field_of
from glock19_parts import FRONT, PIN, REAR, hollow, seats
from sdf import ease, rounded, without
from shapes import *

LOOK = {
    'name': 'walther-pdp', 'frame': (0.030, 0.034, 0.019), 'frame_worn': (0.070, 0.075, 0.048), 'raised': (0.040, 0.044, 0.026), 'slide': (0.040, 0.041, 0.043), 'slide_worn': (0.24, 0.24, 0.25),
    'pattern': dict(pitch=1.75, edge=(0.46, 0.10), height=0.6, stagger=True), 'barrel_size': 2, 'markings': (0.22, 0.22, 0.21)
}


# --- Slide: slim shoulders, only the two places for the fingers are as wide as the bottom and stand out with broad slanted ribs
def slide():
    side = [(12.35, -11.7), (12.75, -11.2), (12.75, 1.6), (9.7, 9.7), (8.6, 10.6)]
    full = [(12.0, 0.8), (12.75, 1.6), (12.55, 7.2), (11.4, 9.6), (9.9, 10.6), (6.0, 10.6), (6.0, 0.8)]
    both = lambda points: [(s * x, z) for s in (-1, 1) for x, z in points]
    body = hull([(x, REAR + (0 if z < 7.7 else 0.8 * (z - 7.7)), z) for x, z in both(side)] + [(x, FRONT - 1.0, z) for x, z in both(side)] + [(x - math.copysign(0.9, x), FRONT, z - (0.9 if z > 0 else -0.2)) for x, z in both(side)])
    for s in (-1, 1):
        for a, b, c, d in ((REAR, REAR, -38.0, -30.5), (43.5, 50.5, 83.5, 90.5)):   # the ribbed places run out into the shoulders by hollow slopes
            low = lambda y, k: [(s * x * 1, y, z) for x, z in ([(12.7, 1.5), (9.8, 9.6), (8.6, 10.55), (6.0, 10.5), (6.0, 0.9)] if k else full)]
            block = hull([p for y, k in ((b, 0), (c, 0)) for p in low(y + (0.9 if y == REAR else 0), k)] + (low(a, 1) if a != b else []) + low(d, 1))
            join(body, block)
    hollow(body)
    for start, count in ((-70.6, 4), (52.0, 4)):
        for i in range(count):
            for s in (-1, 1):
                y = start + i * 8.3
                groove = hull([(s * x, y + w + 0.42 * z, z) for z, x in ((-1.6, 12.9), (9.4, 10.3), (12.5, 9.0)) for w in (0, 3.2)] + [(s * 16, y + w + 0.42 * z, z) for z in (-1.6, 12.5) for w in (-0.3, 3.5)])
                cut(body, groove)
    cut(body, box((10.6, 14), (-32.5, 1.5), (-0.6, 3.6)))                                  # extractor
    cut(body, box((-14, 14), (-10.2, -9.8), (10.1, 12)), box((-14, 14), (-55.2, -54.8), (10.1, 12)))      # edges of the plate over the place for a sight
    return finish(soften(seats(body), 0.22, 2, 28), 'slide', smooth=40)


def extractor():
    body = prism([(10.6, 0.0), (12.75, 0.0), (12.75, 1.6), (12.3, 3.0), (10.6, 3.0)], -31.8, 0.2, 'y')
    join(body, box((8.6, 12.6), (-1.6, 0.6), (0.0, 3.0)))
    cut(body, prism([(-4.6, -1), (-3.6, -1), (-3.6, 6), (-4.6, 6)], 12.2, 14, 'x'))
    return finish(soften(body, 0.25), 'extractor', (12, -28, 2))


def front_sight():
    post = prism([(88.4, 10.45), (95.4, 10.45), (92.4, 15.2), (89.0, 15.2), (88.4, 14.6)], -1.9, 1.9)
    return finish(soften(post, 0.2), 'front_sight'), finish(cyl(1.15, 88.2, 88.55, c=(0, 13.2), n=32), 'front_sight_dot')


def rear_sight():
    body = prism([(-66.4, 9.5), (-59.0, 9.5), (-59.0, 11.4), (-62.4, 15.0), (-63.0, 15.4), (-66.4, 15.4)], -10.4, 10.4)
    for s in (-1, 1):
        cut(body, prism([(s * 10.5, 13.2), (s * 9.2, 15.6), (s * 13, 15.6)], -70, -55, 'y'), cyl(0.7, s * 8.6, s * 12, 'x', (-63.4, 12.0), 20))
    cut(body, box((-1.95, 1.95), (-70, -55), (12.3, 20)))
    dots = [cyl(1.0, -66.7, -66.0, c=(s * 5.2, 13.3), n=28) for s in (-1, 1)]
    return finish(soften(body, 0.25), 'rear_sight'), finish(merge('dots', *dots), 'rear_sight_outline')


# --- Frame and what is on it
UPPER = rounded([(-76.0, -11.8), (-77.4, -14.0), (-77.4, -16.8), (-75.8, -18.6), (-70.8, -19.7), (-64, -23), (-55, -27.5), (12, -27.6), (44, -27.6), (50, -27.4), (97.8, -27.4), (99.2, -26.4), (99.4, -11.8)], 0.7)
GUARD = Polygon([(-14, -24), *G.curve([(-14, -54.6), (-6.4, -52.4), (-2.4, -53.7), (2.3, -55.0), (7.1, -55.6), (24, -55.8), (42, -56.7)]), (48.9, -57.2), (50.2, -56.4), (50.0, -53.6), *G.curve([(48.8, -51.2), (47.0, -45), (46.4, -38), (47.2, -32), (49.4, -28.6)]), (53, -26), (53, -24)])
HOLE = rounded([(41.2, -28.4), (12, -28.0), (3.6, -30.2), (-2.2, -34.2), (-4.4, -39.5), (-4.0, -44), (-1.6, -48), (3.4, -50.9), (10, -51.7), (24, -52.0), (41.8, -52.6)], 2.0)
BUTTON = Point(-17.6, -44.5)
PANEL = Polygon([(-9.5, -30.5), (-32, -30.0), (-36, -37.5), (-50, -39.5), (-58, -51), (-66, -68), (-72, -83), (-74.5, -91), (-33, -94), (-28, -86), (-19.5, -61), (-13, -54), (-9.5, -44)]).buffer(-1.5).buffer(1.5)


def build(step=0.3):
    f = G.field(step)
    y, z = f.y, f.z
    d = G.shell(f, UPPER, guard=GUARD, hole=HOLE)
    edge = shapely.distance(G.SEAM, f.plane).astype(np.float32).reshape(1, *f.shape[1:])
    d = d + 0.45 * ease(0.42, 0.12, edge) * ease(8, 9, f.x)
    d = d + 0.3 * ease(0.2, -0.2, np.maximum(f.flat(PANEL), 10.4 - np.hypot(y - BUTTON.x, z - BUTTON.y))) * ease(8.5, 10, f.x)
    # A long seat for the lever, a line under the slide, the rail: a slim neck and three slots
    d = without(d, f.box((13.2, 20), (-28.5, 14.5), (-20.2, -11), 1.0), 0.8)
    d = without(d, f.box((12.3, 20), (55, 110), (-21.2, -18.6), 0.8), 1.2)
    d = without(d, f.box((10.4, 20), (57, 110), (-24.6, -21.4), 0.2), 0.3)
    for a in (91.0, 81.4, 71.8):
        d = without(d, f.box((-1, 20), (a - 2.6, a + 2.6), (-32, -25.0), 0.3), 0.4)
    ribs = 0.5 - 0.5 * np.cos(2 * np.pi * z / 1.9)
    d = d + 0.35 * ribs * ease(45.6, 46.2, y) * ease(50.4, 50.0, y) * ease(-31, -32, z) * ease(-54, -53, z) * ease(5, 4.4, f.x)
    return f.mesh(G.inside(f, G.seats(f, d)))


def texture_mask(v):
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]
    side = field_of(PANEL.buffer(-0.5).difference(BUTTON.buffer(11)), y, z)
    strap = G.straps(v)
    return {'grip_side': np.maximum(side * ease(10.6, 11.2, x), strap * (x >= 12.2)), 'grip_strap': strap * (x < 12.2)}


def slide_stop():
    """A long lever along the frame, ribbed where the thumb presses it."""
    out = []
    for s in (-1, 1):
        arm = prism([(12.2, -21.9), (10.8, -19.4), (4, -17.2), (-10, -13.2), (-24.0, -12.4), (-24.0, -17.0), (-12, -17.4), (2, -22.0), (8.2, -24.4), (11.2, -23.8)], s * 12.05, s * 12.95)
        lever = prism([(13.2, -13.6), (12.4, -12.6), (-25.4, -12.4), (-26.4, -13.4), (-26.4, -17.2), (-25.4, -18.0), (-6.5, -18.0), (4, -19.2), (10.2, -19.2), (13.2, -17.0)], s * 12.0, s * 14.3)
        join(lever, prism([(-7.0, -12.8), (-25.6, -12.8), (-25.6, -17.8), (-7.0, -17.8)], s * 13.6, s * 15.7))
        for i in range(4):
            z = -13.5 - i * 1.15
            cut(lever, prism([(s * 15.0, z), (s * 17, z + 0.1), (s * 17, z - 0.62), (s * 15.0, z - 0.5)], -30, -4, 'y'))
        join(arm, lever)
        if s < 0:
            join(arm, box((-12.6, -10.6), (-22.0, -18.0), (-13.2, -11.0)))
        out.append(arm)
    pin = cyl(1.6, -13.9, 13.9, 'x', PIN, 32)
    return finish(merge('slide_stop', *[soften(o, 0.22) for o in out], soften(pin, 0.3)), 'slide_stop', (0, *PIN))


def magazine_catch():
    """A round button with fine squares."""
    button = cyl(5.3, -16.0, -12.6, 'x', (BUTTON.x, BUTTON.y), 48)
    for i in range(-4, 5):
        cut(button, box((-17, -15.6), (BUTTON.x + i * 1.2 - 0.2, BUTTON.x + i * 1.2 + 0.2), (-51, -38)), box((-17, -15.6), (-25, -10), (BUTTON.y + i * 1.2 - 0.2, BUTTON.y + i * 1.2 + 0.2)))
    join(button, box((-13.4, 13.6), (-21.45, -13.75), (-48.2, -40.8)))
    return finish(soften(button, 0.25), 'mag_catch')


def trigger():
    """A strong hook, with its middle where the finger already is."""
    face = G.curve([(18.6, -49.2), (14.2, -44.4), (11.4, -38.0), (10.5, -31.0), (12.4, -23.0)], 5)
    back = G.curve([(16.2, -50.6), (9.2, -46.0), (4.4, -39.5), (0.6, -32.0), (1.6, -23.0)], 5)
    shoe = prism(back + face[::-1], -4.5, 4.5)
    join(shoe, cyl(2.7, -4.6, 4.6, 'x', PIN, 40))
    cut(shoe, box((-1.55, 1.55), (-10, 24), (-46.2, -26.0)), cyl(1.65, -9, 9, 'x', PIN, 24))
    middle = [p for p in face if -45.8 < p[1] < -26.5]
    blade = prism([(y - 3.4, z) for y, z in middle] + [(y + 0.75, z) for y, z in middle[::-1]], -1.2, 1.2)
    return finish(soften(shoe, 0.8, 4, 40), 'trigger', (0, *PIN), 50), finish(soften(blade, 0.5, 3, 40), 'trigger_safety', (0, 8.6, -28.0), 50)


def floor_plate(under):
    outline = Polygon([(-31, under(-31)), (-26.4, -106.4), (-25.0, -107.8), (-27.6, -110.6), (-38, -112.8), (-70.6, -111.6), (-73.6, -109.4), (-70.6, -102.2)]).buffer(-0.8, 4).buffer(0.8, 6)
    plate = prism(list(outline.exterior.coords)[:-1], -14.9, 14.9)
    for s in (-1, 1):   # the nose is round when seen from below
        cut(plate, prism([(s * 16, -20), (s * 16, -38), (s * 14.9, -38), (s * 13.4, -32), (s * 10, -28), (s * 5, -25), (0, -24.6), (0, -20)], -125, -95, 'z'))
    return plate


def magazine():
    from glock19_parts import magazine as shared
    return shared(floor_plate)


def markings():
    """Made up, no sign of the maker."""
    on = [on_side(text('MIQ', 4.6), -1, -12.77, 24, -4.6), on_side(text('9x19', 3.0), -1, -12.77, 8, -4.8), on_side(text('MIQ 011', 2.6), 1, 12.77, 40, -5.2)]
    slide_marks = finish(merge('markings_slide', *on), 'markings_slide', smooth=0)
    barrel_marks = finish(merge('markings_barrel', on_side(text('9x19', 2.8), 1, 9.33, 15, 3.8)), 'markings_barrel', (0, 10, -14.5), 0)
    frame_marks = finish(merge('markings_frame', *[on_side(text('PDP', 5.0), s, s * 16.1, -53, -99.0) for s in (-1, 1)], *[on_side(text('COMPACT', 2.3), s, s * 13.83, -42, -20.6) for s in (-1, 1)]), 'markings_frame', smooth=0)
    return slide_marks, barrel_marks, frame_marks
