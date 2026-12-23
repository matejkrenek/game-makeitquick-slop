"""Every part of the Glock 19 Gen5 except the polymer frame, a game model by its looks. The inside is simplified so that its movement reads well.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up, origin on the bore axis at the breech."""
import math

from shapely.geometry import LineString, Polygon

from shapes import *

ROD = -13.6          # height of the recoil spring
FRONT, REAR = 100.0, -73.2
PIN = (9.4, -21.9)   # the trigger and the slide stop turn here, the same as in glock19_frame.py
SLOPE = 0.404       # how much the grip runs back for every millimetre down
LEAN = math.degrees(math.atan(SLOPE))


def slide():
    low, top, side = -11.7, 10.6, 12.75
    def half(k, h):   # one side of the outline from the bottom up, k mm in from the side and h mm lower
        return [(side - k, low + (0.5 if k else 0)), (side - k, top - 2.6 - h), (side - k - 0.45, top - 1.25 - h), (side - k - 1.3, top - 0.4 - h), (side - k - 2.7, top - h)]
    def outline(k, h):
        return [(s * x, z) for s in (-1, 1) for x, z in half(k, h)]
    body = hull([(x, y, z) for y in (REAR, 93.4) for x, z in outline(0, 0)] + [(x, FRONT - 1.4, z) for x, z in outline(2.5, 0.3)] + [(x, FRONT, z) for x, z in outline(3.6, 1.5)])
    hollow(body)
    # Grips at the back and at the front
    for a in (-63.4, 54.1):
        for i in range(7):
            y = a + i * 5.12
            for s in (-1, 1):
                cut(body, prism([(y, -12.5), (y + 2.5, -12.5), (y + 2.5, 8.5), (y, 8.5)], s * 12.0, s * 14, 'x'))
    cut(body, box((10.9, 14), (-32.5, 1.5), (-0.6, 4.7)))                                 # extractor
    return finish(soften(seats(body), 0.22, 2, 28), 'slide', smooth=40)


def hollow(body):
    """Everything inside of a slide and the ejection port. Any slide with this inside moves by the mechanics of the Glock."""
    lug = hull([(x, y, z) for y, a, b in ((85.5, 9.2, -21.2), (97.2, 9.2, -21.2), (98.8, 8.2, -20.2)) for x, z in ((-a, -10), (a, -10), (a, b + 3), (-a, b + 3), (a - 3, b), (3 - a, b))])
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
    return body


def seats(body):
    cut(body, box((-14, -10.4), (-22.6, -17.4), (-12, -8.4)))                             # notch for the slide stop
    cut(body, box((-14, 14), (-66.6, -59.4), (9.4, 12)))                                  # rear sight
    return cut(body, cyl(1.7, 7, 12, 'z', c=(0, 91.3), n=24))


def front_sight():
    post = prism([(88.4, 10.45), (94.0, 10.45), (94.0, 11.0), (91.9, 14.9), (91.4, 15.2), (88.4, 15.2)], -2.05, 2.05)
    dot = cyl(1.15, 88.2, 88.55, c=(0, 13.35), n=32)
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
    plate = prism([(-9.4, -11.2), (9.4, -11.2), (9.4, 4.0), (9.0, 5.8), (7.8, 7.1), (6.0, 7.6), (-6.0, 7.6), (-7.8, 7.1), (-9.0, 5.8), (-9.4, 4.0)], REAR - 0.25, REAR + 1.8, 'y')
    for i in range(7):
        cut(plate, box((-7.4, 7.4), (REAR - 2, REAR), (-5.6 + i * 1.3, -5.2 + i * 1.3)))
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
    tube = lathe([(4.9, 24), (6.85, 24), (6.85, 100.2), (6.2, 101.4), (5.4, 101.7), (4.9, 100.9)], 96)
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
        y, twist = 21 + 79.9 * j / m, 2 * math.pi * 0.32 * j / m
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
    cut(tube, cyl(4.62, 0, 100.5, n=64))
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
    bar = box((-12.6, 12.6), (14.9, 19.1), (-18.2, -15.4))
    for s in (-1, 1):
        tab = box(sorted((s * 11.6, s * 13.4)), (18.7, 22.4), (-22.4, -15.0))
        for i in range(6):
            cut(tab, box(sorted((s * 13.05, s * 15)), (18, 24), (-21.9 + i * 1.1, -21.4 + i * 1.1)))
        join(bar, tab)
    return finish(soften(bar, 0.2), 'slide_lock')


