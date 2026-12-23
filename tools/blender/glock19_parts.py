"""Every part of the Glock 19 Gen5 except the polymer frame, a game model by its looks. The inside is simplified so that its movement reads well.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the breech."""
import math

from shapes import *

ROD = -13.6          # height of the recoil spring
FRONT, REAR = 100.8, -73.2
LEAN = math.degrees(math.atan(0.404))


def slide():
    low, top, side, slope = -11.5, 10.6, 12.75, 3.4
    section = [(-side, low), (side, low), (side, top - slope), (side - slope, top), (-side + slope, top), (-side, top - slope)]
    nose = [(-side + 2.6, low + 0.6), (side - 2.6, low + 0.6), (side - 2.6, top - slope - 0.6), (side - slope - 1.6, top - 1.7), (-side + slope + 1.6, top - 1.7), (-side + 2.6, top - slope - 0.6)]
    body = hull([(x, y, z) for y in (REAR, 91.5) for x, z in section] + [(x, FRONT, z) for x, z in nose])
    lug = hull([(x, y, z) for y, a, b in ((85.5, 9.2, -21.2), (97.6, 9.2, -21.2), (99.4, 8.2, -20.2)) for x, z in ((-a, -10), (a, -10), (a, b + 3), (-a, b + 3), (a - 3, b), (3 - a, b))])
    join(body, lug)
    # Inside: room for the barrel, the locking block of the barrel, the recoil spring and the parts of the lock
    cut(body,
        cyl(7.35, 60, 110, n=64), cyl(8.3, 26, 87, n=64), box((-8.2, 8.2), (25.5, 86.5), (-30, 0)),
        box((-9.75, 9.75), (-0.2, 33.2), (-30, 7.4)),
        cyl(5.6, 80, 110, c=(0, ROD), n=48),
        cyl(3.9, REAR - 1, -6, c=(0, -1.5), n=40), cyl(1.3, -8, 2, n=24), box((-1.6, 1.6), (-66, -8), (-16, -3)),
        box((4.2, 8.6), (REAR - 1, -4), (-16, -5.6)), box((-7.4, -4.2), (REAR - 1, -12), (-16, -6.4)),
        box((-11.1, -7.0), (REAR - 1, 27), (-10.4, -7.6)), box((7.0, 11.1), (REAR - 1, 27), (-10.4, -7.6)),
        cyl(2.75, -16, -3, 'z', c=(5.9, -21), n=32),
        box((-9.6, 9.6), (REAR - 1, REAR + 1.9), (-12, 7.8)))
    # Ejection port, cut lower on the right side
    port = prism([(-6.9, 20), (-6.9, 6.0), (6, 6.0), (6, -1.2), (20, -1.2), (20, 20)], 0.4, 33.0, 'y')
    cut(body, port)
    cut(body, prism([(33, -1.2), (36.5, 12), (33, 12), (30, -1.2)], 8, 20, 'x'))
    # Grips at the back and at the front
    for a, count in ((-69.6, 9), (66.5, 7)):
        for i in range(count):
            y = a + i * 2.75
            for s in (-1, 1):
                cut(body, prism([(y, -12.5), (y + 1.35, -12.5), (y + 1.35, 7.0), (y, 7.0)], s * 12.05, s * 14, 'x'))
    cut(body, box((10.9, 14), (-32.5, 1.5), (-0.6, 4.7)))                                 # extractor
    cut(body, box((-14, -11.2), (-22.6, -17.4), (-12, -8.6)))                             # notch for the slide stop
    cut(body, box((-14, 14), (-66.6, -59.4), (9.4, 12)))                                  # rear sight
    cut(body, cyl(1.7, 7, 12, 'z', c=(0, 90.3), n=24))
    return finish(soften(body, 0.22, 2, 28), 'slide', smooth=40)


def front_sight():
    post = prism([(86.6, 10.55), (94.0, 10.55), (94.0, 11.6), (92.4, 13.6), (87.4, 15.3), (86.6, 15.3)], -2.05, 2.05)
    dot = cyl(1.15, 86.4, 86.75, c=(0, 13.35), n=32)
    return finish(soften(post, 0.2), 'front_sight'), finish(dot, 'front_sight_dot')


