"""Gloves for the show: loud ones and funny ones. Cuts and finishes as in cuts.py and finishes.py, here together, because most of these shapes carry only one pattern.
What stands out is on the back of the hand and of the fingers, the side that holds things stays as thin as everywhere. Nothing is written on them: the left hand is a mirror of the right one.
"""
import numpy as np
from scipy.spatial import cKDTree

from cuts import KNOTS, sewn
from finishes import BLACK, blend, cells, over, random_of
from hand import FINGERS, J, across_hand, around_finger, ease, groove, noise3, palm_side, places, plate, rounded

WHITE = (0.27, 0.27, 0.26)


class Hand:
    """What all cuts here begin with."""
    def __init__(self, v, n, w):
        self.v, self.n = v, n
        self.P = places(v, n, w)
        self.x, self.y, self.z = v.T
        self.side = palm_side(v, n, self.P)
        self.fingers = np.clip(sum(self.P[f, 0][4] for f in FINGERS), 0, 1)
        self.palm, self.dorsal = ease(-0.12, 0.12, self.side), ease(0.15, 0.45, n[:, 1])
        self.none = np.zeros(len(v))

    def bone(self, f, k):
        """Across and along one bone of a finger in mm, its length, and where it is."""
        weight, t, length, phi, share = self.P[f, k]
        return np.radians(phi) * (9.0 if f != 'little' else 8.0), t, length, ease(0.35, 0.65, weight) * (share > 0.4)


def dome(d, radius):
    """Height from 0 to 1 of a round thing, d = mm from its middle."""
    return np.sqrt(np.clip(1 - (d / radius) ** 2, 0, 1))


# --- Showtime: a contestant of a game show. The cut is `sport`
def showtime(s, m):
    """Hot pink into orange, dots of a printed poster that grow to the wrist, turquoise pads."""
    t = ease(-165, -15, s.z)
    paint = blend(t, (0.42, 0.13, 0.004), (0.40, 0.030, 0.020), (0.30, 0.006, 0.085))
    a, b = (s.across + s.along) / 5.6, (s.across - s.along) / 5.6
    d = np.hypot(a - np.round(a), b - np.round(b)) * 5.6 / np.sqrt(2)
    dot = ease(0.25, -0.25, d - 2.1 * ease(-88, -12, s.z)) * (s.finger == 0)
    paint = over(paint, (0.030, 0.004, 0.055), dot)
    # Slanted stripes on the fingers
    stripe = ease(0.2, -0.2, np.abs((s.along + 0.55 * np.abs(s.across)) % 15 - 7.5) - 2.0) * (s.finger > 0)
    paint = over(paint, WHITE, stripe)
    body = (1 - m['palm']) * (1 - m['guard']) * (1 - m['cuff'])
    paint = over(paint, (0.030, 0.006, 0.050), m['palm'])
    paint = over(paint, (0.006, 0.250, 0.235), m['guard'])
    paint = over(over(paint, WHITE, m['cuff']), (0.30, 0.006, 0.085), m['cuff'] * ease(2.6, 2.2, np.abs(s.z - 6)))
    paint = over(paint, WHITE, m['stitch'])
    return {'paint': paint, 'rough': 0.60 - 0.22 * m['guard'] + 0.1 * m['cuff'], 'weave': 0.55 * body, 'grain': 0.6 * m['palm'], 'relief': 0.10 * np.maximum(dot, stripe) * body}


# --- Disco: small mirrors on cloth
def plain(v, n, w):
    """A smooth glove with a seam and an elastic band."""
    h = Hand(v, n, w)
    cuff = ease(-7, -4, h.z)
    fine, seam, stitch = sewn(v, n, h.P, h.side, cuff)
    fine = fine - 0.6 * groove(h.z + 6, 0.7) + 0.30 * np.sin(across_hand(h.x, h.y, h.z) * 2.4) * cuff
    return 0.7 * cuff, fine, {'palm': h.palm * (1 - cuff), 'seam': seam, 'cuff': cuff, 'stitch': stitch}


