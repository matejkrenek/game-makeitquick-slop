"""Trousers for trousers.py: cuts = how they are sewn and of what, skins = a cut with a paint. All patterns are our own drawings.
A cut has its width and how the cloth falls, patches(shape) = pockets, pads and belts lying on it, and sew(at, made) = seams, threads and metal in mm over the cloth. All skins of a cut share its normals.
A skin has paint(at, made) -> colour of every point, linear. `at` = Cloth below: where a point is on the cloth as a tailor measures it. The names for the player and `dyed` are once more in duel/trousers.js.
Skins with dyed=True are light grey, the colour or camouflage the player chose multiplies them. The others stay as they are.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

GREY = 0.60                                  # what the colour of the player multiplies
ease = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((np.asarray(x) - a) / (b - a), 0, 1))
within = lambda x, a, b, soft: ease(a - soft, a, x) * ease(b + soft, b, x)
groove = lambda d, wide: np.exp(-(d / wide) ** 2)
table = lambda *rows: np.array(rows, float).T
FAR = 99.0

_clouds = np.random.default_rng(8).normal(size=(64, 64, 64)).astype(np.float32)
_clouds = ndimage.gaussian_filter(_clouds, 1.0, mode='wrap'); _clouds /= _clouds.std() * 2.5


def noise(p, size, layers=1):
    """Smooth random numbers from about -1 to 1, spots of `size` mm"""
    out, k = 0, 1.0
    for i in range(layers):
        out = out + k * ndimage.map_coordinates(_clouds, (np.asarray(p).reshape(-1, 3) / size * 1.6 + 17.3 * i).T, order=1, mode='grid-wrap').reshape(np.shape(p)[:-1])
        size, k = size / 2.1, k * 0.5
    return out


# Places in the pictures of 2048: left, top, width, height. The same for all cuts, so one picture of camouflage fits all of them
SLOTS = {'leg R': (0, 0, 860, 1634), 'leg L': (868, 0, 860, 1634), 'pocket R': (1736, 0, 312, 330), 'pocket L': (1736, 338, 312, 330), 'flap R': (1736, 676, 312, 126), 'flap L': (1736, 810, 312, 126), 'knee R': (1736, 944, 312, 340), 'knee L': (1736, 1292, 312, 342),
         'belt': (0, 1642, 2048, 88), 'back R': (0, 1738, 210, 250), 'back L': (218, 1738, 210, 250), 'back flap R': (436, 1738, 210, 90), 'back flap L': (654, 1738, 210, 90), 'buckle': (872, 1738, 190, 140), 'loop': (1070, 1738, 48, 130), 'string R': (1126, 1738, 40, 280), 'string L': (1174, 1738, 40, 280)}


class Patch:
    """Something sewn or buckled on another cloth: `wide` and `high` = halves, mm, from its middle at `a`, `l`. of = what `a` is measured from: the side seam (front +), the middle of the front or of the back (always away from it), or the waist.
    tall = mm over the cloth, bulge = more in its middle, under = the patch it lies on, corner = radius, flat = it holds the cloth under it flat"""
    WALL = 0.93

    def __init__(self, shape, slot, a, l, wide, high, tall, of='side', bulge=0.0, under=None, corner=0.0, grid=(4, 4), flat=True, extra=None):
        self.slot, self.side = slot, -1 if slot.endswith(' L') else 1
        self.on = shape.waist if of == 'waist' else shape.legs[self.side]
        self.a0, self.l0, self.wide, self.high, self.tall, self.of, self.bulge, self.under, self.corner, self.grid, self.flat, self.extra = a, l, wide, high, tall, of, bulge, under, corner, grid, flat and of != 'waist', extra

    def middle(self, l):
        return self.a0 if self.of in ('side', 'waist') else self.on.end(l) - self.a0 if self.of == 'front' else self.on.end(l, False) + self.a0

    def outside(self, a, l):
        """mm outside of its edge"""
        x, y = np.abs(a - self.middle(l)) - self.wide + self.corner, np.abs(l - self.l0) - self.high + self.corner
        return np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - self.corner

    def nodes(self):
        w = self.WALL
        return [np.r_[-1, -w, np.linspace(-w, w, n + 1)[1:-1], w, 1] for n in self.grid]

    def where(self, s, r):
        """From -1 to 1 over the patch: a, l and mm over the cloth. The outer share are its walls"""
        w = self.WALL
        x, y = np.clip(s / w, -1, 1), np.clip(r / w, -1, 1)
        if self.corner:                      # a square pressed into one with round corners
            cx, cy = 1 - self.corner / self.wide, 1 - self.corner / self.high
            k = np.hypot(np.maximum(np.abs(x) - cx, 0) / (1 - cx), np.maximum(np.abs(y) - cy, 0) / (1 - cy))
            m = np.maximum(np.maximum(np.abs(x) - cx, 0) / (1 - cx), np.maximum(np.abs(y) - cy, 0) / (1 - cy))
            pull = np.where(k > 0, m / np.maximum(k, 1e-6), 1)
            x, y = np.where(np.abs(x) > cx, np.sign(x) * (cx + (np.abs(x) - cx) * pull), x), np.where(np.abs(y) > cy, np.sign(y) * (cy + (np.abs(y) - cy) * pull), y)
        l = self.l0 + y * self.high
        a = self.middle(l) + x * self.wide
        edge = np.maximum(np.abs(s), np.abs(r))
        up = np.clip((1 - edge) / (1 - w), 0, 1)
        high = (self.tall + 4) * up - 4 + self.bulge * (1 - x ** 2) ** 0.8 * (1 - y ** 2) ** 0.8
        if self.extra:
            high = high + self.extra(x, y) * up
        return a, l, high + (self.under.over(a, l) if self.under else 0)

    def over(self, a, l):
        """How high its top is there, for what lies on it"""
        x, y = np.clip((a - self.middle(l)) / self.wide, -1, 1), np.clip((l - self.l0) / self.high, -1, 1)
        return self.tall + self.bulge * (1 - x ** 2) ** 0.8 * (1 - y ** 2) ** 0.8


class Cloth:
    """Points of the trousers. a = mm around from the side seam, + to the front, l = mm up, front, back = mm from the middle seams, inner = mm from the inner seam (far over the crotch), start = the place on the leg before the cloth fell,
    patch = what it belongs to with s, r from -1 to 1 over it, None = the leg itself, small, wide = how deep in a fold, mm"""
    def __init__(self, shape, sheet, slot, side, a, l, place, patch=None, s=None, r=None):
        self.shape, self.slot, self.side, self.a, self.l, self.place, self.patch, self.s, self.r = shape, slot, side, a, l, place, patch, s, r
        self.p, self.n, self.soft = sheet.ask(place), sheet.ask(place, sheet.n), sheet.ask(place, sheet.soft)
        self.n, self.soft = (x / np.linalg.norm(x, axis=1, keepdims=True) for x in (self.n, self.soft))
        self.small, self.wide = (sheet.ask(place, d) for d in sheet.deep)
        self.shade = np.clip(1 - 0.30 * np.clip(self.small, 0, 3) - 0.045 * np.clip(self.wide, -2, 12), 0.25, 1)
        self.belt = sheet is shape.waist
        if self.belt:
            self.front = self.back = self.inner = np.full(len(a), FAR); self.start = self.p; self.ends = np.full(len(a), 260.0), np.full(len(a), -260.0)
            return
        self.ends = sheet.end(l), sheet.end(l, False)               # `a` of the middle seams, below the crotch of the inner one
        self.front, self.back = self.ends[0] - a, a - self.ends[1]
        self.inner = np.where(l < shape.crotch, np.minimum(self.front, self.back), FAR)
        self.front, self.back = (np.where(l >= shape.crotch - 4, x, FAR) for x in (self.front, self.back))
        self.start = np.stack([ndimage.map_coordinates(sheet.start[..., i], place / sheet.FINE, order=1, mode='nearest') for i in range(3)], -1)
        # Under the belt, between the legs, and beside what lies on it
        self.shade = self.shade * (1 - 0.45 * within(l, 962, 1030, 10)) * (1 - 0.35 * ease(90, 0, np.minimum(np.minimum(self.front, self.back) + np.abs(l - shape.crotch) * 0.7, self.inner + np.maximum(shape.crotch - l, 0) * 0.5)))
        for other in shape.patches:
            if other.on is sheet and other is not patch and (patch is None or other.under is patch):
                self.shade = self.shade * (1 - 0.55 * np.exp(-np.abs(other.outside(a, l)) / (2.0 + 0.6 * other.tall)))
        if patch:
            self.shade = self.shade * (1 - 0.35 * ease(patch.WALL, 1, np.maximum(np.abs(s), np.abs(r))))

    def edge(self):
        """mm inside of the edge of its patch"""
        return -self.patch.outside(self.a, self.l)


class Made:
    """What sew() fills in for every point. thread = a visible stitch, seam = how deep in one, worn = where it is rubbed, belt = webbing or leather of the belt, hard = plastic, metal"""
    def __init__(self, n):
        self.height, self.shade, self.seam, self.thread, self.worn, self.belt, self.hard, self.metal, self.accent = np.zeros(n), np.ones(n), *(np.zeros(n) for _ in range(7))
        self.rough = np.full(n, 0.9)

    def sew(self, at, d, along, stitches=(), deep=1.0, wide=1.1, pucker=0.35, step=3.6):
        """A seam where d = 0, with rows of stitches `stitches` mm from it. along = mm along it"""
        near = np.abs(d) < 26
        if not near.any():
            return
        d_, w = d[near], along[near]
        self.height[near] -= deep * groove(d_, wide)
        self.seam[near] = np.maximum(self.seam[near], groove(d_, wide * 1.2))
        pull = noise(np.stack([w * 3.2, d_ * 0.55, np.full_like(w, 3.0)], 1), 26) * np.exp(-np.abs(d_) / 8)      # the cloth is drawn together along it
        self.height[near] += pucker * 1.6 * pull
        self.worn[near] += np.clip(pull, 0, 1) * 0.6 * np.exp(-np.abs(d_) / 6)
        for k in stitches:
            row = groove(d_ - k, 0.85)
            dash = ease(0.05, 0.16, w / step % 1) * ease(0.95, 0.80, w / step % 1)
            self.height[near] += row * (0.45 * dash - 0.30)
            self.thread[near] = np.maximum(self.thread[near], row * dash)
            self.seam[near] = np.maximum(self.seam[near], row * (1 - dash) * 0.5)


def line(at, a0, l0, a1, l1):
    """mm from a line between two places, FAR beside it, and mm along it"""
    way = np.array([a1 - a0, l1 - l0], float); long_ = np.hypot(*way); way /= long_
    k = (at.a - a0) * way[0] + (at.l - l0) * way[1]
    d = -(at.a - a0) * way[1] + (at.l - l0) * way[0]
    return np.where((k > -1) & (k < long_ + 1), d, FAR), k


# --- Threads: mm over the cloth, from about -0.1 to 0.1
fluff = lambda at, k=1.0: k * (0.09 * noise(at.p, 1.6) + 0.10 * noise(at.p, 5))


def ripstop(at):
    grid = np.maximum(ease(0.12, 0.03, np.abs((at.a / 6.5) % 1 - 0.5)), ease(0.12, 0.03, np.abs((at.l / 6.5) % 1 - 0.5)))
    return 0.09 * grid + fluff(at, 0.6), grid


def twill(at, pitch=2.7, tall=0.09):
    k = np.sin((at.a * 0.62 + at.l) * 2 * np.pi / pitch)
    return tall * k + fluff(at, 0.7), k


def ribs(across, pitch):
    return np.abs(np.sin(across * np.pi / pitch)) ** 0.7


# --- Cuts
class Cut:
    """width = halves of a leg [height, sideways, front to back], away = mm from the skin of the hips by height, hem = rows from the inside of the hem around the boot: (height, mm over the shaft), `held` of them stay on the boot.
    longer, wider = how much more cloth there is by height, behind = and more behind the knee; stiff, shear = how it resists bending and slanting, drag = how it holds on the leg"""
    low_rows = np.linspace(315, 215, 8)      # heights of the rows of the mesh over the boot
    mouth, floor = False, 186                # mouth = long, open over the shoe, floor = where the hem lies

    def __init__(self, name, width, away, hem, held, longer, wider, behind=((186, 0), (420, 0), (505, 0.07), (590, 0), (1000, 0)), stiff=0.35, shear=0.25, steps=650, drag=0.0009):
        self.name, self.width, self.away, self.hem, self.held, self.longer, self.wider = name, np.array(width, float), table(*away), hem, held, table(*longer), table(*wider)
        self.behind, self.stiff, self.shear, self.steps, self.drag = table(*behind), stiff, shear, steps, drag

    def large(self, at):
        """What the mesh itself gets of the height"""
        return np.zeros(len(at.a))

    def girdle(self, shape, loops=(0.115, 0.27, 0.40, 0.5), tall=3.0, high=19, buckle=(27, 22, 5.0)):
        """A belt with a buckle and loops"""
        r = shape.round
        belt = Patch(shape, 'belt', 0, 1000, r / 2 / Patch.WALL * 0.9999, high, tall, 'waist', grid=(56, 2), flat=False)
        belt.WALL = 0.93
        belt.nodes = lambda: [np.linspace(-1, 1, 57), np.array([-1, -0.86, 0.86, 1])]
        def where(s, t):
            y = np.clip(t / 0.86, -1, 1)
            return s * r / 2 * 0.99999, 1000 + y * high, (tall + 5) * np.clip((1 - np.abs(t)) / 0.14, 0, 1) - 5
        belt.where, belt.over, belt.WALL = where, lambda a, l: np.full(np.shape(a), tall), 0.86
        out = [belt]
        for k in loops:
            for x in ((k, -k) if k < 0.5 else (0.4999,)):
                out.append(Patch(shape, 'loop', x * r, 1000, 7.5, high + 7, 2.0, 'waist', under=belt, grid=(1, 3)))
        if buckle:
            out.append(Patch(shape, 'buckle', 0, 1000, buckle[0], buckle[1], buckle[2], 'waist', under=belt, corner=4, grid=(3, 2)))
        return out

    def patches(self, shape):
        return self.girdle(shape)

    def made(self, at):
        m = Made(len(at.a))
        if at.belt:
            self.dress(at, m)
        else:
            self.weave(at, m)
            if at.patch:
                self.pocket(at, m)
            else:
                self.sew(at, m)
        m.shade = m.shade * (1 - 0.45 * np.clip(m.seam, 0, 1))
        m.worn = np.clip(m.worn + ease(0.35, 1.6, -at.small) * 0.8, 0, 1)
        return m

    def weave(self, at, m):
        h, k = twill(at)
        m.height += h
        m.shade *= 0.95 + 0.05 * k

    def seams(self, at, m, double=(3, 9), centre=(3, 9), band=978):
        m.sew(at, at.a, at.l, double)
        m.sew(at, at.inner, at.l, ())
        for d in (at.front, at.back):
            m.sew(at, d, at.l, centre if at.side > 0 else (), pucker=0.25)
        m.sew(at, np.where(at.l > 940, band - at.l, FAR), at.a, (3,), pucker=0.2)
        m.sew(at, np.where((at.side > 0) & (at.l > 885) & (at.l < band), at.front - 34, np.where((at.side > 0) & (at.l <= 885) & (at.l > 840), np.hypot(at.front, at.l - 885) - 34, FAR)), at.l, (0, 5), 0.2, pucker=0.15)      # the fly
        hem = np.where((at.l < 250) & (at.n[:, 1] > -0.95), at.l - 199, FAR)
        m.sew(at, hem - 12, at.a, (0,), 0.3)

    def slanted(self, at, m, top=78, low=8, foot=872):
        """The opening of a front pocket: the cloth is double at its edge"""
        d, k = line(at, low, foot, top, 978)
        m.sew(at, d, k, (-3, -9), 1.6, 1.5)
        m.height += 1.0 * ease(1, -2, d) * ease(-30, -14, d)
        m.shade *= 1 - 0.4 * within(d, 0, 4, 2)
        for l in (foot + 4, 968):            # bars of thread at both ends
            m.sew(at, np.where(np.abs(d + 3) < 6, at.l - l, FAR), at.a, (-1, 0, 1), 0.0, step=2)

    def sew(self, at, m):
        self.seams(at, m)

    def pocket(self, at, m):
        """Stitches along the edge of everything that is sewn on"""
        e = at.edge()
        m.sew(at, e, at.a + at.l, (3, 8), 0.0, pucker=0.3)
        m.height -= 0.6 * groove(e - 1, 1.2)

    def dress(self, at, m):
        """Webbing, a buckle of plastic and loops"""
        m.rough[:] = 0.8
        if at.slot == 'belt':
            y = at.l - 1000
            m.belt[:] = 1
            m.height += 0.22 * ribs(at.a + 0.8 * (np.floor(y / 1.9) % 2), 2.6) + 0.10 * np.sin(y * 2 * np.pi / 1.9)
            for k in (-13, 13):
                m.sew(at, y - k, at.a, (0,), 0.25, pucker=0)
            m.shade *= 0.92 + 0.08 * ribs(at.a, 2.6)
        elif at.slot == 'loop':
            self.weave(at, m)
            for k in (-4.5, 4.5):
                m.sew(at, at.a - at.patch.a0 - k, at.l, (0,), 0.1, pucker=0)
            for k in (-1, 1):
                m.sew(at, at.l - 1000 - k * 22, at.a, (-1, 0, 1), 0.2, pucker=0, step=2)
        else:
            self.clasp(at, m)

    def clasp(self, at, m):
        """A flat buckle of two halves with a release at each side"""
        x, y = at.a, at.l - 1000
        m.hard[:] = 1; m.rough[:] = 0.42
        frame = np.maximum(np.abs(x) - 21, np.abs(y) - 15)
        gap = np.abs(np.abs(x) - 9 - 0.25 * np.abs(y))
        m.height += 1.2 * ease(1, -1, frame) - 1.6 * ease(1.1, 0.4, gap) * (np.abs(y) < 15) + 0.5 * np.where((np.abs(x) > 14) & (np.abs(x) < 20), np.sin(y * 2), 0) + 0.05 * noise(at.p, 1.2)
        m.shade *= 1 - 0.7 * ease(1.4, 0.4, gap) * (np.abs(y) < 15)
        m.worn += 0.5 * groove(frame, 1.2)


BLOUSED = [(216, 1), (210, 1), (204, 1.5), (198, 2.5), (193, 4.5), (190, 7.5), (191, 10.5), (195, 13), (200, 15)]
HIPS = [(690, 14), (800, 14), (900, 11), (980, 8), (1021, 7.5)]


def studs(at, m, a, l, r=8.0):
    """A sewn button"""
    d = np.hypot(at.a - a, at.l - l)
    m.height += 2.0 * ease(r + 0.6, r - 0.6, d) - 0.9 * groove(d - r + 2, 0.9) * (d < r) - 1.2 * ease(1.5, 0.9, np.hypot(np.abs(at.a - a) - 1.9, np.abs(at.l - l) - 1.9))
    m.hard = np.maximum(m.hard, ease(r + 0.3, r - 0.3, d)); m.shade *= 1 - 0.55 * groove(d - r - 0.8, 1.3)
    m.rough = np.where(d < r, 0.45, m.rough)


class Cargo(Cut):
    """Wide field trousers of ripstop, gathered over the boots: big pockets with bellows on the thighs, a second layer on the knees and the seat."""
    def patches(self, shape):
        out = []
        for s in 'RL':
            box = Patch(shape, 'pocket ' + s, -4, 655, 74, 88, 7, bulge=6, corner=5, grid=(5, 5), extra=lambda x, y: -3.0 * groove((np.abs(x) - 0.36) * 74, 5))
            back = Patch(shape, 'back ' + s, 76, 888, 52, 56, 2.6, 'back', bulge=1.0, corner=4, grid=(3, 3))
            out += [box, Patch(shape, 'flap ' + s, -4, 724, 78, 27, 3.2, under=box, corner=6, grid=(5, 1)), back, Patch(shape, 'back flap ' + s, 76, 934, 55, 20, 2.0, 'back', under=back, corner=5, grid=(3, 1))]
        return out + self.girdle(shape)

    def weave(self, at, m):
        h, grid = ripstop(at)
        m.height += h
        m.shade *= 1 - 0.05 * grid

    def sew(self, at, m):
        self.seams(at, m)
        self.slanted(at, m)
        # The knee is double, with a dart at each side, and so is the seat
        knee = np.where(at.a > -6, np.maximum(np.abs(at.l - 505) - 118, 14 - at.a), FAR)
        knee = np.maximum(knee, np.where(at.a > 0, 20 - at.inner, FAR))
        m.sew(at, knee, at.a + at.l, (-3, -8), 0.7)
        m.height += 0.9 * ease(1, -1, knee)
        for l in (478, 522):
            m.sew(at, np.where((at.a > 14) & (at.a < 66), at.l - l - 0.12 * (at.a - 14) * np.sign(l - 500), FAR), at.a, (3,), 1.3, 1.6)
        yoke = np.where(at.back < 90, np.maximum(at.back - 70 + 0.25 * (at.l - at.shape.crotch), at.l - 838), FAR)
        m.sew(at, yoke, at.a + at.l, (-3,), 0.6)

    def pocket(self, at, m):
        super().pocket(at, m)
        x = at.a - at.patch.middle(at.l)
        if at.slot.startswith('pocket'):
            for k in (-1, 1):                # the pleats
                m.sew(at, x - k * 26.5, at.l, (), 1.4, 2.2)
            m.height += 0.8 * noise(at.p + 70, 30) * (1 - (x / 74) ** 2)
            m.sew(at, at.l - at.patch.l0 + 80, at.a, (0,), 0.2)
        if at.slot.startswith('flap'):
            for k in (-1, 1):
                studs(at, m, at.patch.middle(at.l) + k * 50, 712)
        if at.slot.startswith('back flap'):
            studs(at, m, at.patch.middle(at.l), 926)
        if at.slot.startswith('back '):
            m.height += 0.5 * noise(at.p + 40, 26)


class Operator(Cut):
    """Narrower trousers for work, of a firm twill with stretch at the back of the knees and over the seat: pads in the knees, pockets with zips and a clip on the thigh."""
    def patches(self, shape):
        out = []
        for s in 'RL':
            ribs_ = lambda x, y: -2.6 * sum(groove((y - k + 0.10 * x ** 2) * 88, 4) for k in (-0.38, 0.0, 0.38)) * (np.abs(x) < 0.8)
            box = Patch(shape, 'pocket ' + s, 6, 668, 58, 78, 4.0, bulge=4.5, corner=9, grid=(4, 5))
            out += [Patch(shape, 'knee ' + s, 118, 500, 72, 92, 5.0, bulge=8, corner=30, grid=(6, 8), extra=ribs_), box, Patch(shape, 'flap ' + s, 6, 730, 61, 22, 2.8, under=box, corner=7, grid=(4, 1)),
                    Patch(shape, 'back ' + s, 78, 892, 48, 50, 2.4, 'back', bulge=1.0, corner=6, grid=(3, 3))]
        return out + self.girdle(shape, high=20, buckle=(31, 23, 6.0))

    def stretch(self, at):
        """The other cloth: behind the knees, between the legs and under the belt behind"""
        behind = np.maximum(np.abs(at.l - 505) - 78 + 0.0016 * (at.a + 120) ** 2, at.a + 34)
        yoke = np.where(at.back < 400, np.maximum(952 - 0.18 * at.back - at.l, at.a + 16), FAR)
        rise = np.maximum(at.l - at.shape.crotch, 0)
        inner = np.minimum(at.inner - 26, np.minimum(at.front, at.back) - 26 + 0.5 * rise)
        return np.minimum(np.minimum(behind, yoke), np.maximum(inner, 560 - at.l))

    def weave(self, at, m):
        h, k = twill(at, 2.4, 0.07)
        d = self.stretch(at) if at.patch is None else np.full(len(at.a), FAR)
        soft = ease(0.6, -0.6, d)
        cell = ribs(at.a + at.l * 0.5, 4.0) * ribs(at.a - at.l * 0.5, 4.0)
        m.height += h * (1 - soft) + soft * 0.35 * cell
        m.shade *= 0.95 + 0.05 * k * (1 - soft)
        m.accent = soft
        m.rough[:] = 0.82

    def sew(self, at, m):
        self.seams(at, m, (3,), (3,))
        self.slanted(at, m, 84, 14, 880)
        m.sew(at, self.stretch(at), at.a + at.l, (3,), 1.0)
        # A pocket with a zip on the shin, and a tape at the hem
        zip_, k = line(at, 62, 300, 78, 402)
        self.zipped(at, m, zip_, k, 102)
        hold = np.where((at.a > -70) & (at.a < 30), np.abs(at.l - 262) - 9, FAR)
        m.height += 1.3 * ease(0.8, -0.8, hold); m.accent = np.maximum(m.accent, ease(0.5, -0.5, hold))
        m.sew(at, hold, at.a, (-2.5,), 0.6)

    @staticmethod
    def zipped(at, m, d, k, long_):
        """Teeth between two tapes, with a slider at the upper end"""
        on = np.abs(d) < 5
        m.height += np.where(on, -0.8 + 0.9 * ease(2.2, 1.4, np.abs(d)) * (0.5 + 0.5 * np.sign(np.sin(k * 2 * np.pi / 2.6 + (d > 0) * np.pi))), 0)
        m.accent = np.maximum(m.accent, on * 1.0); m.hard = np.maximum(m.hard, ease(2.2, 1.4, np.abs(d)))
        m.sew(at, np.abs(d) - 5, k, (2,), 0.7, pucker=0.2)
        pull = np.hypot(d, np.maximum(np.abs(k - long_ + 14) - 8, 0)) - 2.6
        m.height += 1.8 * ease(0.6, -0.6, pull); m.hard = np.maximum(m.hard, ease(0.4, -0.4, pull))

    def pocket(self, at, m):
        super().pocket(at, m)
        x, y = at.a - at.patch.middle(at.l), at.l - at.patch.l0
        if at.slot.startswith('knee'):       # a pad of foam pressed into bars
            m.accent[:] = 1; m.rough[:] = 0.68
            m.height += 0.10 * ribs(at.a + at.l, 3) * ribs(at.a - at.l, 3)
            m.worn += 0.7 * ease(0.2, 0.9, noise(at.p, 26, 3) + 0.3) * ease(70, 20, np.hypot(x, y * 0.8))
        elif at.slot.startswith('pocket'):
            zip_, k = line(at, at.patch.a0 + 38, 596, at.patch.a0 + 38, 704)
            self.zipped(at, m, zip_, k, 100)
            m.height += 0.6 * noise(at.p + 70, 30)
        elif at.slot.startswith('flap'):     # hook and loop, and a tab to pull
            tab = np.maximum(np.abs(x) - 9, np.abs(y + 14) - 9)
            m.height += 1.2 * ease(0.6, -0.6, tab); m.accent = np.maximum(m.accent, ease(0.5, -0.5, tab))
            m.sew(at, tab, at.a, (-2,), 0.4, pucker=0)
        else:
            m.sew(at, np.where(np.abs(x) < 44, at.l - 930, FAR), at.a, (-3, -8), 1.2)


class Denim(Cut):
    """Jeans, narrow, over the boots, with orange thread, rivets and a leather belt."""
    def patches(self, shape):
        out = [Patch(shape, 'back ' + s, 78, 893, 54, 62, 2.4, 'back', bulge=0.8, corner=3, grid=(3, 3)) for s in 'RL']
        return out + self.girdle(shape, loops=(0.10, 0.27, 0.5), tall=3.2, high=18, buckle=(24, 25, 3.2))

    def weave(self, at, m):
        h, k = twill(at, 2.3, 0.10)
        slub = noise(np.stack([at.a * 1.0, at.l * 0.05, at.l * 0 + 9], 1), 2.6)
        m.height += h + 0.05 * slub
        m.shade *= 0.94 + 0.06 * k
        m.slub, m.twill = slub, k
        # Rubbed over the thighs, knees and seat, and in lines from the crotch and behind the knees
        lines = np.sin((at.l + 0.35 * at.a + 14 * noise(at.start, 60)) * 2 * np.pi / 27) * within(at.l, 800, 905, 25) * ease(20, 60, at.a) * ease(150, 100, at.a)
        lines += np.sin((at.l - 0.12 * np.abs(at.a + 110) + 12 * noise(at.start, 60)) * 2 * np.pi / 24) * within(at.l, 455, 560, 20) * ease(-30, -60, at.a)
        m.fade = 0.9 * groove(at.a - 85, 62) * within(at.l, 420, 850, 110) + 0.5 * groove(at.a + 120, 70) * within(at.l, 800, 930, 50) + 0.20 * np.clip(lines, -0.6, 1) + 0.22 * noise(at.start, 60, 3)
        m.rough[:] = 0.88

    def sew(self, at, m):
        m.sew(at, at.a, at.l, (2,), 1.3, 1.5, 0.6)
        m.sew(at, at.inner, at.l, (3, 9), 1.2)
        for d in (at.front, at.back):
            m.sew(at, d, at.l, (3, 9) if at.side > 0 else (), 1.2, pucker=0.5)
        m.sew(at, np.where(at.l > 940, 976 - at.l, FAR), at.a, (-3, 3), 1.2, pucker=0.5)
        m.sew(at, np.where(at.side > 0, np.where(at.l > 880, at.front - 36, np.where(at.l > 835, np.hypot(at.front, at.l - 880) - 36, FAR)), FAR), at.l, (0, 6), 0.2, pucker=0.3)
        yoke = np.where(at.a < 0, at.l - 940 - 0.13 * (at.back - 60), FAR)
        m.sew(at, np.where(at.l < 974, yoke, FAR), at.a, (2, 8), 1.2, pucker=0.6)
        # Curved front pockets with rivets, the small one inside, and the hem
        curve = np.where((at.a > 6) & (at.a < 112) & (at.l < 976), np.hypot((at.a - 6) / 104, (at.l - 976) / 78) * 90 - 90, FAR)
        m.sew(at, curve, at.a, (3, 9), 1.8, 1.7, 0.5)
        m.height += 1.0 * ease(-1, 2, curve) * ease(30, 12, curve); m.shade *= 1 - 0.4 * within(curve, -5, 0, 2)
        for a, l in ((9, 902), (106, 966)):
            d = np.hypot(at.a - a, at.l - l)
            m.height += 1.3 * ease(4.6, 3.8, d) - 0.8 * ease(1.6, 1.0, d); m.metal = np.maximum(m.metal, ease(4.4, 4.0, d)); m.rough = np.where(d < 4.2, 0.35, m.rough)
        hem = np.where((at.l < 240) & (at.l > 188), at.l - 204, FAR)
        m.sew(at, hem, at.a, (0,), 0.8, 1.3, 1.1)

    def pocket(self, at, m):
        super().pocket(at, m)
        x, y = at.a - at.patch.middle(at.l), at.l - at.patch.l0
        m.sew(at, np.where(np.abs(x) < 50, y - 50, FAR), at.a, (0, -6), 0.3)
        for k in (-7, 7):                    # two lines of our own on each pocket
            m.sew(at, y - 6 - k / 2 + 14 * np.cos(x / 54 * np.pi) * 0.7, x, (0,), 0.0, pucker=0.1)

    def dress(self, at, m):
        x, y = at.a, at.l - 1000
        if at.slot == 'loop':
            return Cut.dress(self, at, m)
        if at.slot == 'belt':
            m.belt[:] = 1; m.rough[:] = 0.52
            m.height += 0.16 * noise(at.p, 2.2, 2) - 0.5 * groove(np.abs(y) - 14.5, 1.0)
            m.sew(at, np.abs(y) - 12.5, at.a, (0,), 0.1, pucker=0)
            holes = np.hypot((x - 40) % 22 - 11, y) + np.where((x > 40) & (x < 150), 0, 50)
            m.height -= 2.0 * ease(2.6, 1.8, holes); m.shade *= 1 - 0.8 * ease(2.8, 1.8, holes)
            return
        # A frame of steel with a prong over the leather
        frame = np.abs(np.maximum(np.abs(x) - 19, np.abs(y) - 20)) - 3.4
        prong = np.where((x > -20) & (x < 22), np.abs(y) - 2.1, FAR)
        steel = np.maximum(ease(0.5, -0.5, frame), ease(0.5, -0.5, prong))
        m.height += 2.6 * np.sqrt(np.clip(-frame / 3.4, 0, 1)) + 2.4 * np.sqrt(np.clip(-prong / 2.1, 0, 1)) - 2.4 * (1 - steel)
        m.metal, m.belt, m.rough = steel, 1 - steel, np.where(steel > 0.5, 0.28, 0.52)
        m.shade *= 1 - 0.5 * np.exp(-np.maximum(np.minimum(frame, prong), 0) / 2.5) * (1 - steel)


class Joggers(Cut):
    """Soft trousers with a ribbed waist and cuffs, strings and pockets at the side."""
    low_rows = np.r_[np.linspace(318, 282, 4), np.linspace(275, 251, 6), 235, 215]

    def patches(self, shape):
        return [Patch(shape, 'string ' + s, 13, 912, 3.4, 62, 3.4, 'front', grid=(1, 5), flat=False) for s in 'RL']

    def ribbed(self, at):
        """The waist and the cuffs"""
        return np.maximum(ease(972, 974, at.l), ease(256, 254, at.l))

    def weave(self, at, m):
        band = self.ribbed(at)
        v = ribs(at.a, 1.9) * (0.6 + 0.4 * np.abs(np.sin(at.l * np.pi / 1.7)))
        m.height += (1 - band) * (0.10 * v + fluff(at, 1.2)) + band * (0.95 * ribs(at.a, 4.2) - 0.5)
        m.shade *= 1 - band * 0.35 * (1 - ribs(at.a, 4.2))
        m.band = band
        m.rough[:] = 0.94

    def sew(self, at, m):
        m.sew(at, at.a, at.l, (), 1.0)
        m.sew(at, at.inner, at.l, ())
        for d in (at.front, at.back):
            m.sew(at, np.where(at.l < 972, d, FAR), at.l, (3,) if at.side > 0 else (), 1.0)
        m.sew(at, np.where(at.l > 930, 972 - at.l, FAR), at.a, (3,), 1.4, 1.5, 1.0)
        m.sew(at, np.where(at.l < 300, at.l - 257, FAR), at.a, (3,), 1.4, 1.5, 1.0)
        d, k = line(at, 4, 838, 26, 968)
        m.sew(at, d, k, (-3, -8), 1.6, 1.6)
        m.shade *= 1 - 0.4 * within(d, 0, 4, 2)
        eye = np.hypot(at.front - 13, at.l - 984)
        m.height += 0.9 * groove(eye - 5, 1.4) - 2 * ease(3.2, 2.2, eye); m.shade *= 1 - 0.7 * ease(3.6, 2.4, eye); m.metal = groove(eye - 5, 1.2) * (eye > 3.4)

    def pocket(self, at, m):
        x, y = at.a - at.patch.middle(at.l), at.l - at.patch.l0
        m.accent[:] = 1
        m.height += 0.35 * np.sin((x + y) * 2 * np.pi / 3.2) + 1.2 * groove(y + 50, 4)
        m.hard = ease(-54, -55, y)


class Suit(Cut):
    """Trousers of a suit from fine wool: long, pressed into creases, with a plain waistband, small straps at its sides instead of a belt, and nothing that shows how they are sewn."""
    mouth, floor = True, 92
    low_rows = np.r_[np.linspace(312, 200, 6), 180, 160, 142, 126]

    def patches(self, shape):
        band = self.girdle(shape, loops=(), tall=1.6, high=20, buckle=None)
        out = []
        for k in (1, -1):                    # their free ends look back
            strap = Patch(shape, 'buckle', k * 0.235 * shape.round, 1001, 34, 11, 1.8, 'waist', under=band[0], corner=3, grid=(4, 1))
            if k < 0:
                strap.where = lambda s, r, where=strap.where: where(-s, r)
            out.append(strap)
        return band + out

    def grain(self, at):
        """mm across the cloth from the crease, in front and behind: patterns go along it"""
        if at.belt:
            return at.a
        return np.where(at.a > 0, at.a - at.ends[0] / 2, at.a - at.ends[1] / 2)

    def large(self, at):
        if at.belt or at.patch:
            return np.zeros(len(at.a))
        d = np.abs(self.grain(at))
        up = np.where(at.a > 0, ease(985, 900, at.l), ease(850, 740, at.l))
        return 6.5 * np.exp(-d / 9) * up

    def weave(self, at, m):
        h, k = twill(at, 3.8, 0.02)
        m.height += h + self.large(at)
        m.shade *= 0.97 + 0.03 * k
        m.twill = k
        m.rough[:] = 0.80

    def sew(self, at, m):
        m.sew(at, at.a, at.l, (), 0.9, pucker=0.12)
        m.sew(at, at.inner, at.l, (), 0.9, pucker=0.15)
        for d in (at.front, at.back):
            m.sew(at, d, at.l, (), 0.9, pucker=0.15)
        # The fly is seen only as an edge, the pockets as slits
        m.sew(at, np.where((at.side > 0) & (at.l > 880), at.front - 36, np.where((at.side > 0) & (at.l > 840), np.hypot(at.front, at.l - 880) - 36, FAR)), at.l, (), 0.25, pucker=0.08)
        d, k = line(at, 5, 838, 36, 985)
        m.sew(at, d, k, (-5,), 1.4, 1.3, 0.12)
        m.height += 0.8 * ease(1, -2, d) * ease(-26, -12, d)
        m.shade *= 1 - 0.45 * within(d, 0, 3, 1.5)
        x, y = at.back - 92, at.l - 908
        slit = np.maximum(np.abs(x) - 64, np.abs(y) - 5.5)
        m.sew(at, np.where(np.abs(x) < 80, slit, FAR), at.a, (), 0.7, pucker=0.05)
        m.height += 0.7 * ease(0.8, -0.8, slit) - 1.5 * groove(y, 0.9) * (np.abs(x) < 63)
        m.shade *= 1 - 0.6 * groove(y, 1.4) * (np.abs(x) < 63)
        studs(at, m, at.ends[1] + 92, 892, 5.5)
        m.sew(at, np.where((at.l > 914) & (at.l < 985), x + 0.0 * y, FAR), at.l, (), 0.8, pucker=0.1)      # a dart

    def dress(self, at, m):
        y = at.l - 1001
        if at.slot == 'belt':
            self.weave(at, m)
            m.sew(at, np.where(np.abs(at.a) < 60, at.a - 26, FAR), at.l, (), 1.0, pucker=0)               # it closes with a hook
            m.sew(at, np.abs(at.a) - at.shape.round / 2 + 0.5, at.l, (), 0.9, pucker=0)
            return
        # A strap in a slide of steel
        x = at.a - at.patch.a0
        self.weave(at, m)
        m.sew(at, 9.0 - np.abs(y), at.a, (0,), 0.0, pucker=0)
        slide = np.abs(np.maximum(np.abs(x - 6) - 7.5, np.abs(y) - 9.0)) - 1.5
        bar = np.where(np.abs(y) < 9, np.abs(x - 6) - 1.1, FAR)
        steel = ease(0.4, -0.4, np.minimum(slide, bar))
        m.height += 1.7 * np.sqrt(np.clip(-np.minimum(slide, bar) / 1.5, 0, 1))
        m.metal, m.rough = steel, np.where(steel > 0.5, 0.3, m.rough)
        m.shade *= 1 - 0.5 * np.exp(-np.maximum(np.minimum(slide, bar), 0) / 1.5) * (1 - steel)


def leg_table(k, z=1.0):
    return [(y, w * k, d * k * z) for y, w, d in ((200, 66, 75), (215, 72, 81), (235, 77, 85), (270, 79, 86), (320, 78, 84), (400, 78, 85), (480, 80, 85), (560, 83, 88), (640, 88, 95), (760, 98, 100))]


CARGO = Cargo('cargo', leg_table(1.0), HIPS, BLOUSED, 5, [(186, 1.02), (215, 1.04), (260, 1.12), (300, 1.12), (370, 1.05), (430, 1.05), (520, 1.11), (600, 1.03), (720, 1.02), (800, 1.05), (860, 1.03), (920, 1.0)], [(186, 1.0), (500, 1.02), (780, 1.04), (900, 1.0)])
OPERATOR = Operator('operator', [(200, 62, 71), (215, 65, 74), (240, 68, 76), (320, 69, 75), (400, 69, 75), (480, 71, 77), (560, 75, 81), (640, 83, 90), (760, 95, 98)], [(690, 11), (800, 11), (900, 9), (980, 8), (1021, 7.5)], [(216, 1), (210, 1), (204, 1), (198, 3), (193, 6), (190, 7), (191, 9), (195, 10.5), (200, 11.5)], 5,
                    [(186, 1.02), (240, 1.08), (300, 1.08), (370, 1.04), (430, 1.03), (520, 1.05), (600, 1.02), (720, 1.015), (800, 1.03), (860, 1.02), (920, 1.0)], [(186, 1.0), (780, 1.03), (900, 1.0)], stiff=0.3)
DENIM = Denim('denim', [(203, 62, 71), (240, 62, 71), (320, 64, 70), (400, 66, 71), (480, 69, 75), (560, 73, 79), (640, 82, 89), (760, 94, 97)], [(690, 9), (800, 9), (900, 8), (980, 7.5), (1021, 7.5)], [(214, 2), (208, 3), (202, 4), (196, 5), (190, 6), (187, 8), (189, 10), (196, 11), (203, 11)], 3,
              [(186, 1.10), (300, 1.12), (370, 1.05), (430, 1.03), (520, 1.06), (600, 1.01), (720, 1.01), (800, 1.03), (860, 1.02), (920, 1.0)], [(186, 1.0), (780, 1.02), (900, 1.0)], stiff=0.45, shear=0.35)
JOGGERS = Joggers('joggers', [(203, 57, 66), (238, 57, 66), (256, 59, 68), (264, 66, 75), (276, 73, 82), (295, 76, 84), (330, 76, 83), (400, 79, 86), (480, 81, 87), (560, 84, 90), (640, 88, 96), (760, 98, 101)], HIPS, [(214, 1), (208, 2), (202, 3), (196, 3.5), (190, 4), (187, 5), (189, 6), (196, 6), (203, 6)], 18,
                  [(186, 1.0), (250, 1.0), (262, 1.05), (300, 1.12), (330, 1.12), (400, 1.05), (520, 1.08), (600, 1.03), (720, 1.03), (800, 1.05), (860, 1.03), (920, 1.0)], [(186, 1.0), (256, 1.0), (270, 1.03), (780, 1.05), (900, 1.02), (950, 1.0)], stiff=0.5, shear=0.15)
SUIT = Suit('suit', [(92, 58, 90), (150, 60, 82), (200, 62, 78), (320, 67, 76), (400, 69, 77), (480, 72, 80), (560, 77, 84), (640, 84, 91), (760, 96, 99)], [(690, 11), (800, 11), (900, 8.5), (980, 7.5), (1021, 7)], [(106, 2.0), (100, 2.6), (95, 3.2), (92, 4.4), (93, 5.6), (98, 6.0)], 4,
            [(92, 1.0), (120, 1.0), (150, 1.012), (200, 1.012), (240, 1.0), (430, 1.0), (505, 1.010), (590, 1.0), (740, 1.0), (800, 1.015), (860, 1.01), (920, 1.0)], [(92, 1.0), (780, 1.01), (900, 1.0)], ((186, 0), (420, 0), (505, 0.03), (590, 0), (1000, 0)), stiff=0.8, shear=0.4)
CUTS = {c.name: c for c in (CARGO, OPERATOR, DENIM, JOGGERS, SUIT)}

# --- Paints
rgb = lambda h: np.array([(lambda c: c / 12.92 if c < 0.04045 else ((c + 0.055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)])


def lay(colour, other, k):
    """Another colour over this one where k is 1"""
    return colour * (1 - np.clip(k, 0, 1))[:, None] + np.asarray(other) * np.clip(k, 0, 1)[:, None]


def spots(at):
    """Camouflage, our own drawing: large spots lying across, one colour over another. Red, green and blue say where the second, the third and the fourth colour are, black is the first"""
    if at.belt:
        return np.zeros((len(at.a), 3))
    p = at.start * [1, 1, 1] + (0 if at.side > 0 else 700)
    p = p + np.stack([noise(p + 90 * i, 34, 2) for i in range(3)], 1) * 13
    one = lambda size, from_, shift: ease(from_, from_ + 0.05, noise(p * [0.75, 1.45, 0.75] + shift, size, 2))
    return np.stack([one(118, 0.02, 0), one(104, 0.24, 311), one(84, 0.36, 733)], 1)


class Skin:
    """paint = colour of the cloth, `base` for a plain one. Threads, belts, dust in seams and rubbed edges come over it by themselves"""
    dyed = False
    thread, belt, hard, accent, steel = None, rgb('#17171a'), rgb('#101012'), None, np.array([0.42, 0.42, 0.44])
    rub = 0.35                               # how much lighter it is where it is rubbed

    def __init__(self, cut, base=None, **more):
        self.cut, self.base = cut, base
        vars(self).update(more)

    def cloth(self, at, m):
        return np.tile(self.base, (len(at.a), 1))

    def paint(self, at, m):
        c = self.cloth(at, m)
        if self.accent is not None:
            c = lay(c, self.accent, m.accent)
        c = c * (1 + 0.10 * noise(at.start + 30, 70, 3) + 0.06 * noise(at.p, 2.2))[:, None]
        c = c * (1 + self.rub * m.worn - 0.5 * np.clip(m.seam, 0, 1) - 0.10 * np.clip(at.small, 0, 2))[:, None]
        if self.thread is not None:
            c = lay(c, self.thread, m.thread * 0.95)
        else:
            c = c * (1 + 0.18 * m.thread)[:, None]
        c = lay(c, self.belt * (1 + 0.5 * m.worn + 0.15 * noise(at.p, 3))[:, None], m.belt)
        if self.thread is not None and self.cut is DENIM:
            c = lay(c, self.thread * 0.7, m.belt * m.thread)
        c = lay(c, self.hard * (1 + 1.5 * m.worn)[:, None], m.hard)
        return lay(c, self.steel, m.metal)


class Dyed(Skin):
    dyed = True

    def cloth(self, at, m):
        return np.full((len(at.a), 3), GREY)


class Digital(Skin):
    """Squares of 8 mm in groups, as if printed by a coarse printer"""
    def cloth(self, at, m):
        cell = 8.0
        if at.belt:
            return np.tile(self.colours[0], (len(at.a), 1))
        q = np.stack([(np.floor(at.a / cell) + 0.5) * cell, (np.floor(at.l / cell) + 0.5) * cell, np.full(len(at.a), 40.0 + 300 * at.side)], 1)
        c = np.tile(self.colours[0], (len(at.a), 1))
        for i, (size, from_, shift) in enumerate(((95, 0.05, 0), (78, 0.30, 210), (56, 0.46, 520))):
            c = lay(c, self.colours[i + 1], noise(q * [0.8, 1.35, 1] + shift, size, 3) > from_)
        return c


class Tiger(Skin):
    """Torn stripes across the leg over a softer ground"""
    def cloth(self, at, m):
        q = np.stack([at.a, at.l, np.full(len(at.a), 200.0 * at.side)], 1)
        c = lay(np.tile(self.colours[0], (len(at.a), 1)), self.colours[1], ease(-0.05, 0.15, noise(q * [0.7, 1.6, 1], 90, 2)))
        bent = at.l + 16 * noise(q + 60, 80, 2) + 0.12 * at.a
        for i, (gap, shift) in enumerate(((46, 0), (46, 19))):
            k = np.floor((bent + shift) / gap)
            d = np.abs((bent + shift) / gap - k - 0.5) * gap
            thick = 7.5 * (0.35 + 1.5 * noise(np.stack([at.a * 0.6, k * 57, np.full(len(at.a), 90.0 * at.side + 30 * i)], 1), 70, 2)) + 2.5 * noise(q * [1, 3, 1], 14, 2)
            c = lay(c, self.colours[2 + i], ease(0.6, -0.6, d - thick - (4 if i else 3)))
        return c


class Hexes(Skin):
    """Six-sided cells in shades of one colour"""
    def cloth(self, at, m):
        s = 13.0
        best, cell = None, None
        x, y = at.a / s, at.l / (s * np.sqrt(3))
        a = np.stack([np.round(x), np.round(y)], 1); b = np.stack([np.floor(x) + 0.5, np.floor(y) + 0.5], 1)
        da, db = ((x - a[:, 0]) ** 2 + 3 * (y - a[:, 1]) ** 2), ((x - b[:, 0]) ** 2 + 3 * (y - b[:, 1]) ** 2)
        cell = np.where((da < db)[:, None], a, b)
        fx, fy = np.abs(x - cell[:, 0]), np.abs(y - cell[:, 1]) * np.sqrt(3)
        rim = 0.5 - np.maximum(fx, fx * 0.5 + fy * np.sqrt(3) / 2)
        k = noise(np.stack([cell[:, 0] * s, cell[:, 1] * s * 1.7, np.full(len(x), 160.0 * at.side)], 1), 80, 2) + 0.5 * np.modf(np.sin(cell[:, 0] * 12.99 + cell[:, 1] * 78.2) * 4375.5)[0]
        c = self.base * (0.75 + 1.3 * np.clip(k + 0.35, 0, 1.2))[:, None]
        return c * (0.5 + 0.5 * ease(0.02, 0.07, rim))[:, None]


class Jeans(Skin):
    """White threads under blue ones: rubbed places show the white"""
    rub, ripped = 0.5, 0.0

    def cloth(self, at, m):
        if at.belt and at.slot != 'loop':
            return np.tile(self.belt, (len(at.a), 1))
        k = np.clip(0.10 + self.washed * getattr(m, 'fade', 0) + 0.07 * m.slub + 0.10 * m.twill, 0, 1)
        c = lay(np.tile(self.base, (len(at.a), 1)), self.pale, k)
        if self.ripped:
            # Torn over the knees and once on a thigh: white threads across, the dark behind them, fluff around
            tears = [(1, 92, 505, 44, 15), (1, 80, 548, 30, 8), (-1, 88, 520, 40, 12), (-1, 74, 688, 34, 11), (1, 96, 700, 24, 6)]
            d = np.full(len(at.a), FAR)
            for side, a, l, wide, high in tears:
                if side == at.side:
                    rough = 3 * noise(np.stack([at.a, at.l * 2, at.l * 0 + a], 1), 9, 2)
                    d = np.minimum(d, (np.hypot((at.a - a) / wide, (at.l - l) / high) - 1) * high + rough)
            across = ease(0.25, 0.6, np.abs(np.sin((at.l + 1.2 * noise(np.stack([at.a * 0.3, at.l, at.l * 0], 1), 9)) * np.pi / 2.1))) * ease(-0.75, -0.35, noise(np.stack([at.a * 0.12, at.l * 2.2, at.l * 0 + 5], 1), 6))
            c = lay(c, self.pale * 1.15, ease(5, 0, d) * 0.8)
            c = lay(c, np.array([0.55, 0.54, 0.52]) * (0.25 + 0.75 * across)[:, None] * [1, 1, 1], ease(0.6, -0.6, d))
            c = lay(c, rgb('#0b0b0c'), ease(0.4, -0.6, d) * (1 - across) * 0.95)
        return c


class Track(Skin):
    """Smooth sports trousers with a stripe down the side between two thin ones"""
    def cloth(self, at, m):
        c = np.tile(self.base, (len(at.a), 1))
        if at.belt or at.patch:
            return np.tile(self.stripes[0], (len(at.a), 1))
        on = 1 - m.band
        c = lay(c, self.stripes[0], ease(0.4, -0.4, np.abs(at.a) - 13) * on)
        for k in (-1, 1):
            c = lay(c, self.stripes[1], ease(0.4, -0.4, np.abs(at.a - k * 20) - 2.6) * on)
        return c


class Bones(Skin):
    """Printed bones where they are inside of the leg: seen from the front and from behind"""
    def cloth(self, at, m):
        c = np.tile(self.base, (len(at.a), 1))
        if at.patch or at.belt:
            return c
        x, y = at.start[:, 0] * at.side, at.l + 3 * noise(at.start, 24)
        facing = ease(0.25, 0.5, np.abs(at.soft[:, 2]))
        def bone(x0, y0, x1, y1, r, ends=1.0, waist=0.62):
            way = np.array([x1 - x0, y1 - y0], float); long_ = way @ way
            k = np.clip(((x - x0) * way[0] + (y - y0) * way[1]) / long_, 0, 1)
            d = np.hypot(x - x0 - k * way[0], y - y0 - k * way[1])
            shaft = r * (waist + (1 - waist) * np.abs(2 * k - 1) ** 3)
            out = d - shaft
            for (ex, ey) in ((x0, y0), (x1, y1)):
                for q in (-1, 1):
                    out = np.minimum(out, np.hypot(x - ex - q * r * 0.75 * ends, y - ey) - r * 0.92 * ends)
            return out
        d = bone(128, 560, 116, 800, 17, 0.95)                                        # the thigh
        d = np.minimum(d, np.hypot(x - 100, y - 836) - 19); d = np.minimum(d, bone(112, 806, 102, 832, 11, 0.6, 1))
        d = np.minimum(d, (np.hypot((x - 146) / 17, (y - 516) / 19) - 1) * 17 + np.where(at.soft[:, 2] < 0, 0, FAR))                        # the kneecap
        d = np.minimum(d, bone(156, 470, 186, 285, 14, 0.95)); d = np.minimum(d, bone(184, 455, 206, 290, 6, 0.8, 0.8))
        # The pelvis: a wing leaning out, and a ring under it
        u, w = (x - 72) * 0.88 + (y - 918) * 0.47, -(x - 72) * 0.47 + (y - 918) * 0.88
        wing = np.maximum((np.hypot(u / 56, w / 37) - 1) * 40, 30 - np.hypot(x - 20, (y - 968) * 0.8))
        ring = np.abs(np.hypot((x - 44) / 1.05, y - 862) - 21) - 8
        d = np.minimum(d, np.where(x < 5, FAR, np.minimum(wing, ring)))
        tail = np.maximum(np.abs(x) - 26 + 0.22 * np.abs(958 - y), np.abs(y - 912) - 50); d = np.minimum(d, np.maximum(tail, 1.6 - np.abs((y / 19) % 1 - 0.5) * 19 * 0.45))
        ink = ease(0.9, -0.6, d) * facing * (1 - m.band)
        crack = ease(0.52, 0.62, noise(at.start * [2, 0.6, 1] + 40, 20, 3))
        inner = np.clip(0.55 + 0.45 * ease(0, -7, d), 0, 1)
        return lay(c, self.ink * inner[:, None], ink * (1 - 0.8 * crack))


class Flames(Skin):
    """Fire from the cuffs up"""
    def cloth(self, at, m):
        c = np.tile(self.base, (len(at.a), 1))
        if at.patch or at.belt:
            return c
        girth = np.maximum(at.shape.legs[at.side].end(at.l) - at.shape.legs[at.side].end(at.l, False), 1)
        t = at.a / girth * 2 * np.pi
        sway = 10 * np.sin(at.l / 34 + 1.7 * at.side) + 7 * np.sin(at.l / 17)
        tongue = 0
        for count, tall, phase in ((5, 175, 0.4), (8, 95, 1.9), (13, 45, 0.7)):
            k = (t + sway / girth * 6.28 + phase * at.side) * count / (2 * np.pi)
            i = np.floor(k)
            tongue = np.maximum(tongue, tall * (0.65 + 0.5 * np.modf(np.abs(np.sin((i % count) * 7.1 + phase)) * 9.7)[0]) * (1 - np.abs(2 * (k - i) - 1)) ** 1.35 * 1.35)
        d = tongue + 262 - at.l                                                       # mm under the edge of the fire
        for from_, colour in ((0, '#7e0f06'), (9, '#d3380a'), (26, '#f58a12'), (52, '#ffd65a')):
            c = lay(c, rgb(colour), ease(-0.6, 0.6, d - from_ * (0.7 + 0.004 * tongue)))
        return lay(c, self.base, m.band)


class Checks(Skin):
    """Tartan: threads of both ways mixed two over two. rows = (colour, mm)"""
    def cloth(self, at, m):
        ends = np.cumsum([w for _, w in self.rows]); colours = np.stack([rgb(c) for c, _ in self.rows])
        if at.belt or (at.patch is not None):
            return np.tile(rgb('#e9e2d2'), (len(at.a), 1))
        pick = lambda k: colours[np.minimum(np.searchsorted(ends, k % ends[-1], side='right'), len(colours) - 1)]
        a, l = pick(at.a + 1000 * ends[-1]), pick(at.l)
        over = ((np.floor(at.a / 1.7) + np.floor(at.l / 1.7)) % 4 < 2)[:, None]
        c = np.where(over, a, l) * 0.7 + (a + l) / 2 * 0.3
        return lay(c, colours[0] * 0.8, m.band)


TREE = ['.......#.......', '......###......', '.....#####.....', '......###......', '.....#####.....', '....#######....', '...#########...', '.....#####.....', '....#######....', '...#########...', '..###########..', '.......#.......', '.......#.......']
FLAKE = ['.......#.......', '.....#.#.#.....', '..#...###...#..', '...#...#...#...', '....#..#..#....', '.#...#.#.#...#.', '..#...###...#..', '###############', '..#...###...#..', '.#...#.#.#...#.', '....#..#..#....', '...#...#...#...', '..#...###...#..', '.....#.#.#.....', '.......#.......']
ZIGZAG = ['#...', '.#.#', '..#.']
DOTS = ['#...', '....', '..#.']
BARS = ['####']


class Knitted(Skin):
    """Rows of pictures from a Christmas jumper, one letter for one stitch of 4.6 mm. bands = (picture, colour, empty rows over it) from the waist down, again and again"""
    STITCH = 4.6

    def cloth(self, at, m):
        c = np.tile(self.base, (len(at.a), 1))
        if at.belt or at.patch:
            return np.tile(rgb('#ece7dc'), (len(at.a), 1))
        down, y = 970 - at.l, 0
        column = at.a / self.STITCH
        row = np.floor(down / (self.STITCH * 0.86) + 0.35 * np.abs(column % 1 - 0.5) * 2)       # stitches are V
        row = row % sum(len(p) + gap for p, _, gap in self.bands)
        column = np.floor(column).astype(int)
        for picture, colour, gap in self.bands:
            y += gap
            ink = np.array([[ch == '#' for ch in r] for r in picture])
            on = (row >= y) & (row < y + len(picture))
            wide = ink.shape[1] + (5 if ink.shape[1] > 9 else 0)
            i = (column + wide // 2 + 1000 * wide) % wide
            hit = np.zeros(len(at.a), bool)
            sel = on & (i < ink.shape[1])
            hit[sel] = ink[(row[sel] - y).astype(int), i[sel]]
            c = lay(c, colour, hit)
            y += len(picture)
        stitch = np.abs(np.sin(at.a / self.STITCH * np.pi)) ** 0.5
        return lay(c, self.cuffs, m.band) * (0.72 + 0.28 * stitch * (1 - m.band) + 0.28 * m.band)[:, None]


class Print:
    """A small flat drawing to print on cloth, in mm from its middle, y up. Colours are '#rrggbb'. The font is the one inside of Pillow"""
    FINE, OVER = 1.6, 4                      # points for a mm, and how much larger it is drawn first

    def __init__(self, wide, high, ground=None):
        self.wide, self.high, self.k = wide, high, self.FINE * self.OVER
        self.image = Image.new('RGBA', (round(wide * self.k), round(high * self.k)), ground or (0, 0, 0, 0))
        self.draw, self.done = ImageDraw.Draw(self.image), None

    def at(self, *xy):
        return [((x + self.wide / 2) * self.k, (self.high / 2 - y) * self.k) for x, y in zip(xy[::2], xy[1::2])]

    def poly(self, colour, *xy):
        self.draw.polygon(self.at(*xy), fill=colour); return self

    def oval(self, colour, x, y, rx, ry=None):
        ry = rx if ry is None else ry
        (l, t), (r, b) = self.at(x - rx, y + ry, x + rx, y - ry)
        self.draw.ellipse([l, t, r, b], fill=colour); return self

    def ring(self, colour, x, y, r, thick):
        (l, t), (r_, b) = self.at(x - r, y + r, x + r, y - r)
        self.draw.ellipse([l, t, r_, b], outline=colour, width=round(thick * self.k)); return self

    def box(self, colour, x, y, w, h, corner=0):
        (l, t), (r, b) = self.at(x - w / 2, y + h / 2, x + w / 2, y - h / 2)
        self.draw.rounded_rectangle([l, t, r, b], corner * self.k, fill=colour); return self

    def line(self, colour, thick, *xy):
        points = self.at(*xy); r = thick * self.k / 2
        self.draw.line(points, fill=colour, width=round(r * 2), joint='curve')
        for x, y in (points[0], points[-1]):
            self.draw.ellipse([x - r, y - r, x + r, y + r], fill=colour)
        return self

    def text(self, colour, words, x, y, high, bold=0.06, edge=None, wide=None):
        """high = of a capital letter. edge = (colour, mm) around the letters, wide = no wider than this"""
        size = high * self.k * 1.38
        if wide:
            size *= min(1, wide * self.k / (ImageFont.load_default(size).getlength(words) + 2 * bold * size))
        font = ImageFont.load_default(size)
        if edge:
            self.draw.text(self.at(x, y)[0], words, edge[0], font, 'mm', stroke_width=round(bold * size + edge[1] * self.k), stroke_fill=edge[0])
        self.draw.text(self.at(x, y)[0], words, colour, font, 'mm', stroke_width=round(bold * size), stroke_fill=colour)
        return self

    def heart(self, colour, x, y, r):
        t = np.linspace(0, 2 * np.pi, 40)
        return self.poly(colour, *np.stack([x + r * np.sin(t) ** 3, y + r / 16 * (13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t))], 1).ravel())

    def star(self, colour, x, y, r, inner=0.45, points=5):
        t, k = np.arange(points * 2) * np.pi / points, np.where(np.arange(points * 2) % 2, inner, 1) * r
        return self.poly(colour, *np.stack([x + k * np.sin(t), y + k * np.cos(t)], 1).ravel())

    def grid(self):
        """Linear colours times how much they cover, and that"""
        if self.done is None:
            im = np.asarray(self.image, np.float32) / 255
            c = np.where(im[..., :3] < 0.04045, im[..., :3] / 12.92, ((im[..., :3] + 0.055) / 1.055) ** 2.4) * im[..., 3:]
            o = self.OVER; h, w = im.shape[0] // o, im.shape[1] // o
            self.done = np.concatenate([c, im[..., 3:]], -1)[:h * o, :w * o].reshape(h, o, w, o, 4).mean((1, 3))
        return self.done


def stamp(c, x, y, drawing, x0=0.0, y0=0.0, turn=0.0, size=1.0, shade=0.0, where=None):
    """Prints a drawing over the colours c with its middle at x0, y0. turn = degrees to the left, shade = a dark rim under it as of a thing lying there. Changes c"""
    reach = np.hypot(drawing.wide, drawing.high) / 2 * size + 3
    near = (np.abs(x - x0) < reach) & (np.abs(y - y0) < reach)
    if where is not None:
        near &= where
    near = np.nonzero(near)[0]
    if not len(near):
        return c
    s, o = np.sin(np.radians(turn)), np.cos(np.radians(turn))
    dx, dy = (x[near] - x0) / size, (y[near] - y0) / size
    g = drawing.grid()
    place = [(drawing.high / 2 - (dy * o - dx * s)) * drawing.FINE - 0.5, (dx * o + dy * s + drawing.wide / 2) * drawing.FINE - 0.5]
    ask = lambda layer, order=1: ndimage.map_coordinates(g[..., layer], place, order=order, mode='constant')
    if shade:
        soft = ndimage.map_coordinates(ndimage.gaussian_filter(np.pad(g[..., 3], 8), 2.4), [k + 8 for k in place], order=1, mode='constant')
        c[near] *= 1 - shade * soft[:, None]
    c[near] = c[near] * (1 - ask(3))[:, None] + np.stack([ask(i) for i in range(3)], 1)
    return c


def strewn(c, x, y, drawings, gap, seed, turn=180, loose=0.3, size=(0.9, 1.1), shade=0.0, low=170, high=1040, where=None):
    """Drawings all over the leg in crossed rows, `gap` = (mm beside, mm over each other)"""
    dice = np.random.default_rng(seed)
    places = [((i + 0.5 * (j % 2)) * gap[0], low + j * gap[1], (i + 3 * j) % len(drawings)) for j in range(int((high - low) / gap[1]) + 1) for i in range(-int(340 / gap[0]) - 1, int(340 / gap[0]) + 2)]
    for k in dice.permutation(len(places)):
        px, py, which = places[k]
        stamp(c, x, y, drawings[which], px + dice.uniform(-loose, loose) * gap[0], py + dice.uniform(-loose, loose) * gap[1], dice.uniform(-turn, turn), dice.uniform(*size), shade, where)
    return c


def ribbon(c, along, across, drawing):
    """A drawing repeated along a tape, across = mm from its middle"""
    on = np.abs(across) < drawing.high / 2
    if on.any():
        part = c[on]
        c[on] = stamp(part, along[on] % drawing.wide - drawing.wide / 2, across[on], drawing)
    return c


class Printed(Skin):
    """Drawings printed on plain cloth. x = mm around from the side seam, so that words read from the left on both legs, y = mm up. The front of a leg is at x = 125 of the right one and -125 of the left one"""
    ground = None                            # the belt and strings, nothing = as the cloth

    def cloth(self, at, m):
        c = np.tile(self.base, (len(at.a), 1)).astype(float)
        if at.belt or at.slot.startswith('string'):
            return c if self.ground is None else np.tile(self.ground, (len(at.a), 1))
        return self.print(c, at, m, at.a * at.side, at.l)


BLACK, PAPER = '#121216', '#f4f1e8'


class Contestant(Printed):
    """Dressed for a show on television: a leg of each colour, a number, a star and arrows up the shins"""
    def print(self, c, at, m, x, y):
        right = at.side > 0
        if not right:
            c[:] = rgb('#f0287f')
        slant = y - 0.55 * x * at.side
        c = lay(c, rgb('#15161b'), within(slant, 836, 1100, 0.8))
        c = lay(c, rgb(PAPER), within(slant, 818, 830, 0.8))
        c = lay(c, rgb('#17c8d8'), within(slant, 800, 812, 0.8))
        f = 125 * at.side
        for k in range(4):
            d = y - 262 - 32 * k + 0.7 * np.abs(x - f)
            c = lay(c, rgb('#15161b'), within(d, 0, 14, 0.8) * (np.abs(x - f) < 60))
        number = Print(150, 130).text(BLACK, '07', 0, 0, 92, 0.08, (PAPER, 5)) if right else Print(150, 130).star(PAPER, 0, 0, 62).star(BLACK, 0, 0, 53).star('#ffd21a', 0, 0, 40)
        stamp(c, x, y, number, 150 * at.side, 688, 0 if right else 12)
        return stamp(c, x, y, Print(120, 40).text(BLACK if right else PAPER, 'QUICK!' if right else 'MAKE IT', 0, 0, 20, 0.08), -f, 640, 90)


def badge(ground, ink, words, wide=92, high=30, edge=None):
    p = Print(wide, high).box(edge or ink, 0, 0, wide - 1, high - 1, 5).box(ground, 0, 0, wide - 5, high - 5, 3.5)
    return p.text(ink, words, 0, 0, high * 0.42, 0.06, wide=wide - 16)


class GrandPrix(Printed):
    """A driver covered with those who pay for it. All of the companies are made up"""
    def print(self, c, at, m, x, y):
        wave = 46 + 14 * np.sin(at.l / 95)
        c = lay(c, rgb('#c8141c'), ease(0.8, -0.8, np.abs(at.a) - wave))
        c = lay(c, rgb('#141c3c'), within(np.abs(at.a) - wave, 5, 12, 0.8))
        square = (np.floor(at.a / 15) + np.floor(at.l / 15)) % 2
        c = lay(c, np.where(square[:, None] > 0, rgb('#15151a'), rgb('#efece4')), at.l < 270)
        c = lay(c, rgb('#c8141c'), within(at.l, 270, 277, 0.6))
        f, g = 118 * at.side, 150 * at.side
        for words, ground, ink, px, py, turn, wide, high in (
                ('SLOP', '#c8141c', '#f4f1e8', g, 838, 0, 128, 58), ('RATOS', '#141c3c', '#f4f1e8', g, 772, 0, 116, 42), ('BRASS OIL', '#ffd21a', '#15151a', g, 718, 0, 108, 34), ('9 MM', '#f4f1e8', '#c8141c', g, 668, 0, 70, 30),
                ('SLOPFORGE', '#15151a', '#ff7a1a', f, 372, 0, 104, 32), ('QUICK LUBE', '#1c8a4a', '#f4f1e8', f, 334, 0, 96, 28), ('MISFIRE', '#c8141c', '#f4f1e8', -f, 700, 0, 112, 38),
                ('NO BRAKES', '#ffd21a', '#c8141c', -f, 640, 0, 104, 32), ('LEFT TURN CLUB', '#141c3c', '#ffd21a', -f, 400, 0, 112, 30), ('DNF', '#15151a', '#f4f1e8', -f, 350, 0, 66, 32)):
            stamp(c, x, y, badge(ground, ink, words, wide, high), px, py, turn, shade=0.25)
        return c


class Cash(Printed):
    """Notes of nobody's money, sewn on one over another"""
    def print(self, c, at, m, x, y):
        def note(worth, paper, ink):
            p = Print(94, 44).box(ink, 0, 0, 94, 44, 1).box(paper, 0, 0, 91, 41, 1).box(ink, 0, 0, 86, 36, 2).box(paper, 0, 0, 84, 34, 2)
            for r in (15, 12.5):
                p.ring(ink, 0, 0, r, 0.9)
            p.oval(ink, 0, 2.5, 5, 6).poly(ink, -9, -10, 9, -10, 5, -4, -5, -4).box(paper, 0, 4, 11, 2.6)      # someone in a ski mask
            for sx in (-1, 1):
                p.text(ink, worth, sx * 29, 0, 11, 0.05, wide=24)
                for sy in (-1, 1):
                    p.oval(ink, sx * 38, sy * 12.5, 2.4)
            return p
        notes = [note('100', '#b9cda2', '#2d5a37'), note('50', '#c2d1ab', '#3a6a3f'), note('100', '#adc497', '#264f31'), note('1M', '#d8cf9a', '#6b5a1d')]
        on = m.band < 0.5
        return strewn(c, x, y, notes, (62, 34), 40 + at.side, turn=75, shade=0.75, where=on, size=(0.95, 1.1))