def rear_sight():
    body = hull([(x, y, z) for y, a, z in ((-66.4, 9.6, 9.5), (-59.6, 9.6, 9.5), (-66.4, 9.6, 12.4), (-59.6, 9.6, 11.6), (-66.0, 8.2, 15.4), (-62.0, 8.2, 15.2)) for x in (-a, a)])
    cut(body, box((-1.95, 1.95), (-70, -55), (12.3, 20)))
    u = join(box((-3.05, -2.25), (-66.65, -66.0), (12.6, 15.0)), box((2.25, 3.05), (-66.65, -66.0), (12.6, 15.0)), box((-3.05, 3.05), (-66.65, -66.0), (11.35, 12.0)), box((-3.05, -2.25), (-66.65, -66.0), (11.35, 12.7)), box((2.25, 3.05), (-66.65, -66.0), (11.35, 12.7)))
    return finish(soften(body, 0.2), 'rear_sight'), finish(u, 'rear_sight_outline')


def extractor():
    body = box((11.2, 12.9), (-31.8, 0.2), (0.0, 4.1))
    join(body, box((8.6, 12.9), (-1.6, 0.6), (0.0, 4.1)))
    cut(body, prism([(-4.0, -1), (-3.2, -1), (-3.2, 6), (-4.0, 6)], 12.5, 14, 'x'))
    return finish(soften(body, 0.25), 'extractor', (12, -28, 2))


def back_plate():
    plate = prism([(-9.4, -11.2), (9.4, -11.2), (9.4, 5.2), (7.0, 7.6), (-7.0, 7.6), (-9.4, 5.2)], REAR - 0.25, REAR + 1.8, 'y')
    cut(plate, cyl(3.4, REAR - 2, REAR + 0.25, c=(0, -1.5), n=40))
    return finish(soften(plate, 0.35), 'back_plate')


def striker():
    pin = lathe([(0, 1.0), (0.55, 0.8), (0.8, 0.0), (0.9, -7.5), (1.7, -8.5), (1.7, -46), (3.5, -46.3), (3.5, -52), (2.4, -52.3), (2.4, -64), (0, -64)], 32, (0, -1.5))
    join(pin, box((-1.3, 1.3), (-51.6, -48.6), (-13.8, -2)))
    pin.data.transform(Matrix.Translation((0, 0, 0)))
    return finish(pin, 'striker')


def striker_spring():
    return finish(coil(2.9, 0.38, -45.8, -10.5, 14, c=(0, -1.5)), 'striker_spring', (0, -45.8, -1.5), 180)


def striker_safety():
    body = lathe([(0, 0), (2.1, 0), (2.5, 0.5), (2.5, 2.4), (1.7, 2.7), (1.7, 3.8), (2.5, 4.1), (2.5, 7), (0, 7)], 32)
    turned(body, 90, 'X')
    moved(body, 5.9, -21, -10.2)
    return finish(body, 'striker_safety')


def barrel():
    tube = lathe([(4.9, 24), (6.85, 24), (6.85, 100.6), (6.2, 101.9), (5.4, 102.2), (4.9, 101.4)], 96)
    hood = [(-9.3, -7.6), (9.3, -7.6), (9.3, 6.9), (6.6, 10.35), (-6.6, 10.35), (-9.3, 6.9)]
    block = prism(hood, 0.7, 31.6, 'y')
    join(block, box((-5.6, 5.6), (-2.6, 1.5), (6.0, 10.35)))
    join(block, lathe([(0, 28), (8.9, 28), (8.9, 32), (6.85, 40), (6.85, 60), (0, 60)], 96))
    lug = prism([(1.5, -6), (1.5, -12.5), (5.5, -18.2), (12, -18.2), (18.5, -14), (22.5, -7)], -4.6, 4.6)
    cut(lug, prism([(9.6, -13.6), (13.4, -11.0), (16, -11.0), (16, -14.0), (11.6, -16.6), (8.6, -16.6)], -6, 6))
    join(block, lug)
    cut(block, lathe([(0, -5), (5.05, -5), (5.05, 19.2), (4.5, 19.8), (4.5, 70), (0, 70)], 64))
    ramp = turned(cyl(5.3, -14, 6, n=48), 32, 'X', (0, 0, 0))
    cut(block, moved(ramp, 0, 1.0, -5.6))
    # The rifling is a rounded hexagon that turns along the barrel
    n, m, verts, faces = 48, 60, [], []
    for j in range(m + 1):
        y, twist = 21 + 80.4 * j / m, 2 * math.pi * 0.32 * j / m
        for i in range(n):
            a = 2 * math.pi * i / n
            r = 4.52 - 0.2 * (0.5 + 0.5 * math.cos(6 * a))
            verts.append((r * math.cos(a + twist), y, r * math.sin(a + twist)))
    for j in range(m):
        for i in range(n):
            p, q = j * n, (j + 1) * n
            faces.append((p + i, q + i, q + (i + 1) % n, p + (i + 1) % n))
    bore = add('bore', verts, faces)
    bore.data.flip_normals() if bore.data.polygons[0].normal.dot(Vector(bore.data.polygons[0].center) * Vector((1, 0, 1))) > 0 else None
    cut(tube, cyl(4.62, 0, 101.0, n=64))
    keepers = keep(tube, box((-20, 20), (59.98, 120), (-20, 20)))
    return finish(merge('barrel', soften(block, 0.25, 2, 30), keepers, bore), 'barrel', (0, 10, -14.5), 40)


