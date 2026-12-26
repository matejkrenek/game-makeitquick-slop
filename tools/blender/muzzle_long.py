"""Builds what goes on the muzzle of long weapons: python tools/blender/muzzle_long.py [texture size] ['look']
Makes models/muzzle-long.gltf.json: a choke and a duckbill for the shotgun, a brake for rifles, each as one group, all with one set of textures. Metres, muzzle to -Z, up +Y, zero is the middle of the end of the barrel. How they are put on a weapon and what they do: weapons/muzzle/
Game models by looks, our own designs with made-up writing."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
from pack import look, pack
from surface import make, plain

args = sys.argv[1:]
SIZE = int(args.pop(0)) if args and args[0].isdigit() else 2048
start = time.time()
reset()

BACK = 0.8                  # where the things for the shotgun begin in front of its barrel
CHOKE, DUCK, BRAKE = 64.0, 92.0, 66.0   # where they end
NUT = -10.6                 # the brake takes the place of the nut of the AK, so it goes back over the barrel


def knurled(r, a, b, n, deep=0.6):
    """A ring of ribs for the fingers."""
    return prism([(x * math.cos(t), x * math.sin(t)) for i in range(n * 4) for t, x in ((2 * math.pi * i / (n * 4), r if i % 4 < 2 else r - deep),)], a, b, 'y')


def screw(name, inner, low, high, a, b):
    """The thread at the end of a barrel, seen until something is on it."""
    n = int((b - a - 1.4) / 0.95)
    outline = [(inner, a - 2), (high, a - 2), (high, a + 0.4)]
    for i in range(n):
        outline += [(low, a + 0.8 + i * 0.95), (high, a + 1.25 + i * 0.95)]
    outline += [(low, b - 0.5), (low - 0.4, b), (inner, b)]
    return finish(ring(outline, 72), name)


def choke():
    """A long tube that narrows inside. Three rows of holes let the gas out, teeth at its front."""
    r = 11.9
    body = ring([(12.2, BACK), (12.9, BACK + 0.7), (12.9, BACK + 3), (12.0, BACK + 3.8), (12.0, 19.2), (12.9, 20.0), (12.9, 22.4), (r, 24), (r, CHOKE - 12), (12.9, CHOKE - 9.5), (12.9, CHOKE - 0.8), (12.1, CHOKE),
                 (8.6, CHOKE), (7.8, CHOKE - 1), (7.8, 40), (9.2, 17), (10.4, 17), (10.4, BACK)], 144)
    for row, y in enumerate((29.5, 36.5, 43.5)):
        for i in range(8):
            a = 2 * math.pi * (i + 0.5 * (row % 2)) / 8
            cut(body, turned(cyl(2.0, 5, 20, 'z', (0, y), 28), math.degrees(a), 'Y'))
    for i in range(10):
        cut(body, turned(hull([(x, y, z) for y, w in ((CHOKE - 4.6, 1.3), (CHOKE + 1, 2.0)) for x in (-w, w) for z in (10.9, 16)]), 36 * i, 'Y'))
    grip = knurled(12.9, BACK + 3.8, 19.2, 44)
    cut(grip, cyl(11.6, -5, 40))
    return finish(merge('choke_body', soften(body, 0.25), soften(grip, 0.15)), 'choke_body')


def choke_band():
    return finish(ring([(11.6, 48.6), (12.15, 48.6), (12.15, 50.6), (11.6, 50.6)], 96), 'choke_band')


def rounded(w, h, r, y, n=8):
    """A flat opening with round corners, as points at y."""
    out = []
    for cx, cz, t in ((w - r, h - r, 0), (r - w, h - r, 90), (r - w, r - h, 180), (w - r, r - h, 270)):
        out += [(cx + r * math.cos(math.radians(t + 90 * i / n)), y, cz + r * math.sin(math.radians(t + 90 * i / n))) for i in range(n + 1)]
    return out


def duckbill():
    """Two wide jaws. Pellets are pressed flat between them, so they go out to the sides."""
    round_ = lambda r, y: [(x, y, z) for x, z in circle(r, 48)]
    body = join(ring([(12.4, BACK), (13.1, BACK + 0.8), (13.1, 25), (9.0, 25), (9.0, 17), (10.4, 17), (10.4, BACK)], 128), hull(round_(13.1, 21) + rounded(25.5, 8.6, 5, DUCK - 1.5) + rounded(24.5, 7.6, 4.4, DUCK)))
    cut(body, cyl(9.0, 0, 32, n=64), hull(round_(9.0, 24) + rounded(22.5, 4.6, 3.6, DUCK + 1)))
    for s in (-1, 1):   # the mouth is open on its sides
        cut(body, hull([(s * x, y, z) for x in (13.5, 40) for y, h in ((50, 0.6), (56, 2.0), (DUCK + 2, 5.4)) for z in (-h, h)]))
    for s in (-1, 1):   # ribs along both jaws
        for x, deep in ((-9, 0), (-4.5, 0.5), (0, 0.6), (4.5, 0.5), (9, 0)):
            cut(body, hull([(x * k + w, y, s * (z - deep + d)) for y, k, z in ((44, 0.8, 11.1), (DUCK - 9, 1.35, 8.9)) for w in (-0.9, 0.9) for d in (0, 6)]))
    for y in (BACK + 4, BACK + 7, BACK + 10, BACK + 13):
        cut(body, ring([(12.4, y - 0.7), (15, y - 0.7), (15, y + 0.7), (12.4, y + 0.7)], 96))
    return finish(soften(body, 0.35), 'duckbill_body')


def brake():
    """A big room and a small one behind it, both open to the sides: the gas hits their front walls and pulls the rifle forward."""
    r = 12.4
    body = ring([(8.6, NUT), (9.6, NUT + 1), (9.6, 5), (10.8, 7), (r, 11), (r, BRAKE - 3), (r - 2.4, BRAKE), (5.8, BRAKE), (4.6, BRAKE - 1.6), (4.6, BRAKE - 8), (4.6, 14), (4.6, 2), (7.45, 1), (7.45, NUT)], 128)
    for a, b in ((18, 35), (40, 57)):
        for s in (-1, 1):
            cut(body, hull([(s * x, y - lean * 0.12 * x, z) for x in (3.4, 20) for y, lean in ((a + 1, 1), (b + 1, 1)) for z in (-7.2, 7.2)]))
        cut(body, cyl(8.6, a, b - 1.2, n=48))
    for x in (-3.6, 3.6):   # a little of it goes up
        cut(body, moved(cyl(1.4, 0, 20, 'z', (0, 0), 24), x, 28, 0), moved(cyl(1.4, 0, 20, 'z', (0, 0), 24), x, 49.5, 0))
    for s in (-1, 1):       # flats for a spanner
        cut(body, box(tuple(sorted((s * 8.7, s * 14))), (-4, 4), (-20, 20)))
    return finish(soften(body, 0.35), 'brake_body')


dark = make('dark', (0.045, 0.046, 0.05), (0.34, 0.34, 0.35), rough=0.42, metal=1.0, wear=0.6, edge=0.4, smudge=0.07, grain=(0.012, 5.0), worn_rough=0.3)
grey = make('grey', (0.15, 0.15, 0.142), (0.42, 0.42, 0.42), rough=0.5, metal=1.0, wear=0.8, edge=0.5, smudge=0.1, grain=(0.012, 5.0), worn_rough=0.3)
burnt = make('burnt', (0.115, 0.098, 0.085), (0.4, 0.38, 0.36), rough=0.4, metal=1.0, wear=0.7, edge=0.4, smudge=0.12, grain=(0.01, 5.0), worn_rough=0.28)
steel = make('steel', (0.17, 0.165, 0.155), (0.42, 0.42, 0.42), rough=0.36, metal=1.0, wear=0.6, edge=0.3, smudge=0.08, grain=(0.006, 5.0), worn_rough=0.28)
brass = make('brass', (0.5, 0.33, 0.12), (0.66, 0.48, 0.22), rough=0.3, metal=1.0, wear=0.5, edge=0.3, smudge=0.08, grain=(0.005, 5.0), worn_rough=0.22)
baked = {'choke_body': dark, 'choke_band': brass, 'duckbill_body': grey, 'brake_body': burnt, 'thread_shotgun': steel, 'thread_rifle': steel}
GROUPS = {   # what belongs together and where the bullet comes out, mm
    'choke': (['choke_body', 'choke_band'], CHOKE),
    'duckbill': (['duckbill_body'], DUCK),
    'brake': (['brake_body'], BRAKE)
}

for f in (choke, choke_band, duckbill, brake):
    f()
screw('thread_shotgun', 9.2, 9.6, 10.2, 0, 14)
screw('thread_rifle', 6.8, 7.02, 7.4, NUT + 1.6, 0.2)
pack('muzzle-long', baked, ['thread_shotgun', 'thread_rifle'], GROUPS, plain('markings', (0.42, 0.42, 0.41), 0.6), SIZE)
print(f'[{time.time() - start:5.1f} s]', flush=True)
if 'look' in args:
    look(GROUPS, 'muzzle-long')