def mirrors(v, n, w):
    """The same, but what carries the mirrors is stiff and makes no folds."""
    low, fine, masks = plain(v, n, w)
    return low, fine, {**masks, 'guard': 0.92 * (1 - masks['palm']) * (1 - masks['cuff'])}


def disco(s, m):
    """Mirrors as on the ball over a dance floor, each looks a little elsewhere and has caught another light."""
    size = np.where(s.finger > 0, 9 * np.pi / 7, 4.4)              # a whole number of them around a finger
    u, r = s.across / size, s.along / 4.4
    i, j = np.floor(u), np.floor(r)
    a, b = u - i - 0.5, r - j - 0.5
    one = i * 211 + j * 13 + s.finger * 3001 + 50000
    free = (1 - m['palm']) * (1 - m['cuff'])
    edge = 0.5 - np.maximum(np.abs(a), np.abs(b))
    mirror = ease(0.05, 0.10, edge) * free
    light = random_of(one, 4)
    glass = np.asarray((0.42, 0.43, 0.46)) * (0.55 + 0.7 * random_of(one, 5))[:, None]
    for low, colour in ((0.90, (0.48, 0.03, 0.26)), (0.80, (0.03, 0.34, 0.50)), (0.72, (0.52, 0.32, 0.03)), (0.65, (0.20, 0.05, 0.50))):
        glass = over(glass, colour, (light > low) & (light < low + 0.075))
    paint = over(np.tile((0.014, 0.012, 0.020), (len(s.v), 1)), glass, mirror)
    paint = over(paint, (0.30, 0.02, 0.17), m['stitch'])
    tilt = 0.55 * ((random_of(one, 6) - 0.5) * a + (random_of(one, 7) - 0.5) * b)
    return {'paint': paint, 'rough': 0.62 - 0.47 * mirror, 'metal': mirror, 'grain': 0.7 * m['palm'], 'weave': 0.4 * m['cuff'], 'relief': (0.32 + tilt) * mirror}


# --- Jackpot: banknotes of a country that does not exist. The cut is `tactical`
def jackpot(s, m):
    """Notes thrown over each other, everything hard is gold."""
    long, high = 21.0, 10.0
    paint, height = np.tile((0.016, 0.060, 0.028), (len(s.v), 1)), np.zeros(len(s.v))
    u, r = s.across + 60 * s.finger, s.along
    seeds = np.random.default_rng(12)
    for k in range(4):                                             # four layers of notes, each layer turned another way
        turn = 0.35 + k * 0.85 + seeds.uniform(-0.2, 0.2)
        a, b = u * np.cos(turn) + r * np.sin(turn) + seeds.uniform(0, 80), r * np.cos(turn) - u * np.sin(turn) + seeds.uniform(0, 80)
        pa, pb = long * 2.35, high * 2.5
        i, j = np.floor(a / pa), np.floor(b / pb)
        one = i * 97 + j * 7 + k * 911 + 40000
        x, y = a - (i + 0.5) * pa, b - (j + 0.5) * pb
        d = rounded(x, y, long, high, 0.6)
        on = ease(0.15, -0.15, d)
        note = blend(random_of(one, 1), (0.110, 0.205, 0.105), (0.165, 0.245, 0.135))
        ink = (0.008, 0.058, 0.024)
        frame = ease(0.25, 0.0, np.abs(d + 1.7) - 0.45)
        oval = np.hypot(x, y * 1.15)
        rays = ease(-0.2, 0.3, np.sin(np.arctan2(y, x) * 20)) * (oval > 7.6) * (d < -2.9) * 0.28
        ring = ease(0.25, 0.0, np.abs(oval - 6.6) - 0.5)
        # A crown in the middle, round marks in the corners
        crown = ease(0.3, -0.3, np.maximum(np.abs(x) - 3.9, np.maximum(-y - 2.8, y + 0.6 - 3.4 * (1 - 2 * np.abs((x / 2.6 + 0.5) % 1 - 0.5)))))
        marks = ease(0.3, 0.0, np.abs(np.hypot(np.abs(x) - long + 4.2, np.abs(y) - high + 3.6) - 1.5) - 0.5)
        note = over(note, ink, np.clip(np.maximum.reduce([frame, rays, ring, crown, marks]), 0, 1) * 0.9)
        shade = ease(2.2, 0.0, d) * (1 - on)
        paint = over(paint * (1 - 0.75 * shade)[:, None], note, on)
        height = np.where(on > 0.5, 0.22 * (k + 1), height)
    gold = np.maximum(m['guard'], ease(0.5, 0.8, m['seam']) * m['strap'])
    paint = over(over(paint, (0.010, 0.022, 0.014), np.maximum(m['palm'], m['cuff'])), (0.012, 0.028, 0.017), m['strap'])
    paint = over(paint, (0.56, 0.33, 0.085), gold)
    body = (1 - m['palm']) * (1 - m['cuff']) * (1 - m['strap']) * (1 - m['guard'])
    return {'paint': paint, 'rough': 0.78 - 0.44 * gold, 'metal': gold, 'linen': 0.35 * body, 'grain': 0.7 * m['palm'], 'relief': height * body * 0.7}