def slide_stop():
    """The arm hides between the frame and the slide, only the ribbed thumb piece shows."""
    out = []
    for s in (-1, 1):
        arm = prism([(12.2, -21.9), (10.8, -19.4), (4, -17.2), (-10, -13.2), (-24.0, -12.4), (-24.0, -17.0), (-12, -17.4), (2, -22.0), (8.2, -24.4), (11.2, -23.8)], s * 12.05, s * 12.95)
        thumb = hull([(s * x, y, z) for x, y, z in ((11.6, -24.2, -12.0), (11.6, -13.4, -12.0), (15.0, -24.2, -12.0), (14.6, -13.6, -12.0), (16.0, -23.8, -12.9), (15.4, -14.2, -12.9), (15.6, -23.8, -17.0), (15.0, -14.2, -17.0), (11.6, -24.2, -17.6), (11.6, -13.4, -17.6))])
        for i in range(4):
            cut(thumb, prism([(s * 14.6, -12.9 - i * 1.15), (s * 17, -12.9 - i * 1.15), (s * 17, -13.4 - i * 1.15), (s * 14.6, -13.4 - i * 1.15)], -30, -10, 'y'))
        join(arm, thumb)
        if s < 0:
            join(arm, box((-12.6, -10.6), (-22.0, -18.0), (-13.2, -11.0)))
        out.append(arm)
    pin = cyl(1.6, -13.9, 13.9, 'x', PIN, 32)
    return finish(merge('slide_stop', *[soften(o, 0.22) for o in out], soften(pin, 0.3)), 'slide_stop', (0, *PIN))


def pins():
    return finish(soften(cyl(1.5, -13.5, 13.5, 'x', (-53.4, -38.2), 24), 0.3), 'pins')


def magazine_catch():
    button = prism([(-23.6, -48.0), (-11.6, -48.0), (-11.6, -41.0), (-23.6, -41.0)], -16.0, -12.6)
    for i in range(10):
        cut(button, box((-17, -15.5), (-23.2 + i * 1.17, -22.65 + i * 1.17), (-50, -39)))
    turned(button, 10, 'X', (0, -17.6, -44.5))
    join(button, box((-13.4, 13.6), (-21.45, -13.75), (-48.2, -40.8)))
    return finish(soften(button, 0.3), 'mag_catch')


def trigger():
    from scipy.interpolate import CubicSpline
    import numpy as np
    def line(p):
        p = np.array(p, float)
        return [tuple(v) for v in CubicSpline(p[:, 1], p[:, 0])(np.linspace(p[0, 1], p[-1, 1], 22))[:, None] * [1, 0] + np.c_[np.zeros(22), np.linspace(p[0, 1], p[-1, 1], 22)]]
    face = line([(17.2, -48.4), (13.6, -43.0), (11.3, -37.0), (10.4, -31.0), (11.6, -23.0)])
    back = line([(14.6, -50.0), (8.8, -44.6), (4.2, -39.0), (0.2, -33.0), (1.6, -23.0)])
    shoe = prism(back + face[::-1], -4.2, 4.2)
    join(shoe, cyl(2.7, -4.6, 4.6, 'x', PIN, 40))
    cut(shoe, box((-1.55, 1.55), (-10, 24), (-46.2, -26.0)))
    cut(shoe, cyl(1.65, -9, 9, 'x', PIN, 24))
    blade = prism([(y - 3.4, z) for y, z in face if -45.8 < z < -26.5] + [(y + 0.75, z) for y, z in face[::-1] if -45.8 < z < -26.5], -1.2, 1.2)
    return finish(soften(shoe, 0.8, 4, 40), 'trigger', (0, *PIN), 50), finish(soften(blade, 0.5, 3, 40), 'trigger_safety', (0, 8.6, -28.0), 50)


