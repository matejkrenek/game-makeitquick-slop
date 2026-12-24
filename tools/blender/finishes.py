"""What gloves of cuts.py are made of and what is painted on them. A finish = (Surface, masks) -> what differs from plain leather:
  paint  colour of every point, linear. Dark, because the hands are right under the lamps: white is about 0.25
  rough, metal   0 to 1
  weave, grain   how much the threads of a cloth and the grain of leather show, 0 to 1
  relief         height of the pattern in mm
All patterns are our own.
"""
import numpy as np
from scipy.spatial import cKDTree

from hand import FINGERS, across_hand, around_finger, ease, groove, noise3, places
from surface import attr, make, weave

BLACK, SOOT, SKIN, THREAD = (0.010, 0.010, 0.011), (0.020, 0.020, 0.022), (0.165, 0.080, 0.050), (0.24, 0.21, 0.16)


class Surface:
    """Points of a glove and a flat map of it in mm: `across` from the middle of the back, `along` to the wrist, on fingers from the knuckle to the tip."""
    def __init__(self, v, n, w):
        self.v, self.n = v, n
        self.x, self.y, self.z = v.T
        P = places(v, n, w)
        self.across, self.along = across_hand(self.x, self.y, self.z), self.z.copy()
        self.finger = np.zeros(len(v), int)
        for i, f in enumerate(FINGERS):
            phi, way = around_finger(P, f)
            mine = P[f, 0][4] > 0.5
            self.across, self.along = np.where(mine, np.radians(phi) * 9, self.across), np.where(mine, way, self.along)
            self.finger[mine] = i + 1


def skin(cut, finish):
    """Details for SKINS out of a cut and a finish."""
    def details(v, n, w):
        low, fine, masks = cut(v, n, w)
        none = np.zeros(len(v))
        m = {**dict.fromkeys(('palm', 'seam', 'guard', 'strap', 'cuff', 'pad', 'skin', 'metal', 'stitch'), none), **masks}
        if 'rubber' in m:
            m['guard'] = m['rubber']
        look = {'rough': none + 0.6, 'metal': none, 'weave': none, 'grain': none, 'relief': none, **finish(Surface(v, n, w), m)}
        fine = fine + look.pop('relief')
        return low, fine, {**look, 'seam': m['seam']}
    return details


def cloth(name):
    """The material of all finishes, it reads what they say about every point."""
    def extra(n, p):
        rough, metal, thread, grain, seam = (attr(n, a) for a in ('rough', 'metal', 'weave', 'grain', 'seam'))
        paint = n.node('ShaderNodeAttribute', 'Color', settings={'attribute_name': 'paint'})
        knit, suede = weave(n, 1.0), n.noise(2.6, 4)
        dirt = n.ramp(n.noise(0.07, 5), 0.42, 0.75)
        shade = n.math('ADD', n.math('MULTIPLY', n.math('MULTIPLY', n.math('SUBTRACT', 1.0, knit), thread), 0.5), n.math('MULTIPLY', seam, 0.55), clamp=True)
        shade = n.math('ADD', shade, n.math('MULTIPLY', n.math('MULTIPLY', suede, grain), 0.22), clamp=True)
        p['colour'] = n.colour(n.colour(paint, (0.004, 0.004, 0.004), shade), (0.060, 0.052, 0.042), n.math('MULTIPLY', dirt, 0.07))
        p['rough'] = n.math('ADD', rough, n.math('MULTIPLY', n.math('SUBTRACT', n.math('ADD', suede, dirt), 1.0), 0.12), clamp=True)
        p['metal'] = metal
        p['normal'] = n.bump(n.math('ADD', n.math('MULTIPLY', knit, thread), n.math('MULTIPLY', suede, n.math('MULTIPLY', grain, 0.6))), 0.15, p['normal'])
    return make(name, SOOT, SOOT, rough=0.6, wear=0, edge=0, extra=extra)


# --- Tools for patterns
def over(paint, colour, mask):
    """Puts a colour, one or for every point, over the paint."""
    mask = np.asarray(mask, float)[:, None]
    return paint * (1 - mask) + np.asarray(colour) * mask


def blend(t, *stops):
    """Colours at t from 0 to 1 between equally distant stops."""
    at = np.linspace(0, 1, len(stops))
    return np.stack([np.interp(t, at, [s[i] for s in stops]) for i in range(3)], 1)


def cells(p, size, seed):
    """Cells of random shape in space: how far the border to the next one is in mm, and which one it is."""
    low, high = p.min(0) - 2 * size, p.max(0) + 2 * size
    grid = np.stack(np.meshgrid(*[np.arange(a, b, size) for a, b in zip(low, high)], indexing='ij'), -1).reshape(-1, 3)
    grid = grid + np.random.default_rng(seed).uniform(-0.48, 0.48, grid.shape) * size
    d, i = cKDTree(grid).query(p, k=2)
    gap = np.linalg.norm(grid[i[:, 0]] - grid[i[:, 1]], axis=1)
    return (d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * gap), i[:, 0]