# --- X-ray: the bones of the hand printed on a black glove
def bones(v, n, w):
    h = Hand(v, n, w)
    low, fine, more = plain(v, n, w)
    d = np.full(len(v), 99.0)
    for f in FINGERS:
        for k in range(3):
            across, t, length, on = h.bone(f, k)
            u = np.clip(t / length, 0, 1) * 2 - 1
            size = (1.55 if k == 0 else 1.4 if k == 1 else 1.25) * (1.15 if f == 'thumb' else 0.88 if f == 'little' else 1)
            # Thin in the middle, a head at both ends, the last one ends as a spade
            half = size * (2.3 + 2.5 * np.abs(u) ** 3.5) if k < 2 else size * (2.2 + 2.6 * np.clip(-u, 0, 1) ** 2 + 1.5 * np.exp(-((u - 0.55) / 0.25) ** 2))
            notch = 0.9 * np.exp(-(across / 1.3) ** 2) if k < 2 else 0
            ends = np.abs(t - length / 2) - (length / 2 - 0.9 - notch) + 0.03 * across ** 2
            d = np.where(on > 0.5, np.maximum(np.abs(across) - half, ends), d)
    back = h.dorsal > 0.35
    for f, foot in zip(FINGERS[1:], (-14.0, -4.5, 5.0, 13.5)):       # from the wrist to the knuckles
        a, b = np.array((foot, -23.0)), J[f][0][[0, 2]] + (0, 2.5)
        way = (b - a) / np.linalg.norm(b - a)
        p = np.stack([h.x, h.z], 1) - a
        t, across = p @ way, p @ np.array((way[1], -way[0]))
        length = np.linalg.norm(b - a)
        u = np.clip(t / length, 0, 1) * 2 - 1
        near = np.maximum(np.abs(across) - (2.7 + 2.6 * np.abs(u) ** 3.5), np.abs(t - length / 2) - length / 2 + 0.05 * across ** 2)
        d = np.where(back & (h.fingers < 0.5), np.minimum(d, near), d)
    for x, z, a, b in ((-14, -17, 4.2, 3.6), (-4.8, -17.5, 4.0, 4.0), (4.6, -17.5, 4.2, 4.2), (13, -17, 4.0, 3.8), (-11, -8.5, 5.2, 3.8), (0, -8.5, 4.8, 3.8), (10.5, -8.5, 4.6, 3.8)):
        d = np.where(back, np.minimum(d, (np.hypot((h.x - x) / a, (h.z - z) / b) - 1) * 3.9), d)
    for x, half in ((-10.5, 6.2), (11, 4.2)):
        d = np.where(back, np.minimum(d, np.maximum(np.abs(h.x - x) - half + 2.0 * ease(0, 22, h.z), -2.6 - h.z)), d)
    d = np.where(h.palm > 0.5, 99.0, d)
    on = plate(d, 0.45)
    return low * (1 - on) + 0.7 * on, fine * (1 - on) + on * (0.55 * np.clip(-d / 3, 0, 1) ** 0.6 + 0.25 * (noise3(v * 0.35, 5) - 0.5)), {**more, 'bone': on, 'deep': d, 'seam': more['seam'] * (1 - on), 'stitch': 0 * on, 'stiffer': on}