class Caution(Printed):
    """Work trousers somebody was wrapped in with the tape of a closed street"""
    def print(self, c, at, m, x, y):
        if at.slot.startswith('flap'):
            return lay(c, rgb('#f7c600'), ease(-0.1, 0.1, np.sin((at.a + at.l) * 2 * np.pi / 34)))
        tapes = [Print(250, 38, '#f7c600').box(BLACK, 0, 17.6, 250, 1.6).box(BLACK, 0, -17.6, 250, 1.6).text(BLACK, words, 0, 0, 17, 0.07, wide=232) for words in ('CAUTION   ///', 'DO NOT CROSS  ///', 'TOO QUICK  ///')]
        dice = np.random.default_rng(6 + at.side)
        for k, l in enumerate((880, 800, 742, 610, 560, 440, 385, 330, 240)):
            slope = dice.uniform(0.10, 0.34) * (1 if k % 2 else -1)
            across = y - l - slope * x - 5 * np.sin(x / 60 + k)
            c = c * (1 - 0.6 * within(np.abs(across), 18, 21, 5))[:, None]
            ribbon(c, x + 90 * k, across, tapes[(k + (at.side > 0)) % 3])
        return c


class Arcade(Printed):
    """The carpet of a hall full of machines in 1991"""
    def print(self, c, at, m, x, y):
        ink = ['#ff2e93', '#19e3ff', '#ffe135', '#7dff3a', '#ff7a1a', '#9b5cff']
        t = np.linspace(-26, 26, 30)
        wave = lambda q: Print(64, 30).line(q, 4.6, *np.stack([t, 8 * np.sin(t / 4.6)], 1).ravel())
        zig = lambda q: Print(60, 30).line(q, 4.6, -24, -8, -14, 8, -4, -8, 6, 8, 16, -8, 24, 6)
        ring = lambda q, r: Print(40, 40).ring(q, 0, 0, 17, 4.5).oval(r, 0, 0, 6)
        corner = lambda q, r: Print(46, 46).poly(q, -19, -15, 19, -15, 0, 19).poly(r, -9, -9.5, 9, -9.5, 0, 6)
        bolt = lambda q: Print(40, 54).poly(q, 6, 25, -14, -3, -2, -3, -7, -25, 14, 5, 2, 5)
        stick = lambda q: Print(44, 50).line(PAPER, 4, 0, -9, 4, 9).box(q, 0, -15, 34, 13, 4).oval(q, 5, 13, 8.5).oval(PAPER, 2.5, 16, 2.2).oval(BLACK, 10, -14, 2.6)
        things = [wave(ink[0]), corner(ink[1], '#1a0f33'), zig(ink[2]), ring(ink[3], ink[0]), bolt(ink[4]), wave(ink[1]), stick(ink[0]), corner(ink[2], ink[5]), zig(ink[3]), ring(ink[4], ink[1]), bolt(ink[2]), stick(ink[1])]
        on = m.band < 0.5
        dots = [Print(8, 8).oval(q, 0, 0, 2.2) for q in ink]
        strewn(c, x, y, dots, (17, 17), 5, loose=0.45, where=on)
        return strewn(c, x, y, things, (62, 50), 11 + at.side, turn=40, loose=0.14, where=on)


