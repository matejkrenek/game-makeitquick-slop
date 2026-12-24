"""Ski masks for masks.py: cuts = what they are sewn or knitted of, skins = a cut with a paint. All patterns are our own drawings.
A cut has shape(box) -> the field without and with holes, height(at) -> mm of threads, seams and hems over it, and rough(at) -> roughness. All skins of a cut share its normals.
A skin has paint(at, height) -> colour of every point, linear. `at` = Points below. The names for the player and `dyed` are once more in duel/masks.js.
Skins with dyed=True are light grey, the colour the player chose multiplies them. The others stay as they are.
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import cKDTree

GREY = 0.62                                  # what the colour of the player multiplies
ease = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((np.asarray(x) - a) / (b - a), 0, 1))
within = lambda x, a, b, soft: ease(a - soft, a, x) * ease(b + soft, b, x)
groove = lambda d, wide: np.exp(-(d / wide) ** 2)
WIDE = 85                                    # mm around the head for one radian, where pictures are drawn

_clouds = np.random.default_rng(3).normal(size=(64, 64, 64)).astype(np.float32)
_clouds = ndimage.gaussian_filter(_clouds, 1.0, mode='wrap'); _clouds /= _clouds.std() * 2.5


def noise(p, size, layers=1):
    """Smooth random numbers from about -1 to 1, spots of `size` mm"""
    out, k = 0, 1.0
    for i in range(layers):
        out = out + k * ndimage.map_coordinates(_clouds, (np.asarray(p).reshape(-1, 3) / size * 1.6 + 17.3 * i).T, order=1, mode='grid-wrap').reshape(np.shape(p)[:-1])
        size, k = size / 2.1, k * 0.5
    return out


def hole_of(x, rise):
    """mm outside of the hole for the eyes, the same as opening_of in fighter.py"""
    return (np.sqrt((np.abs(x) / 54) ** 2.6 + (np.abs(rise - 1.5 + 0.0016 * x ** 2) / 16.5) ** 2.6 + 1e-9) ** (2 / 2.6) - 1) * 16.5


def round_the_side(x, front):
    """x that goes on growing where the face turns back, so that the hole and its band end round"""
    return x + np.sign(x) * np.maximum(-22 - front, 0)


def holes_of(x, rise):
    """The same with one hole for each eye"""
    a = np.abs(x) - 31
    return (np.sqrt((np.abs(a) / 21) ** 2.3 + (np.abs(rise + 0.05 * a) / 13.5) ** 2.3 + 1e-9) ** (2 / 2.3) - 1) * 14


class Points:
    """turn = angle around the head from the nose to the right, way = mm along the cloth down from the eyes, across = mm around as pictures count them, rise = mm over the eyes"""
    def __init__(self, p, n, turn, way, wide, eyes, neck):
        self.p, self.n, self.turn, self.way, self.wide = p, n, turn, way, wide
        self.x, self.rise, self.z = p[:, 0], p[:, 1] - eyes[1], p[:, 2]
        self.front, self.across = -(p[:, 2] - eyes[2]), turn * WIDE
        self.wide_x = round_the_side(self.x, self.front)


# --- Shapes
def both(*fields, k=3.0):
    """Only what is in all of them, with an edge rounded by k mm."""
    out = fields[0]
    for f in fields[1:]:
        h = np.clip(0.5 + 0.5 * (out - f) / k, 0, 1)
        out = f * (1 - h) + out * h + k * h * (1 - h)
    return out


def draped(box, hole, thick, folds, hem):
    """Cloth over the head: spans the hollows of the face, lies in folds on the neck and ends in the collar of the shirt. hem = (its width, how much thicker)"""
    box.wide_x = round_the_side(box.x, box.front)
    skin, snug = box.skin(5), box.skin(10)
    under = ease(16, -2, box.collar)                              # in the shirt it lies close to the skin
    skin = skin + (snug - skin) * 0.75 * (1 - under) * np.maximum(ease(-15, -50, box.rise), ease(-25, -65, box.front))
    p = np.stack([box.x, box.y, box.z], -1)
    bent = box.rise + 9 * noise(p, 55) + 0.10 * box.z
    # Rings of cloth pushed together under the chin, sharp in the valleys, and pulled lines from the nose over the cheeks
    ring = 1 - np.abs(np.sin(bent * np.pi / 23)) ** 0.8
    neck = ease(-92, -128, box.rise)
    pulled = np.sin((box.rise + 0.42 * np.abs(box.x) + 5 * noise(p, 40)) * 2 * np.pi / 19) * within(box.rise, -78, -30, 16) * ease(38, 55, np.abs(box.x)) * ease(-75, -40, box.front)
    out = skin - thick * (1 - under) + 1.6 * under + (1 - under) * folds * (4.2 * neck * (ring - 0.35) - 0.55 * pulled - 0.9 * noise(p, 34, 2) * ease(20, -60, box.rise))
    whole = both(out, -17 - box.collar)
    wide, more = hem
    d = hole(box.wide_x, box.rise)
    whole = whole - more * np.sqrt(np.clip(1 - ((d - wide / 2) / (wide / 2 + 0.6)) ** 2, 0, 1))
    cut = both(whole, -d, k=3.0)
    # Inside it is empty, so that one looks at the face through the hole
    return whole, np.maximum(cut, -np.maximum(skin + (thick + 1.6) * under - 0.8, hole_of(box.wide_x, box.rise) - 26))


# --- Threads
def stitches(at, count, tall):
    """Knitting: columns of V. Returns the height from 0 to 1, the column and the row of every stitch, whole numbers"""
    count = count * 0.5 ** np.clip(np.floor(np.log2(np.maximum(1, 62 / np.maximum(at.wide, 1)))), 0, 4)     # fewer to the crown
    column = at.turn / (2 * np.pi) * count
    a = np.abs(column - np.floor(column) - 0.5)
    row = at.way / tall + a * 1.5
    leg = np.sin(np.pi * np.clip(a * 2, 0, 1)) ** 0.55
    return leg * (0.45 + 0.55 * np.abs(np.cos(np.pi * (row - 0.5))) ** 0.6), np.floor(column).astype(int), np.floor(row).astype(int), a


def ring_around(hole):
    """How far along the edge of a hole a point is, mm"""
    def far(x, rise, middle=0, wide=54, high=16.5):
        t = np.linspace(-np.pi, np.pi, 721)
        length = np.concatenate([[0], np.cumsum(np.hypot(np.diff(np.cos(t) * wide), np.diff(np.sin(t) * high)))])
        return np.interp(np.arctan2(rise / high, (x - middle) / wide), t, length)
    if hole is hole_of:
        return lambda at: far(at.x, at.rise - 1.5 + 0.0016 * at.x ** 2)
    return lambda at: far(np.abs(at.x), at.rise, 31, 21, 13.5)


def fibres(at):
    return 0.10 * noise(at.p, 0.9) + 0.06 * noise(at.p, 2.6)


class Knit:
    """Thick yarn: a ribbed band around the hole and a ribbed neck."""
    COUNT, TALL = 192, 2.35

    def __init__(self, name, hole=hole_of, extra=None, sewn=None):
        self.name, self.hole, self.extra, self.sewn, self.ring = name, hole, extra, sewn, ring_around(hole)

    def rough(self, at):
        return 0.95

    def shape(self, box):
        whole, cut = draped(box, self.hole, 5.0, 1.0, (10, 2.6))
        return whole, self.extra(box, cut) if self.extra else cut

    def band(self, at):
        return within(self.hole(at.wide_x, at.rise), -6, 9.6, 0.9)

    def neck(self, at):
        return ease(-112, -118, at.rise)

    def height(self, at):
        v, column, _, _ = stitches(at, self.COUNT, self.TALL)
        band, neck = self.band(at), self.neck(at)
        # Two columns up, two down
        fourth = (at.turn / (2 * np.pi) * self.COUNT / 4) % 1
        up = within(fourth, 0.06, 0.50, 0.07)
        plain = 0.95 * v - 0.5
        ribbed = 1.5 * up - 0.75 + 0.55 * (v - 0.5) * (0.35 + 0.65 * up)
        along = self.ring(at)
        d = self.hole(at.wide_x, at.rise)
        hem = 0.95 * np.abs(np.sin(np.pi * along / 3.1)) ** 0.6 * (0.75 + 0.25 * np.abs(np.sin(np.pi * (d / 2.6 + 0.35 * np.sin(2 * np.pi * along / 3.1))))) - 0.5
        h = plain * (1 - neck) + ribbed * neck
        h = h * (1 - band) + hem * band + fibres(at) - 1.0 * groove(d - 10.6, 0.9)
        return h + 1.3 * self.sewn.of(at) if self.sewn else h


class Line:
    """A seam through points (across, rise): how far from it and how far along it a point is, mm"""
    def __init__(self, *points, closed=False, mirror=False):
        points = np.array(points + points[:1] if closed else points, float)
        self.mirror = mirror
        t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))])
        s = np.arange(0, t[-1], 0.25)
        line = np.stack([ndimage.gaussian_filter1d(np.interp(s, t, points[:, i]), 22, mode='wrap' if closed else 'nearest') for i in (0, 1)], 1)
        self.tree, side = cKDTree(line), np.gradient(line, axis=0)
        self.line, self.side = line, np.stack([side[:, 1], -side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)

    def of(self, at):
        q = np.stack([np.abs(at.across) if self.mirror else at.across, at.rise], 1)
        d, i = self.tree.query(q, distance_upper_bound=9)
        off = ~np.isfinite(d); i = np.where(off, 0, i)
        return np.where(off, 50, ((q - self.line[i]) * self.side[i]).sum(1)), i * 0.25


def flat_seam(d, along):
    """Two edges sewn flat: a band with a zigzag of thread over it"""
    zig = np.abs((along / 3.2) % 2 - 1) * 4.6 - 2.3
    thread = ease(0.75, 0.35, np.abs(d - zig) * 0.75) * (np.abs(d) < 3)
    edges = ease(0.55, 0.25, np.abs(np.abs(d) - 2.7)) * (0.45 + 0.55 * np.abs(np.sin(np.pi * along / 1.7)))
    return 0.35 * ease(3.6, 2.9, np.abs(d)) + 0.38 * np.maximum(thread, edges) - 0.45 * groove(np.abs(d) - 3.9, 0.5), np.maximum(thread, edges)


class Fleece:
    """Thin stretch fleece with flat seams. panel: a piece of mesh over the nose and mouth to breathe through"""
    def __init__(self, name, panel):
        self.name, self.hole, self.panel, self.ring = name, hole_of, panel, ring_around(hole_of)
        self.seams = [Line((58, -4), (80, 0), (118, 8), (160, 12), (200, 10), (268, 8), mirror=True)]
        if panel:
            self.box = Line((0, -27), (26, -29), (47, -38), (56, -56), (50, -80), (34, -98), (0, -104), (-34, -98), (-50, -80), (-56, -56), (-47, -38), (-26, -29), closed=True)
            self.seams += [self.box, Line((52, -76), (72, -84), (96, -96), (120, -118), (134, -150), mirror=True)]

    def shape(self, box):
        return draped(box, self.hole, 3.6, 0.75, (9, 1.1))

    def rough(self, at):
        return 0.87 - 0.12 * self.mesh(at)[0] if self.panel else 0.87

    def mesh(self, at):
        """1 in the panel, and how near the middle of one of its small holes is"""
        a, r = at.across, at.rise + 64
        inside = ease(1.0, 0.94, (np.abs(a / 53) ** 2.5 + np.abs(r / 37) ** 2.5) ** 0.4) * (np.abs(at.across) < 60)
        u, w = a / 3.9, r / 3.4
        odd = np.floor(w) % 2
        return inside, np.hypot((u + 0.5 * odd) % 1 - 0.5, (w % 1 - 0.5) * 0.87) * 3.9

    def threads(self, at):
        """All seams together: their height and where thread lies on top"""
        h, t = np.zeros(len(at.x)), np.zeros(len(at.x))
        for s in self.seams:
            d, along = s.of(at)
            a, b = flat_seam(d, along)
            h, t = np.where(np.abs(d) < 6, np.maximum(h * (np.abs(h) > np.abs(a)), 0) + a, h), np.maximum(t, b * (np.abs(d) < 6))
        # Over the crown and down the back
        far = (at.rise > 30) | (at.front < -90)
        a, b = flat_seam(np.where(far, at.x, 50), at.way + 400)
        clear = ease(10.5, 11.5, self.hole(at.wide_x, at.rise))      # the band around the hole lies over them
        return (h + a) * clear, np.maximum(t, b) * clear

    def height(self, at):
        d, along = self.hole(at.wide_x, at.rise), self.ring(at)
        h = 0.13 * noise(at.p, 1.1) + 0.10 * noise(at.p, 3.2)
        # A fine rib in the cloth
        h = h + 0.09 * np.sin(at.turn * 300)
        if self.panel:
            inside, near = self.mesh(at)
            h = h * (1 - inside) + inside * (0.30 - 0.95 * ease(1.25, 0.75, near) + 0.25 * noise(at.p, 1.0) * 0.4)
        stitch = np.abs(np.sin(np.pi * along / 2.8)) ** 0.5
        hem = sum((0.30 * stitch * groove(d - k, 0.45) - 0.35 * groove(np.abs(d - k) - 0.9, 0.4)) for k in (6.0, 8.0)) - 0.6 * groove(d - 9.8, 0.7)
        seam, _ = self.threads(at)
        return h + hem + seam


# --- Drawing on the face
class Sheet:
    """A drawing over the face in mm, (across, rise), the same on both sides if mirrored. Values from 0 to 1"""
    K, X, Y = 6, (-150, 150), (-150, 110)

    def __init__(self):
        self.image = Image.new('L', ((self.X[1] - self.X[0]) * self.K, (self.Y[1] - self.Y[0]) * self.K))
        self.pen = ImageDraw.Draw(self.image)

    def _at(self, points, side):
        return [((side * x - self.X[0]) * self.K, (self.Y[1] - y) * self.K) for x, y in points]

    def shape(self, *points, fill=1.0, mirror=True, round_=True):
        """A filled shape; round_: a smooth line through its points"""
        p = np.array(points, float)
        if round_:
            p = curve(np.concatenate([p, p[:1]]), closed=True)
        for side in (1, -1) if mirror else (1,):
            self.pen.polygon(self._at(p, side), fill=int(255 * fill))
        return self

    def line(self, *points, wide=1.5, fill=1.0, mirror=True, thin=True):
        """A stroke, thin: it ends in points"""
        p = curve(np.array(points, float))
        for i, (x, y) in enumerate(p):
            t = i / (len(p) - 1)
            r = wide / 2 * (np.sin(np.pi * min(1, 0.12 + 0.88 * t)) ** 0.7 if thin else 1)
            for side in (1, -1) if mirror else (1,):
                (cx, cy), = self._at([(x, y)], side)
                self.pen.ellipse((cx - r * self.K, cy - r * self.K, cx + r * self.K, cy + r * self.K), fill=int(255 * fill))
        return self

    def done(self, soft=0.25):
        self.values = ndimage.gaussian_filter(np.asarray(self.image, np.float32) / 255, soft * self.K)
        return self

    def of(self, at, rough=0.0):
        """rough: mm by which the edge of the paint is uneven"""
        x, y = at.across, at.rise
        if rough:
            x, y = x + rough * noise(at.p, 3.5, 2), y + rough * noise(at.p + 50, 3.5, 2)
        return ndimage.map_coordinates(self.values, [(self.Y[1] - y) * self.K, (x - self.X[0]) * self.K], order=1, cval=0)


def curve(p, closed=False):
    """A smooth line through points (Catmull-Rom)"""
    q = np.concatenate([p[-2:-1], p, p[1:2]]) if closed else np.concatenate([p[:1], p, p[-1:]])
    t = np.linspace(0, 1, 14, endpoint=False)[:, None]
    out = [0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(q, q[1:], q[2:], q[3:])]
    return np.concatenate(out + [p[-1:]])


def over(paint, colour, mask):
    mask = np.asarray(mask, float)[:, None]
    return paint * (1 - mask) + np.asarray(colour) * mask


flat = lambda at, colour: np.tile(np.asarray(colour, float), (len(at.x), 1))


def worn(at, paint, h, wool=0.0):
    """Darker between threads, lighter where fibres stand up, uneven as cloth is"""
    k = 0.60 + 0.40 * ease(-0.55, 0.30, h) + 0.07 * noise(at.p, 24, 3) + 0.10 * noise(at.p, 1.0)
    paint = paint * k[:, None]
    fluff = ease(0.35, 0.9, noise(at.p * [1, 0.35, 1], 1.3, 2)) * wool
    return paint + (paint.mean(1, keepdims=True) * 0.6 + 0.012) * fluff[:, None]


class Skin:
    def __init__(self, cut, paint, dyed=False):
        self.cut, self.dyed, self._paint = cut, dyed, paint

    def paint(self, at, h):
        return worn(at, self._paint(at, h), h, 0.25 if isinstance(self.cut, Knit) else 0.10)


# --- Colours chosen by the player
def dyed_knit(at, h):
    band = knit.band(at)
    return over(flat(at, (GREY,) * 3), (GREY * 0.72,) * 3, band * 0.8)


def dyed_holes(at, h):
    """Rims and the sewn mouth stay light, the rest takes more of the dark"""
    light = np.maximum(three.band(at), MOUTH.of(at))
    return over(flat(at, (GREY * 0.55,) * 3), (GREY * 1.35,) * 3, light)


def dyed_fleece(at, h):
    inside, near = operator.mesh(at)
    _, thread = operator.threads(at)
    paint = over(flat(at, (GREY,) * 3), (GREY * 0.70,) * 3, inside)
    paint = over(paint, (0.10,) * 3, inside * ease(1.25, 0.8, near))
    return over(paint, (GREY * 1.35,) * 3, thread * 0.8)


def nosed(box, d):
    """The red nose of a reindeer, a ball of yarn"""
    ball = np.sqrt(box.x ** 2 + (box.rise + 41) ** 2 + (box.front - 47) ** 2) - 14.5
    return np.minimum(d, ball)


# --- A mouth sewn shut, for the mask with a hole for each eye
MOUTH = Sheet().line((-31, -76), (-14, -79), (0, -78), (14, -79), (31, -76), wide=4.2, mirror=False)
for i in range(-3, 4):
    MOUTH.line((i * 8.6 - 1.8, -70.5 - 0.6 * (3 - abs(i))), (i * 8.6 + 1.2, -78), (i * 8.6 + 1.0, -86 + 0.4 * abs(i)), wide=3.0, mirror=False)
MOUTH.done(0.35)

# --- Cuts
knit, three, deer = Knit('knit'), Knit('three', holes_of, sewn=MOUTH), Knit('deer', extra=nosed)
fleece, operator = Fleece('fleece', False), Fleece('operator', True)

# --- Skull
BONE = Sheet().shape((0, 84), (40, 80), (70, 58), (82, 24), (80, -6), (84, -26), (72, -46), (62, -62), (60, -84), (46, -108), (22, -121), (0, -123), (-22, -121), (-46, -108), (-60, -84), (-62, -62), (-72, -46), (-84, -26), (-80, -6), (-82, 24), (-70, 58), (-40, 80), mirror=False)
BONE.shape((6, 11), (18, 25), (40, 29), (62, 22), (71, 4), (62, -17), (44, -27), (24, -25), (9, -13), fill=0)                       # around the eyes
BONE.shape((1.5, -22), (6, -33), (12, -46), (11, -53), (6, -54), (1.5, -47), fill=0)                                              # the nose
BONE.shape((51, -46), (66, -42), (70, -48), (57, -66), (54, -86), (47, -94), (45, -72), fill=0)                                  # under the cheekbones
BONE.shape((0, -61), (22, -60), (40, -64), (46, -76), (38, -92), (20, -99), (0, -100), (-20, -99), (-38, -92), (-46, -76), (-40, -64), (-22, -60), fill=0, mirror=False)
for i, (x, w) in enumerate(((4.6, 8.0), (13.2, 7.8), (21.6, 7.4), (29.4, 6.8), (36.2, 5.6))):
    top, low = -63 - 0.05 * x, -97 + 0.004 * x ** 2
    BONE.shape((x - w * 0.36, top + 1), (x + w * 0.36, top + 1), (x + w * 0.48, top - 8), (x + w * 0.38, -78.5), (x - w * 0.38, -78.5), (x - w * 0.48, top - 8))
    BONE.shape((x - w * 0.36, low - 1), (x + w * 0.36, low - 1), (x + w * 0.46, low + 7), (x + w * 0.36, -81), (x - w * 0.36, -81), (x - w * 0.46, low + 7))
CRACKS = Sheet().line((22, 84), (17, 68), (26, 58), (20, 46), (25, 37), wide=2.4, mirror=False).line((26, 58), (36, 52), (40, 44), wide=1.5, mirror=False).line((-76, 2), (-66, -30), (-60, -38), wide=1.6, mirror=False)
CRACKS.line((-30, 82), (-36, 66), (-32, 58), wide=1.6, mirror=False).line((14, -103), (17, -112), (13, -120), wide=1.4, mirror=False).line((63, -22), (74, -24), (80, -20), wide=1.3).line((20, -57), (30, -50), (40, -46), wide=1.2).done()
BONE.done()
SHADE = Sheet().shape((0, 40), (30, 42), (72, 40), (80, 0), (66, -40), (50, -56), (24, -58), (0, -60), (-24, -58), (-50, -56), (-66, -40), (-80, 0), (-72, 40), (-30, 42), fill=0.8, mirror=False)
SHADE.shape((44, -40), (72, -36), (66, -90), (44, -104), (40, -70), fill=0.9).shape((-52, -88), (0, -108), (52, -88), (48, -60), (0, -56), (-48, -60), fill=1, mirror=False).done(9)


def skull(at, h):
    paint = flat(at, (0.011, 0.011, 0.012))
    bone = BONE.of(at, 0.5) * (1 - CRACKS.of(at, 0.4)) * ease(-0.75, -0.35, noise(at.p, 5, 3))      # printed, already a little rubbed off
    shade = SHADE.of(at)
    tone = 0.50 * (1 - 0.62 * shade)[:, None] * np.array([1.0, 0.93, 0.80]) * (1 + 0.20 * noise(at.p, 9, 3))[:, None]
    return paint * (1 - bone[:, None]) + tone * bone[:, None]


# --- Shark
JAW = Sheet().shape((0, -50), (24, -52), (48, -48), (72, -38), (98, -22), (92, -44), (74, -72), (50, -94), (24, -106), (0, -109), (-24, -106), (-50, -94), (-74, -72), (-92, -44), (-98, -22), (-72, -38), (-48, -48), (-24, -52), mirror=False)
TEETH, up_ = Sheet(), curve(np.array([(0, -50), (24, -52), (48, -48), (72, -38), (98, -22)], float)), 
low_ = curve(np.array([(0, -109), (24, -106), (50, -94), (74, -72), (92, -44)], float))
for edge, way, tall in ((up_, -1, 20), (low_, 1, 17)):
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(edge, axis=0), axis=1))])
    spot = lambda s: np.array([np.interp(s, length, edge[:, i]) for i in (0, 1)])
    s, half = 0.0, 5.6
    while s < length[-1] - 12:
        a, b, m = spot(max(s - half, 0)) if s else spot(half) * [-1, 1], spot(s + half), spot(s)
        t = tall * (1 - 0.62 * s / length[-1])
        lean = np.array([0.10 * s / length[-1], 1.0]) * way * t
        TEETH.shape(a - [0, way * 2.5], b - [0, way * 2.5], (m + lean) * 1.0 + [0.8, 0], (m + lean) - [0.8 if s else 0, 0], round_=False)
        s, half = s + 2 * half, half * 0.93
GUMS = Sheet().shape((0, -72), (22, -72), (50, -64), (66, -56), (52, -76), (28, -92), (0, -95), (-28, -92), (-52, -76), (-66, -56), (-50, -64), (-22, -72), mirror=False)
GILLS = Sheet()
for i in range(4):
    GILLS.line((112 + 9 * i, -8 - 3 * i), (106 + 9 * i, -26 - 3 * i), (110 + 9 * i, -46 - 3 * i), wide=3.4)
GILLS.line((9, -30), (15, -34), (19, -32), wide=2.6)
RIM = Sheet()
RIM.values = np.clip(ndimage.gaussian_filter(np.asarray(JAW.image, np.float32) / 255, 1.6 * Sheet.K) * 5, 0, 1)
for s in (JAW, TEETH, GUMS, GILLS):
    s.done()


def shark(at, h):
    belly = ease(6, -6, at.rise + 44 - 0.30 * np.abs(at.across) + 4 * noise(at.p, 26, 3))
    paint = over(flat(at, (0.055, 0.082, 0.105)), (0.030, 0.045, 0.060), 0.7 * ease(20, 80, at.rise + 12 * noise(at.p, 30, 2)))
    paint = over(paint, (0.42, 0.42, 0.39), belly)
    paint = over(paint, (0.012, 0.014, 0.016), np.maximum(RIM.of(at, 0.4), GILLS.of(at, 0.4)))
    jaw = JAW.of(at, 0.3)
    paint = over(paint, (0.20, 0.012, 0.012), jaw)
    paint = over(paint, (0.035, 0.004, 0.005), jaw * GUMS.of(at, 0.3))
    paint = over(paint, (0.52, 0.50, 0.43), jaw * TEETH.of(at, 0.3))
    return paint * (1 - 0.25 * ease(-0.2, -0.7, noise(at.p, 5, 3)))[:, None]


# --- Demon
LINES = Sheet()
LINES.shape((3, 12), (22, 28), (46, 34), (76, 40), (64, 26), (72, 8), (82, -4), (66, -10), (56, -20), (30, -24), (10, -14))              # around the eyes, with points to the temples
for k in range(3):
    LINES.line((4 + 3 * k, 32 + 9 * k), (18, 41 + 9 * k), (42, 47 + 10 * k), (66, 58 + 10 * k), wide=3.6 - 0.6 * k)                      # a frown
LINES.line((5, 14), (6, 30), (3, 46), wide=3).line((10, -30), (17, -42), (14, -52), wide=3).line((16, -46), (34, -40), (54, -50), (64, -72), wide=4).line((60, -26), (78, -36), (86, -58), wide=3.2).line((22, -112), (0, -116), (-22, -112), wide=3, mirror=False).line((50, -100), (62, -90), (72, -72), wide=3)
GRIN = Sheet().shape((0, -64), (20, -61), (40, -58), (62, -46), (58, -68), (42, -90), (20, -100), (0, -101), (-20, -100), (-42, -90), (-58, -68), (-62, -46), (-40, -58), (-20, -61), mirror=False)
FANGS = Sheet()
for x, w in ((4.4, 7.4), (12.6, 7.4), (32.4, 6.6), (39.4, 5.6)):
    FANGS.shape((x - w * 0.46, -60 + 0.08 * x), (x + w * 0.46, -60 + 0.08 * x), (x + w * 0.40, -72 + 0.12 * x), (x - w * 0.40, -72 + 0.12 * x))
for x, w in ((4.0, 6.4), (11.4, 6.4), (28, 6.0), (34.5, 5.2)):
    FANGS.shape((x - w * 0.45, -100 + 0.012 * x ** 2), (x + w * 0.45, -100 + 0.012 * x ** 2), (x + w * 0.38, -90 + 0.012 * x ** 2), (x - w * 0.38, -90 + 0.012 * x ** 2))
FANGS.shape((17.5, -56), (28, -56), (26.5, -70), (20.5, -94), (18, -72))
for s in (LINES, GRIN, FANGS):
    s.done()


def demon(at, h):
    red = over(flat(at, (0.230, 0.012, 0.010)), (0.085, 0.004, 0.006), np.clip(0.55 + 0.6 * noise(at.p, 30, 3) + 0.5 * ease(60, 130, np.abs(at.across)), 0, 1))
    paint = over(red, (0.012, 0.007, 0.007), np.maximum(LINES.of(at, 0.6), GRIN.of(at, 0.3)))
    return over(paint, (0.50, 0.42, 0.26), GRIN.of(at, 0.3) * FANGS.of(at, 0.3))


# --- Cloth with a pattern
def woodland(at, h):
    """Colours and size of the spots as on the trousers"""
    p = at.p * [0.75, 1.25, 0.75] + 9 * np.stack([noise(at.p + k, 28, 2) for k in (0, 40, 80)], 1)
    paint = flat(at, (0.088, 0.078, 0.048))
    for colour, size, more, shift in (((0.040, 0.050, 0.024), 46, -0.12, 0), ((0.040, 0.027, 0.016), 42, 0.20, 311), ((0.009, 0.009, 0.008), 36, 0.42, 733)):
        paint = over(paint, colour, ease(more - 0.02, more + 0.02, noise(p + shift, size, 2)))
    return paint


def tiger(at, h):
    """Orange with black stripes that run to the nose and split"""
    a, r = np.abs(at.across), at.rise
    bent = r + 0.32 * a * np.sign(r + 20) * -0.4 + 7 * noise(at.p, 26, 2)
    wave = np.sin(bent * 2 * np.pi / 21 + 1.6 * noise(at.p + 90, 40))
    thin = 0.25 + 0.75 * ease(150, 60, a) - 0.9 * ease(26, 8, a) * (r < 20) + 0.35 * noise(at.p + 30, 14, 2)
    stripe = ease(0.05, 0.18, wave - 0.62 + 0.55 * thin * ease(4, 30, a))
    pale = np.maximum(ease(16, 8, hole_of(at.wide_x, r) - 5), ease(-52, -78, r) * ease(75, 40, a))
    paint = over(flat(at, (0.36, 0.105, 0.012)), (0.50, 0.44, 0.34), pale)
    paint = over(paint, (0.010, 0.009, 0.009), stripe)
    nose = within(r, -46, -36, 2) * ease(12, 9, a * 1.0 + 0.5 * np.maximum(-36 - r, 0))
    return over(paint, (0.20, 0.050, 0.045), nose)


def tartan(at, h):
    """Red cloth of wide and narrow stripes that cross"""
    red, green, navy, yellow = (0.215, 0.010, 0.012), (0.012, 0.048, 0.026), (0.010, 0.016, 0.050), (0.42, 0.30, 0.04)
    def stripes(u):
        u = u % 52
        paint = flat(at, red)
        for low, wide, colour in ((0, 15, green), (5.5, 4, navy), (19, 1.8, yellow), (30, 9, navy), (43, 1.8, yellow)):
            paint = over(paint, colour, within(u, low, low + wide, 0.35))
        return paint
    one, two = stripes(at.across + 26 + 7.5), stripes(at.way)
    twill = ease(0.35, 0.65, ((at.across + at.way) / 1.5) % 1 * 1.0)[:, None]
    return one * twill + two * (1 - twill)


# --- Patterns of stitches: every letter is one stitch
RED, SNOW, PINE = (0.230, 0.010, 0.014), (0.52, 0.50, 0.46), (0.012, 0.060, 0.030)
STAR = '''
........#........
...#...###...#...
...##..###..##...
....##.###.##....
.....##.#.##.....
.##...#.#.#...##.
..####.###.####..
.####.##.##.####.
########.########'''.split()
STAR = STAR + STAR[-2::-1]
SMALL = ['#...', '.#.#', '..#.']
TREE = '....#....|...###...|....#....|..#####..|...###...|.#######.|..#####..|#########|....#....|....#....'.split('|')
ANTLERS = '#..#..#|##.#.##|.#####.|...#...|..###..'.split('|')


def knitted_in(rows, column, row, first, period):
    """1 where the pattern has a stitch. first = the row of the mask where it begins, period = columns after which it comes again"""
    wide = max(map(len, rows))
    grid = np.array([[c == '#' for c in line.ljust(wide, '.')] for line in rows])
    grid = np.pad(grid, ((0, 1), (0, 1)))
    x, y = (column + wide // 2) % period, row - first
    on = (y >= 0) & (y < len(rows)) & (x < wide)
    return grid[np.where(on, y, -1), np.where(on, x, -1)] * on


def nordic(at, h):
    """Red and white wool with stars, trees and small dots, colours change by whole stitches"""
    _, column, row, a = stitches(at, Knit.COUNT, Knit.TALL)
    white = np.zeros(len(at.x))
    for rows, first, period in ((STAR, 14, 24), (SMALL, 9, 4), (SMALL[::-1], 34, 4), (TREE, -24, 12), (SMALL, -29, 4), (SMALL, -11, 4)):
        white = np.maximum(white, knitted_in(rows, column, row, first, period))
    for first in (7, 38, -13, -32):
        white = np.maximum(white, row == first)
    paint = over(flat(at, RED), SNOW, white)
    dots = (column % 4 == 0) & (row % 4 == 0) & (row > -9) & (row < 6) | (column % 4 == 2) & (row % 4 == 2) & (row > -9) & (row < 6)
    paint = over(paint, SNOW, dots)
    neck, band = deer.neck(at), knit.band(at)
    paint = over(paint, SNOW, band)
    return over(paint, PINE, neck)


def reindeer(at, h):
    _, column, row, a = stitches(at, Knit.COUNT, Knit.TALL)
    paint = flat(at, (0.115, 0.050, 0.022))
    for rows, first, period in ((ANTLERS, -27, 12), (SMALL, -20, 4)):
        paint = over(paint, SNOW, knitted_in(rows, column, row, first, period))
    muzzle = ease(1.02, 0.98, np.hypot(np.round(at.across / 2.8) * 2.8 / 46, (np.round(at.way / Knit.TALL) * Knit.TALL - 74) / 36)) * (np.abs(at.turn) < 1)
    paint = over(paint, (0.40, 0.27, 0.16), muzzle)
    paint = over(paint, (0.40, 0.27, 0.16), deer.band(at))
    paint = over(paint, RED, deer.neck(at))
    ball = np.sqrt(at.x ** 2 + (at.rise + 41) ** 2 + (at.front - 47) ** 2) < 15.3
    return over(paint, (0.42, 0.010, 0.012), ball)


# --- The first three take the colour of the player
SKINS = {
    'knit': Skin(knit, dyed_knit, dyed=True),
    'three': Skin(three, dyed_holes, dyed=True),
    'operator': Skin(operator, dyed_fleece, dyed=True),
    'skull': Skin(fleece, skull),
    'shark': Skin(fleece, shark),
    'demon': Skin(fleece, demon),
    'tiger': Skin(fleece, tiger),
    'woodland': Skin(operator, woodland),
    'tartan': Skin(fleece, tartan),
    'nordic': Skin(knit, nordic),
    'reindeer': Skin(deer, reindeer),
}
