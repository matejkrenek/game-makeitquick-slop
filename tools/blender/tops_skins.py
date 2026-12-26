"""Threads, seams and colours of the tops for tops.py. All patterns are our own drawings.
CUTS = what a top is knitted or sewn of: height(at) -> mm of threads, seams and pockets over the cloth, roughness, metal. SKINS = a cut with a paint: paint(at, height) -> linear colours. dyed = light grey, the colour the player chose multiplies it. The jersey, the puffer and everything printed with pictures are in tops_prints.py.
`at` = Flat, one piece of the top laid flat and seen from outside, all in mm: s to the right from its middle, t up from its lower edge, on a sleeve down from the shoulder. The names for the player are in duel/tops.js.
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

from tops_cloth import drawn
from tops_hood import hood

GREY = 0.62                                  # what the colour of the player multiplies
ease = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((np.asarray(x) - a) / (b - a), 0, 1))
within = lambda x, a, b, soft: ease(a - soft, a, x) * ease(b + soft, b, x)
groove = lambda d, wide: np.exp(-(d / wide) ** 2)

_clouds = ndimage.gaussian_filter(np.random.default_rng(3).normal(size=(512, 512)).astype(np.float32), 2.0, mode='wrap'); _clouds /= _clouds.std() * 2.5


def noise(s, t, size, layers=1, seed=0):
    """Smooth random numbers from about -1 to 1, spots of `size` mm"""
    out, k = 0, 1.0
    for i in range(layers):
        out = out + k * ndimage.map_coordinates(_clouds, [t / size * 4 + 91.7 * (seed + 3 * i), s / size * 4 + 47.3 * (seed + 5 * i)], order=1, mode='grid-wrap')
        size, k = size / 2.1, k * 0.5
    return out


class Flat:
    def __init__(self, name, s, t, g):
        self.name, self.s, self.t = name, s, t
        self.trunk, self.band = name in ('front', 'back'), name in ('hem', 'cuff', 'collar')
        self.up = -t if name == 'sleeve' else t
        uv, faces = g.pieces[name]['uv'], g.pieces[name]['faces']
        self.low, self.high = uv.min(0), uv.max(0)
        # mm to the nearest seam or edge
        k, m = 1.0, 12
        size = np.ceil((self.high - self.low) * k).astype(int) + 2 * m
        owner, share = drawn((uv[faces] - self.low) * k + m, size[0], size[1], 2)
        far = ndimage.gaussian_filter(ndimage.distance_transform_edt(owner >= 0).astype(np.float32), 1.2)
        self.edge = ndimage.map_coordinates(far, [(t - self.low[1]) * k + m, (s - self.low[0]) * k + m], order=1, mode='nearest') / k - 1.0
        self.phase = None                        # which pillow of a quilted cut a point is on, the line of stitches is at whole numbers
        if hasattr(g, 'phase') and not self.band:
            grid = np.zeros(owner.shape, np.float32)
            corners = g.phase['sleeve' if name == 'sleeve' else 'trunk'][g.pieces[name]['used']][faces]
            on = owner >= 0
            grid[on] = (corners[owner[on]] * share[on]).sum(-1)
            grid = grid[tuple(ndimage.distance_transform_edt(~on, return_distances=False, return_indices=True))]
            self.phase = ndimage.map_coordinates(grid, [(t - self.low[1]) * k + m, (s - self.low[0]) * k + m], order=1, mode='nearest')
        self.turn = getattr(g, 'edge', 0)        # where the cloth of a hood goes over its edge
        self.gorge = getattr(g, 'gorge', 0)      # and where a lapel is sewn to its collar
        # The lowest point of the neckline in the middle, on the front and back
        if self.trunk:
            middle = np.abs(uv[:, 0]) < 6
            self.neck = uv[middle, 1].max()
            far = np.zeros_like(uv[:, 0]) + 1e9
        self.noise = lambda size, layers=1, seed=0: noise(s, t, size, layers, seed)


# --- Threads
def stitches(at, wide, tall, s=None):
    """Knitting: columns of V. Returns the height from 0 to 1, the column and the row of every stitch"""
    column = (at.s if s is None else s) / wide
    x = column - np.floor(column) - 0.5
    a = np.abs(x)
    row = at.up / tall - a * 1.35
    leg = np.abs(np.sin(np.pi * np.clip(a * 2, 0, 1))) ** 0.6
    part = row - np.floor(row)
    loop = np.abs(np.sin(np.pi * part)) ** 0.45
    twist = 0.06 * np.sin(2 * np.pi * (part * 3 + np.sign(x) * a * 5))
    return leg * (0.35 + 0.65 * loop) + twist * leg, np.floor(column).astype(int), np.floor(row).astype(int)


def purl(at, wide, tall):
    """The back of knitting: rows of little arches"""
    row = at.up / tall
    odd = np.floor(row) % 2
    column = at.s / wide * 2 + odd * 0.5
    arch = 0.5 * np.cos(2 * np.pi * column)
    return np.clip(np.sin(np.pi * ((row + 0.16 * arch) % 1)), 0, 1) ** 0.7 * (0.75 + 0.25 * arch)


def ribbed(at, wide, tall, high=1.6, two=2):
    """Columns up, columns down"""
    v, _, _ = stitches(at, wide, tall)
    part = (at.s / wide / (2 * two)) % 1
    up = within(part, 0.05, 0.45, 0.09)
    return high * up - high / 2 + 0.55 * (v - 0.5) * (0.25 + 0.75 * up), up


def fibres(at, strong=1.0):
    return strong * (0.09 * at.noise(1.3) + 0.06 * at.noise(3.4))


def stitch(d, along, long=3.2, wide=0.55, high=0.45):
    """A line of thread pressed into cloth"""
    k = (along / long) % 1
    return high * groove(d, wide) * ease(0.0, 0.14, k) * ease(0.86, 0.72, k) - 0.35 * groove(d, wide * 2.2)


def seamed(at, h, wide=2.0, deep=1.6):
    """Cloth goes down where two pieces meet"""
    return h * ease(0, wide * 1.6, at.edge) - deep * groove(at.edge, wide)


def box(x, y, w, h, r=6):
    """mm outside of a rectangle with round corners"""
    a, b = np.abs(x) - w + r, np.abs(y) - h + r
    return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r


def around(x, y, w, h):
    """About how far along the edge of a rectangle a point is, mm"""
    return np.where(np.abs(x) - w > np.abs(y) - h, y, x)


class Cut:
    swell = extra = None

    def __init__(self, name, fit, dyed=True):
        self.name, self.fit, self.dyed = name, fit, dyed


class Knit(Cut):
    """Thick yarn, plain, with ribs at the ends"""
    WIDE, TALL = 5.2, 4.1

    def height(self, at):
        if at.band:
            h, _ = ribbed(at, 4.4, 3.7, 1.7)
        else:
            v, _, _ = stitches(at, self.WIDE, self.TALL)
            h = 1.15 * v - 0.6
        return seamed(at, h + fibres(at)), 0.95, 0.0


# --- Cables: ropes of stitches that go one over another
def rope(at, middle, wide, way, over, thick):
    """One strand: where its middle is, how wide, and how high it lies"""
    x = (at.s - way) / wide
    inside = np.abs(x) < 1
    body = np.sqrt(np.clip(1 - x ** 2, 0, 1))
    v, _, _ = stitches(at, wide / 1.5, 4.3, at.s - way)
    return np.where(inside, body * thick + over + 0.55 * (v - 0.5) * body, -9)


def braid(at, middle, wide, long, thick=2.6):
    """Three strands"""
    out = np.full_like(at.s, -9.0)
    for i in range(3):
        a = 2 * np.pi * (at.up / long + i / 3)
        out = np.maximum(out, rope(at, middle, wide * 0.30, middle + np.sin(a) * wide * 0.33, 1.1 * np.cos(2 * a), thick))
    return out


def twist(at, middle, wide, long, side=1, thick=2.4):
    """Two strands around each other"""
    out = np.full_like(at.s, -9.0)
    for i in range(2):
        a = np.pi * (at.up / long * 2 + i)
        out = np.maximum(out, rope(at, middle, wide * 0.33, middle + side * np.sin(a) * wide * 0.27, 1.2 * np.cos(a), thick))
    return out


def lattice(at, middle, wide, long, thick=2.0):
    """Strands that cross into diamonds"""
    out = np.full_like(at.s, -9.0)
    for i in range(4):
        k = (at.up / long + i / 4) % 1
        out = np.maximum(out, rope(at, middle, 4.4, middle + (np.abs(k * 2 - 1) * 2 - 1) * (wide / 2 - 5), 0.7 * np.sign(k - 0.5) * np.sin(2 * np.pi * at.up / long * 4), thick))
    return out


class Cable(Knit):
    """An Irish jumper: a braid in the middle, diamonds and twisted ropes beside it on a purled ground"""
    def height(self, at):
        if at.band:
            return super().height(at)
        h = 0.9 * purl(at, 5.0, 4.0) - 1.3
        def put(strands, middle, wide):
            nonlocal h
            line = groove(np.abs(at.s - middle) - wide / 2 - 5, 2.0)
            h = np.maximum(h + 0.9 * line, strands - 0.6)
        put(braid(at, 0, 58, 74), 0, 58)
        if at.trunk:
            for side in (-1, 1):
                put(twist(at, side * 58, 28, 46, side), side * 58, 28)
                put(lattice(at, side * 116, 62, 84), side * 116, 62)
                put(twist(at, side * 174, 28, 46, -side), side * 174, 28)
                put(braid(at, side * 228, 50, 74), side * 228, 50)
        else:
            for side in (-1, 1):
                put(twist(at, side * 56, 28, 46, side), side * 56, 28)
                put(lattice(at, side * 112, 56, 84), side * 112, 56)
        return seamed(at, h + fibres(at), 3.0), 0.95, 0.0


class Patched(Cut):
    """An army jumper: fine ribs, and cloth sewn over the shoulders and elbows"""
    def patch(self, at):
        """mm outside of a patch and how far along its edge"""
        if at.trunk:
            line = at.neck + (-6 if at.name == 'front' else -62) - 0.10 * np.abs(at.s)
            return line - at.t, at.s
        if at.name == 'sleeve':
            top = at.t - 78 + 0.0009 * at.s ** 2
            x, y = at.s + 30, at.t - 312
            elbow = box(x, y, 50, 84, 42)
            return np.minimum(top, elbow), np.where(top < elbow, at.s, around(x, y, 50, 84))
        return np.full_like(at.s, 99.0), at.s

    def height(self, at):
        if at.band:
            h, _ = ribbed(at, 3.6, 3.2, 1.8)
            return seamed(at, h + fibres(at, 0.8)), 0.94, 0.0
        v, _, _ = stitches(at, 3.3, 2.9)
        k = (at.s / 9.9) % 1
        up = within(k, 0.16, 0.66, 0.14)
        h = 1.25 * up - 0.7 + 0.35 * (v - 0.5) * up + fibres(at, 0.7)
        d, along = self.patch(at)
        on = ease(0.7, -0.7, d)
        twill = 0.16 * np.sin(2 * np.pi * (at.s + at.up * 0.8) / 2.3) + 0.10 * at.noise(9, 3)
        sewn = sum(stitch(d + k, along) for k in (4.5, 9.0)) + 0.35 * groove(d + 1.4, 1.2)
        h = h * (1 - on) + (1.35 + twill + sewn) * on - 0.9 * groove(d - 1.4, 1.2)
        return seamed(at, h), 0.94 - 0.10 * on, 0.0


class Fleece(Cut):
    """A hoodie: smooth sweatshirt cloth, a pocket in front, laces from the hood"""
    swell = staticmethod(hood)

    def pocket(self, at):
        """mm outside of the pocket, whose upper corners are cut off for the hands"""
        x, y = np.abs(at.s), at.t - 8
        d = np.maximum(x - 150, y - 188)
        return np.maximum(d, ((x - 92) * 0.93 + (y - 78) * 0.37 - 0.0)) if at.name == 'front' else np.full_like(at.s, 99.0)

    def height(self, at):
        if at.band:
            h, _ = ribbed(at, 2.6, 2.4, 1.3)
            return seamed(at, h + fibres(at, 0.6)), 0.93, 0.0
        v, _, _ = stitches(at, 1.9, 1.7)
        h = 0.16 * (v - 0.5) + 0.10 * at.noise(2.0) + 0.16 * at.noise(14, 3)
        d = self.pocket(at)
        on = ease(0.8, -0.8, d)
        h = h + 1.9 * on - 1.1 * groove(d - 1.6, 1.4)
        slit = groove(((np.abs(at.s) - 92) * 0.93 + (at.t - 86) * 0.37), 3.0) * within(np.abs(at.s), 60, 150, 4) * (at.t < 196) if at.name == 'front' else 0
        h = h + sum(stitch(d + k, at.t + np.abs(at.s) * 0.6, 3.4) for k in (3.0, 9.5)) * (d < 2) - 1.6 * slit * ease(3, 0, d)
        if at.name in ('front', 'back', 'sleeve'):
            h = h + sum(stitch(at.edge - k, at.s + at.t, 3.4) for k in (4.5, 10.5))
        if at.name == 'front':
            cord, tip = self.laces(at)
            h = np.maximum(h, cord)
        if at.name == 'hood':
            d = np.abs(at.s) - 52                        # sewn of three pieces
            h = h - 1.5 * groove(d, 1.5) + stitch(np.abs(d) - 5, at.t, 3.4)
            return h + stitch(np.abs(at.t - at.turn) - 17, at.s, 3.4) - 0.5 * groove(np.abs(at.t - at.turn) - 18.5, 1.0), 0.93, 0.0
        return seamed(at, h), 0.93, 0.0 if at.name != 'front' else 0.85 * tip

    def laces(self, at):
        """Two cords that hang from the neck: their height, and where their metal ends are"""
        out, tip = np.full_like(at.s, -9.0), np.zeros_like(at.s)
        for side, low in ((-1, 196.0), (1, 178.0)):
            y = at.neck + 8 - at.t
            x = at.s - side * (46 - 9 * np.sin(np.clip(y, 0, 260) / 118) + 3 * np.sin(np.clip(y, 0, 260) / 31 + side))
            r = np.where(y > low - 22, 2.7, 3.2)
            body = np.sqrt(np.clip(1 - (x / r) ** 2, 0, 1)) * (y > -30) * (y < low)
            braid_ = 0.35 * np.abs(np.sin(np.pi * (y / 3.4 + x / 5))) * np.abs(np.sin(np.pi * (y / 3.4 - x / 5)))
            out = np.maximum(out, np.where(body > 0, body * 3.6 + np.where(y > low - 22, 0, braid_) - 0.4, -9))
            tip = np.maximum(tip, (body > 0) * (y > low - 22))
        return out, tip


class Combat(Cut):
    """A combat shirt: thin stretch cloth on the trunk, stronger one on the sleeves, pads on the elbows, a zip at the neck and a field for patches on the shoulder"""
    PAD, FIELD = (-34, 306, 46, 72), (8, 122, 48, 58)

    def height(self, at):
        rough = 0.86
        metal = 0.0
        if at.band:
            h, _ = ribbed(at, 1.7, 1.7, 0.7, 1)
            return seamed(at, h, 1.6, 1.1), 0.88, 0.0
        if at.trunk:
            v, _, _ = stitches(at, 1.7, 1.5)
            h = 0.13 * (v - 0.5) + 0.06 * at.noise(2.0)
            # Panels at the sides and over the shoulders, sewn flat
            for d in (np.abs(at.s) - 168 + 0.00045 * (at.t - 260) ** 2, at.t - (at.neck - 46 + 0.16 * np.abs(at.s))):
                h = h + 0.35 * within(d, -3, 3, 0.8) + 0.30 * within(np.abs(d), 0.4, 2.4, 0.4) * np.abs(np.sin(np.pi * (at.s + at.t) / 2.1)) - 0.5 * groove(np.abs(d) - 3.8, 0.6)
            if at.name == 'front':
                x, y = at.s, at.neck - at.t
                on = within(np.abs(x), -1, 13, 0.7) * ease(158, 157, y)
                teeth = within(np.abs(x), -1, 2.6, 0.5) * (0.35 + 0.65 * (np.sin(2 * np.pi * (y / 2.6 + (x > 0) * 0.5)) > 0)) * (y < 146)
                h = h * (1 - on) + on * (0.7 + 0.10 * np.sin(2 * np.pi * y / 1.4)) + sum(stitch(np.abs(x) - k, y, 2.8) for k in (6.0, 11.0)) * on + 1.0 * teeth - 0.8 * groove(np.abs(x) - 3.6, 0.6) * (y < 146)
                pull = np.maximum(box(x, y - 14, 3.4, 9, 2), -box(x, y - 18, 1.6, 2.6, 1.4))
                h = h + 1.8 * ease(0.5, -0.5, pull)
                metal = 0.9 * np.maximum(ease(0.5, -0.5, pull), teeth)
                rough = rough - 0.45 * metal
            return seamed(at, h, 1.6, 1.1), rough, metal
        # Sleeves: ripstop, a net of thicker threads
        net = np.maximum(groove((at.s + 100) % 6.4 - 3.2, 0.45), groove((at.t + 100) % 6.4 - 3.2, 0.45))
        h = 0.10 * np.sin(2 * np.pi * at.s / 1.6) * np.sin(2 * np.pi * at.t / 1.6) + 0.20 * net + 0.06 * at.noise(7, 2)
        x, y, w, l = self.PAD
        x, y = at.s - x, at.t - y
        d = box(x, y, w, l, 22)
        on = ease(0.7, -0.7, d)
        quilt = np.abs(((y + np.abs(x) * 0.5) / 24) % 1 - 0.5) * 24
        h = h + on * (1.5 - 1.1 * groove(quilt, 1.6)) + stitch(d + 4, around(x, y, w, l)) * on - 0.8 * groove(d - 1.3, 1.0)
        x, y, w, l = self.FIELD
        x, y = at.s - x, at.t - y
        d = box(x, y, w, l, 5)
        on = ease(0.6, -0.6, d)
        loop = box(x, y + 8, w - 9, l - 19, 3)
        fuzz = ease(0.5, -0.5, loop)
        zip_ = np.abs(y - l + 7)
        h = h * (1 - on) + on * (1.7 + 0.08 * at.noise(3)) + stitch(d + 3, around(x, y, w, l)) * on + fuzz * (0.55 + 0.55 * noise(at.s, at.t, 1.5, 2, 7)) - 0.7 * groove(loop - 1.0, 0.8) * on - 0.9 * groove(d - 1.3, 1.0) - 1.0 * groove(zip_, 1.3) * (np.abs(x) < w - 6) + 0.6 * (np.sin(2 * np.pi * x / 2.4) > 0) * groove(zip_, 0.9) * (np.abs(x) < w - 6)
        return seamed(at, h, 1.8, 1.2), rough + 0.10 * fuzz, metal


# --- Camouflage for those that are dyed: where the second, third and fourth colour are. Knitted ones change colours by whole stitches
def spots(at, cut):
    if at.band:
        return [np.zeros_like(at.s)] * 3
    s, t = at.s, at.t
    if isinstance(cut, Knit):
        _, c, r = stitches(at, Knit.WIDE, Knit.TALL)
        s, t = (c + 0.5) * Knit.WIDE, np.abs(r + 0.5) * Knit.TALL
    shift = {'front': 0, 'back': 5, 'sleeve': 11, 'hood': 17}.get(at.name, 23 + len(at.name))
    a, b = s * 0.75 + 15 * noise(s, t, 60, 2, shift + 1), t * 1.2 + 15 * noise(s, t, 60, 2, shift + 2)
    one = lambda size, more, seed: ease(more, more + 0.05, noise(a, b, size, 3, seed + shift))
    return [one(105, 0.02, 20), one(96, 0.30, 30), one(80, 0.52, 40)]


# --- Colours
def over(paint, colour, mask):
    mask = np.asarray(mask, np.float32)[..., None]
    return paint * (1 - mask) + np.asarray(colour, np.float32) * mask


flat = lambda at, colour: np.broadcast_to(np.asarray(colour, np.float32), at.s.shape + (3,))


class Skin:
    quality = 82                             # of the picture, webp

    def __init__(self, name, cut, paint, fluff=0.22):
        self.name, self.cut, self._paint, self.fluff = name, cut, paint, fluff

    def paint(self, at, h):
        """Darker between threads, lighter where fibres stand up, uneven as cloth is"""
        paint = self._paint(at, h)
        low = ndimage.gaussian_filter(h, 7)
        k = 0.58 + 0.42 * ease(-0.65, 0.35, h - low) + 0.06 * at.noise(60, 3) + 0.09 * at.noise(1.5)
        paint = paint * k[..., None]
        fuzz = ease(0.3, 0.9, at.noise(2.2, 2, 9)) * self.fluff
        return paint + (paint.mean(-1, keepdims=True) * 0.6 + 0.010) * fuzz[..., None]


knit, cable, patched, fleece, combat = Knit('knit', 'jumper'), Cable('cable', 'jumper'), Patched('commando', 'jumper'), Fleece('hoodie', 'jumper'), Combat('combat', 'slim')

plain = lambda at, h: flat(at, (GREY,) * 3)


def dyed_patches(at, h):
    d, _ = patched.patch(at) if not at.band else (np.full_like(at.s, 99.0), 0)
    return over(flat(at, (GREY,) * 3), (GREY * 0.66,) * 3, ease(0.7, -0.7, d))


def dyed_hoodie(at, h):
    paint = flat(at, (GREY,) * 3)
    if at.name == 'front':
        cord, tip = fleece.laces(at)
        paint = over(paint, (0.80,) * 3, cord > -1)
        paint = over(paint, (0.75,) * 3, tip)
    return paint


def dyed_combat(at, h):
    paint = flat(at, (GREY,) * 3)
    if at.name == 'front':
        x, y = at.s, at.neck - at.t
        paint = over(paint, (GREY * 0.6,) * 3, within(np.abs(x), -1, 13, 0.7) * ease(158, 157, y))
        paint = over(paint, (0.80,) * 3, within(np.abs(x), -1, 2.6, 0.5) * (y < 146))
    if at.name == 'sleeve':
        for (x, y, w, l), r, k in ((combat.PAD, 22, 0.62), (combat.FIELD, 5, 0.8)):
            paint = over(paint, (GREY * k,) * 3, ease(0.6, -0.6, box(at.s - x, at.t - y, w, l, r)))
        x, y, w, l = combat.FIELD
        paint = over(paint, (GREY * 0.55,) * 3, ease(0.5, -0.5, box(at.s - x, at.t - y + 8, w - 9, l - 19, 3)))
    return paint


# --- Pictures knitted from coloured yarn, one stitch is one point
def yarn(at):
    """Column and row of every stitch. Rows go down from the neckline in front, on sleeves from the shoulder"""
    _, c, r = stitches(at, Knit.WIDE, Knit.TALL)
    if at.trunk:
        return c, int(round((at.neck - (0 if at.name == 'front' else 56)) / Knit.TALL)) - r
    return c, -r - 8


def star(n):
    """A Norwegian star of eight leaves, 2n + 1 stitches"""
    i = np.abs(np.arange(-n, n + 1))
    x, y = np.meshgrid(i, i)
    a, b = np.maximum(x, y), np.minimum(x, y)
    return (b < a) & (a - b * 1.0 <= n * 0.62) & (b >= 1) & (a + b <= n * 1.45) | (a + b == 0)


def bitmap(*rows):
    return np.array([[q == '#' for q in r.ljust(max(map(len, rows)))] for r in rows])


REINDEER = bitmap(
    '#   #  # #         ', '##  # ## #         ', ' #  # #  #         ', ' #### ####         ', '    ###            ', '     ##            ', '   #####           ', ' #######           ', ' ########          ', '     ####        ##', '     ##############', '     #############',
    '      ############ ', '      ############ ', '      #####  ##### ', '      ##  #   # ## ', '     ##   #   #  # ', '     #    #   #  ##', '    ##    ##  ## # ', '    #      #   # # ', '    #      #   # # ', '   ##     ##  ## ##')
TREE = bitmap('      #      ', '     ###     ', '    #####    ', '   ## # ##   ', '     ###     ', '    #####    ', '   #######   ', '  ## ### ##  ', '    #####    ', '   #######   ', '  #########  ', ' ### ### ### ', '      #      ', '      #      ', '     ###     ')
FLAKE = bitmap('   #   ', ' # # # ', '  ###  ', '#######', '  ###  ', ' # # # ', '   #   ')
HEART = bitmap(' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   ')


def put(c, r, motif, top, every, shift=0, mirror=False):
    """A row of the same motif, with a middle of one of them in the middle"""
    h, w = motif.shape
    x, y = np.asarray((c + shift + every // 2) % every - (every - w) // 2), r - top
    if mirror:
        x = np.where((c + shift + every // 2) // every % 2 == 0, x, w - 1 - x)
    ok = (x >= 0) & (x < w) & (y >= 0) & (y < h)
    return ok & motif[np.clip(y, 0, h - 1), np.clip(x, 0, w - 1)]


def ends(at, one, two=None):
    """Colours of the ribs"""
    if two is None or at.name == 'collar':
        return flat(at, one)
    k = (at.t - at.low[1]) / (at.high[1] - at.low[1])
    return over(flat(at, one), two, within(k, 0.36, 0.64, 0.01))


WOOL, RED, NAVY, PINE, COAL, GOLD = (0.52, 0.475, 0.39), (0.24, 0.016, 0.018), (0.013, 0.022, 0.058), (0.012, 0.070, 0.036), (0.022, 0.022, 0.025), (0.50, 0.27, 0.05)


def nordic(at, h):
    if at.band:
        return ends(at, NAVY, RED)
    c, r = yarn(at)
    paint = over(flat(at, NAVY), WOOL, (r > 46) & (c % 6 == 0) & (r % 6 == 0) | (r > 46) & ((c + 3) % 6 == 0) & (r % 6 == 3))     # the lice of a Setesdal jumper
    paint = over(paint, RED, (r >= 0) & (r <= 40))
    for a in (0, 38):
        paint = over(paint, WOOL, (r >= a) & (r < a + 3))
        paint = over(paint, NAVY, (r == a + 1) & (c % 2 == 0))
    paint = over(paint, WOOL, put(c, r, star(11), 8, 28) | put(c, r, FLAKE[1:-1, 1:-1], 17, 28, 14))
    for a in (4, 34):
        paint = over(paint, WOOL, (r - a >= 0) & (r - a < 3) & ((c + (r - a)) % 4 == 0) | (r - a >= 0) & (r - a < 3) & ((c - (r - a)) % 4 == 0))
    return paint


def reindeer(at, h):
    if at.band:
        return ends(at, PINE, WOOL)
    c, r = yarn(at)
    paint = over(flat(at, RED), WOOL, put(c, r, FLAKE, -14, 18) | put(c, r, bitmap('#'), -4, 18, 9))
    paint = over(paint, PINE, (r >= 14) & (r < 19) | (r >= 73) & (r < 78))
    paint = over(paint, WOOL, (r == 13) | (r == 19) | (r == 72) | (r == 78) | (r >= 15) & (r < 18) & ((c + np.abs(r - 16)) % 4 == 0) | (r >= 74) & (r < 77) & ((c + np.abs(r - 75)) % 4 == 0))
    paint = over(paint, WOOL, put(c, r, REINDEER, 25, 26, 0, True))
    nose = np.zeros((22, 19), bool); nose[7:9, 1] = True
    paint = over(paint, GOLD, put(c, r, nose, 25, 26, 0, True))
    paint = over(paint, WOOL, put(c, r, bitmap('#'), 50, 6) | put(c, r, bitmap('#'), 52, 6, 3))
    paint = over(paint, PINE, put(c, r, TREE, 55, 18))
    paint = over(paint, WOOL, put(c, r, FLAKE, 59, 18, 9) | put(c, r, HEART, 84, 14) | put(c, r, FLAKE, 95, 18) | put(c, r, bitmap('#'), 98, 18, 9))
    return paint


def skull(at, h):
    if at.band:
        return ends(at, COAL)
    c, r = yarn(at)
    bone = (0.48, 0.45, 0.38)
    x, y = (c + 0.5) * 5.2, (r + 0.5) * 4.1
    if at.trunk:
        y = y - 150
        x = np.abs(x)
        round_ = lambda a, b, w, l, p=2.0: (np.abs(x - a) / w) ** p + (np.abs(y - b) / l) ** p < 1
        head = round_(0, -18, 104, 92, 2.3) | round_(0, 62, 66, 60, 3.4)
        eyes = round_(43, 2, 30, 31, 2.4) & (y - 0.30 * x > -42)
        nose = (y > 30) & (y < 62) & (x < (y - 22) * 0.45) & ~((x < 3) & (y > 48))
        teeth = (y > 78) & (y < 116) & (((x + 7.8) % 15.6 < 4.0) | (np.abs(y - 97) < 2.2)) & (x < 60)
        cheek = round_(82, 66, 24, 26)
        on = head & ~eyes & ~nose & ~teeth & ~cheek
        bones = np.zeros_like(on)
        for way in (-1, 1):
            q = (c + 0.5) * 5.2
            a, b = q * 0.87 + way * (y - 78) * 0.5, -way * q * 0.5 + (y - 78) * 0.87
            bones |= (np.abs(b) < 11) & (np.abs(a) < 150) | ((np.abs(a) - 152) ** 2 + (np.abs(b) - 11) ** 2 < 17 ** 2)
        near = ((x / 118) ** 2.3 + (np.abs(y + 14) / 108) ** 2.3 < 1) | ((x / 82) ** 3.4 + (np.abs(y - 62) / 76) ** 3.4 < 1)
        paint = over(flat(at, COAL), bone, bones & ~near | on)
        return over(paint, (0.20, 0.012, 0.012), eyes & round_(43, 6, 9, 9))
    ribs = (y > 60) & (y < 500) & (y % 74 < 24) & (np.abs(x) < 118 - 22 * np.abs(y % 74 - 12) / 12) & (np.abs(x) > 8)
    return over(flat(at, COAL), bone, ribs)


def argyle(at, h):
    if at.band:
        return ends(at, NAVY)
    c, r = yarn(at)
    w, l = 22, 40
    a, b = np.abs((c + w // 2) % w - w // 2) / (w / 2), np.abs((r + l // 2) % l - l // 2) / (l / 2)
    on = a + b < 1
    column = np.floor((c + w // 2) / w).astype(int) % 2
    paint = over(flat(at, (0.075, 0.080, 0.090)), NAVY, on & (column == 0))
    paint = over(paint, (0.20, 0.018, 0.026), on & (column == 1))
    u = np.abs((c / w + r / l) % 1 - 0.0); v = np.abs((c / w - r / l) % 1 - 0.0)
    line = lambda k: np.minimum(k, 1 - k) < 0.030
    return over(paint, WOOL, line(u) | line(v))


# --- Printed and dyed cloth
def level(at):
    """mm down from the neckline in front, about the same on sleeves"""
    if at.name == 'hood':
        return at.t * 0 - 60
    return at.t if at.name == 'sleeve' else (at.neck - (0 if at.name == 'front' else 56)) - at.t if at.trunk else at.t * 0 + 520


def with_laces(at, paint, colour):
    if at.name != 'front':
        return paint
    cord, tip = fleece.laces(at)
    return over(over(paint, colour, cord > -1), (0.45,) * 3, tip)


def flames(at, h):
    """Fire that climbs from the hem and the cuffs"""
    paint = flat(at, COAL)
    if at.trunk or at.name == 'sleeve':
        y = at.t if at.trunk else at.high[1] - at.t
        s = at.s + 14 * at.noise(120, 2, 2) + 5 * at.noise(40, 1, 5)
        def tongue(wide, tall, shift, more):
            k = (s + shift) / wide
            n = np.floor(k)
            f = k - n
            high = tall * (0.62 + 0.38 * np.sin(n * 2.4 + shift))
            lean = f + 0.20 * np.sin(y / tall * 5 + n) * (y / tall)
            a = np.clip(np.abs(lean - 0.5) * 2, 0, 1)
            return high * (1 - a ** 0.62) + more - y
        fire = lambda grow: np.maximum(tongue(74, 330, 0, 30 + grow), tongue(52, 210, 31, 62 + grow))
        edge = lambda d: ease(-1.2, 1.2, d)
        paint = over(paint, (0.27, 0.016, 0.008), edge(fire(0)))
        paint = over(paint, (0.40, 0.078, 0.008), edge(fire(-34)))
        paint = over(paint, (0.46, 0.225, 0.026), edge(fire(-74)))
    elif at.name in ('hem', 'cuff'):
        paint = flat(at, (0.25, 0.015, 0.007))
    return with_laces(at, paint, (0.36, 0.022, 0.010))


def tiger(at, h):
    paint = flat(at, (0.32, 0.108, 0.016))
    if at.band:
        return flat(at, COAL)
    s, t = at.s, at.t
    a = np.abs(s) if at.name != 'sleeve' else s
    y = t + 0.22 * a + 15 * at.noise(90, 2, 4)
    if at.name == 'front':
        paint = over(paint, (0.47, 0.39, 0.28), ease(96, 70, np.abs(s) + 14 * at.noise(60, 2, 8)) * ease(-10, 30, at.neck - t))
    k = (y / 47) % 1
    n = np.floor(y / 47)
    wide = 0.27 * (0.75 + 0.55 * at.noise(130, 1, 6)) * np.clip(1.25 - 0.9 * np.abs(np.sin(s / 105 + n * 1.9)) ** 3, 0, 1)
    if at.name == 'front':
        wide = wide * ease(34, 120, np.abs(s))
    return with_laces(at, over(paint, COAL, ease(0.02, -0.02, np.abs(k - 0.5) - wide)), COAL)


def tie_dye(at, h):
    """A spiral of colours around the chest"""
    colours = np.array([(0.30, 0.020, 0.090), (0.42, 0.100, 0.018), (0.50, 0.330, 0.035), (0.030, 0.220, 0.110), (0.018, 0.115, 0.330), (0.095, 0.026, 0.240)], np.float32)
    x, y = (at.s + 60, level(at) - 190) if at.trunk else (at.s, at.t - 700) if at.name == 'sleeve' else (at.s, at.t + 500)
    r, a = np.hypot(x, y), np.arctan2(y, x)
    k = (a / (2 * np.pi) * 6 * 2 + r / 46 + 0.55 * at.noise(38, 3, 1)) % 6
    i = np.floor(k).astype(int) % 6
    f = ease(0.25, 0.75, k - np.floor(k))[..., None]
    colours = colours * 0.72
    paint = colours[i] * (1 - f) + colours[(i + 1) % 6] * f
    white = ease(0.55, 1.3, at.noise(17, 3, 12) + 0.35 * np.cos(2 * np.pi * k)) * 0.5
    return with_laces(at, over(paint, (0.60, 0.58, 0.54), white), (0.62, 0.60, 0.56))


def ranger(at, h):
    """Camouflage on the sleeves and shoulders, plain green on the trunk"""
    green = (0.052, 0.055, 0.028)
    if at.band:
        return flat(at, green)
    paint = flat(at, (0.098, 0.080, 0.044))
    for mask, colour in zip(spots(at, combat), ((0.044, 0.058, 0.022), (0.044, 0.026, 0.013), (0.012, 0.012, 0.010))):
        paint = over(paint, colour, mask)
    if at.trunk:
        paint = np.where((at.t > at.neck - 46 + 0.16 * np.abs(at.s))[..., None], paint, np.asarray(green, np.float32))
        if at.name == 'front':
            x, y = at.s, at.neck - at.t
            paint = over(paint, (0.020, 0.020, 0.016), within(np.abs(x), -1, 13, 0.7) * ease(158, 157, y))
    if at.name == 'sleeve':
        x, y, w, l = combat.PAD
        paint = over(paint, green, ease(0.6, -0.6, box(at.s - x, at.t - y, w, l, 22)))
        x, y, w, l = combat.FIELD
        paint = over(paint, (0.040, 0.042, 0.024), ease(0.5, -0.5, box(at.s - x, at.t - y + 8, w - 9, l - 19, 3)))
    return paint


def highland(at, h):
    """Navy wool with tartan sewn on"""
    paint = flat(at, (0.020, 0.027, 0.045))
    if at.band:
        return paint
    d, _ = patched.patch(at)
    red, green, navy, yellow = np.array([(0.250, 0.014, 0.016), (0.010, 0.060, 0.028), (0.010, 0.014, 0.045), (0.480, 0.330, 0.050)], np.float32)
    def sett(x):
        k = np.abs((x / 74) % 1 - 0.5) * 2
        c = np.where((k < 0.30)[..., None], green, red)
        c = np.where(((k > 0.30) & (k < 0.44))[..., None], navy, c)
        return np.where((np.abs(k - 0.72) < 0.03)[..., None] | (k < 0.035)[..., None], yellow, c)
    a, b = sett(at.s), sett(at.t)
    weave = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * (at.s + at.up * 0.8) / 2.3))[..., None] * 0.5
    return paint * (1 - ease(0.7, -0.7, d))[..., None] + (a * weave + b * (1 - weave)) * ease(0.7, -0.7, d)[..., None]


CUTS = {c.name: c for c in (knit, cable, patched, fleece, combat)}
SKINS = {s.name: s for s in (
    Skin('knit', knit, plain), Skin('cable', cable, plain), Skin('commando', patched, dyed_patches, 0.14), Skin('hoodie', fleece, dyed_hoodie, 0.10), Skin('combat', combat, dyed_combat, 0.05),
    Skin('nordic', knit, nordic), Skin('reindeer', knit, reindeer), Skin('skull', knit, skull), Skin('argyle', knit, argyle),
    Skin('flames', fleece, flames, 0.10), Skin('tiger', fleece, tiger, 0.10), Skin('dye', fleece, tie_dye, 0.10), Skin('ranger', combat, ranger, 0.05), Skin('highland', patched, highland, 0.14),
)}
