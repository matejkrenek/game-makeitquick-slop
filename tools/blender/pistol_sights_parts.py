"""Shapes of the sights for pistols: three pairs of iron ones for the two dovetails of a slide and three holographic ones that stand on its top. Our own designs, no real product is copied.
Millimetres, Blender axes: +X shooter's right, +Y muzzle, +Z up. Zero of the iron ones is the zero of the slide (the axis of the bore), so they fit any slide with `seats` of glock19_parts.py.
Zero of the holographic ones is the middle of their bottom."""
from shapes import *
from sights_parts import done, knurled, pane, screw, slab

LINES = {'fibre': 17.0, 'night': 20.5, 'ring': 18.2, 'box': 16.0, 'round': 17.5, 'slim': 15.6}   # height of the line of sight over zero, the same numbers are in weapons/sights/sights.js


def disc(r, y, x, z, thick=0.35):
    """A round spot on the face turned to the shooter."""
    return cyl(r, y - thick, y + 0.4, 'y', (x, z), 32)


def hoop(r, inner, y, x, z):
    return cut(disc(r, y, x, z, 0.25), cyl(inner, y - 3, y + 3, 'y', (x, z), 32))


def fibre():
    """For quick shooting: a plain black notch with grooves against glare and one thick red fibre at the front."""
    top = LINES['fibre']
    body = prism([(-66.4, 9.5), (-59.4, 9.5), (-59.4, 11.8), (-61.6, 12.8), (-63.0, top), (-66.4, top)], -9.9, 9.9)
    for s in (-1, 1):
        cut(body, prism([(s * 10, 13.6), (s * 8.2, top + 0.2), (s * 12, top + 0.2)], -70, -55, 'y'))
    cut(body, box((-1.8, 1.8), (-70, -55), (13.0, 20)))
    for i in range(6):
        cut(body, prism([(-66.5, 12.0 + i * 0.85), (-66.0, 12.25 + i * 0.85), (-66.5, 12.5 + i * 0.85)], -12, 12))
    done('fibre_rear', body, [screw(9.8, -62.6, 11.2, 1.3, 0.7, out=0.4), screw(-9.8, -62.6, 11.2, 1.3, 0.7, side=-1, out=0.4)], bevel=0.18)
    post = prism([(87.6, 10.45), (97.6, 10.45), (97.6, 13.4), (96.2, top - 0.6), (95.6, top), (87.8, top)], -1.55, 1.55)
    cut(post, box((-3, 3), (89.4, 94.2), (13.9, 20)), cyl(0.95, 80, 100, 'y', (0, 15.5), 24))
    done('fibre_front', post, bevel=0.15)
    finish(cyl(0.85, 87.4, 96.9, 'y', (0, 15.5), 24), 'fibre_front_light')


def night():
    """Tall ones that look over a suppressor. Lamps that need no battery shine in the dark: two at the back, one in an orange ring at the front."""
    top = LINES['night']
    body = prism([(-66.4, 9.5), (-59.2, 9.5), (-59.2, 12.0), (-60.8, 13.2), (-61.8, top), (-66.4, top)], -9.6, 9.6)
    for s in (-1, 1):
        cut(body, prism([(s * 9.7, 14.0), (s * 7.6, top + 0.1), (s * 12, top + 0.1)], -70, -55, 'y'), box(sorted((s * 8.0, s * 12)), (-64.8, -62.6), (12.2, 13.4)))
    cut(body, box((-1.9, 1.9), (-70, -55), (16.4, 25)))
    done('night_rear', body, bevel=0.25)
    finish(merge('w', *[hoop(1.45, 0.98, -66.4, s * 4.7, 18.2) for s in (-1, 1)]), 'night_rear_rings')
    finish(merge('g', *[disc(0.95, -66.4, s * 4.7, 18.2, 0.15) for s in (-1, 1)]), 'night_rear_light')
    post = prism([(88.0, 10.45), (97.4, 10.45), (97.4, 12.4), (93.4, top - 0.5), (92.8, top), (88.0, top)], -1.8, 1.8)
    done('night_front', post, bevel=0.2)
    finish(hoop(1.62, 0.98, 88.0, 0, 18.4), 'night_front_rings')
    finish(disc(0.95, 88.0, 0, 18.4, 0.15), 'night_front_light')