def random_of(i, seed=0):
    """A number from 0 to 1 for every whole number."""
    return np.random.default_rng(seed).random(100003)[np.asarray(i, np.int64) % 100003]


# --- Sport
def night(s, m):
    """Lines of a printed circuit, magenta at the fingers to cyan at the wrist."""
    glow = blend(ease(-150, -10, s.z + 0.25 * s.x), (0.50, 0.012, 0.20), (0.20, 0.02, 0.42), (0.01, 0.34, 0.44))
    u, r = s.across / 7.0, s.along / 7.0
    i, j = np.floor(u), np.floor(r)
    a, b = u - i - 0.5, r - j - 0.5
    flip = random_of(i * 131 + j * 17 + s.finger * 1009 + 50000) > 0.5
    a = np.where(flip, -a, a)
    # Every square carries two bent lines, so they always meet and make a maze
    d = np.minimum(np.abs(a + b - 0.5), np.abs(a + b + 0.5)) * 7 / np.sqrt(2)
    line = ease(0.75, 0.45, d) * (1 - m['palm']) * (1 - m['guard']) * (1 - m['cuff'])
    paint = over(np.tile((0.012, 0.008, 0.024), (len(s.v), 1)), glow * 0.16, 1 - m['palm'])
    paint = over(paint, glow, line)
    paint = over(paint, glow * 0.85, m['guard'] * ease(0.15, 0.75, noise3(s.v * 0.03, 4)))
    paint = over(paint, glow, m['stitch'])
    return {'paint': paint, 'rough': 0.62 - 0.16 * m['guard'] - 0.2 * line, 'weave': 0.6 * (1 - m['guard']) * (1 - line), 'relief': 0.12 * line}


def glacier(s, m):
    """Broken ice: sharp pieces from white to deep blue."""
    x, y, z = s.v.T
    edge, i = cells(np.stack([x + 0.5 * z, y, (z - 0.5 * x) * 0.42], 1), 11, 3)     # long splinters across the hand
    tone = 0.65 * random_of(i, 2) + 0.35 * ease(-20, -150, s.z)
    ice = blend(tone, (0.008, 0.035, 0.095), (0.022, 0.120, 0.230), (0.110, 0.225, 0.290), (0.250, 0.270, 0.285))
    crack = ease(0.30, 0.12, edge)
    paint = over(ice, (0.27, 0.29, 0.30), 0.8 * crack)
    paint = over(paint, (0.016, 0.026, 0.042), np.maximum(m['palm'], m['cuff']))
    paint = over(paint, (0.255, 0.270, 0.280), m['guard'])
    paint = over(paint, (0.25, 0.27, 0.28), m['stitch'])
    body = (1 - m['palm']) * (1 - m['cuff']) * (1 - m['guard'])
    return {'paint': paint, 'rough': 0.42 + 0.25 * m['palm'] + 0.1 * m['guard'], 'grain': 0.6 * m['palm'], 'weave': 0.5 * m['cuff'], 'relief': 0.25 * (random_of(i, 5) - 0.5) * body * ease(0.1, 0.8, edge) - 0.12 * crack * body}


def lava(s, m):
    """Cooled rock, it still glows in the cracks."""
    p = s.v + 3.5 * np.stack([noise3(s.v * 0.13, k) - 0.5 for k in (1, 2, 3)], 1)
    edge, i = cells(p, 11, 8)
    wide = 0.5 + 1.5 * ease(0.35, 0.7, noise3(s.v * 0.035, 6))       # somewhere wide open, somewhere almost closed
    heat = np.clip(1 - edge / wide, 0, 1) * (1 - m['palm']) * (1 - m['cuff']) * (1 - m['guard'])
    rock = np.asarray((0.013, 0.011, 0.011)) * (0.7 + 0.9 * random_of(i, 1))[:, None]
    paint = over(rock, blend(heat, (0.10, 0.003, 0.001), (0.50, 0.035, 0.002), (0.75, 0.22, 0.012)), ease(0.0, 0.25, heat))
    paint = over(paint, BLACK, np.maximum(m['palm'], m['cuff']))
    paint = over(paint, blend(ease(-125, -70, s.z), (0.38, 0.030, 0.003), (0.030, 0.008, 0.006)), m['guard'])
    paint = over(paint, (0.45, 0.05, 0.004), m['stitch'])
    return {'paint': paint, 'rough': 0.80 - 0.38 * m['guard'] - 0.15 * heat, 'grain': 1 - m['guard'], 'relief': 0.45 * ease(0, 1.6, edge - wide * 0.5) * (1 - m['palm']) * (1 - m['cuff']) * (1 - m['guard'])}