class Hologram(Printed):
    """Foil that is of every colour, in facets"""
    def print(self, c, at, m, x, y):
        s = 46.0
        p = np.stack([x, y], 1) + 5 * np.stack([noise(at.start + 80 * i, 90) for i in range(2)], 1)
        u, w = p[:, 0] / s, p[:, 1] / s
        i, j = np.floor(u), np.floor(w)
        half = u - i + w - j > 1
        dice = np.modf(np.abs(np.sin(i * 12.99 + j * 78.2 + half * 37.7 + at.side)) * 4375.5)[0]
        light = at.soft @ np.array([0.5, 0.6, -0.6])
        t = at.l / 330 + x / 420 + 0.55 * light + 0.30 * dice
        rainbow = 0.5 + 0.5 * np.cos(2 * np.pi * (t[:, None] + [0.0, 0.36, 0.68]))
        c = 0.10 + 0.72 * rainbow ** 1.3
        c = c * (0.62 + 0.5 * dice)[:, None] + 0.30 * ease(0.82, 1.0, np.sin(t * 19 + dice * 6))[:, None]
        rim = np.minimum(np.minimum(u - i, 1 - u + i), np.minimum(np.minimum(w - j, 1 - w + j), np.abs(u - i + w - j - 1) * 0.7)) * s
        return lay(c, [0.86, 0.88, 0.95], ease(1.3, 0.3, rim) * 0.7)