def xray(s, m):
    """Pale blue bones, brighter at their edges, as on a picture in a hospital."""
    halo = ease(4.0, 0.0, m['deep']) * (1 - m['palm']) * (1 - m['cuff'] * 0.3)
    paint = over(np.tile((0.004, 0.007, 0.014), (len(s.v), 1)), (0.004, 0.030, 0.062), halo * 0.8)
    bone = blend(ease(-3.2, -0.3, m['deep']) * 0.75 + 0.25 * noise3(s.v * 0.2, 3), (0.080, 0.190, 0.240), (0.200, 0.290, 0.300), (0.250, 0.310, 0.310))
    return {'paint': over(paint, bone, m['bone']), 'rough': 0.72 - 0.20 * m['bone'], 'weave': 0.7 * (1 - m['bone']) * (1 - m['palm']), 'grain': 0.7 * m['palm']}


# --- Cartoon: white gloves of an old animated film
def cartoon(v, n, w):
    """Puffed up, three darts on the back, a rolled cuff."""
    h = Hand(v, n, w)
    roll = np.sqrt(np.clip(1 - ((h.z + 4.5) / 6.5) ** 2, 0, 1))
    hand = (1 - h.fingers) * ease(-12, -26, h.z)
    low = 1.9 * hand * (1 - 0.8 * h.palm) * ease(0, -30, h.z) + 2.3 * roll
    for f in FINGERS:
        for k in range(3):
            across, t, length, on = h.bone(f, k)
            low += 0.7 * on * np.exp(-((t / length - 0.55) / 0.35) ** 2) * (1 - h.palm)
    dart, deep = h.none.copy(), h.none.copy()
    for x, z in ((-13.5, -4), (0.5, 0), (14.0, -3)):
        a, b = np.array((x * 1.18, -86.0 + z)), np.array((x * 0.72, -41.0 + z))
        p, way = np.stack([h.x, h.z], 1) - a, b - a
        t = np.clip(p @ way / (way @ way), 0, 1)
        d = np.linalg.norm(p - t[:, None] * way, axis=1) - 0.9 - 1.9 * np.sin(np.pi * np.clip(t * 0.9 + 0.08, 0, 1))
        dart = np.maximum(dart, ease(0.35, -0.25, d) * h.dorsal)
        deep += 0.9 * ease(5, 0, d) * h.dorsal
    ink = np.maximum.reduce([dart, ease(1.0, 0.6, np.abs(h.z + 11.8)), ease(1.0, 0.6, np.abs(h.z - 2.8))])
    fine = -0.55 * ink - 0.35 * deep + 0.25 * (noise3(v * 0.1, 7) - 0.5)
    line, seam, _ = sewn(v, n, h.P, h.side, ease(-14, -11, h.z), 0.45)
    return low, fine + line, {'palm': h.palm, 'ink': ink, 'seam': 0.35 * seam, 'cuff': 0.8 * roll}


def toon(s, m):
    paint = over(np.tile((0.255, 0.250, 0.235), (len(s.v), 1)), (0.205, 0.198, 0.182), 0.6 * m['palm'])
    paint = over(paint, (0.006, 0.006, 0.007), np.maximum(m['ink'], ease(2.8, 3.4, s.z)))
    return {'paint': paint, 'rough': np.full(len(s.v), 0.80), 'linen': 0.22 * (1 - m['ink']), 'kind': np.full(len(s.v), 0.8)}