# --- Driver
def leather(s, m, colour, palm, strap, thread=THREAD, rough=0.48):
    """The plain parts all three have: paint, roughness and how much of the back is left for a pattern."""
    paint = np.tile(np.asarray(colour, float), (len(s.v), 1)) if np.ndim(colour) == 1 else colour
    paint = over(over(paint, palm, m['palm']), strap, m['strap'])
    paint = over(over(paint, thread, m['stitch']), SKIN, m['skin'])
    paint = over(paint, (0.42, 0.33, 0.18), m['metal'])
    free = (1 - m['palm']) * (1 - m['strap']) * (1 - m['skin'])
    return {'paint': paint, 'rough': rough + 0.12 * m['palm'] + 0.05 * m['skin'] - 0.18 * m['metal'], 'metal': m['metal'], 'grain': 0.8 * (1 - m['skin']) * (1 - m['metal'])}, free


def viper(s, m):
    """Scales of a snake, a chain of gold diamonds down the back and every finger."""
    a, b = s.across / 4.2, s.along / 5.2
    p, q = a + b, a - b
    i, j = np.floor(p), np.floor(q)
    u, r = p - i - 0.5, q - j - 0.5
    border = 0.5 - np.maximum(np.abs(u), np.abs(r))
    middle_across, middle_along = (i + j + 1) / 2 * 4.2, (i - j) / 2 * 5.2         # a whole scale has one colour
    wide, long = np.where(s.finger > 0, 7.5, 18.0), np.where(s.finger > 0, 26.0, 34.0)
    chain = np.abs(middle_across) / wide + np.abs((middle_along / long + np.where(s.finger > 0, 0.25, 0.38)) % 1 - 0.5) * 2
    chain = np.where((s.finger == 0) & (middle_along < -80), 9, chain)              # none under the holes of the knuckles
    scale = blend(random_of(i * 311 + j * 7 + 60000), (0.008, 0.040, 0.016), (0.018, 0.075, 0.026))
    scale = over(scale, (0.30, 0.19, 0.035), chain < 0.72)
    scale = over(scale, (0.006, 0.012, 0.007), (chain >= 0.72) & (chain < 1.0))
    scale = scale * (0.35 + 0.65 * ease(0.02, 0.14, border))[:, None]
    look, free = leather(s, m, scale, (0.010, 0.018, 0.011), (0.010, 0.018, 0.011), (0.26, 0.17, 0.04), 0.36)
    return {**look, 'grain': look['grain'] * (1 - free), 'relief': 0.42 * ease(0.0, 0.32, border) * free}


def cognac(s, m):
    """Brown leather worn at the knuckles, light thread."""
    worn = ease(0.45, 0.75, noise3(s.v * 0.06, 9))
    look, _ = leather(s, m, blend(worn, (0.052, 0.014, 0.005), (0.105, 0.032, 0.011)), (0.030, 0.009, 0.004), (0.020, 0.007, 0.004))
    return look


def tartan(s, m):
    """Checked wool on the back, black leather in the palm."""
    def stripes(t):
        t = t % 26.0
        return ease(5.9, 5.6, np.abs(t - 6)), ease(0.75, 0.45, np.abs(t - 6)), ease(1.6, 1.3, np.abs(t - 19))
    twill = 0.5 + 0.5 * np.sin((s.across + s.along) * 2 * np.pi / 1.6)
    paint = np.tile((0.010, 0.024, 0.070), (len(s.v), 1))
    for share, t in ((twill, s.across + 6), (1 - twill, s.along)):
        dark, thin, light = stripes(t)
        share = 0.25 + 0.5 * share
        paint = over(over(over(paint, (0.006, 0.040, 0.022), dark * share), (0.30, 0.20, 0.03), thin * share * 1.3), (0.24, 0.23, 0.20), light * share)
    look, free = leather(s, m, paint, BLACK, BLACK, (0.26, 0.18, 0.04))
    return {**look, 'rough': look['rough'] + 0.38 * free, 'grain': look['grain'] * (1 - free), 'relief': 0.14 * twill * free}