def ring():
    """A ring the eye looks through without noticing it, and a post with a bright end that belongs into its middle."""
    top = LINES['ring']
    body = prism([(-66.4, 9.5), (-59.4, 9.5), (-59.4, 11.6), (-61.4, 12.8), (-66.4, 12.8)], -9.6, 9.6)
    join(body, hull([(x, y, z) for x, z in ((-7.4, 12.6), (7.4, 12.6), (-3.8, 15.2), (3.8, 15.2)) for y in (-65.6, -62.2)]))
    join(body, cyl(5.5, -65.6, -62.2, 'y', (0, top), 72))
    cut(body, lathe([(0, -70), (4.6, -70), (4.6, -66), (3.7, -64.4), (3.7, -63.4), (4.6, -61.8), (4.6, -58), (0, -58)], 72, (0, top)))
    done('ring_rear', body, [screw(s * 9.4, -62.8, 11.1, 1.3, 0.7, side=s, out=0.4) for s in (-1, 1)], bevel=0.2)
    post = prism([(87.6, 10.45), (97.8, 10.45), (94.2, 14.6), (92.4, top), (88.4, top), (88.0, 12.4)], -1.3, 1.3)
    join(post, prism([(87.6, 10.45), (97.8, 10.45), (96.6, 11.8), (88.0, 11.8)], -2.6, 2.6))
    done('ring_front', post, bevel=0.18)
    finish(prism([(88.13, 15.2), (88.8, 15.2), (88.8, top - 0.35), (88.27, top - 0.35)], -0.95, 0.95), 'ring_front_light')


def lamp(y, high):
    """The housing of the lamp behind an open pane."""
    o = hull([(x, y + a, z) for x in (-3.4, 3.4) for a, z in ((0, 3), (0, high), (3.6, high), (7.2, 3))])
    return soften(cut(o, cyl(1.1, y + 2, y + 12, 'y', (0, high - 1.6), 24)), 0.3)


def caps(y, x, z):
    """Two screws that hold it on the slide."""
    return [cut(moved(cyl(2.0, z - 1.4, z + 0.3, 'z', (s * x, y), 32)), cyl(1.1, z - 0.6, z + 2, 'z', (s * x, y), 6)) for s in (-1, 1)]


def box_sight():
    """The closed one: a small box with glass at both ends, so that rain and dust cannot get to the lamp."""
    body = prism([(-23, 0), (-23, 24.6), (-20.6, 28.6), (17.4, 28.6), (22, 23.2), (22, 0)], -20, 20)
    keep(body, slab([(10.6, 28.6), (14.0, 25.2), (14.0, 7), (12.6, 4), (12.6, 0)], -40, 40))
    hole = [(9.3, 25.6), (11.2, 23.7), (11.2, 8.0), (9.6, 6.4)]
    cut(body, slab(hole, -60, 60), slab([(10.2, 26.6), (12.2, 24.6), (12.2, 7.2), (10.4, 5.4)], -60, -20.8), slab([(10.2, 26.6), (12.2, 24.6), (12.2, 7.2), (10.4, 5.4)], 19.6, 60))
    for s in (-1, 1):
        cut(body, prism([(-9, 9.6), (13, 9.6), (15.4, 13), (13, 22.4), (-6, 22.4), (-11.4, 13)], *sorted((s * 13.3, s * 20)), 'x'))
        for i in range(4):
            cut(body, prism([(-20.8 + i * 2.2, 9), (-19.8 + i * 2.2, 9), (-19.8 + i * 2.2, 21), (-20.8 + i * 2.2, 21)], *sorted((s * 13.4, s * 20)), 'x'))
    for i in range(7):
        cut(body, box((-6.4, 6.4), (-14 + i * 4, -12.4 + i * 4), (28.0, 32)))
    battery = knurled(5.4, 13.0, 15.0, (4.0, 16.0), 'x', 22, 0.4)
    cut(battery, box((14.4, 17), (-0.5, 8.5), (15.4, 16.6)))
    done('box_body', body, [soften(battery, 0.2), *[screw(s * 12.4, y, 3.0, 1.6, 0.8, side=s, out=0.6) for s in (-1, 1) for y in (-16, 16)]], bevel=0.5)
    finish(merge('b', *[soften(cyl(2.7, -14.5, -12.6, 'x', (y, 16.0), 40), 0.4) for y in (-1.2, 7.2)]), 'box_buttons')
    fit = [(x + 0.1, z + (0.1 if z > 15 else -0.1)) for x, z in hole]
    pane(fit, -19.6, 'box_glass')
    pane(fit, 18.4, 'box_front')