class Disco(Printed):
    """Small mirrors, each of them with another piece of the hall in it"""
    def print(self, c, at, m, x, y):
        s = 10.5
        u, w = x / s, y / s
        i, j = np.floor(u), np.floor(w)
        dice = lambda k: np.modf(np.abs(np.sin(i * 12.9898 + j * 78.233 + k * 37.719 + at.side)) * 43758.5)[0]
        far = noise(np.stack([i * s, j * s, np.full(len(x), 90.0 * at.side)], 1), 90, 2)
        bright = np.clip(0.10 + 0.40 * dice(1) ** 2 + 0.38 * np.clip(far + 0.15, 0, 1), 0, 1) * (0.8 + 0.4 * (u - i + w - j) / 2)
        c = bright[:, None] * np.array([0.92, 0.97, 1.08])
        for k, (colour, share) in enumerate((('#ff3fa4', 0.93), ('#2fd8ff', 0.93), ('#ffc93a', 0.95), ('#9a5cff', 0.95))):
            c = lay(c, rgb(colour) * (0.5 + 0.7 * dice(9))[:, None], (dice(3 + k) > share) * 0.9)
        c = lay(c, [1.0, 1.0, 1.0], dice(8) > 0.94)
        rim = np.minimum(np.minimum(u - i, 1 - u + i), np.minimum(w - j, 1 - w + j)) * s
        return c * (0.12 + 0.88 * ease(0.35, 1.1, rim))[:, None]