# --- Wraps
def street(s, m):
    """Boxing bandages after a long night: dirt, and red over the knuckles."""
    tone = 0.80 + 0.35 * random_of(m['strip'], 3)
    paint = np.asarray((0.205, 0.180, 0.140)) * tone[:, None]
    paint = over(paint, (0.055, 0.042, 0.030), 0.65 * ease(0.48, 0.78, noise3(s.v * 0.07, 2)) + 0.25 * m['palm'])
    spot = noise3(s.v * 0.11, 14) * 0.55 + noise3(s.v * 0.33, 15) * 0.45
    knuckles = np.exp(-((s.z + 98) / 20) ** 2) * ease(0.0, 0.5, s.n[:, 1])
    blood = ease(0.60, 0.72, spot * 0.75 + 0.42 * knuckles)
    paint = over(paint, blend(ease(0.62, 0.95, spot * 0.75 + 0.42 * knuckles), (0.120, 0.010, 0.007), (0.060, 0.004, 0.004)), blood * 0.92)
    return {'paint': paint, 'rough': 0.93 - 0.15 * blood, 'weave': 1 - 0.3 * blood}


def wave(s, m):
    """Indigo cotton with a print of waves from half circles, as on old Japanese cloth."""
    radius, step = 9 * np.pi / 3, 4.7                 # three circles fit around a finger
    u, r = s.across, s.along + 400
    depth = np.full(len(u), 99.0)
    # Rows of circles lie over each other like tiles
    for k in (0, 1, 2):
        row = np.floor(r / step) - k
        middle = (np.round(u / (2 * radius) - 0.5 * (row % 2)) + 0.5 * (row % 2)) * 2 * radius
        d = np.hypot(u - middle, r - row * step)
        depth = np.where(d < radius, d, depth)
    ring = np.min([np.abs(depth - a) for a in (radius - 0.5, 6.4, 3.5)], axis=0)
    line = np.maximum(ease(0.75, 0.45, ring), ease(1.3, 1.0, depth))
    tone = 0.75 + 0.5 * random_of(m['strip'], 3)
    faded = ease(0.45, 0.8, noise3(s.v * 0.08, 5))
    paint = blend(faded, (0.004, 0.012, 0.070), (0.008, 0.026, 0.115)) * tone[:, None]
    return {'paint': over(paint, (0.215, 0.215, 0.200), line * (0.80 - 0.35 * faded)), 'rough': np.full(len(u), 0.92), 'weave': np.full(len(u), 0.85)}


# --- Armour, the cut of the first glove
def toxic(s, m):
    """Splinter camouflage in greys, everything hard is acid green."""
    _, i = cells(s.v * (1.0, 1.0, 0.55), 11, 21)
    tone = np.floor(random_of(i, 6) * 4) / 3
    paint = blend(tone, (0.010, 0.011, 0.011), (0.028, 0.030, 0.030), (0.062, 0.065, 0.063), (0.115, 0.120, 0.112))
    green = (0.150, 0.340, 0.008)
    paint = over(paint, BLACK, np.maximum(m['palm'], m['cuff']))
    paint = over(paint, (0.016, 0.017, 0.017), m['strap'])
    paint = over(paint, green, np.maximum(m['guard'], ease(0.5, 0.8, m['seam']) * m['strap']))
    return {'paint': paint, 'rough': 0.85 - 0.42 * m['guard'] - 0.12 * m['palm'], 'weave': (1 - m['guard']) * (1 - m['palm']), 'grain': 0.7 * m['palm']}


def regal(s, m):
    """Black leather with drawn gold, the same on the left and right of the middle, gold over the knuckles."""
    a, b = np.abs(s.across) * 2 * np.pi / np.where(s.finger > 0, 18, 30), s.along * 2 * np.pi / np.where(s.finger > 0, 21, 34)
    ornament = lambda a, b: np.cos(a + 0.8 * np.sin(b)) + np.cos(b + 0.8 * np.sin(2 * a)) + 0.35 * np.cos(3 * a) * np.cos(2 * b)
    field, step = ornament(a, b), 0.01
    # By its slope it is known how far a line of one height is, so that all are equally wide. Behind the middle it is mirrored
    slope = np.hypot((ornament(a + step, b) - field) * np.where(s.finger > 0, 1 / 18, 1 / 30), (ornament(a, b + step) - field) * np.where(s.finger > 0, 1 / 21, 1 / 34)) * 2 * np.pi / step
    line = np.max([ease(wide + 0.15, wide - 0.25, np.abs(field - c) / np.maximum(slope, 0.06)) for c, wide in ((-0.55, 0.5), (0.35, 0.75), (1.15, 0.5))], axis=0)
    line = line * (1 - m['palm']) * (1 - m['cuff']) * (1 - m['strap']) * (1 - m['guard'])
    hem = ease(0.5, 0.8, m['seam']) * m['strap']
    gold = np.maximum.reduce([line, m['guard'], hem])
    paint = over(np.tile(BLACK, (len(s.v), 1)), (0.56, 0.33, 0.085), gold)
    return {'paint': paint, 'rough': 0.50 - 0.14 * gold, 'metal': gold, 'grain': 1 - gold, 'relief': 0.22 * line}