def round_sight():
    """The round one: a thick hoop, the pane is as large as the slide is wide."""
    z, r = LINES['round'], 11.7
    body = slab([(10.6, 6.4), (13.0, 4.4), (13.0, 1.4), (10.8, 0)], -23, 21)
    cut(body, prism([(-30, 12), (-30, 3.0), (-23.2, 3.0), (-19.0, 6.6), (-19.0, 12)], -20, 20))
    hoop_ = lathe([(0, 7.0), (13.4, 7.0), (14.5, 8.6), (14.5, 17.4), (13.6, 19.4), (0, 19.4)], 96, (0, z))
    join(hoop_, hull([(x, y, h) for x in (-13.0, 13.0) for y in (6.4, 19.8) for h in (2, 11)]))
    for s in (-1, 1):
        cut(hoop_, prism([(10.4, 12), (16, 12), (16, 23), (10.4, 23)], *sorted((s * 13.7, s * 20)), 'x'))
        join(body, prism([(-4, 5.6), (8, 5.6), (8, 13.5)], *sorted((s * 10.6, s * 12.8)), 'x'))
    bore = lathe([(0, 0), (12.7, 0), (12.7, 8.4), (r, 9.6), (r, 16.4), (12.9, 19.6), (12.9, 30), (0, 30)], 96, (0, z))
    join(body, hoop_)
    cut(body, bore, slab([(5.4, 12), (5.4, 4.6)], -13.5, 5.5))
    done('round_body', body, [lamp(-13, 8.0), *caps(-10, 8.4, 6.4)], bevel=0.4)
    finish(merge('b', *[soften(cyl(2.4, *sorted((s * 12.4, s * 14.2)), 'x', (-10, 3.0), 40), 0.35) for s in (-1, 1)]), 'round_buttons')
    pane([((r + 0.1) * math.sin(a), z + (r + 0.1) * math.cos(a)) for a in (math.pi * (i + 0.5) / 36 for i in range(36))], 13.0, 'round_glass')


def slim():
    """The slim one: almost only glass, in a thin steel hoop with two struts."""
    body = slab([(11.4, 4.4), (12.9, 3.0), (12.9, 1.2), (10.8, 0)], -23, 18)
    cut(body, prism([(-30, 12), (-30, 1.8), (-23.2, 1.8), (-20.0, 4.6), (-20.0, 12)], -20, 20))
    hole = [(9.8, 26.4), (12.2, 24.0), (12.6, 8.0), (11.4, 5.0)]
    frame = slab([(10.5, 27.9), (13.7, 24.7), (14.2, 8.0), (12.9, 1.2)], 8, 14)
    join(body, frame)
    for s in (-1, 1):
        strut = prism([(-12, 4.0), (9, 4.0), (9, 18.5), (6.6, 18.5)], *sorted((s * 11.5, s * 13.1)), 'x')
        cut(strut, prism([(-4.5, 5.6), (6.2, 5.6), (6.2, 13.0)], *sorted((s * 8, s * 20)), 'x'))
        join(body, strut)
    cut(body, slab(hole, -40, 40), slab([(5.2, 12), (5.2, 3.0)], -13.5, 5.5))
    for i in range(4):
        cut(body, box((-4.6, 4.6), (-19 + i * 1.4, -18.3 + i * 1.4), (4.0, 12)))
    done('slim_body', body, [lamp(-12.6, 5.9), *caps(-9, 8.6, 4.4)], bevel=0.28)
    finish(merge('b', *[soften(cyl(1.4, *sorted((s * 12.3, s * 13.7)), 'x', (y, 2.1), 32), 0.25) for s in (-1, 1) for y in (-16, -11.6)]), 'slim_buttons')
    pane([(x + 0.1, z + (0.1 if z > 15 else -0.1)) for x, z in hole], 11.0, 'slim_glass')


def stand():
    """The top of a slide, to show them on in the Objects view."""
    body = slab([(8.4, 10.55), (10.6, 9.6), (12.6, 5.5), (12.6, -5)], -71, 101)
    for a in (-68, 60):
        for i in range(6):
            for s in (-1, 1):
                cut(body, prism([(a + i * 5, -8), (a + 2.4 + i * 5, -8), (a + 2.4 + i * 5, 8), (a + i * 5, 8)], *sorted((s * 12, s * 15)), 'x'))
    cut(body, box((-14, 14), (-66.6, -59.4), (9.4, 12)))
    finish(soften(body, 0.4), 'stand')


def build():
    for make in (fibre, night, ring, box_sight, round_sight, slim, stand):
        make()