class Ducks(Printed):
    """Pyjamas with rubber ducks. Some of them know what game this is"""
    def print(self, c, at, m, x, y):
        def duck(cool=False, armed=False):
            p = Print(76, 62).oval('#d98c00', -3, -13, 24, 13).oval('#ffd21a', -3, -11, 24, 13).poly('#ffd21a', -26, -8, -33, 7, -14, 0)
            p.oval('#ffd21a', 11, 9, 13.5).oval('#f0b400', -7, -9, 12, 7).oval('#ffdc4a', -7, -7.5, 11, 6)
            p.poly('#ff6a13', 21, 11, 35, 7, 21, 2)
            if cool:
                p.box(BLACK, 14, 12, 19, 7.5, 2).line(BLACK, 1.8, 6, 14, -1, 15)
            else:
                p.oval(PAPER, 15, 13, 3.8).oval(BLACK, 16, 13, 2.2)
            if armed:
                p.box('#2a2c31', 28, -7, 17, 5, 1).box('#2a2c31', 22, -12, 5.5, 9, 1)
            return p
        bubble = Print(18, 18).ring('#e8f7ff', 0, 0, 7.5, 1.3).oval('#ffffff', -2.5, 3, 1.6)
        on = m.band < 0.5
        strewn(c, x, y, [bubble], (46, 41), 3, loose=0.4, size=(0.4, 1.1), where=on)
        return strewn(c, x, y, [duck(), duck(True), duck(), duck(False, True), duck()], (92, 74), 21 + at.side, turn=16, loose=0.09, where=on)