def recoil():
    rod = lathe([(0, 9.6), (5.6, 9.6), (5.6, 11.6), (2.3, 12.0), (2.3, 99.2), (1.4, 100.2), (0, 100.2)], 48, (0, ROD))
    sleeve = lathe([(2.6, 60), (3.7, 60), (3.7, 96.8), (5.3, 97.0), (5.3, 98.8), (4.6, 99.4), (2.6, 99.4)], 48, (0, ROD))
    return (finish(rod, 'recoil_rod'), finish(sleeve, 'recoil_sleeve'),
            finish(coil(4.55, 0.55, 11.7, 96.9, 19, c=(0, ROD), sides=10, steps=28), 'recoil_spring', (0, 11.7, ROD), 180))


def locking_block():
    body = box((-9.3, 9.3), (-3.5, 24.5), (-20, -13.2))
    cut(body, box((-5.2, 5.2), (-6, 21), (-24, -9)), box((-6.2, 6.2), (20, 27), (-16.5, -9)))
    for s in (-1, 1):
        join(body, box(sorted((s * 7.2, s * 10.9)), (2, 13), (-13.4, -8.0)))
        cut(body, box(sorted((s * 6, s * 9.3)), (0, 15), (-12.2, -10.6)))
    cut(body, box((-20, 20), (14.6, 19.4), (-19, -14.6)))
    return finish(soften(body, 0.25), 'locking_block')


def rails():
    out = []
    for s in (-1, 1):
        plate = box(sorted((s * 9.0, s * 9.8)), (-66, -50), (-17, -7.9))
        join(plate, box(sorted((s * 9.0, s * 10.9)), (-66, -50), (-9.9, -7.9)))
        out.append(soften(plate, 0.2))
    return finish(merge('rails', *out), 'rails')


def slide_lock():
    bar = box((-13.0, 13.0), (14.9, 19.1), (-18.2, -15.4))
    for s in (-1, 1):
        tab = box(sorted((s * 12.4, s * 13.9)), (13.2, 22.6), (-18.0, -13.2))
        for i in range(4):
            cut(tab, prism([(12, -17.4 + i * 1.1), (24, -17.4 + i * 1.1), (24, -16.95 + i * 1.1), (12, -16.95 + i * 1.1)], s * 13.65, s * 15))
        join(bar, tab)
    return finish(soften(bar, 0.2), 'slide_lock')


