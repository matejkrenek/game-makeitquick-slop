"""Shapes of the sights and of the rail they stand on. Our own designs, no real product is copied.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up. Zero is the middle of the top of the rail, the grooves of the rail lie every PITCH from it."""
from shapes import *

PITCH = 10.01
RAIL = [(7.8, 0), (10.6, -2.8), (10.6, -3.5), (7.8, -6.3)]   # right half of the profile, from the top down
IRON = PITCH * 5                                             # how far the front and the rear iron sight stand from the middle


def sides(half):
    return list(half) + [(-x, z) for x, z in reversed(half)]


def slab(half, a, b, name='part'):
    """A symmetric outline (x, z) given by its right half from the top down, pulled along the barrel."""
    return prism(sides(half), a, b, 'y', name)


def screw(x, y, z, r=2.4, deep=1.1, side=1, out=0.8):
    """Head of a screw on a side wall, with a socket for a key."""
    a, b = sorted((x - side * 1.5, x + side * out))
    head = cyl(r, a, b, 'x', (y, z), 32)
    a, b = sorted((x + side * (out - deep), x + side * (out + 1)))
    return cut(head, prism(circle(r * 0.55, 6, (y, z)), a, b, 'x'))


def knurled(r, a, b, c, axis='x', teeth=26, deep=0.45):
    n = teeth * 4
    return prism([(c[0] + (r - (deep if i % 4 > 1 else 0)) * math.cos(2 * math.pi * i / n), c[1] + (r - (deep if i % 4 > 1 else 0)) * math.sin(2 * math.pi * i / n)) for i in range(n)], a, b, axis)