def fire_control():
    bar = prism([(1.6, -23.6), (3.8, -21.2), (0, -18.4), (-12, -14.8), (-24, -14.2), (-46, -14.2), (-58, -15.2), (-58, -18.2), (-46, -17.2), (-24, -17.2), (-10, -18.0)], 5.3, 6.5)
    join(bar, box((-4.6, 6.5), (-57.6, -51.2), (-18.0, -16.8)), box((-1.6, 1.6), (-53.2, -51.2), (-17.4, -12.0)),
         prism([(-24, -15), (-17, -15), (-18.4, -10.4), (-22, -10.4)], 5.3, 6.5))
    link = prism([(-56.2, -31), (-53.6, -31), (-52, -21), (-49.5, -18.8), (-49.5, -17.6), (-56, -18.2), (-58.4, -22)], 6.6, 7.3)
    kicker = prism([(-57, -26), (-52, -26), (-50, -17), (-22, -10.6), (-20, -7.2), (-24, -7.2), (-52, -11.8), (-58, -16)], -6.2, -5.2)
    house = prism([(-60.8, -19), (-59.9, -24), (-56.3, -31), (-56.3, -41.2), (-49.8, -41.2), (-41, -19.5)], -7.3, 7.3)
    cut(house, prism([(-57.6, -10), (-57.6, -23), (-54.4, -30), (-48.2, -30), (-44, -20), (-44, -10)], -5, 5), cyl(1.6, -20, 20, 'x', (-53.4, -38.2), 24))
    return (finish(soften(bar, 0.15), 'trigger_bar'), finish(soften(link, 0.12), 'connector', (6.9, -55, -30)),
            finish(soften(kicker, 0.15), 'ejector'), finish(soften(house, 0.4), 'trigger_housing'))


def serial_plate():
    plate = box((-6.6, 6.6), (64, 76), (-25.75, -24.6))
    return finish(soften(plate, 0.25), 'serial_plate')


# --- Magazine. Built upright, its node leans with the grip. Origin at the top, in the middle of the first round

MAG = (0, -17.8, -9.4)


def in_magazine(o):
    """From the pistol into the leaning magazine."""
    return turned(moved(o, *(-v for v in MAG)), LEAN)


def glock_floor(under):
    outline = Polygon([(-31.2, -106.1), (-29.0, -107.4), (-29.2, -110.4), (-34.4, -113.5), (-72.0, -110.4), (-73.9, -108.2), (-70.6, -102.2)]).buffer(-1.0, 4).buffer(1.0, 6)
    plate = prism(list(outline.exterior.coords)[:-1], -14.4, 14.4)
    cut(plate, cyl(2.2, -120, -110.6, 'z', (0, -53), 32))
    for s in (-1, 1):
        cut(plate, hull([(s * x, y, under(y) + z) for x in (13.9, 16) for y in (-68, -35) for z in (-3.4, -4.2)]))
    return plate