# --- Cat paws: fur, pink pads in the palm, claws
def paw(v, n, w):
    h = Hand(v, n, w)
    low, fine = h.none.copy(), h.none.copy()
    pad, claw, tuft = h.none.copy(), h.none.copy(), h.none.copy()
    # Pads: a bean under every finger end, a big one of three lobes in the palm
    under = ease(0.25, 0.6, -n[:, 1]) * (1 - h.fingers)
    d = np.full(len(v), 99.0)
    for x, z, a, b in ((0, -58, 17, 12), (-13, -47, 10, 11), (12, -47, 10, 12)):
        d = np.minimum(d, (np.hypot((h.x - x) / a, (h.z - z) / b) - 1) * min(a, b))
    for x in (-27, -9, 9, 26):
        d = np.minimum(d, (np.hypot((h.x - x) / 7.2, (h.z + 86) / 6.0) - 1) * 6.0)
    pad = ease(0.6, -0.4, d) * under
    low += 1.0 * under * np.clip(-d / 5, 0, 1) ** 0.5
    for f in FINGERS:
        weight, t, length, phi, share = h.P[f, 2]
        other = (np.degrees(np.radians(phi) + np.pi) + 180) % 360 - 180
        across = np.radians(other) * 9
        bean = (np.hypot(across / 6.6, (t - length * 0.52) / (length * 0.44)) - 1) * 6.0
        on = ease(0.6, -0.4, bean) * ease(0.4, 0.7, weight)
        pad = np.maximum(pad, on)
        fine += 0.2 * on
        # A claw comes out of the fur over the end of the finger
        across = np.radians(phi) * 9
        u = np.clip((t - length * 0.22) / (length * 0.76), 0, 1)
        c = np.maximum(np.abs(across) - 5.2 * (1 - u) ** 0.7, np.abs(t - length * 0.60) - length * 0.38)
        on = ease(0.35, -0.25, c) * ease(0.4, 0.7, weight)
        claw = np.maximum(claw, on)
        low += 1.7 * on * (0.45 + 0.55 * np.clip(-c / 2, 0, 1) ** 0.6)
        tuft = np.maximum(tuft, ease(3.0, 0.5, c) * (1 - on) * ease(0.4, 0.7, weight))
    fur = (1 - pad) * (1 - claw)
    # Hairs lie along the hand to the fingers, in locks
    across, along = across_hand(h.x, h.y, h.z), h.z.copy()
    for i, f in enumerate(FINGERS):
        phi, way = around_finger(h.P, f)
        mine = h.P[f, 0][4] > 0.5
        across, along = np.where(mine, np.radians(phi) * 9 + 200 * i + 300, across), np.where(mine, -way, along)
    bent = 2.2 * (noise3(v * 0.10, 8) - 0.5)
    hair = lambda a, b, seed: noise3(np.stack([(across + 3 * bent) * a, along * b, 0 * across], 1), seed)
    lock, strand = hair(1.05, 0.34, 11), hair(3.0, 0.50, 12)
    fine += fur * (1.10 * (lock - 0.5) + 0.75 * (strand - 0.5) + 0.35 * tuft)
    low += 0.6 * fur * (1 - h.palm) + 0.5 * fur * (lock - 0.5) * (1 - h.fingers * h.palm)
    return low, fine, {'palm': h.palm, 'pad': pad, 'metal': h.none, 'claw': claw, 'guard': claw, 'hair': 0.5 * lock + 0.5 * strand, 'seam': h.none}


def tabby(s, m):
    """A ginger cat: dark stripes across the hand, white socks on the fingers."""
    wave = s.along + 5.0 * (noise3(s.v * 0.06, 4) - 0.5) + 0.10 * np.abs(s.across) + 7 * (m['hair'] - 0.5)
    stripe = ease(-0.05, 0.55, np.sin(wave * 2 * np.pi / np.where(s.finger > 0, 13, 17)) + 0.5 * (m['hair'] - 0.5)) * (1 - 0.75 * m['palm'])
    paint = over(np.tile((0.270, 0.098, 0.018), (len(s.v), 1)), (0.110, 0.028, 0.005), 0.9 * stripe)
    sock = ease(-3, 3, np.where(s.finger > 0, s.along - np.where(s.finger == 1, 58, 50), -99) + 9 * (m['hair'] - 0.5))
    paint = over(paint, (0.255, 0.235, 0.200), np.maximum(sock, 0.75 * m['palm'] * ease(-20, -34, s.z)))
    paint = paint * (0.62 + 0.72 * m['hair'])[:, None]
    paint = over(paint, (0.330, 0.092, 0.095), m['pad'])
    paint = over(paint, (0.062, 0.046, 0.036), m['claw'])
    return {'paint': paint, 'rough': 0.92 - 0.35 * m['pad'] - 0.60 * m['claw'], 'grain': 0.35 * m['pad'], 'kind': (1 - m['pad']) * (1 - m['claw']) + 0.40 * m['pad'] + 0.05 * m['claw']}