class Pizza(Printed):
    """Baked cheese with everything on it, the cuffs are the crust"""
    def print(self, c, at, m, x, y):
        q = at.start
        c = lay(c, rgb('#c8431a'), ease(0.22, 0.42, noise(q, 46, 3)))
        c = lay(c, rgb('#fbe3a0'), ease(0.10, 0.45, noise(q + 300, 38, 3)) * 0.85)
        c = lay(c, rgb('#9a5414'), ease(0.42, 0.62, noise(q + 700, 22, 2)) * 0.75)
        def salami(k):
            dice, p = np.random.default_rng(k), Print(60, 60).oval('#6e1510', 0, 0, 27.5).oval('#b3281c', 0, 0.8, 25.5)
            for _ in range(22):
                r, t = 22 * np.sqrt(dice.uniform()), dice.uniform(0, 6.3)
                p.oval(dice.choice(['#d9614a', '#8d1c14', '#e58a6c']), r * np.cos(t), r * np.sin(t), dice.uniform(1, 2.6))
            return p
        olive = Print(26, 26).ring('#23231c', 0, 0, 11, 5.5).ring('#55573a', 0, 0, 6.6, 1.2)
        leaf = Print(44, 26).poly('#2c6b22', -20, 0, -10, 8, 4, 9, 20, 0, 4, -9, -10, -8).line('#5f9a45', 1, -18, 0, 17, 0)
        cap = Print(40, 36).oval('#b99a72', 0, 5, 17, 11).oval('#efe2c8', 0, 4.4, 15, 9).box('#b99a72', 0, -7, 11, 15, 3).box('#efe2c8', 0, -6, 8.5, 15, 3)
        on = m.band < 0.5
        strewn(c, x, y, [salami(k) for k in range(4)], (82, 72), 31 + at.side, loose=0.12, shade=0.6, where=on)
        strewn(c, x, y, [olive, leaf, olive, cap], (74, 66), 53 + at.side, loose=0.42, shade=0.5, where=on)
        crust = lay(np.tile(rgb('#c98a42'), (len(x), 1)), rgb('#6e3a12'), ease(0.05, 0.5, noise(q + 90, 26, 3)))
        return lay(c, crust, np.maximum(m.band, ease(3, -3, at.l - 278 - 14 * noise(q, 30))))