def magazine(floor_plate=None):
    """floor_plate(under) = another shape of the floor plate, drawn on the pistol"""
    import numpy as np
    back, front, wide, deep = -17.0, 17.0, 11.35, 110.0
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
    cut(body, box((-15, -9), (6.0, 14.0), (-37.2, -31.6)), box((9, 15), (6.0, 14.0), (-37.2, -31.6)))          # catch notches
    # A hole for every round from the fourth on: brass is seen in the hole with the number of rounds and in all above it
    holes = [(n, x, -14.9 * math.sin(math.radians(LEAN)) - down) for n, (x, down) in enumerate(stack(), 1) if n > 3]
    cut(body, *[cyl(1.75, back - 3, back + 3, 'y', (x, z), 24) for _, x, z in holes])
    cut(body, *[prism([(-3, -80), (3, -80), (3, -44), (-3, -44)], s * 11.0, s * 13) for s in (-1, 1)])
    under = lambda y: -106.1 - (y + 30.9) * 0.099   # the top of the floor plate, it rises a little to the back
    cut(body, in_magazine(prism([(0, under(0) - 0.6), (0, -160), (-120, -160), (-120, under(-120) - 0.6)], -20, 20)))
    body_part = finish(soften(body, 0.3, 2, 40), 'mag_body', smooth=40)

    numbers = [moved(turned(text(str(n), 2.7), 90), math.copysign(1.2, x), back - 0.03, z) for n, x, z in holes]
    finish(merge('mag_numbers', *numbers), 'mag_numbers', smooth=0)

    # The floor plate is drawn on the pistol and turned into the magazine
    floor = finish(in_magazine(soften((floor_plate or glock_floor)(under), 0.9, 3, 25)), 'mag_floor', smooth=40)

    follow = hull([(x, y, z) for z, k in ((-8.5, 0), (-2, 0.6)) for x in (-8.6 + k, 8.6 - k) for y in (-15.0, 15.0)] + [(x, y, 1.5) for x in (-4.0, 4.0) for y in (-14.5, 10)])
    join(follow, box((-8.8, 8.8), (-15, -10), (-12.5, -7)), box((-8.8, 8.8), (10, 15), (-12.5, -7)))
    cut(follow, *[turned(box(sorted((s * 4.4, s * 14)), (-30, 30), (-2.6, 20)), s * -28, 'Y', (s * 4.4, 0, -2.6)) for s in (-1, 1)])
    moved(follow, 0, 0, -8.0)
    follower = finish(soften(follow, 0.5, 2, 30), 'mag_follower', (0, 0, 0))
    spring = finish(coil(12.2, 0.62, -98.5, -16.5, 10, 'z', squash=1.0, sides=8, steps=28), 'mag_spring', (0, 0, -98.5), 180)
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


def badge(w, h, stroke=0.42):
    """The maker's sign: LOCK inside a big G drawn as a rounded frame."""
    r, path = h * 0.24, []
    def corner(x, y, a):
        path.extend((x + r * math.cos(math.radians(a + t)), y + r * math.sin(math.radians(a + t))) for t in range(0, 91, 15))
    path.append((w / 2, h * 0.14))
    corner(w / 2 - r, h / 2 - r, 0)
    corner(r - w / 2, h / 2 - r, 90)
    corner(r - w / 2, r - h / 2, 180)
    corner(w / 2 - r, r - h / 2, 270)
    path += [(w / 2, -h * 0.26), (-w * 0.3, -h * 0.26), (-w * 0.3, h * 0.2)]
    ring = LineString(path).buffer(stroke / 2, 4, cap_style=2)
    o = prism(list(ring.exterior.coords)[:-1], 0, 0.02, 'z')
    word = moved(text('LOCK', h * 0.42), w * 0.06, -h * 0.02)
    return merge('badge', o, word)


def markings():
    left, x = [], 12.77
    left.append(on_side(badge(10.6, 8.2), -1, -x, 40, -1.6))
    left.append(on_side(text('19', 5.8), -1, -x, 25.5, -1.6))
    left.append(on_side(text('Gen5', 3.4), -1, -x, 17.6, -2.4))
    left.append(on_side(text('AUSTRIA', 3.9), -1, -x, 1.8, -1.9))
    left.append(on_side(text('9x19', 4.1), -1, -x, -16.5, -1.7))
    left.append(on_side(text('MIQ 019', 3.0), 1, x, 45.5, -1.8))
    slide_marks = finish(merge('markings_slide', *left), 'markings_slide', smooth=0)
    barrel_marks = finish(merge('markings_barrel', on_side(text('MIQ 019', 2.8), 1, 9.33, 21, 3.8), on_side(text('9x19', 2.8), 1, 9.33, 8, 3.8)), 'markings_barrel', (0, 10, -14.5), 0)
    frame_marks = finish(merge('markings_frame', *[on_side(badge(9.4, 7.6), s, s * 14.44, -55.7, -80.8) for s in (-1, 1)]), 'markings_frame', smooth=0)
    return slide_marks, barrel_marks, frame_marks