def rail(a=-75, b=75):
    body = slab(RAIL + [(7.8, -9.5)], a, b, 'rail')
    n = int(b // PITCH)
    for i in range(-n, n + 1):
        cut(body, box((-20, 20), (i * PITCH - 2.62, i * PITCH + 2.62), (-3, 5)))
    return finish(soften(body, 0.3), 'rail')


def ak_rail(half=72):
    """A rail for the AK-47, which has none: a saddle over its dust cover. The cover (ak47_parts.py) has its top COVER_TOP under the top of the rail.
    The sides end above the opening for cases, so nothing is in the way of the handle."""
    top, high = -9.5, 12.25
    def arch(k, low):   # the round back of the cover, k mm further out
        points = [((13.7 + k) * math.cos(t) ** 0.62, top - high + (high + k) * math.sin(t) ** 0.8) for t in (math.pi / 2 * (1 - i / 24) for i in range(1, 25))]
        return [p for p in points if p[1] > low]
    body = slab(arch(1.9, -40) + [(15.6, -40)], -half, half)
    keep(body, box((-20, 20), (-half - 1, half + 1), (-16.8, 0)))
    for s in (-1, 1):   # lighter in the middle
        for y in (-36, 0, 36):
            cut(body, prism([(y - 13, -18), (y + 13, -18), (y + 9.5, -11.8), (y - 9.5, -11.8)], *sorted((s * 8, s * 20)), 'x'))
    grooves = [box((-20, 20), (i * PITCH - 2.62, i * PITCH + 2.62), (-3, 5)) for i in range(-7, 8)]
    join(body, slab(RAIL + [(7.8, -10.6)], -half, half))
    cut(body, slab(arch(0.05, -40) + [(13.75, -40)], -half - 5, half + 5), *grooves)
    screws = [screw(s * 14.9, y, -14.2, 1.7, side=s, out=1.0) for s in (-1, 1) for y in (-54, -18, 18, 54)]
    return finish(merge('ak_rail', soften(body, 0.3), *screws), 'ak_rail', smooth=40)


def clamp(a, b, top, bolts=(0,), half=13.4, edge=1.0):
    """The foot that holds the rail: a block with a fixed jaw on the right, a loose one on the left and bolts through the grooves."""
    body = slab([(half - edge, top), (half, top - edge), (half, -5.8), (half - 1.4, -7.2), (8.4, -7.2)], a, b)
    space = lambda: slab([(x + 0.12, z + (0.02 if z == 0 else 0)) for x, z in RAIL] + [(7.92, -12)], a - 5, b + 5)
    for s, end in ((-1, a), (1, b)):   # both ends lean in, so it is not a plain block
        cut(body, prism([(end + s * 0.1, top + 1), (end - s * edge * 1.1, top + 1), (end - s * edge * 1.1, top), (end + s * 0.1, top - edge * 1.2)], -40, 40))
        cut(body, *[prism([(k * (half + 1), end - s * 4), (k * (half + 1), end + s), (k * (half - 4), end + s)], -9, top + 2, 'z') for k in (-1, 1)])
    cut(body, space(), box((-30, -10.9), (a - 1, b + 1), (-9, 2.6)))
    jaw = box((-half - 0.6, -11.2), (a + 1.5, b - 1.5), (-7.2, 2.3))
    join(jaw, box((-11.3, -7), (a + 1.5, b - 1.5), (-7.2, -2.5)))
    cut(jaw, space())
    pieces = [body, soften(jaw, 0.4)]
    for y in bolts:
        join(body, box((-7, 7), (y * PITCH - 2.4, y * PITCH + 2.4), (-2.6, 0.5)))
        pieces.append(cyl(1.9, -14, 13, 'x', (y * PITCH, -1.4), 24))
        nut = cyl(3.9, -17.2, -13.9, 'x', (y * PITCH, -1.4), 6)
        pieces += [soften(cut(nut, box((-18, -16.2), (y * PITCH - 5, y * PITCH + 5), (-1.9, -0.9))), 0.3), screw(half, y * PITCH, -1.4, 2.6)]
    return pieces


def done(name, solid, others=(), pivot=(0, 0, 0), bevel=0.35):
    return finish(merge(name, soften(solid, bevel), *others), name, pivot, 40)


# --- Iron sights

def peep():
    """A tall folding pair: a wide ring at the back, a post between two ears at the front."""
    body, *more = clamp(-13, 13, 7, edge=2.6)
    join(body, box((-10.5, -6.6), (-6, 6), (5, 16)), box((6.6, 10.5), (-6, 6), (5, 16)))
    for s in (-1, 1):
        cut(body, *[prism([(s * 6 + a, 12.5 + b) for a, b in ((0, 0), (s * 4, 0), (s * 4, 6))], s * 6, s * 12, 'x')])
    leaf = prism([(-6.4, 7.4), (6.4, 7.4), (6.4, 20), (4.6, 24), (4.2, 32), (-4.2, 32), (-4.6, 24), (-6.4, 20)], -2.6, 2.6, 'y')
    join(leaf, cyl(6.1, -2.6, 2.6, 'y', (0, 36), 64))
    cut(leaf, lathe([(0, -9), (6.6, -9), (3.3, -0.6), (3.3, 0.6), (4.6, 9), (0, 9)], 64, (0, 36)), prism([(-2.2, 14), (2.2, 14), (1.6, 27), (-1.6, 27)], -9, 9, 'y'))
    knob = knurled(4.4, 10.4, 14.6, (0, 13.2))
    pin = cyl(2.0, -11.2, 10.6, 'x', (0, 13.2), 24)
    done('peep_rear', body, [*more, soften(leaf, 0.3), soften(knob, 0.25), pin])

    body, *more = clamp(-13, 13, 7, edge=2.6)
    join(body, box((-10.5, -6.6), (-6, 6), (5, 16)), box((6.6, 10.5), (-6, 6), (5, 16)))
    leaf = prism([(-6.4, 7.4), (6.4, 7.4), (6.4, 21), (8.6, 26), (9.6, 32), (9.2, 38), (7.4, 43.5), (5.9, 42.6), (7.2, 37.5), (7.4, 32), (6.0, 27.6), (3.0, 25.6),
                  (-3.0, 25.6), (-6.0, 27.6), (-7.4, 32), (-7.2, 37.5), (-5.9, 42.6), (-7.4, 43.5), (-9.2, 38), (-9.6, 32), (-8.6, 26), (-6.4, 21)], -3.4, 3.4, 'y')
    cut(leaf, prism([(-3, 13), (3, 13), (2.4, 21.5), (-2.4, 21.5)], -9, 9, 'y'))
    wheel = knurled(3.4, 25.0, 27.2, (0, 0), 'z', 14, 0.5)
    post = lathe([(0, 0), (1.7, 0), (1.7, 3.4), (0.95, 4.6), (0.95, 9.2), (0, 9.2)], 32)
    turned(post, 90, 'X')
    moved(post, 0, 0, 26.8)
    done('peep_front', body, [*more, soften(leaf, 0.3), soften(wheel, 0.2), post, cyl(2.0, -11.6, 11.6, 'x', (0, 13.2), 24)])


def fibre(y0, y1, x, z, r):
    return cyl(r, y0, y1, 'y', (x, z), 24)


def notch():
    """A low pair with a wide U and shining fibres: two green ones at the back, a red one at the front."""
    body, *more = clamp(-15, 15, 8, edge=2.2)
    join(body, hull([(s * x, y, z) for s in (-1, 1) for x, y, z in ((11.0, -12.6, 6), (11.0, 12, 6), (11.0, -12.6, 19), (10.2, -11.6, 24.5), (10.2, -7, 24.5), (11.0, 5, 10))]))
    cut(body, prism([(-7.4, 22), (-6.4, 30), (6.4, 30), (7.4, 22)], -20, 20, 'y'),
        prism([(-1.75, 30), (-1.75, 19.6)] + [(1.75 * math.cos(a), 19.6 + 1.75 * math.sin(a)) for a in (math.pi * (1 + i / 10) for i in range(1, 10))] + [(1.75, 19.6), (1.75, 30)], -20, 20, 'y'),
        hull([(x, y, z) for x in (-6.6, 6.6) for y, z in ((-9.5, 30), (-9.5, 17), (8, 17), (8, 30))]))
    for s in (-1, 1):
        cut(body, cyl(1.25, -20, -7, 'y', (s * 4.8, 19.6), 24))
        for i in range(4):
            cut(body, box(sorted((s * 10.4, s * 13)), (-9 + i * 4.2, -7.2 + i * 4.2), (11.5, 30)))
    done('notch_rear', body, more, bevel=0.3)
    finish(merge('notch_rear_fibre', *[fibre(-12.2, -8.0, s * 4.8, 19.6, 1.0) for s in (-1, 1)]), 'notch_rear_fibre')

    body, *more = clamp(-15, 15, 8, edge=2.2)
    join(body, prism([(-12, 6), (12, 6), (9, 13), (6, 22), (-6, 22), (-11, 14)], -1.6, 1.6, 'x'))
    for s in (-1, 1):
        join(body, prism([(-11.5, 6), (11.5, 6), (8, 17), (5, 24), (-3, 24), (-9, 15)], *sorted((s * 8.4, s * 10.8)), 'x'))
        cut(body, prism([(-6, 12), (6, 12), (3.4, 18), (-3.4, 18)], *sorted((s * 7, s * 12)), 'x'))
    cut(body, cyl(1.05, -20, 20, 'y', (0, 20.2), 24), box((-3, 3), (-3.4, 3.6), (18.8, 30)))
    done('notch_front', body, more, bevel=0.25)
    finish(fibre(-7.0, 6.0, 0, 20.2, 0.9), 'notch_front_fibre')


def drum():
    """A turning drum with holes of four sizes at the back, a post in a round hood at the front. Seen from behind both circles fit into each other."""
    body, *more = clamp(-16, 16, 7, edge=2.6)
    join(body, hull([(x, y, z) for x in (-11.5, 11.5) for y, z in ((-13, 6), (13, 6), (-11, 18), (11, 18))]), cyl(11.5, 16, 27.0, 'z', (0, 0), 72))
    for s in (-1, 1):
        cut(body, prism([(-7, 11), (7, 11), (5, 16), (-5, 16)], *sorted((s * 10.6, s * 14)), 'x'))
    drum = knurled(11.2, 27.4, 30.0, (0, 0), 'z', 30, 0.6)
    join(drum, cyl(10.2, 29.8, 43.2, 'z', (0, 0), 96))
    cut(drum, cyl(8.4, 30.2, 50, 'z', (0, 0), 72), cyl(5.0, -20, 20, 'y', (0, 36), 64), cyl(3.2, -20, 20, 'x', (0, 36), 48))
    for a, r in ((45, 2.4), (135, 1.6)):
        cut(drum, turned(cyl(r, -20, 20, 'y', (0, 36), 40), a, 'Z'))
    axle = lathe([(0, 0), (3.4, 0), (3.4, 1.6), (2.8, 2.1), (0, 2.1)], 32)
    turned(axle, 90, 'X')
    moved(axle, 0, 0, 30)
    cut(axle, box((-0.6, 0.6), (-5, 5), (31.2, 34)))
    done('drum_rear', body, [*more, soften(drum, 0.25), axle, screw(11.5, -8.5, 13.2, 2), screw(-11.5, -8.5, 13.2, 2, side=-1)])

    body, *more = clamp(-13, 13, 7, edge=2.6)
    join(body, hull([(x, y, z) for y, w, z in ((-10, 9, 6), (10, 9, 6), (-5, 4.6, 27), (5, 4.6, 27)) for x in (-w, w)]))
    ring = cyl(6.6, -5, 5, 'y', (0, 36), 72)
    join(body, ring, hull([(x, y, z) for x in (-3.6, 3.6) for y in (-4.5, 4.5) for z in (25, 32)]))
    cut(body, cyl(5.0, -20, 20, 'y', (0, 36), 72), cyl(3.6, -20, 20, 'x', (0, 16.5), 40))
    join(body, prism([(-1.5, 30), (1.5, 30), (0.85, 32.4), (0.85, 36), (-0.85, 36), (-0.85, 32.4)], -1.4, 1.4, 'y'))
    done('drum_front', body, more, bevel=0.25)


# --- Holographic sights. `*_glass` are the panes: the engine draws the shining mark into the one named in sights.js

def pane(half, y, name, lean=0.0):
    """A flat window, facing the shooter. lean = degrees it falls forward at the top."""
    points = sides(half)
    o = add(name, [(x, y, z) for x, z in points], [range(len(points))])
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    if bm.faces[0].normal.y > 0:
        bm.faces[0].normal_flip()
    bm.to_mesh(o.data)
    bm.free()
    middle = sum(z for _, z in points) / len(points)
    turned(o, -lean, 'X', (0, y, middle))
    return finish(o, name)


def cross(x, z, y, size, minus=False):
    parts = [box((x - size, x + size), (y - 0.12, y + 0.05), (z - size * 0.25, z + size * 0.25))]
    if not minus:
        parts.append(box((x - size * 0.25, x + size * 0.25), (y - 0.13, y + 0.05), (z - size, z + size)))
    return parts


def window():
    """The large one: a long body with a separate square hood around the glass and buttons at the back."""
    body, *more = clamp(-30, 30, 9, (-2, 2), 14.5)
    join(body, slab([(19.5, 24), (21.5, 22), (21.5, 11), (18.5, 7.6)], -49, 45))
    cut(body, prism([(-60, 30), (-60, 15.5), (-49.5, 15.5), (-46, 21.0), (-38, 24.2), (-38, 30)], -30, 30), prism([(39, 5), (50, 5), (50, 16)], -30, 30))
    for s in (-1, 1):
        cut(body, prism([(-28, 12), (26, 12), (29, 15), (26, 18), (-28, 18), (-31, 15)], *sorted((s * 20.7, s * 25)), 'x'))
        join(body, prism([(-20, 13.2), (18, 13.2), (18, 14.4), (-20, 14.4)], *sorted((s * 20.2, s * 21.3)), 'x'), prism([(-20, 15.8), (18, 15.8), (18, 17), (-20, 17)], *sorted((s * 20.2, s * 21.3)), 'x'))
    join(body, cyl(9.2, 30, 47, 'y', (12.6, 15.2), 48))                                   # battery
    cap = knurled(8.4, 46.5, 51.5, (12.6, 15.2), 'y', 24, 0.6)
    cut(cap, box((3, 22), (50.4, 55), (14.4, 16)))
    hood = slab([(18.5, 59), (24.2, 53), (24.2, 24), (22.4, 21)], -14, 40)
    cut(hood, prism([(-30, 64), (-30, 20), (-14, 20), (-6, 60)], -40, 40), prism([(33, 64), (41, 45), (60, 45), (60, 64)], -40, 40))
    cut(hood, slab([(15.6, 54.4), (18.4, 51.4), (18.4, 26.8), (16.4, 24.8)], -60, 70), slab([(17.6, 56.4), (20.8, 53), (20.8, 23.2), (18, 20)], -3, 34))
    for s in (-1, 1):
        cut(hood, prism([(2, 31), (26, 31), (24, 47), (7, 47)], *sorted((s * 23.3, s * 30)), 'x'))
    lever = hull([(x, y, z) for x in (-18.4, -15.0) for y, z in ((-26, -4.5), (-26, 2.2), (12, 0.8), (12, -3.4))])
    buttons = [soften(slab([(4.3, 20.2), (5, 19.4), (5, 13.4), (4.3, 12.6)], -51, -48), 0.5) for _ in (0, 1)]
    moved(buttons[0], -9), moved(buttons[1], 9)
    done('window_body', body, [*more, soften(cap, 0.3), soften(lever, 0.6), *[screw(s * 21.5, y, z, 2.2, side=s) for s in (-1, 1) for y, z in ((36, 19.5), (-40, 14))]], bevel=0.5)
    done('window_hood', hood, [screw(s * 24.2, y, 27.2, 2.4, side=s) for s in (-1, 1) for y in (-4, 31)], bevel=0.6)
    finish(merge('window_buttons', *buttons), 'window_buttons')
    finish(merge('window_marks', *cross(9, 16.4, -51, 1.9), *cross(-9, 16.4, -51, 1.9, True)), 'window_marks')
    glass = [(15.7, 54.5), (18.5, 51.5), (18.5, 26.7), (16.5, 24.7)]
    pane(glass, 0.0, 'window_glass')
    pane(glass, 33.0, 'window_front')


def wide():
    """The sharp one: a single leaning body with a wide low window, a wheel for brightness on the right."""
    body, *more = clamp(-26, 26, 9, (-2, 2), 14)
    profile = [(-43, 9), (-40, 20.5), (-22, 23), (-9, 55), (-3, 58.6), (17, 58.6), (24, 53.5), (43, 24), (45, 13), (39, 7.8), (-39, 7.8)]
    shell = prism(profile, -25.5, 25.5)
    keep(shell, slab([(18.5, 59), (25.5, 48), (24.4, 26), (18.8, 17), (17.6, 7)], -80, 80))
    window = [(15.2, 54.2), (20.8, 46.4), (20.0, 28.8), (16.4, 24.6)]
    cut(shell, slab(window, -80, 80), slab([(16.6, 56), (22.8, 47.2), (22.0, 28), (17.4, 22.4)], 1, 18))
    for s in (-1, 1):
        cut(shell, prism([(-2, 30), (22, 30), (13, 46), (4, 46)], *sorted((s * 23.5, s * 30)), 'x'))
        for i in range(5):
            cut(shell, prism([(-34 + i * 5, 11), (-32 + i * 5, 11), (-29.6 + i * 5, 17.5), (-31.6 + i * 5, 17.5)], *sorted((s * 17.4, s * 30)), 'x'))
    join(body, shell)
    wheel = knurled(7.2, 17, 25.4, (26, 17.5), 'x', 28, 0.6)
    cut(wheel, cyl(4.4, 24.6, 30, 'x', (26, 17.5), 40))
    lever = hull([(x, y, z) for x in (-17.8, -14.4) for y, z in ((-24, -4), (-24, 2), (10, 0.6), (10, -3.4))])
    done('wide_body', body, [*more, soften(lever, 0.6), *[screw(s * 21.4, y, 21.0, 2.0, side=s) for s in (-1, 1) for y in (-14, 14)]], bevel=0.6)
    finish(soften(wheel, 0.3), 'wide_wheel', (0, 26, 17.5))
    fit = [(x + 0.1, z + (0.1 if z > 40 else -0.1)) for x, z in window]
    pane(fit, 1.4, 'wide_glass')
    pane(fit, 17.6, 'wide_front')


MICRO = 22.0   # height of the riser


def micro():
    """The small open one for a pistol: one pane in a strong frame. A riser lifts it for a rifle. Zero is the bottom of its body, on the slide."""
    body = slab([(10.4, 7.4), (13.2, 5.2), (13.2, 1.6), (10.6, 0)], -23, 22)
    cut(body, prism([(-30, 12), (-30, 3.6), (-23.2, 3.6), (-18.5, 7.6), (-18.5, 12)], -20, 20))
    frame = slab([(8.6, 25.6), (12.6, 24.8), (14.6, 21.6), (14.2, 8), (13.2, 4), (13.2, 1.6)], 6, 20)
    cut(frame, prism([(0, 30), (0, 6), (6, 6), (11, 30)], -20, 20))
    hole = [(8.2, 22.6), (11.0, 22.0), (12.2, 19.8), (12.0, 7.6), (10.6, 6.0)]
    cut(frame, slab(hole, 0, 30))
    join(body, frame)
    cut(body, slab([(5.6, 12), (5.6, 5.8)], -14, 5))                                       # the hollow of the lamp
    lamp = hull([(x, y, z) for x in (-3.6, 3.6) for y, z in ((-13.6, 5), (-13.6, 8.6), (-9.6, 8.6), (-6.4, 5))])
    cut(lamp, cyl(1.2, -12, 0, 'y', (0, 7.0), 24))
    for i in range(3):
        cut(body, box((-20, 20), (-21.6 + i * 1.5 + 0.2, -21.0 + i * 1.5 + 0.2), (4.6 + i * 1.3, 12)))
    side = [soften(cyl(2.7, *sorted((s * 12.4, s * 14.1)), 'x', (-2, 3.6), 40), 0.35) for s in (-1, 1)]
    tops = [cut(moved(cyl(2.1, 6.4, 7.9, 'z', (s * 8.2, -10), 32)), moved(cyl(1.15, 7.0, 9, 'z', (s * 8.2, -10), 6))) for s in (-1, 1)]
    done('micro_body', body, [soften(lamp, 0.3), *tops], bevel=0.4)
    finish(merge('micro_buttons', *side), 'micro_buttons')
    pane([(x + 0.1, z + (0.1 if z > 15 else -0.1)) for x, z in hole], 14.4, 'micro_glass')
    riser, *more = clamp(-20, 20, 8, (-1, 1))
    join(riser, hull([(x, y, z) for x, y, z in ((s * a, t * b, h) for s in (-1, 1) for t in (-1, 1) for a, b, h in ((12.4, 20, 7), (9, 17, 13), (10, 18, 17), (12.6, 21.5, MICRO)))]))
    cut(riser, prism([(-9, 11), (9, 11), (12, MICRO - 4), (-12, MICRO - 4)], -30, 30))
    done('micro_riser', riser, more, bevel=0.5)
    D = bpy.data.objects['micro_riser']
    D.data.transform(Matrix.Translation((0, 0, -MICRO)))