class Bare(Printed):
    """He forgot them: boxers with hearts, hairy legs and socks, all of it printed"""
    def print(self, c, at, m, x, y):
        q, f = at.start, 125 * at.side
        knee = np.hypot((x - f) / 48, (y - 508) / 40)
        c = c * (1 + 0.12 * noise(q, 60, 3))[:, None]
        c = lay(c, rgb('#c9705a'), 0.40 * ease(1.25, 0.3, knee) + 0.16 * ease(0.2, 0.7, noise(q + 200, 50, 2)))
        c = c * (1 - 0.22 * groove(knee - 1.05, 0.13) * (y < 512))[:, None]
        # Hair, short and mostly down
        dice, hair = np.random.default_rng(70 + at.side), Print(680, 560)
        for _ in range(5200):
            hx, hy = dice.uniform(-335, 335), dice.uniform(290, 790)
            if np.hypot((hx - f) / 46, (hy - 508) / 38) < 1 or dice.uniform() > (1.0 if hy < 480 else 0.45):
                continue
            t, long_ = np.radians(-90 + dice.normal(0, 24)), dice.uniform(6, 14)
            bend = t + dice.uniform(-0.5, 0.5)
            mx, my = hx + np.cos(t) * long_ / 2, hy + np.sin(t) * long_ / 2
            hair.line('#2c1a11', 0.95, hx, hy - 540, mx, my - 540, mx + np.cos(bend) * long_ / 2, my + np.sin(bend) * long_ / 2 - 540)
        stamp(c, x, y, hair, 0, 540)
        if at.side > 0:                      # a plaster on the knee
            stamp(c, x, y, Print(62, 24).box('#ff5fa8', 0, 0, 60, 20, 9).box('#ffd9ea', 0, 0, 20, 17, 1).star('#ff5fa8', 0, 0, 6), 150, 512, 24, shade=0.35)
        else:                                # and what he had done on holiday
            stamp(c, x, y, Print(74, 66).heart('#26304a', 0, 2, 29).heart('#b5202c', 0, 2, 26).box('#26304a', 0, 1, 68, 18, 2).box('#e9dcc0', 0, 1, 65, 15, 2).text('#26304a', 'MUM', 0, 1, 10, 0.05), f, 676, 6)
        boxers = ease(0.7, -0.7, 748 + 5 * np.sin(x / 40) - y)
        cloth = np.tile(rgb('#f3efe9'), (len(x), 1))
        strewn(cloth, x, y, [Print(34, 34).heart('#d6203a', 0, 0, 13)], (46, 36), 8, turn=22, loose=0.08, low=735)
        hem = y - 748 - 5 * np.sin(x / 40)
        cloth = lay(cloth, rgb('#d6203a'), within(hem, 0, 9, 0.7))
        c = c * (1 - 0.5 * within(hem, -10, 0, 6) * (hem < 0))[:, None]
        c = lay(c, cloth, boxers)
        c = lay(c, rgb('#d6203a'), m.band * (y > 900))
        sock = lay(np.tile(rgb('#efece4'), (len(x), 1)), rgb('#1f4fa8'), np.maximum(within(y, 270, 279, 0.6), within(y, 288, 297, 0.6)))
        return lay(c * (1 - 0.35 * within(y, 306, 312, 4))[:, None], sock, y < 306)


class Banana(Printed):
    """Ripe, with its stalks at the boots and the sticker still on"""
    def print(self, c, at, m, x, y):
        ridge = np.abs((x / 74 + 0.12 * np.sin(y / 150)) % 1 - 0.5) * 74
        c = lay(c, rgb('#d99a10'), 0.75 * groove(ridge, 5) + 0.25 * ease(0, 0.6, noise(at.start, 80, 2)))
        c = lay(c, rgb('#8fae2a'), ease(420, 270, y + 40 * noise(at.start, 60)) * 0.9)
        q = np.stack([x, y * 0.42, np.full(len(x), 60.0 * at.side)], 1)
        c = lay(c, rgb('#5a3510'), ease(0.36, 0.46, noise(q, 9, 2)) * ease(-0.2, 0.3, noise(q + 500, 60, 2)) * ease(300, 420, y))
        c = lay(c, rgb('#4a2c0e'), ease(0.52, 0.60, noise(q + 900, 30, 3)) * 0.9 * ease(300, 420, y))
        sticker = Print(76, 56).oval(PAPER, 0, 0, 37, 27).oval('#1746a2', 0, 0, 34.5, 24.5).oval('#ffd21a', 0, 0, 31, 21).oval('#1746a2', 0, 0, 30, 20).text('#ffd21a', 'RATOS', 0, 5, 10.5, 0.07).text(PAPER, 'EXTRA QUICK', 0, -7, 5, 0.05)
        if at.side > 0:
            stamp(c, x, y, sticker, 122, 690, -14, shade=0.4)
        return lay(c, rgb('#54401c'), m.band)