def slide_stop():
    out = []
    for s in (-1, 1):
        plate = prism([(6.4, -16.6), (4.6, -14.6), (-8, -13.6), (-17, -12.7), (-38, -12.7), (-39.4, -14.0), (-39.4, -16.2), (-36, -17.2), (-22, -17.0), (-8, -17.6), (0, -21.2), (4.6, -21.2), (6.4, -19.2)], s * 13.0, s * 13.9)
        ledge = hull([(s * x, y, z) for y, x, z in ((-38.6, 13.2, -12.9), (-24, 13.2, -12.9), (-38.6, 15.9, -13.2), (-26, 15.2, -13.2), (-38.6, 15.9, -14.2), (-26, 15.2, -14.2), (-38.6, 13.2, -15.6), (-24, 13.2, -15.6))])
        for i in range(5):
            cut(ledge, box((-20, 20), (-37.4 + i * 2.2, -36.6 + i * 2.2), (-13.6, -10)))
        join(plate, ledge)
        if s < 0:
            join(plate, box((-13.8, -10.6), (-22.0, -18.0), (-13.6, -10.2)))
        out.append(plate)
    pin = cyl(1.5, -13.4, 13.4, 'x', (3.0, -18.8), 24)
    return finish(merge('slide_stop', *[soften(o, 0.22) for o in out], pin), 'slide_stop', (0, 3.0, -18.8))


def pins():
    return finish(soften(cyl(1.5, -13.5, 13.5, 'x', (-55.5, -28.6), 24), 0.3), 'pins')


def magazine_catch():
    button = prism([(-21.4, -44.4), (-13.8, -44.4), (-13.8, -37.2), (-21.4, -37.2)], -15.7, -8.8)
    for i in range(4):
        cut(button, box((-17, -15.25), (-23, -12), (-43.3 + i * 1.7, -42.6 + i * 1.7)))
    join(button, box((-9, 13.4), (-21.2, -14.0), (-44.2, -37.4)))
    return finish(soften(button, 0.45), 'mag_catch')


def trigger():
    from scipy.interpolate import CubicSpline
    import numpy as np
    def line(p):
        p = np.array(p, float)
        return [tuple(v) for v in CubicSpline(p[:, 1], p[:, 0])(np.linspace(p[0, 1], p[-1, 1], 22))[:, None] * [1, 0] + np.c_[np.zeros(22), np.linspace(p[0, 1], p[-1, 1], 22)]]
    face = line([(12.6, -43.0), (9.0, -38.0), (7.2, -32.0), (6.8, -26.0), (6.4, -20.0)])
    back = line([(9.8, -43.2), (4.6, -38.0), (2.0, -32.0), (0.6, -26.0), (-0.6, -20.0)])
    shoe = prism(back + [(4.4, -15.6), (0.8, -15.6)][:0] + face[::-1], -4.2, 4.2)
    join(shoe, cyl(4.0, -4.6, 4.6, 'x', (3.0, -18.8), 40))
    cut(shoe, box((-1.55, 1.55), (-10, 20), (-41.2, -21.5)))
    cut(shoe, cyl(1.55, -9, 9, 'x', (3.0, -18.8), 24))
    blade = prism([(y - 3.4, z) for y, z in face if -40.8 < z < -22] + [(y + 0.75, z) for y, z in face[::-1] if -40.8 < z < -22], -1.2, 1.2)
    return finish(soften(shoe, 0.8, 4, 40), 'trigger', (0, 3.0, -18.8), 50), finish(soften(blade, 0.5, 3, 40), 'trigger_safety', (0, 5.0, -24.0), 50)


def fire_control():
    bar = prism([(1.6, -23.6), (3.8, -21.2), (0, -18.4), (-12, -14.8), (-24, -14.2), (-46, -14.2), (-58, -15.2), (-58, -18.2), (-46, -17.2), (-24, -17.2), (-10, -18.0)], 5.3, 6.5)
    join(bar, box((-4.6, 6.5), (-57.6, -51.2), (-18.0, -16.8)), box((-1.6, 1.6), (-53.2, -51.2), (-17.4, -12.0)),
         prism([(-24, -15), (-17, -15), (-18.4, -10.4), (-22, -10.4)], 5.3, 6.5))
    link = prism([(-61, -30), (-58, -30), (-54, -21), (-49.5, -18.8), (-49.5, -17.6), (-56, -18.2), (-61, -22)], 6.6, 7.3)
    kicker = prism([(-60, -26), (-52, -26), (-50, -17), (-22, -10.6), (-20, -7.2), (-24, -7.2), (-52, -11.8), (-58, -16)], -6.2, -5.2)
    house = box((-7.3, 7.3), (-61.4, -41), (-34, -19))
    cut(house, box((-5.0, 5.0), (-58.8, -43.5), (-30, -10)), cyl(1.6, -20, 20, 'x', (-55.5, -28.6), 24), box((5.0, 9), (-50, -40), (-36, -24)))
    return (finish(soften(bar, 0.15), 'trigger_bar'), finish(soften(link, 0.12), 'connector', (6.9, -58, -29)),
            finish(soften(kicker, 0.15), 'ejector'), finish(soften(house, 0.4), 'trigger_housing'))