# --- Washing up: yellow rubber and foam
def household(v, n, w):
    h = Hand(v, n, w)
    # Diamonds in the palm so that no plate slips, rings at the wrist
    across = across_hand(h.x, h.y, h.z)
    a, b = (across + h.z) / 4.6, (across - h.z) / 4.6
    net = np.maximum(groove((a - np.round(a)) * 3.3, 0.42), groove((b - np.round(b)) * 3.3, 0.42)) * ease(0.3, 1.0, h.side) * ease(-9, -14, h.z)
    ring = sum(np.exp(-((h.z - z) / 1.3) ** 2) for z in (-5, 0, 5))
    fine = 0.34 * net + 0.9 * ring + 0.25 * (noise3(v * 0.13, 21) - 0.5)
    # Foam: heaps of bubbles on the back of the hand and on some fingers
    heap = np.maximum.reduce([np.exp(-(((h.x - x) / a_) ** 2 + ((h.z - z) / b_) ** 2)) for x, z, a_, b_ in ((-14, -46, 17, 14), (5, -30, 18, 12), (19, -64, 13, 17), (-22, -86, 10, 11), (25, -100, 8, 10), (4, -118, 6, 9), (-24, -136, 6, 7), (18, -140, 6, 7))]) * ease(0.0, 0.4, n[:, 1])
    heap = np.clip(heap + 0.35 * (noise3(v * 0.16, 9) - 0.5), 0, 1)
    height, foam = h.none.copy(), h.none.copy()
    for size, seed, least in ((10.5, 1, 0.52), (7.0, 2, 0.38), (4.2, 3, 0.27)):
        grid = np.stack(np.meshgrid(*[np.arange(p - size, q + size, size) for p, q in zip(v.min(0), v.max(0))], indexing='ij'), -1).reshape(-1, 3)
        grid = grid + np.random.default_rng(seed).uniform(-0.4, 0.4, grid.shape) * size
        far, at = cKDTree(v).query(grid)
        middles = v[at[(far < size * 0.6) & (heap[at] > least)]]
        if not len(middles):
            continue
        d = cKDTree(middles).query(v)[0]
        bubble = dome(d, size * 0.62)
        height, foam = np.maximum(height, bubble * size * 0.30), np.maximum(foam, d < size * 0.62)
    return 0.8 * height, fine * (1 - foam) + 0.2 * height, {'palm': h.palm, 'foam': foam.astype(float), 'round': height, 'guard': 0.9 * foam, 'net': net}


def dishes(s, m):
    paint = blend(ease(0.35, 0.75, noise3(s.v * 0.05, 6)), (0.380, 0.225, 0.006), (0.430, 0.270, 0.012))
    # A film of soap: weak colours of the rainbow on the bubbles
    hue = 5.0 * noise3(s.v * 0.16, 10) + m['round']
    film = 0.240 + 0.016 * np.stack([np.sin(hue * 2.1), np.sin(hue * 2.1 + 2.1), np.sin(hue * 2.1 + 4.2)], 1) + 0.03 * ease(0.2, 1.8, m['round'])[:, None]
    return {'paint': over(paint, film, m['foam']), 'rough': 0.44 - 0.26 * m['foam'] + 0.12 * m['net'], 'kind': np.zeros(len(s.v)) + 0.02}


# --- Googly eyes: a knitted monster on the hand and five small ones on the fingers
EYES = ((-13.0, -66.0, 11.0, 2.5, -1.8), (10.5, -68.0, 13.0, -3.2, 2.6))          # x, z, radius, where it looks