class Cardboard(Printed):
    """The box the last pair came in"""
    def print(self, c, at, m, x, y):
        c = c * (0.93 + 0.07 * np.sin(x * 2 * np.pi / 7) + 0.10 * noise(at.start, 5))[:, None]
        c = lay(c, rgb('#8a6237'), ease(0.35, 0.6, noise(at.start + 60, 40, 3)) * 0.35)
        ink = '#33241a'
        up = Print(70, 78).poly(ink, -20, 34, -34, 10, -26, 10, -26, -24, -14, -24, -14, 10, -6, 10).poly(ink, 20, 34, 6, 10, 14, 10, 14, -24, 26, -24, 26, 10, 34, 10).box(ink, 0, -33, 66, 5)
        glass = Print(50, 78).poly(ink, -18, 34, 18, 34, 14, 8, 4, 0, 4, -26, 15, -32, -15, -32, -4, -26, -4, 0, -14, 8).poly('#b98a55', 4, 36, -3, 22, 3, 18, -2, 8, 8, 20, 2, 24, 9, 36)
        fragile = Print(150, 46).box('#c21f1f', 0, 0, 146, 42, 3).box('#efe4d0', 0, 0, 139, 35, 2).text('#c21f1f', 'FRAGILE', 0, 0, 21, 0.09, wide=124)
        dice, code = np.random.default_rng(4), Print(84, 52, PAPER)
        k = -36.0
        while k < 35:
            w = dice.choice([0.9, 1.8, 2.7]); code.box(BLACK, k + w / 2, 5, w, 32); k += w + dice.choice([1.2, 2.2])
        code.text(BLACK, '7 62 0039 1911', 0, -18, 6, 0.02)
        f = 122 * at.side
        # Tape of a parcel, brown and shiny
        for l, slope in ((604, 0.04), (322, -0.06)):
            d = y - l - slope * x
            c = c * (1 - 0.35 * within(np.abs(d), 27, 29, 3))[:, None]
            c = lay(c, rgb('#c89a55') * (0.92 + 0.12 * noise(np.stack([x * 0.15, y, x * 0], 1), 8))[:, None], within(d, -26, 26, 0.6) * 0.92)
        if at.side > 0:
            stamp(c, x, y, fragile, f, 718, 8); stamp(c, x, y, up, f, 440); stamp(c, x, y, code, -f, 720, 90, shade=0.3)
        else:
            stamp(c, x, y, up, f, 712); stamp(c, x, y, glass, f, 440); stamp(c, x, y, fragile, -f, 700, -6)
        return c


class Cow(Printed):
    """Black patches on white, pink where a cow is pink"""
    def print(self, c, at, m, x, y):
        k = noise(at.start * [1, 0.8, 1] + (0 if at.side > 0 else 400), 105, 2) + 0.05 * noise(at.start, 12, 2)
        c = lay(c, rgb('#17151a'), ease(0.17, 0.195, k))
        return lay(c, rgb('#eb9aa6'), m.band)


class Wool(Skin):
    """Cloth of suits. pattern(at, x) = a colour over `base`, x = mm from the crease. stripe = (colour, half its width, mm) of a braid along the side seam"""
    rub, stripe, steel = 0.12, None, np.array([0.50, 0.50, 0.52])

    def cloth(self, at, m):
        c = np.tile(self.base, (len(at.a), 1)) * (1 + 0.10 * m.twill)[:, None]
        c = self.pattern(c, at, self.cut.grain(at))
        if self.stripe and not at.belt:
            colour, half = self.stripe
            d = np.abs(at.a) - half
            braid = np.asarray(colour) * (0.85 + 0.25 * np.sin(at.l * 2 * np.pi / 3.2 + np.abs(at.a) * 1.2))[:, None]
            c = lay(c * (1 - 0.4 * np.exp(-np.abs(d) / 1.5))[:, None], braid, ease(0.5, -0.5, d))
        return c

    def pattern(self, c, at, x):
        return c


class DyedWool(Wool):
    dyed = True


class Pinstripe(Wool):
    """Upright lines, each a row of white threads"""
    def pattern(self, c, at, x):
        line_ = ease(0.9, 0.35, np.abs((x / 14 + 0.5) % 1 - 0.5) * 14)
        return lay(c, self.ink, line_ * (0.75 + 0.25 * np.sin(at.l * 2 * np.pi / 2.7)))


class Herringbone(Wool):
    """Columns of 14 mm whose slanting lines turn at each, of thick yarn with flecks"""
    def pattern(self, c, at, x):
        column = np.floor(x / 14)
        way = np.where(column % 2 > 0, 1, -1) * (x - (column + 0.5) * 14)
        k = ease(-0.4, 0.4, np.sin((at.l + 1.3 * way) * 2 * np.pi / 8.0))
        c = lay(c, self.ink, k * 0.9)
        c = c * (1 + 0.30 * noise(at.p, 3.5) + 0.12 * noise(at.p + 50, 9))[:, None]
        return lay(c, self.fleck, ease(0.62, 0.8, noise(at.p + 900, 4.5)) * 0.6)


class Terrain(Skin):
    """Camouflage for every kind of land: soft olive and brown one over another, with small twigs in the darkest and the palest colour"""
    def cloth(self, at, m):
        ground, olive, brown, sand = self.colours
        if at.belt:
            return np.tile(self.belt, (len(at.a), 1))
        p = at.start * [0.8, 1.35, 0.8] + (0 if at.side > 0 else 900)
        p = p + np.stack([noise(p + 70 * i, 40, 2) for i in range(3)], 1) * 10
        c = np.tile(ground, (len(at.a), 1))
        c = lay(c, olive, ease(0.0, 0.16, noise(p, 120, 2)) * (0.72 + 0.28 * ease(0, 0.3, noise(p + 40, 30))))
        c = lay(c, (olive + brown) / 2, ease(0.22, 0.27, noise(p + 200, 74, 2)))
        c = lay(c, brown, ease(0.24, 0.40, noise(p + 520, 96, 2)) * 0.85)
        c = lay(c, sand, ease(0.34, 0.38, noise(p * [1, 1.5, 1] + 810, 52, 2)) * 0.9)
        twig = noise(p * [0.8, 2.6, 0.8] + 1200, 40, 2)
        c = lay(c, brown * 0.62, ease(0.44, 0.48, twig))
        return lay(c, sand, ease(0.44, 0.48, noise(p * [0.8, 2.6, 0.8] + 1700, 34, 2)))


class Shadow(Skin):
    """Black on black: small squares that are seen only from near"""
    def cloth(self, at, m):
        q = np.stack([(np.floor(at.a / 7) + 0.5) * 7, (np.floor(at.l / 7) + 0.5) * 7, np.full(len(at.a), 70.0 + 300 * at.side)], 1)
        k = ease(0.0, 0.02, noise(q, 70, 3)) * 0.35 + ease(0.3, 0.32, noise(q + 400, 48, 3)) * 0.45
        return self.base * (1 + k * (not at.belt))[:, None]


WHITE = rgb('#ece7dc')
SKINS = {
    'cargo': Dyed(CARGO), 'digital': Digital(CARGO, colours=[rgb(c) for c in ('#8b8f86', '#5e6a5b', '#3a4540', '#1f2523')], belt=rgb('#2a2f2b')), 'tiger': Tiger(CARGO, colours=[rgb(c) for c in ('#8c8358', '#5f6a3c', '#17170f', '#4a3a22')], belt=rgb('#1a1a14')),
    'operator': Dyed(OPERATOR, accent=np.full(3, 0.085)), 'hunter': Hexes(OPERATOR, rgb('#2b2e33'), accent=rgb('#e0571a'), thread=rgb('#e0571a')),
    'jeans': Jeans(DENIM, rgb('#1d2b4a'), pale=rgb('#8fa8c4'), washed=0.55, thread=rgb('#c98236'), belt=rgb('#4a2c18')), 'ripped': Jeans(DENIM, rgb('#17181b'), pale=rgb('#83868b'), washed=0.42, ripped=1.0, thread=rgb('#3a3b3e'), belt=rgb('#121213')),
    'joggers': Dyed(JOGGERS, accent=np.full(3, 0.75)), 'track': Track(JOGGERS, rgb('#15171c'), stripes=[rgb('#e8e8e6'), rgb('#c01f1f')]), 'bones': Bones(JOGGERS, rgb('#121214'), ink=rgb('#ddd6c2'), accent=rgb('#ddd6c2')), 'flames': Flames(JOGGERS, rgb('#131214'), accent=rgb('#f58a12')),
    'tartan': Checks(JOGGERS, rows=[('#8e1414', 46), ('#12301c', 16), ('#8e1414', 7), ('#12301c', 26), ('#e6dcc0', 3), ('#12301c', 26), ('#8e1414', 7), ('#12301c', 16), ('#8e1414', 20), ('#d8a92e', 3), ('#8e1414', 20)], rub=0.2),
    'nordic': Knitted(JOGGERS, rgb('#8f1518'), cuffs=rgb('#14402a'), rub=0.2, bands=[(BARS, WHITE, 2), (ZIGZAG, WHITE, 2), (BARS, WHITE, 2), (TREE, rgb('#1c5a38'), 4), (DOTS, WHITE, 3), (BARS, WHITE, 2), (ZIGZAG, WHITE, 2), (FLAKE, WHITE, 5), (DOTS, WHITE, 4)]),
    'contestant': Contestant(OPERATOR, rgb('#ffc916'), accent=rgb('#1b1c21'), thread=rgb('#f4f1e8'), belt=rgb('#12a9b8'), rub=0.15), 'grandprix': GrandPrix(OPERATOR, rgb('#e9e6de'), accent=rgb('#1a1b20'), belt=rgb('#c8141c'), rub=0.15), 'hologram': Hologram(OPERATOR, rgb('#c8c8d8'), accent=rgb('#23232b'), belt=rgb('#dcdce6'), rub=0.3),
    'caution': Caution(CARGO, rgb('#2b2c30'), belt=rgb('#d9ae00')), 'cardboard': Cardboard(CARGO, rgb('#b98a55'), belt=rgb('#a77a3f'), hard=rgb('#5e4326'), rub=0.2), 'disco': Disco(DENIM, rgb('#9a9ca4'), belt=rgb('#e8e8ee'), rub=0.1),
    'cow': Cow(JOGGERS, rgb('#ece8e0'), ground=rgb('#eb9aa6'), rub=0.1), 'ducks': Ducks(JOGGERS, rgb('#58b4dc'), ground=rgb('#ffd21a'), rub=0.15), 'banana': Banana(JOGGERS, rgb('#f7cc22'), ground=rgb('#54401c'), rub=0.1), 'arcade': Arcade(JOGGERS, rgb('#1a0f33'), ground=rgb('#19e3ff'), rub=0.2),
    'cash': Cash(JOGGERS, rgb('#1d3a26'), ground=rgb('#d8b84a'), rub=0.15), 'pizza': Pizza(JOGGERS, rgb('#f2b844'), ground=rgb('#efe2c8'), rub=0.15), 'bare': Bare(JOGGERS, rgb('#d9a07c'), ground=rgb('#f3efe9'), rub=0.08),
    # The serious line. Colours are agreed with the tops, hats and boots of the same names
    'suit': DyedWool(SUIT, np.full(3, GREY)), 'agent': Wool(SUIT, np.array([0.012, 0.013, 0.017])), 'pinstripe': Pinstripe(SUIT, np.array([0.010, 0.014, 0.030]), ink=np.array([0.10, 0.11, 0.13])),
    'tweed': Herringbone(SUIT, np.array([0.075, 0.048, 0.026]), ink=np.array([0.13, 0.092, 0.055]), fleck=np.array([0.17, 0.075, 0.025]), steel=np.array([0.36, 0.26, 0.12])),
    'gala': Wool(SUIT, np.array([0.007, 0.007, 0.009]), stripe=(np.array([0.030, 0.030, 0.036]), 9)), 'parade': Wool(SUIT, np.array([0.022, 0.030, 0.016]), stripe=(np.array([0.30, 0.19, 0.055]), 10), steel=np.array([0.55, 0.38, 0.14])),
    'field': Terrain(CARGO, colours=[np.array(c) for c in ((0.26, 0.20, 0.115), (0.105, 0.105, 0.050), (0.075, 0.043, 0.022), (0.42, 0.34, 0.215))], belt=np.array([0.20, 0.135, 0.070]), thread=np.array([0.20, 0.135, 0.070]), hard=np.array([0.06, 0.045, 0.028])),
    'covert': Shadow(OPERATOR, np.array([0.016, 0.017, 0.019]), accent=np.array([0.010, 0.010, 0.011]), belt=np.array([0.010, 0.010, 0.011]), hard=np.array([0.014, 0.014, 0.016]), rub=0.5),
}