def serial_plate():
    plate = box((-6.6, 6.6), (53.5, 65.5), (-24.55, -23.6))
    return finish(soften(plate, 0.25), 'serial_plate')


# --- Magazine. Built upright, its node leans with the grip. Origin at the top, in the middle of the first round

MAG = (0, -17.8, -9.4)


def in_magazine(o):
    """From the pistol into the leaning magazine."""
    return turned(moved(o, *(-v for v in MAG)), LEAN)


def magazine():
    import numpy as np
    back, front, wide, deep = -17.0, 17.0, 11.35, 99.0
    def ring(z, k, b=back, f=front, r=2.4):
        pts, half = [], wide - k
        for cx, cy, a in ((half - r, f - r, 0), (r - half, f - r, 90), (r - half, b + r, 180), (half - r, b + r, 270)):
            pts += [(cx + r * math.cos(math.radians(a + t)), cy + r * math.sin(math.radians(a + t)), z) for t in (0, 22.5, 45, 67.5, 90)]
        return pts
    def loft(rings):
        n = len(rings[0])
        verts = [p for q in rings for p in q]
        faces = [range(n), range((len(rings) - 1) * n, len(rings) * n)]
        faces += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)]
        return add('mag', verts, faces)
    body = loft([ring(-deep, 0), ring(-19, 0), ring(-6.5, 4.2), ring(12, 5.4)])
    space = loft([ring(-deep - 1, 1.3, back + 1.2, front - 1.2, 1.6), ring(-19.5, 1.3, back + 1.2, front - 1.2, 1.6), ring(-6.5, 5.5, back + 1.2, front - 1.2, 1.6), ring(1.8, 6.6, back + 1.2, front - 1.2, 1.6)])
    cut(body, space)
    # The lips follow the bore, so the top is cut at an angle and opens to the front
    lean = LEAN
    top = turned(box((-20, 20), (-60, 60), (3.6, 60)), lean, 'X')
    cut(body, top)
    cut(body, turned(box((-4.35, 4.35), (-60, 60), (-3.0, 60)), lean, 'X'))
    cut(body, turned(box((-20, 20), (8.0, 60), (-1.6, 60)), lean, 'X'))
    cut(body, box((-15, -9), (4.6, 12.6), (-33.6, -28.2)), box((9, 15), (4.6, 12.6), (-33.6, -28.2)))          # catch notches
    for i in range(5):                                                                                          # witness holes
        z = -26 - i * 14.2
        for x in (-4.6, 4.6):
            cut(body, cyl(1.7, back - 3, back + 3, 'y', (x, z), 24))
    cut(body, *[prism([(-3, -80), (3, -80), (3, -44), (-3, -44)], s * 11.0, s * 13) for s in (-1, 1)])
    cut(body, in_magazine(box((-20, 20), (-120, 20), (-140, -101.6))))
    body_part = finish(soften(body, 0.3, 2, 40), 'mag_body', smooth=40)

    # The floor plate lies level with the barrel, so it is drawn on the pistol and turned into the magazine
    plate = hull([(x, y, z) for z, k in ((-100.9, 0.5), (-102.4, 0), (-109.6, 0.4), (-111.4, 2.0)) for x in (-14.6 + k, 14.6 - k) for y in (-77.5 + k, -36.2 - k)])
    join(plate, hull([(x, y, z) for x in (-10.8, 10.8) for y, z in ((-38, -102.6), (-31.6, -104.4), (-31.2, -108.6), (-38, -111.0))]))
    cut(plate, cyl(2.2, -120, -110.4, 'z', (0, -56), 32))
    for s in (-1, 1):
        cut(plate, box(sorted((s * 14.1, s * 16)), (-72, -42), (-107.2, -105.6)))
    floor = finish(in_magazine(soften(plate, 0.9, 3, 25)), 'mag_floor', smooth=40)

    follow = hull([(x, y, z) for z, k in ((-8.5, 0), (-2, 0.6)) for x in (-8.6 + k, 8.6 - k) for y in (-15.0, 15.0)] + [(x, y, 1.5) for x in (-4.0, 4.0) for y in (-14.5, 10)])
    join(follow, box((-8.8, 8.8), (-15, -10), (-12.5, -7)), box((-8.8, 8.8), (10, 15), (-12.5, -7)))
    cut(follow, *[turned(box(sorted((s * 4.4, s * 14)), (-30, 30), (-2.6, 20)), s * -28, 'Y', (s * 4.4, 0, -2.6)) for s in (-1, 1)])
    moved(follow, 0, 0, -8.0)
    follower = finish(soften(follow, 0.5, 2, 30), 'mag_follower', (0, 0, 0))
    spring = finish(coil(12.2, 0.62, -deep + 6.4, -16.5, 9.5, 'z', squash=1.0, sides=8, steps=28), 'mag_spring', (0, 0, -deep + 6.4), 180)
    for v in spring.data.vertices:   # an oval spring that fills the box
        v.co.x *= 0.62
        v.co.y *= 1.07
    return body_part, floor, follower, spring