def monster(v, n, w):
    h = Hand(v, n, w)
    low, fine, more = plain(v, n, w)
    eye, pupil, rim = h.none.copy(), h.none.copy(), h.none.copy()

    def look(across, along, radius, a, b, on):
        nonlocal low, eye, pupil, rim
        d = np.hypot(across, along)
        ball = ease(0.25, -0.25, d - radius) * on
        low = low * (1 - ball) + ball * (0.7 + 0.30 * radius ** 0.9 * dome(d, radius * 1.12))
        eye = np.maximum(eye, ball)
        rim = np.maximum(rim, groove(d - radius + 0.1, 0.35) * on)
        pupil = np.maximum(pupil, ease(0.2, -0.2, np.hypot(across - a, along - b) - radius * 0.50) * on)

    for x, z, radius, a, b in EYES:
        look(h.x - x, h.z - z, radius, a, b, h.dorsal > 0.02)
    turns = np.random.default_rng(5)
    for f in FINGERS:
        across, t, length, on = h.bone(f, 1)
        for side in (0,) if f in ('index', 'ring') else (-1, 1):       # some have only one
            size = turns.uniform(4.1, 4.7) if side else 6.6
            angle = turns.uniform(0, 6.3)
            look(across - 4.5 * side, t - length * 0.52, size, 0.42 * size * np.cos(angle), 0.42 * size * np.sin(angle), on > 0.5)
    # A wide grin under the eyes with teeth
    curve = h.z + 40 + 0.016 * (h.x + 1) ** 2
    d = np.maximum(np.abs(h.x + 1) - 21, np.abs(curve) - 6.0 * np.sqrt(np.clip(1 - ((h.x + 1) / 22) ** 2, 0, 1)))
    mouth = ease(0.35, -0.35, d) * h.dorsal * (1 - eye)
    column = np.abs(((h.x + 1) / 6.2) % 1 - 0.5) * 2                 # 0 in the middle of a tooth
    teeth = mouth * ease(0.3, -0.3, curve + 5.4 - 5.6 * (1 - column) ** 0.7) * ease(20, 17, np.abs(h.x + 1))
    low += 0.9 * teeth - 0.4 * mouth
    fine -= 0.4 * groove(d, 0.5) * h.dorsal * (1 - eye)
    return low, fine * (1 - eye), {**more, 'guard': np.maximum(eye, 0.8 * teeth), 'eye': eye, 'pupil': pupil * eye, 'rim': rim * eye, 'mouth': mouth, 'teeth': teeth, 'seam': more['seam'] * (1 - eye), 'stitch': more['stitch'] * (1 - eye)}


def googly(s, m):
    """Violet wool, every finger has a colour of its own."""
    colours = np.array([(0.090, 0.016, 0.190), (0.330, 0.060, 0.008), (0.045, 0.210, 0.018), (0.300, 0.012, 0.080), (0.006, 0.150, 0.260), (0.340, 0.190, 0.010)])
    paint = colours[s.finger]
    # The colours meet in a row of teeth
    paint = np.where(((s.finger > 0) & (s.along < 7 + 1.6 * np.sign(np.sin(s.across * 2 * np.pi / 4.7))))[:, None], colours[0], paint)
    hollow = m['mouth'] * (1 - m['teeth'])
    paint = over(paint, (0.016, 0.003, 0.010), hollow)
    paint = over(paint, (0.300, 0.030, 0.050), hollow * ease(0.0, 5.0, s.z + 40 + 0.016 * (s.x + 1) ** 2 - 0.5 * np.abs(np.cos(s.x * 0.2))) * ease(13, 9, np.abs(s.x + 1)))
    paint = over(over(paint, WHITE, np.maximum(m['eye'], m['teeth'])), (0.004, 0.004, 0.005), np.maximum(m['pupil'], 0.75 * m['rim']))
    paint = over(paint, colours[2], m['cuff'] * (np.abs(s.z - 5) < 2.5))
    wool = (1 - m['guard']) * (1 - m['mouth'])
    return {'paint': paint, 'rough': 0.90 - 0.72 * m['eye'] - 0.4 * m['teeth'] * (1 - m['eye']), 'weave': wool, 'kind': wool + 0.03 * m['eye'] + 0.3 * hollow}
