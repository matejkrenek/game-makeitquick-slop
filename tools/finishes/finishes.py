"""Pictures of the finishes of weapons: one square of paint that repeats without a seam. The game lays it over a weapon and everything on it from the side, from above and from the front (engine/3d/coat.js).
   pip install numpy pillow
   python tools/finishes/finishes.py [ids] [--size=512]      makes models/finish-<id>.webp, all of them in about a minute
A new one = a function here, an entry in weapons/finishes.js, its tier in collection/tiers.js and its card by tools/ui/gear.mjs.
Colours are what the paint gives back in linear light, 0 to 1, darker than they seem: the lamps are right over the weapon. Every function gets U, V in mm (V goes down, SIZE mm repeat) and returns
(colour [h, w, 3], special [h, w]): special = 0 paint, 1 what weapons/finishes.js says about it, such as gold or a glow."""
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'models')
SIZE = 192.0      # mm of the weapon in one picture, the same number as TILE in weapons/finishes.js
TURN = 2 * np.pi


def ease(a, b, x):
    k = np.clip((x - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def over(paint, colour, k):
    return paint + (np.asarray(colour, np.float32) - paint) * np.asarray(k, np.float32)[..., None]


def noise(shape, size, seed, along=1.0):
    """Smooth noise 0 to 1 that repeats. size = mm of one spot, along = how many times longer it is than high."""
    n = shape[0]
    fy, fx = np.fft.fftfreq(n, SIZE / n)[:, None], np.fft.rfftfreq(n, SIZE / n)[None, :] * along
    white = np.fft.rfft2(np.random.default_rng(seed).standard_normal(shape, np.float32))
    white *= np.exp(-((fx * fx + fy * fy) * (size * 1.5) ** 2)).astype(np.float32)
    out = np.fft.irfft2(white, shape)
    out = (out - out.mean()) / out.std()
    return np.clip(0.5 + out / 5, 0, 1)


def cells(U, V, many, seed):
    """Distance to the nearest edge between random cells in mm and the number of the cell. many = cells in a row."""
    if len(U) > 512:                                  # in strips, all at once would need gigabytes
        parts = [cells(U[i:i + 512], V[i:i + 512], many, seed) for i in range(0, len(U), 512)]
        return np.concatenate([p[0] for p in parts]), np.concatenate([p[1] for p in parts])
    step, rng = SIZE / many, np.random.default_rng(seed)
    at = rng.random((many, many, 2)) * 0.8 + 0.1
    i, j = np.floor(U / step).astype(int), np.floor(V / step).astype(int)
    first = np.full(U.shape, 1e9)
    near = np.zeros(U.shape + (2,))
    who = np.zeros(U.shape, int)
    around = [(a, b) for a in range(-2, 3) for b in range(-2, 3)]
    def point(a, b):
        p = at[(j + b) % many, (i + a) % many]
        return (i + a + p[..., 0]) * step - U, (j + b + p[..., 1]) * step - V
    for a, b in around:
        x, y = point(a, b)
        d = x * x + y * y
        k = d < first
        first = np.where(k, d, first)
        near[k] = np.stack([x, y], -1)[k]
        who = np.where(k, ((j + b) % many) * many + (i + a) % many, who)
    edge = np.full(U.shape, 1e9)
    for a, b in around:
        x, y = point(a, b)
        dx, dy = x - near[..., 0], y - near[..., 1]
        far = np.hypot(dx, dy)
        k = far > 1e-6
        d = ((x + near[..., 0]) * dx + (y + near[..., 1]) * dy) / 2 / np.where(k, far, 1)
        edge = np.where(k, np.minimum(edge, d), edge)
    return edge, who


def grain(shape, k, seed=1):
    return 1 + k * (np.random.default_rng(seed).random(shape, np.float32) - 0.5)[..., None]


# --- The finishes

def sand(U, V):
    """Baked desert paint, one colour with a fine grain."""
    paint = np.ones(U.shape + (3,), np.float32) * (0.30, 0.205, 0.115)
    paint *= (0.94 + 0.12 * noise(U.shape, 20, 3))[..., None]
    return paint * grain(U.shape, 0.16), np.zeros(U.shape)


def woodland(U, V):
    """Four colours of a forest in soft spots that lie along the weapon."""
    paint = np.ones(U.shape + (3,), np.float32) * (0.155, 0.135, 0.075)
    edge = 0.006
    for size, seed, cut, colour in ((9, 11, 0.50, (0.050, 0.085, 0.030)), (8, 12, 0.58, (0.062, 0.034, 0.018)), (6, 13, 0.655, (0.010, 0.011, 0.009))):
        spots = noise(U.shape, size, seed, 1.7) * 0.86 + noise(U.shape, size / 3.5, seed + 40, 1.4) * 0.14
        paint = over(paint, colour, ease(cut - edge, cut + edge, spots))
    return paint * grain(U.shape, 0.1), np.zeros(U.shape)


def arctic(U, V):
    """Winter camouflage of small squares."""
    dot, n = 2.0, int(SIZE / 2.0)
    paint = np.ones(U.shape + (3,), np.float32) * (0.52, 0.55, 0.58)
    i, j = (U / dot).astype(int) % n, (V / dot).astype(int) % n
    for size, seed, cut, colour in ((10, 21, 0.53, (0.235, 0.275, 0.32)), (7, 22, 0.61, (0.085, 0.105, 0.135)), (5, 23, 0.68, (0.016, 0.019, 0.026))):
        spots = noise((n, n), size, seed, 1.6) + 0.10 * (np.random.default_rng(seed).random((n, n)) - 0.5)
        paint = over(paint, colour, (spots > cut)[j, i].astype(float))
    return paint * grain(U.shape, 0.06), np.zeros(U.shape)


def carbon(U, V):
    """Woven carbon under a clear lacquer, a red thread now and then."""
    wide = SIZE / 72
    a, b = U / wide, V / wide
    i, j = np.floor(a).astype(int), np.floor(b).astype(int)
    up = (i + j) % 4 < 2                                # two over, two under
    u, v = a - i - 0.5, b - j - 0.5
    # A bundle shines where it bends to the light, along the weapon differently than across it
    span = np.where(up, ((i + j) % 2 + u + 0.5) / 2, ((i + j) % 2 + v + 0.5) / 2)
    side = np.where(up, v, u)
    light = np.where(up, 0.052, 0.017) * (0.55 + 0.9 * np.sin(np.pi * np.clip(span, 0, 1))) * (1 - 0.65 * ease(0.34, 0.5, np.abs(side)))
    light *= 0.88 + 0.24 * (np.sin(side * TURN * 6) * 0.5 + 0.5)
    paint = light[..., None] * np.array((1.0, 1.03, 1.08))
    red = up & (j % 36 == 5)
    paint = np.where(red[..., None], light[..., None] * np.array((7.5, 0.28, 0.22)), paint)
    return paint, np.zeros(U.shape)


def tiger(U, V):
    """Orange fur with black stripes that end in points."""
    n = noise(U.shape, 26, 31) - 0.5
    fine = noise(U.shape, 6, 32) - 0.5
    phase = (U / SIZE * 15 + 1.6 * n + 0.22 * fine + 0.30 * np.sin(V / SIZE * TURN * 2))
    near = np.abs(phase - np.floor(phase) - 0.5) * 2         # 1 between two stripes
    row = np.floor(phase)
    along = V / SIZE * TURN
    width = 0.34 + 0.30 * np.sin(along * 3 + (row % 15) * 2.4) + 0.5 * fine
    stripe = ease(0.05, -0.05, near - width)
    hair = noise(U.shape, 0.5, 33, 0.12)
    paint = np.ones(U.shape + (3,), np.float32) * (0.52, 0.135, 0.012)
    paint = over(paint, (0.62, 0.36, 0.13), ease(0.6, 0.95, noise(U.shape, 22, 34)) * 0.6)
    paint *= (0.72 + 0.56 * hair)[..., None]
    return over(paint, (0.010, 0.008, 0.007), stripe), np.zeros(U.shape)


def wave(U, V):
    """Waves from half circles as on old Japanese cloth, white foam and thin gold."""
    r, step = SIZE / 10, SIZE / 20                    # radius and height of a row
    depth = np.full(U.shape, 99.0)
    who = np.zeros(U.shape)
    # Rows lie over each other like tiles, the lower one is in front
    for k in (0, 1, 2):
        row = np.floor(V / step) + k
        c = (row % 2) * r
        x = (U - c + r) % (2 * r) - r
        d = np.hypot(x, row * step - V)
        inside = d < r
        depth = np.where(inside, d, depth)
        who = np.where(inside, np.floor((U - c + r) / (2 * r)) % 5 * 20 + row % 20, who)
    k = depth / r
    deep = np.random.default_rng(5).random(400)[who.astype(int)]
    paint = np.ones(U.shape + (3,), np.float32) * (0.006, 0.030, 0.115)
    paint = over(paint, (0.008, 0.105, 0.24), ease(0.55, 1.0, deep))
    line = lambda at, wide: ease(wide + 0.012, wide - 0.012, np.abs(k - at))
    paint = over(paint, (0.40, 0.46, 0.49), np.maximum.reduce([line(0.92, 0.036), line(0.66, 0.028), line(0.42, 0.022), ease(0.15, 0.12, k)]))
    paint = over(paint, (0.02, 0.18, 0.30), line(0.79, 0.03) * 0.8)
    gold = line(0.985, 0.018)
    paint = over(paint, (0.62, 0.38, 0.09), gold)
    return paint, gold


def night(U, V):
    """Lines of a printed circuit that shine, magenta to cyan."""
    m = 22
    t = SIZE / m
    rng = np.random.default_rng(8)
    a, b = U / t, V / t
    i, j = np.floor(a).astype(int) % m, np.floor(b).astype(int) % m
    u, r = a - np.floor(a) - 0.5, b - np.floor(b) - 0.5
    kind = rng.random((m, m))[j, i]
    flip = np.where(kind > 0.5, 1, -1)
    # Quarter turns in the corners of a tile, now and then a straight crossing: every line goes on in the next tile
    c = np.minimum(np.hypot(u * flip + 0.5, r + 0.5), np.hypot(u * flip - 0.5, r - 0.5))
    d = np.where(kind > 0.72, np.minimum(np.abs(u), np.abs(r)), np.abs(c - 0.5))
    line = ease(0.066, 0.034, d)
    halo = np.exp(-(d / 0.16) ** 2)
    node = (rng.random((m, m)) > 0.90)[j, i]
    where = np.hypot(u, r)
    ring = node * ease(0.07, 0.03, np.abs(where - 0.27))
    line = np.where(node & (where < 0.27), 0, line)
    line = np.maximum(line, ring)
    tone = 0.5 + 0.5 * np.sin(TURN * (U + V) / SIZE + 1.2 * np.sin(TURN * V / SIZE))
    colour = np.asarray((0.95, 0.03, 0.42)) * (1 - tone)[..., None] + np.asarray((0.02, 0.55, 0.85)) * tone[..., None]
    paint = np.ones(U.shape + (3,), np.float32) * (0.010, 0.008, 0.024)
    paint += colour * (0.07 * halo)[..., None]
    lit = 0.10 + 0.90 * ease(0.42, 0.64, noise(U.shape, 15, 9))     # some of them are off
    colour = colour * (0.25 + 0.75 * lit)[..., None]
    return paint * (1 - line[..., None]) + colour * line[..., None], line * lit


CHRISTMAS = [   # one letter is one stitch: . red, w white, g green, k dark red
    'wwwwwwwwwwwwwwwwwwwwwwww', '........................', 'g..g..g..g..g..g..g..g..', '........................', 'wwwwwwwwwwwwwwwwwwwwwwww', '........................',
    '......w...........g.....', '...w..w..w.......ggg....', '....w.w.w........ggg....', '.....www........ggggg...', '..w...w...w....ggggggg..', '...w..w..w......ggggg...', '....wwwww......ggggggg..', '.wwwwwwwwwww..ggggggggg.',
    '....wwwww....ggggggggggg', '...w..w..w.......w......', '..w...w...w......w......', '.....www.........w......', '....w.w.w...............', '...w..w..w..............', '......w.................', '........................',
    'w.w.w.w.w.w.w.w.w.w.w.w.', '.k.k.k.k.k.k.k.k.k.k.k.k', 'w.w.w.w.w.w.w.w.w.w.w.w.', '........................', '...k.......k.......k....', '..kwk.....kwk.....kwk...', '...k.......k.......k....', '........................',
    '.w...w...w...w...w...w..', '........................']


def christmas(U, V):
    """A sweater: snowflakes and trees knitted into red wool."""
    w, h = SIZE / 96, SIZE / 96
    a, b = U / w, V / h
    i = np.floor(a).astype(int)
    u = a - i - 0.5
    b = b - 0.55 * (0.5 - np.abs(u)) * 1.0            # a stitch is a V
    j = np.floor(b).astype(int)
    v = b - j - 0.5
    letters = np.array([list(row) for row in CHRISTMAS])
    yarn = letters[j % len(CHRISTMAS), i % 24]
    paint = np.zeros(U.shape + (3,), np.float32)
    for letter, colour in (('.', (0.34, 0.010, 0.012)), ('w', (0.55, 0.52, 0.46)), ('g', (0.012, 0.125, 0.040)), ('k', (0.115, 0.004, 0.008))):
        paint[yarn == letter] = colour
    leg = np.abs(np.abs(u) - 0.25)                     # each V has two legs
    shade = (1 - 0.72 * ease(0.13, 0.26, leg)) * (1 - 0.45 * ease(0.30, 0.5, np.abs(v)))
    shade *= 0.86 + 0.28 * (0.5 + 0.5 * np.sin((v * 1.0 + np.abs(u) * 1.6) * TURN * 3))
    return paint * shade[..., None], np.zeros(U.shape)


def lava(U, V):
    """Cooled rock, it still glows in the cracks."""
    n = U.shape
    dx, dy = (noise(n, 5, 41) - 0.5) * 9, (noise(n, 5, 42) - 0.5) * 9
    edge, who = cells(U + dx, V + dy, 17, 43)
    small, _ = cells(U + dx, V + dy, 43, 44)
    open_ = ease(0.47, 0.78, noise(n, 17, 45))         # somewhere wide open, somewhere almost closed
    heat = np.clip(1 - edge / (0.20 + 0.95 * open_), 0, 1)
    vein = np.clip(1 - small / 0.28, 0, 1) * open_ * 0.4
    heat = np.maximum(heat, vein)
    rock = np.asarray((0.020, 0.017, 0.016)) * (0.6 + 1.1 * np.random.default_rng(6).random(17 * 17)[who])[..., None]
    rock = rock * (0.6 + 0.8 * noise(n, 1.1, 46))[..., None] * (0.55 + 0.45 * ease(0, 2.2, edge))[..., None]
    rock = rock + np.asarray((0.16, 0.018, 0.002)) * (np.exp(-edge / 1.3) * open_)[..., None]
    hot = np.asarray((0.75, 0.045, 0.003)) * (1 - heat[..., None]) + np.asarray((1.0, 0.42, 0.045)) * heat[..., None]
    k = ease(0.05, 0.45, heat)
    return rock * (1 - k[..., None]) + hot * k[..., None], k * (0.35 + 0.65 * heat)


def regal(U, V):
    """Drawn gold on black lacquer, the same on both sides of the middle."""
    a, b = U * TURN / SIZE * 4, V * TURN / SIZE * 4
    mirror = lambda x: np.abs((x + np.pi) % TURN - np.pi)
    a, b = mirror(a), mirror(b) + 0.4
    ornament = lambda a, b: np.cos(a + 0.8 * np.sin(b)) + np.cos(b + 0.8 * np.sin(2 * a)) + 0.35 * np.cos(3 * a) * np.cos(2 * b)
    field, s = ornament(a, b), 0.01
    slope = np.hypot(ornament(a + s, b) - field, ornament(a, b + s) - field) / s * TURN / SIZE * 4
    slope = np.maximum(slope, 0.035)
    gold = np.zeros(U.shape)
    for level, wide in ((1.25, 0.42), (0.95, 0.14), (0.35, 0.42), (-0.05, 0.13), (-0.55, 0.42), (-0.85, 0.14), (-1.35, 0.4)):
        gold = np.maximum(gold, ease(wide + 0.07, wide - 0.07, np.abs(field - level) / slope))
    gold = np.maximum(gold, ease(1.50, 1.56, field))
    gold = np.maximum(gold, ease(-1.72, -1.78, field))
    paint = np.ones(U.shape + (3,), np.float32) * (0.0075, 0.0070, 0.0085)
    drawn = np.asarray((0.80, 0.47, 0.125)) * (0.82 + 0.3 * noise(U.shape, 0.7, 51, 0.2))[..., None]
    return paint * (1 - gold[..., None]) + drawn * gold[..., None], gold


def viper(U, V):
    """Scales of a snake, a chain of gold diamonds along the weapon."""
    a, b = U / (SIZE / 44), V / (SIZE / 56)
    p, q = a + b, a - b
    i, j = np.floor(p), np.floor(q)
    u, r = p - i - 0.5, q - j - 0.5
    border = 0.5 - np.maximum(np.abs(u), np.abs(r))
    # Where the middle of the scale is, so that a scale has one colour
    x, y = (i + j + 1) / 2 * SIZE / 44, (i - j) / 2 * SIZE / 56
    kind = (np.round((i + j + 1)) * 131 + np.round(i - j) * 17).astype(int) % 997
    tone = np.random.default_rng(7).random(997)[kind]
    long, high = SIZE / 5, SIZE / 4
    dx, dy = np.abs((x + long / 2) % long - long / 2) / (long / 2), np.abs((y + high / 2) % high - high / 2) / (high / 2)
    chain = dx + dy
    paint = np.asarray((0.010, 0.075, 0.022)) * (0.6 + 1.0 * tone)[..., None]
    paint = over(paint, (0.055, 0.155, 0.016), ease(1.1, 1.8, chain) * 0.8)
    paint = over(paint, (0.006, 0.013, 0.007), ease(1.02, 0.96, chain))
    diamond = ease(0.74, 0.70, chain)
    paint = over(paint, np.asarray((0.42, 0.27, 0.035)) * 1.0, diamond)
    paint = over(paint, (0.12, 0.012, 0.004), ease(0.30, 0.26, chain))
    # Every scale is a little roof: lighter at its upper end, with a keel, dark where the next one begins
    along = (u + r) / 1.0
    paint *= (0.62 + 0.62 * ease(0.6, -0.6, along))[..., None]
    paint *= (1 + 0.55 * np.exp(-((u - r) / 0.07) ** 2) * ease(0.02, 0.16, border))[..., None]
    paint *= (0.10 + 0.90 * ease(0.015, 0.12, border))[..., None]
    return paint, diamond * ease(0.05, 0.12, border) * ease(0.26, 0.30, chain)


FINISHES = {f.__name__: f for f in (sand, woodland, arctic, carbon, tiger, wave, night, christmas, lava, regal, viper)}


def make(name, size):
    """Drawn twice as fine and made smaller, so that edges are smooth."""
    fine = size * 2
    x = ((np.arange(fine) + 0.5) * SIZE / fine).astype(np.float32)
    U, V = np.meshgrid(x, x)
    colour, special = FINISHES[name](U, V)
    small = lambda a: a.reshape(size, 2, size, 2, *a.shape[2:]).mean((1, 3))
    colour, special = small(np.clip(colour, 0, 1)), small(np.clip(special, 0, 1))
    srgb = np.where(colour <= 0.0031308, colour * 12.92, 1.055 * np.maximum(colour, 1e-9) ** (1 / 2.4) - 0.055)
    # 255 is plain paint, so that a finish without anything special has no alpha at all
    out = np.concatenate([srgb, 1 - special[..., None]], 2)
    image = Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGBA')
    if special.max() == 0:
        image = image.convert('RGB')
    path = os.path.join(OUT, f'finish-{name}.webp')
    image.save(path, quality=84, method=6, exact=True)
    print(name, os.path.getsize(path) // 1024, 'kB')


if __name__ == '__main__':
    size = next((int(a[7:]) for a in sys.argv if a.startswith('--size=')), 2048)
    for name in [a for a in sys.argv[1:] if not a.startswith('--')] or FINISHES:
        make(name, size)