def stack(count=15):
    """Places of the rounds in a full magazine, the first on top: (x, down along the magazine)."""
    out, x, down = [], [0.0, 2.9, -4.7], [0.0, 8.2, 13.6]
    for i in range(count):
        if i < 3:
            out.append((x[i], down[i]))
        else:
            out.append((4.9 if i % 2 else -4.9, 13.6 + (i - 2) * 5.0))
    return out


# --- The 9 mm Luger round. Origin at the base of the case, the bullet points to the muzzle

def cartridge():
    mouth = 19.0
    outside = [(0.0, 0.35), (2.55, 0.35), (2.55, 0.0), (4.55, 0.0), (4.95, 0.35), (4.95, 1.1), (4.35, 1.55), (4.35, 2.15), (4.93, 2.95), (4.82, mouth)]
    full = lathe(outside + [(4.55, mouth), (4.5, 6.0), (0, 5.0)], 64)
    curve = [(4.5, 14), (4.5, 19.4), (4.42, 20.8), (4.2, 22.6), (3.8, 24.5), (3.2, 26.4), (2.4, 28.1), (1.5, 29.2), (0.7, 29.65), (0, 29.75)]
    bullet = lathe([(0, 14)] + curve, 64)
    primer = lathe([(0, 0.12), (1.9, 0.12), (2.2, 0.38), (2.2, 1.5), (0, 1.5)], 48)
    fired = lathe([(0, 1.0), (0.55, 0.85), (0.95, 0.4), (1.2, 0.16), (1.9, 0.12), (2.2, 0.38), (2.55, 0.42), (2.55, 0.0), (4.55, 0.0), (4.95, 0.35), (4.95, 1.1), (4.35, 1.55), (4.35, 2.15), (4.96, 2.95), (4.9, mouth), (4.62, mouth), (4.55, 6.0), (0.9, 4.6), (0.9, 3.4), (0, 3.4)], 64)
    return finish(full, 'case', smooth=32), finish(primer, 'primer', smooth=32), finish(bullet, 'bullet', smooth=32), finish(fired, 'case_fired', smooth=32)


def markings():
    left, x = [], 12.79
    left.append(on_side(text('GLOCK', 6.6), -1, -x, 47, -1.8))
    left.append(on_side(text('19', 6.6), -1, -x, 22, -1.8))
    left.append(on_side(text('Gen5', 4.0), -1, -x, 10.5, -2.6))
    left.append(on_side(text('AUSTRIA', 3.6), -1, -x, -10, -2.6))
    left.append(on_side(text('9x19', 3.6), -1, -x, -32, -2.6))
    left.append(on_side(text('MIQ 019', 3.0), 1, x, 47, -1.8))
    slide_marks = finish(merge('markings_slide', *left), 'markings_slide', smooth=0)
    barrel_marks = finish(merge('markings_barrel', on_side(text('MIQ 019', 2.8), 1, 9.33, 21, 3.8), on_side(text('9x19', 2.8), 1, 9.33, 8, 3.8)), 'markings_barrel', (0, 10, -14.5), 0)
    return slide_marks, barrel_marks
