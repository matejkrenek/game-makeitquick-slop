"""Boots for boots.py: cuts = what they are made of, skins = a cut with a paint. All patterns are our own drawings.
A cut has shape() -> its distance field, where(p, n) -> Points, height(at) -> mm of panels, stitches and leather over it, deep(at, h) -> occlusion of its own, matter(at, h) -> roughness and metal, spots(at) -> below. All skins of a cut share its normals.
Seams are `Curve`: a few points on the boot, a smooth line laid on it. Every point of the boot knows how far from it and how far along it is, so panels have edges and stitches run along them.
A skin has paint(at, height) -> colour of every point, linear. The names for the player and `dyed` are once more in duel/boots.js.
Skins with dyed=True are light grey and take four colours by the picture boots-cut-<cut>-spots.webp: black = the colour the player chose, red = rubber, green = laces and thread, blue = metal and the inside. The others stay as they are.
"""
import numpy as np
from scipy import ndimage
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
from skimage import measure

from mask_skins import noise, over

FINE = 1.25                                  # mm of the field
SPOTS = 'spots'
GREY = 0.6                                   # what a colour of the player multiplies, WHITE of 3d/dye.js
SHAFT = np.array([197.3, 0, -11.1])          # the middle of the shaft, as in fighter.py
HIGH, HEM = 226, 180                         # mm, the top of every boot, over HEM it is under the trousers
ease = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((np.asarray(x) - a) / (b - a), 0, 1))
within = lambda x, a, b, soft: ease(a - soft, a, x) * ease(b + soft, b, x)
groove = lambda d, wide: np.exp(-(d / wide) ** 2)
unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9)


def both(*fields, k=3.0):
    """Only what is in all of them, with an edge rounded by k mm."""
    out = fields[0]
    for f in fields[1:]:
        h = np.clip(0.5 + 0.5 * (out - f) / k, 0, 1)
        out = f * (1 - h) + out * h + k * h * (1 - h)
    return out


either = lambda *fields, k=3.0: -both(*[-f for f in fields], k=k)


class Smooth:
    def __init__(self, d):
        self.d = ndimage.spline_filter(np.clip(d, -12, 12), order=3, output=np.float32)


class Box:
    """The space around the right boot as a grid."""
    def __init__(self, front):
        self.low = np.array([134.0, -20, front])
        self.x, self.y, self.z = (a.astype(np.float32) for a in np.meshgrid(*[np.arange(a, b, FINE) for a, b in zip(self.low, (278, 236, 80))], indexing='ij'))

    def smooth(self, d):
        return Smooth(d)

    def sample(self, d, p):
        at = (np.asarray(p) - self.low).T / FINE
        return ndimage.map_coordinates(d.d, at, order=3, mode='nearest', prefilter=False) if isinstance(d, Smooth) else ndimage.map_coordinates(d, at, order=1, mode='nearest')

    def slope(self, d, p, e=1.5):
        return unit(np.stack([self.sample(d, p + np.eye(3)[i] * e) - self.sample(d, p - np.eye(3)[i] * e) for i in range(3)], 1))

    def even(self, d):
        """The field in mm: as steep everywhere as a distance"""
        g = np.sqrt(sum(a ** 2 for a in np.gradient(d.astype(np.float32), FINE)))
        return (d / np.maximum(g, 0.35)).astype(np.float32)

    def near(self, d, far):
        """Places of the grid within `far` mm of the surface: their indices and points"""
        i = np.nonzero(np.abs(d) < far)
        return i, np.stack([self.x[i], self.y[i], self.z[i]], 1).astype(float)


class Curve:
    """A line on the surface through points: how far from it, on which side and how far along it something is, mm"""
    STEP = 0.4

    def __init__(self, cut, points, inside=None, closed=False, lay=True, soft=5):
        p = np.array(points, float)
        if closed:
            p = np.concatenate([p, p[:1]])
        t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        line = self._even(np.stack([np.interp(np.arange(0, t[-1], self.STEP), t, p[:, i]) for i in range(3)], 1))
        if soft:
            line = ndimage.gaussian_filter1d(line, soft / self.STEP, axis=0, mode='wrap' if closed else 'nearest')
        field = cut.base
        if lay:
            for _ in range(6):
                line = line - cut.box.slope(field, line, 1.5) * np.clip(cut.box.sample(field, line), -4, 4)[:, None]
            line = ndimage.gaussian_filter1d(line, 1.5 / self.STEP, axis=0, mode='wrap' if closed else 'nearest')
        self.line = self._even(line)
        self.way = unit(np.gradient(self.line, axis=0))
        self.up = cut.box.slope(field, self.line, 1.5)
        self.side = unit(np.cross(self.up, self.way))
        self.long = len(self.line) * self.STEP
        self.tree = cKDTree(self.line)
        if inside is not None and self.of(np.array([inside], float))[0][0] < 0:
            self.side = -self.side

    def _even(self, p):
        t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        s = np.arange(0, t[-1], self.STEP)
        return np.stack([np.interp(s, t, p[:, i]) for i in range(3)], 1)

    def of(self, q):
        _, i = self.tree.query(q, workers=-1)
        v = q - self.line[i]
        along = (v * self.way[i]).sum(1)
        far = np.linalg.norm(v - self.way[i] * along[:, None], axis=1)
        beyond = np.where((i == 0) | (i == len(self.line) - 1), np.abs(along), 0)
        return np.hypot(far, beyond) * np.where((v * self.side[i]).sum(1) < 0, -1, 1), i * self.STEP + along


class Points:
    """p, n = the point and its normal, kind = which part it belongs to, over[part] = mm from that part, of(name) = the distance and the way along a curve of the cut"""
    def __init__(self, cut, p, n):
        self.cut, self.p, self.n, self.x, self.y, self.z = cut, p, n, *p.T
        self.over = {k: cut.box.sample(f, p) for k, f in cut.parts.items()}
        self.names = list(self.over)
        self.kind = np.argmin(np.stack(list(self.over.values())), 0)
        self._curves = {}
        self.out = np.sign(self.x - cut.middle(self.z))
        self.low = self.y - cut.spring(self.z)       # mm over the ground of the foot, whose toes are up a little

    def of(self, name):
        if name not in self._curves:
            self._curves[name] = self.cut.curves[name].of(self.p)
        return self._curves[name]

    def on(self, *names):
        return np.isin(self.kind, [self.names.index(k) for k in names if k in self.names]).astype(float)

    def cloth(self):
        """Two ways along the surface for threads: around the boot and up it, from above at the toes"""
        if not hasattr(self, '_cloth'):
            top = ease(0.62, 0.72, np.abs(self.n[:, 1]))
            front = ease(0.62, 0.72, np.abs(self.n[:, 2])) * (1 - top)
            self._cloth = [(self.z, self.y, 1 - top - front), (self.x, self.y, front), (self.x, self.z, top)]
        return self._cloth

    def lace(self):
        """How far along a lace and around it, radians"""
        if not hasattr(self, '_lace'):
            tree, line, way, long_ = self.cut.cords
            _, i = tree.query(self.p, workers=-1)
            v = self.p - line[i]
            a = np.cross(way[i], [0, 0, 1.0]); a = unit(a); b = np.cross(way[i], a)
            self._lace = long_[i] + (v * way[i]).sum(1), np.arctan2((v * a).sum(1), (v * b).sum(1))
        return self._lace


# --- Seams and materials, all in mm
def stitched(d, along, rows, step=3.1):
    """Rows of stitches at these mm from an edge: height and where the thread lies"""
    h, t = 0, 0
    for r in rows:
        u = (along / step) % 1
        on = within(u, 0.17, 0.83, 0.13)
        thread = ease(0.62, 0.25, np.abs(d - r + 0.12 * (u - 0.5))) * on
        h = h + 0.42 * thread - 0.30 * groove(d - r, 0.95) - 0.40 * groove(d - r, 0.5) * (1 - on)
        t = np.maximum(t, thread)
    return h, t


def panel(d, along, thick=1.2, rows=(2.4, 4.6)):
    """A piece sewn over another one, d = mm inside of its edge"""
    h, t = stitched(d, along, rows)
    return thick * ease(-0.35, 0.30, d) + 0.25 * within(d, 0.2, 1.0, 0.8) - 0.35 * groove(d + 0.7, 0.5) + h, t


def leather(at, coarse=1.0):
    """Pores and fine wrinkles"""
    p = at.p * [1, 1, 1]
    return coarse * (0.085 * (1 - 2 * np.abs(noise(p, 2.1))) + 0.07 * noise(p + 31, 1.15) - 0.14 * ease(0.40, 0.75, noise(p + 77, 1.9)))


def creased(at):
    """Lines where the leather bends: over the toes and at the ankle"""
    ball = within(at.z, -158, -112, 16) * ease(18, 45, at.y)
    ankle = within(at.y, 92, 140, 18) * ease(40, -30, at.z)
    a = 1 - np.abs(noise(at.p * [0.35, 1, 1.6], 6, 2)) * 3
    b = 1 - np.abs(noise(at.p * [0.35, 1.9, 0.6] + 60, 6, 2)) * 3
    return -0.26 * ease(0.2, 1, a) * ball - 0.17 * ease(0.2, 1, b) * ankle


def woven(at, wide, tall, over_=1):
    """Threads over and under each other: over_ = 1 plain cloth, 2 = basket. 0 to 1"""
    h = 0
    for u, v, share in at.cloth():
        a, b = u / wide, v / tall
        odd = (np.floor(a / over_) + np.floor(b / over_)) % 2
        one, two = np.abs(np.sin(np.pi * a)) ** 0.6 * (0.62 + 0.38 * np.abs(np.sin(np.pi * b / over_))), np.abs(np.sin(np.pi * b)) ** 0.6 * (0.62 + 0.38 * np.abs(np.sin(np.pi * a / over_)))
        h = h + share * np.where(odd > 0.5, one, two * 0.93)
    return h


def braid(at):
    along, turn = at.lace()
    return 0.34 * np.abs(np.sin(np.pi * along / 2.6 + turn)) ** 0.7 * np.abs(np.sin(np.pi * along / 2.6 - turn)) ** 0.7 - 0.18


class Cut:
    """What all cuts share: the foot, the sole and its tread, laces. TOE, HEEL = where it begins and ends, mm"""
    TOE, HEEL, SPRING = -234, 56, 8
    KEYS = (0, 0.05, 0.13, 0.27, 0.45, 0.62, 0.80, 0.93, 1.0)
    OUTER = (214, 233, 246, 255, 254, 246, 239, 235, 226)
    INNER = (190, 172, 161, 156, 160, 169, 170, 173, 184)
    TOPS = (30, 42, 51, 63, 92, 132, 152, 152, 142)
    FRONT, LEG = -254, None                  # where the field begins, and from where to where a boot with something high on its toes becomes the shaft
    FLOOR, WELT, WIDER = -14, 15, 4.5        # the ground, the upper edge of the sole, how much wider it is than the boot

    def __init__(self, name):
        self.name, self._box = name, None

    @property
    def box(self):
        if self._box is None:
            self._box = Box(self.FRONT)
        return self._box

    def spring(self, z):
        return self.SPRING * ease(self.TOE + 95, self.TOE - 25, z) * 1.6

    def middle(self, z):
        k = (np.asarray(z) - self.TOE) / (self.HEEL - self.TOE)
        return np.interp(k, self.KEYS, (np.array(self.OUTER) + self.INNER) / 2)

    def foot(self):
        q = self.box
        y = q.y - self.spring(q.z)
        k = np.clip((q.z - self.TOE) / (self.HEEL - self.TOE), 0, 1)
        curve = lambda ys: PchipInterpolator(self.KEYS, ys)(k).astype(np.float32)
        outer, inner, top = curve(self.OUTER), curve(self.INNER), curve(self.TOPS)
        middle, wide = (outer + inner) / 2, (outer - inner) / 2
        # The ridge of the instep is nearer to the big toe
        lean = 5 * ease(20, 90, y) * ease(self.TOE + 20, self.TOE + 110, q.z)
        side = np.abs(q.x - middle + lean) / wide
        body = ((side ** 2.5 + (np.maximum(y - 6, 0) / (top - 6)) ** 2.3) ** (1 / 2.4) - 1) * np.minimum(wide, top) * 0.85
        ends = np.maximum(self.TOE + 0.10 * np.maximum(y - 22, 0) - q.z, q.z - self.HEEL + 0.10 * np.maximum(y - 45, 0) + 3 * ease(28, 0, y))
        return both(body, ends, 2 - y, k=18), y

    def shaft(self, rx=(35, 37, 38.5, 41, 44, 44.5), front=(-66, -72, -68, -64, -63.5, -64), back=(52, 41, 35, 37, 41, 42)):
        """An upright tube, given at 40, 90, 130, 170, 215 and 236 mm: half its width and where its front and back are"""
        q, at = self.box, (40, 90, 130, 170, 215, 236)
        curve = lambda ys: PchipInterpolator(at, ys)(np.clip(q.y, 40, 236)).astype(np.float32)
        rx, front, back = curve(rx), curve(front), curve(back)
        cx, cz, rz = np.interp(q.y, [40, 130, 226], [203, 199, SHAFT[0]]).astype(np.float32), (front + back) / 2, (back - front) / 2
        return (((np.abs(q.x - cx) / rx) ** 2.15 + (np.abs(q.z - cz) / rz) ** 2.15) ** (1 / 2.15) - 1) * 42

    def upper(self):
        foot, self.y = self.foot()
        return self.box.even(either(foot, both(self.shaft(), 36 - self.box.y, k=2), k=30))

    def slim(self, d):
        """Room for the trousers"""
        q = self.box
        room = (np.sqrt(((q.x - SHAFT[0]) / 46.5) ** 2 + ((q.z - SHAFT[2]) / 55.5) ** 2) - 1) * 48
        return np.maximum(d, np.where(q.y > HEM, room, np.where(q.y > HEM - 14, room - (HEM - q.y) * 0.9, -99)))

    # --- Points on the boot, for curves
    def cast(self, start, way, far=130):
        p = np.array(start, float) + np.arange(0, far, 0.5)[:, None] * unit(np.array(way, float))
        d = self.box.sample(self.base, p)
        return p[np.argmax(d < 0.4)]

    def s(self, side, z, y):
        """From the side: 1 = the outer one"""
        return self.cast((self.middle(z) + side * 72, y, z), (-side, 0, 0))

    def t(self, x, z):
        return self.cast((x, 190, z), (0, -1, 0), 200)

    def f(self, x, y):
        """From the front and above, across the instep"""
        return self.cast((x, y + 55, -120 - 55), (0, -0.7, 0.7), 260)

    def r(self, angle, y):
        """Around the shaft, 0 = the front, 90 = outside, 180 = behind"""
        a = np.radians(angle)
        way = np.array([np.sin(a), 0, -np.cos(a)])
        return self.cast(SHAFT + [0, y, 0] + way * 90, -way)

    # --- The sole
    def outline(self, wider):
        """mm outside of the boot seen from above, one more dimension for the height"""
        q = self.box
        flat = self.d_upper[:, int((22 - q.low[1]) / FINE), :] < 0
        flat = ndimage.gaussian_filter(flat.astype(float), 3) > 0.5
        d = (ndimage.distance_transform_edt(~flat) - ndimage.distance_transform_edt(flat)) * FINE
        self.plan = ndimage.gaussian_filter(d, 1.6).astype(np.float32)
        return self.plan[:, None, :] - wider

    def rim(self, wider, y):
        """A line around the sole"""
        line = max(measure.find_contours(self.plan, wider), key=len) * FINE + [self.box.low[0], self.box.low[2]]
        z = line[:, 1]
        return np.stack([line[:, 0], y + self.spring(z), z], 1)[:-1]

    def lugs(self, deep=6.0, step=20, wide=4.6):
        """Grooves of the tread: chevrons to both sides of a line in the middle, and the place in front of the heel"""
        q = self.box
        across = q.x - self.middle(q.z).astype(np.float32)
        lug = np.abs(((q.z + 0.5 * np.abs(across)) / step) % 1 - 0.5) * step - wide / 2
        ring = np.abs(np.abs(across) - 15) - 1.7
        cut_ = np.minimum(lug, np.where(np.abs(across) < 15, 9, ring))
        return np.maximum(cut_, self.y - self.FLOOR - deep)

    def sole(self):
        """Welt, side and tread"""
        y, q = self.y, self.box
        plan = self.outline(self.WIDER)
        heel = ease(-46, -52, q.z) * ease(-112, -96, q.z)            # the arch in front of the heel is higher
        side = plan + 1.6 * groove(y - 6.5, 1.3) - 0.8 * within(y, 9, 14, 0.8) + 0.07 * (y - self.FLOOR)
        sole = both(side, y - self.WELT, self.FLOOR + 7 * heel - y, k=2.2)
        return both(sole, -self.lugs(), k=1.0)

    # --- Laces
    def rows(self, count, low, high, x=(204, 197.5)):
        """Points up the middle of the boot at the same distances: low, high = heights of the first and the last"""
        line = np.array([self.f(np.interp(y, [low, high], x), y) for y in np.linspace(low, high, 60)])
        t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
        return np.stack([np.interp(np.linspace(0, t[-1], count), t, line[:, i]) for i in range(3)], 1)

    def eyelets(self, rows, wide):
        """For every row the point on the left and on the right, `wide` mm from the middle"""
        out = []
        for i, m in enumerate(rows):
            w = wide[0] + (wide[1] - wide[0]) * i / (len(rows) - 1)
            pair = []
            for s in (-1, 1):
                p = m + [s * w, 0, 0]
                for _ in range(8):
                    p = p - self.box.slope(self.base, p[None], 1.5)[0] * np.clip(self.box.sample(self.base, p[None])[0], -3, 3)
                pair.append(p)
            out.append(pair)
        return out

    def cord(self, points, r, lift=None):
        """A lace through points that lies on the boot. lift = mm it is held over it at each of them"""
        p = np.array(points, float)
        t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        s = np.arange(0, t[-1], 0.4)
        way = PchipInterpolator(t, p)(s)
        lift = np.zeros(len(s)) if lift is None else np.interp(s, t, lift)
        for _ in range(4):
            d = self.box.sample(self.solid, way)
            way = way + self.box.slope(self.solid, way, 1.5) * np.clip(r * 0.7 + lift - d, 0 if lift.max() > 3 else -2, 4)[:, None]
            way = ndimage.gaussian_filter1d(way, 3, axis=0, mode='nearest')
        self.lines.append(way)
        return way

    def lace(self, eyes, r=2.0, bow=False):
        """Crossed laces: a straight one at the bottom, then one over the other. bow = how they end"""
        self.lines = []
        inner = [[p + unit((b - a)[None])[0] * k * 2 for p, k in ((a, 1), (b, -1))] for a, b in eyes]
        self.cord([eyes[0][0], (eyes[0][0] + eyes[0][1]) / 2, eyes[0][1]], r)
        for i in range(len(eyes) - 1):
            for s in (0, 1):
                a, b = eyes[i][s], eyes[i + 1][1 - s]
                over_ = 2.4 if s == i % 2 else 0
                self.cord([a, inner[i][s], (a + b) / 2, inner[i + 1][1 - s], b], r, [0, 0.6, over_, 0.6, 0])
        if bow:
            a, b = eyes[-1]
            m = (a + b) / 2 + [0, 2, -4]
            self.cord([a, m], r, [0, 1]); self.cord([b, m], r, [0, 1])
            for s in (-1, 1):
                self.cord([m, m + [s * 14, 7, -3], m + [s * 30, 0, 6], m + [s * 27, -11, 5], m + [s * 12, -5, -3], m], r, [1.5, 3.2, 2.0, 0.6, 1.5, 2.6])
                self.cord([m, m + [s * 9, -12, -2], m + [s * 17, -30, -4], m + [s * 20, -46, -8]], r, [1.5, 1.2, 0.8, 0.3])
            self.knot = m
        line = np.concatenate(self.lines)
        way = np.concatenate([unit(np.gradient(w, axis=0)) for w in self.lines])
        long_ = np.concatenate([np.arange(len(w)) * 0.4 for w in self.lines])
        self.cords = cKDTree(line), line, way, long_
        d = self.close(line, r, 7)
        if bow:
            q = self.box
            d = either(d, np.sqrt((q.x - self.knot[0]) ** 2 + ((q.y - self.knot[1]) / 0.8) ** 2 + (q.z - self.knot[2] + 1) ** 2) - 4.2, k=1.5)
        return d

    def close(self, line, r, far):
        """The field of something around points"""
        q = self.box
        some = np.zeros(q.x.shape, bool)
        i = np.round((line - q.low) / FINE).astype(int)
        i = i[((i >= 0) & (i < some.shape)).all(1)]
        some[tuple(i.T)] = True
        some = ndimage.binary_dilation(some, iterations=int(far / FINE) + 1)
        out, at = np.full(q.x.shape, 50, np.float32), np.nonzero(some)
        out[at] = cKDTree(line).query(np.stack([q.x[at], q.y[at], q.z[at]], 1), workers=-1)[0] - r
        return out

    def ring(self, p, n, big=3.5, thin=1.2):
        """An eyelet at a point with this normal"""
        q = self.box
        i = tuple(slice(max(int((c - l - 10) / FINE), 0), int((c - l + 10) / FINE)) for c, l in zip(p, q.low))
        v = np.stack([q.x[i] - p[0], q.y[i] - p[1], q.z[i] - p[2]], -1)
        up = v @ n
        d = np.sqrt((np.linalg.norm(v - up[..., None] * n, axis=-1) - big) ** 2 + up ** 2) - thin
        self.metal[i] = np.minimum(self.metal[i], d)

    def hook(self, p, n, side):
        """A hook for laces, open to the side of the boot"""
        out = unit(np.cross(n, [0, 1.0, 0])[None])[0] * side
        points = [p - n, p + n * 3.2, p + n * 4.2 + out * 2.5, p + n * 3.8 + out * 5.5]
        t = np.linspace(0, 3, 40)
        line = np.stack([np.interp(t, range(4), np.array(points)[:, i]) for i in range(3)], 1)
        line = np.concatenate([line + np.array([0, k, 0]) for k in (-1.5, 0, 1.5)])
        self.metal = np.minimum(self.metal, self.close(line, 1.1, 5))

    def hollow(self, d, wall=3.6, low=196):
        """Open above: the boot with its opening, and the room in it"""
        q = self.box
        room = both(d + wall, low - q.y, k=2)
        return np.maximum(both(d, q.y - HIGH - 0.05 * (q.z - SHAFT[2]), k=3), -room), room

    def gather(self, solid, room, **others):
        """Everything together, and which part is where"""
        self.parts = {'upper': solid.astype(np.float32), **{k: v.astype(np.float32) for k, v in others.items()}}
        whole = np.minimum.reduce(list(self.parts.values()))
        self.parts['inside'] = (np.abs(room) - 1.2).astype(np.float32)
        return whole

    def where(self, p, n):
        return Points(self, p, n)

    def tread(self, at):
        """Rubber: moulded grain, dirt lies in it"""
        return 0.05 * noise(at.p, 1.0) + 0.06 * noise(at.p, 3.0)

    def deep(self, at, h):
        return 0.70 + 0.30 * ease(-0.7, 0.25, h - self.level(at))

    def level(self, at):
        """Height without what is fine, to tell what lies in a groove"""
        return 0

    # The last word of every cut: colours of its parts for the player
    def spots(self, at):
        return np.stack([np.maximum(at.on('sole'), self.rubber(at)), np.maximum(at.on('lace'), 0.9 * self.thread(at)), at.on('metal', 'inside')], 1)

    def rubber(self, at):
        return 0


class Combat(Cut):
    """A leather boot with a cap on the toes, eyelets below and hooks above, a padded collar and a deep tread. scales = the leather of a crocodile"""
    scales = False

    def shape(self):
        q = self.box
        self.d_upper = d = self.upper()
        self.base = q.smooth(d)
        s, t, f, r = self.s, self.t, self.f, self.r
        self.curves = {
            'toe': Curve(self, [s(-1, -146, 12), s(-1, -156, 30), t(182, -172), t(205, -178), t(228, -172), s(1, -154, 30), s(1, -142, 12)], t(205, -205)),
            'heel': Curve(self, [s(-1, -8, 12), s(-1, 0, 38), s(-1, 12, 66), r(-150, 90), r(180, 98), r(150, 90), s(1, 12, 66), s(1, 0, 38), s(1, -8, 12)], r(180, 60)),
            'quarter': Curve(self, [s(-1, -62, 12), s(-1, -84, 40), t(180, -118), t(205, -138), t(230, -118), s(1, -84, 40), s(1, -62, 12)], s(1, -20, 60)),
            'gap': Curve(self, [f(183, 232), f(183, 180), f(185, 140), f(190, 104), f(204, 88), f(217, 104), f(213, 140), f(212, 180), f(212, 232)], f(198, 150)),
            'collar': Curve(self, [r(-22, 176), r(-60, 168), r(-120, 160), r(180, 158), r(120, 160), r(60, 168), r(22, 176)], r(180, 200)),
            'back': Curve(self, [r(180, 96), r(180, 140), r(180, 230)]),
        }
        i, p = q.near(d, 9)
        gap, heel, collar = (self.curves[k].of(p)[0] for k in ('gap', 'heel', 'collar'))
        y, z = p[:, 1], p[:, 2]
        more = np.zeros(len(p))
        more += 1.9 * ease(1.2, -1.2, gap) * ease(-20, -18, gap) - 1.7 * ease(-1.0, 2.0, gap)                    # the facing over the tongue
        soft = ease(-1, 3, collar) * ease(-20, -23, gap)
        more += soft * (2.6 * np.sqrt(np.abs(np.sin(np.pi * (collar - 0.5) / 15.5))) - 1.0)                     # three soft rolls behind
        more += 0.8 * ease(-1, 1, heel)
        # Soft leather bends where the foot does
        bend = within(z, -160, -118, 14) * ease(20, 48, y)
        more -= 1.5 * bend * groove(((z + 5 * noise(p, 40) + 0.0022 * (p[:, 0] - 204) ** 2 * 6) % 13) - 6.5, 2.4)
        fold = np.abs(((y + 0.35 * np.abs(z + 10) + 7 * noise(p, 36)) % 19) - 9.5)
        more -= 1.5 * within(y, 104, 140, 16) * ease(-20, -30, gap) * groove(fold, 3.2) * (1 - ease(-4, 4, heel)) * ease(-0.5, 0.45, noise(p + 9, 34)) * ease(30, 0, z)
        more += 0.5 * noise(p, 26, 2)
        d = d.copy(); d[i] -= more
        self.solid_d = d = self.slim(d)
        self.solid = q.smooth(d)
        sole = self.sole()
        eyes = self.eyelets(self.rows(9, 92, 214), (21, 22))
        self.metal = np.full(d.shape, 50, np.float32)
        lace = self.lace(eyes, 1.9)
        for k, pair in enumerate(eyes):
            for side, e in zip((-1, 1), pair):
                e = e + 1.7 * (n := q.slope(self.solid, e[None])[0])
                self.ring(e, n) if k < 5 else self.hook(e, n, side)
        d, room = self.hollow(d)
        self.curves['welt'] = Curve(self, self.rim(self.WIDER - 2.2, self.WELT), closed=True, lay=False, soft=0)
        if self.scales:
            self.scale(d)
        return self.gather(d, room, sole=sole, lace=self.slim(lace), metal=self.slim(self.metal))

    def panels(self, at):
        """Height of all panels and where thread is"""
        if hasattr(at, '_panels'):
            return at._panels
        (toe, a), (heel, b), (quarter, c), (gap, g), (collar, e), (back, k) = (at.of(n) for n in ('toe', 'heel', 'quarter', 'gap', 'collar', 'back'))
        leather_ = at.on('upper')
        tongue = ease(-0.6, 0.2, gap)
        face = gap + 17
        out = []
        out.append(panel(quarter, c, 1.0))
        out.append(panel(toe, a, 1.2, (2.2, 4.4)))
        out.append(panel(heel, b, 1.1))
        h, t = panel(face, g, 1.1); out.append((h * (gap < -8), t * (gap < -8)))
        h, t = stitched(-gap, g, (2.6,)); out.append((h, t))
        h, t = panel(9 - np.abs(back), k, 0.9, (2.0,)); clear = ease(0, 3, -heel) * (at.z > 0); out.append((h * clear, t * clear))
        h, t = stitched(collar, e, (-1.6, -3.6)); clear = ease(-18, -20, gap) * ease(8, 11, np.abs(back)); out.append((h * clear, t * clear))
        under = 1 - tongue
        h = sum(o[0] for o in out) * under
        t = np.max([o[1] for o in out], 0) * under
        at._panels = h * leather_, t * leather_, tongue * leather_
        return at._panels

    def scale(self, d):
        """Middles of scales, large on the toes and small at the sides"""
        q = self.box
        rng = np.random.default_rng(5)
        _, p = q.near(d, 0.9)
        p = p[rng.permutation(len(p))]
        size = 5.5 + 6.5 * ease(0.0, 0.9, self.box.slope(self.base, p)[:, 1]) + 3.0 * ease(20, 45, p[:, 2])
        kept, tree = [], None
        cell = {}
        for a, r in zip(p, size):
            k = tuple((a // 13).astype(int))
            near = [b for i in (-1, 0, 1) for j in (-1, 0, 1) for l in (-1, 0, 1) for b in cell.get((k[0] + i, k[1] + j, k[2] + l), ())]
            if all((a[0] - b[0]) ** 2 + ((a[1] - b[1]) * 1.25) ** 2 + ((a[2] - b[2]) * 0.8) ** 2 > (0.5 * (r + b[3])) ** 2 for b in near):
                cell.setdefault(k, []).append((*a, r)); kept.append(a)
        self.middles = np.array(kept) * [1, 1.25, 0.8]
        self.scaled = cKDTree(self.middles)

    def scaled_at(self, at):
        """mm from the edge of a scale, and which one it is"""
        if not hasattr(at, '_scale'):
            d, i = self.scaled.query((at.p + 0.6 * np.stack([noise(at.p + k, 6) for k in (0, 40, 80)], 1)) * [1, 1.25, 0.8], k=2, workers=-1)
            at._scale = (d[:, 1] - d[:, 0]) / 2 * 1.1, i[:, 0]
        return at._scale

    def fine(self, at):
        if not self.scales:
            return leather(at) + creased(at)
        edge, i = self.scaled_at(at)
        return 0.95 * np.clip(edge / 1.7, 0, 1) ** 0.5 - 0.6 + 0.4 * leather(at) + 0.12 * np.sin(i * 2.4)

    def height(self, at):
        h, thread, tongue = self.panels(at)
        up = at.on('upper')
        h = h + up * (1 - np.minimum(thread * 2, 1)) * (1 - tongue) * self.fine(at)
        h = h + up * tongue * (0.42 * woven(at, 1.5, 1.5) - 0.2)
        d, along = at.of('welt')
        t = stitched(np.abs(d), along, (0,), 4.4)[0] * (at.n[:, 1] > 0.6)
        h = h + at.on('sole') * (self.tread(at) + t)
        h = h + at.on('lace') * braid(at) + at.on('inside') * 0.4 * woven(at, 1.4, 1.4)
        return h

    def thread(self, at):
        d, along = at.of('welt')
        welt = stitched(np.abs(d), along, (0,), 4.4)[1] * (at.n[:, 1] > 0.6) * at.on('sole')
        return np.maximum(self.panels(at)[1], welt)

    def matter(self, at, h):
        """Polished where it is smooth, dull in folds, on the tongue and rubber"""
        _, thread, tongue = self.panels(at)
        rough = 0.44 + 0.10 * noise(at.p, 14, 3) + 0.10 * ease(0.1, 0.8, noise(at.p, 30, 3)) - 0.10 * at.on('upper') * self.shiny(at)
        rough = rough + 0.35 * np.maximum(tongue, thread)
        rough = np.where(at.on('sole') > 0, 0.86, np.where(at.on('lace', 'inside') > 0, 0.92, rough))
        metal = at.on('metal')
        return np.clip(np.where(metal > 0, 0.36 + 0.08 * noise(at.p, 3), rough), 0.2, 1), metal

    def shiny(self, at):
        return np.maximum(ease(0, 6, at.of('toe')[0]), ease(0, 6, at.of('heel')[0]))


class Croc(Combat):
    scales = True


class Tactical(Cut):
    """A light one: suede below, coarse nylon above, a bumper of rubber, straps to the laces, a thick soft sole and a zip inside"""
    SPRING, WELT, WIDER = 10, 19, 4
    TOPS = (28, 40, 48, 59, 88, 128, 150, 150, 140)

    def shape(self):
        q = self.box
        self.d_upper = d = self.upper()
        self.base = q.smooth(d)
        s, t, f, r = self.s, self.t, self.f, self.r
        self.curves = {
            'bumper': Curve(self, [s(-1, -138, 14), s(-1, -160, 31), t(180, -197), t(205, -206), t(228, -196), s(1, -158, 31), s(1, -132, 14)], s(1, -190, 22)),
            'suede': Curve(self, [t(205, -146), t(226, -138), s(1, -104, 56), s(1, -66, 44), s(1, -26, 62), r(142, 96), r(180, 108), r(-142, 96), s(-1, -26, 62), s(-1, -66, 44), s(-1, -104, 56), t(182, -138)], t(205, -190), closed=True),
            'outer': Curve(self, [s(1, -50, 12), s(1, -56, 60), s(1, -58, 96), f(212, 134)]),
            'inner': Curve(self, [s(-1, -50, 12), s(-1, -58, 60), s(-1, -60, 96), f(184, 134)]),
            'gap': Curve(self, [f(184, 232), f(184, 180), f(186, 140), f(191, 102), f(204, 84), f(217, 102), f(212, 140), f(211, 180), f(211, 232)], f(198, 150)),
            'collar': Curve(self, [r(-24, 182), r(-60, 172), r(-120, 160), r(180, 156), r(120, 160), r(60, 172), r(24, 182)], r(180, 200)),
            'zip': Curve(self, [s(-1, 2, 66), r(-104, 110), r(-104, 160), r(-104, 230)]),
        }
        i, p = q.near(d, 9)
        gap, suede, collar, bumper = (self.curves[k].of(p)[0] for k in ('gap', 'suede', 'collar', 'bumper'))
        y, z = p[:, 1], p[:, 2]
        more = 1.8 * ease(1.2, -1.2, gap) * ease(-17, -15, gap) - 1.7 * ease(-1, 2, gap) + 0.7 * ease(-1, 1, suede) + 1.6 * ease(-1.5, 1.0, bumper)
        for k in ('outer', 'inner'):
            more += 1.0 * ease(9, 7, np.abs(self.curves[k].of(p)[0]))
        more += ease(-1, 4, collar) * ease(-17, -20, gap) * (2.4 * np.sqrt(np.abs(np.sin(np.pi * (collar - 0.5) / 22))) - 0.6)
        fold = np.abs(((y + 0.30 * np.abs(z + 10) + 8 * noise(p, 34)) % 17) - 8.5)
        more -= 1.3 * within(y, 104, 146, 14) * ease(-17, -28, gap) * groove(fold, 3.0) * ease(-0.5, 0.5, noise(p + 9, 30))
        more -= 1.1 * within(z, -150, -122, 12) * ease(20, 42, y) * groove(((z + 5 * noise(p, 40)) % 13) - 6.5, 2.4)
        d = d.copy(); d[i] -= more + 0.5 * noise(p, 24, 2)
        d = self.slim(d)
        self.solid = q.smooth(d)
        # The sole: a wave of a second material on its side
        y, plan = self.y, self.outline(self.WIDER)
        self.wave = lambda z, low: low - 3.0 - 5.5 * np.sin((z + 60) / 46)
        side = plan + 1.3 * groove(self.wave(q.z, y), 1.1) - 1.8 * within(y, 4, 15, 4) * ease(-30, 40, q.z) + 0.8 * groove(y - self.WELT + 4, 1.0) + 0.06 * (y + 14)
        rubber = both(both(side, y - self.WELT, self.FLOOR + 5 * within(q.z, -92, -58, 12) - y, k=3), -self.lugs(5, 15, 3.6), k=1)
        eyes = self.eyelets(self.rows(8, 90, 212), (20, 21))
        self.metal = np.full(d.shape, 50, np.float32)
        lace = self.lace(eyes, 2.1)
        for pair in eyes:
            for e in pair:
                n = q.slope(self.solid, e[None])[0]
                self.ring(e + 1.5 * n, n, 3.3, 1.35)
        a = self.curves['zip'].line[int(100 / Curve.STEP)]
        n = q.slope(self.solid, a[None])[0]
        self.metal = np.minimum(self.metal, self.close(a + n * 2.2 + np.arange(-14, 5, 0.5)[:, None] * [0, 1, 0], 1.7, 6))
        d, room = self.hollow(d)
        return self.gather(d, room, sole=rubber, lace=self.slim(lace), metal=self.slim(self.metal))

    def panels(self, at):
        """height, thread, and what it is made of: tongue, suede, rubber, tape of the zip"""
        if hasattr(at, '_panels'):
            return at._panels
        (bumper, a), (suede, b), (gap, g), (collar, e), (zip_, z) = (at.of(k) for k in ('bumper', 'suede', 'gap', 'collar', 'zip'))
        on, tongue, rubber = at.on('upper'), ease(-0.6, 0.2, gap), ease(-0.4, 0.3, bumper)
        free = (1 - tongue) * (1 - rubber)
        h, t = panel(suede, b, 1.0)
        strap = np.zeros(len(at.p))
        for name in ('outer', 'inner'):
            d, along = at.of(name)
            x, y = panel(8 - np.abs(d), along, 0.9, (1.6,))
            inside = ease(-0.4, 0.3, 8 - np.abs(d))
            h, t, strap = h * (1 - inside) + x + inside, np.maximum(t * (1 - inside), y), np.maximum(strap, inside)
        x, y = panel(gap + 15, g, 1.1, (2.0,))
        face = ease(-0.4, 0.3, gap + 15)
        h, t = h * (1 - face) + x + face * 0.4, np.maximum(t * (1 - face), y)
        x, y = stitched(-gap, g, (2.4,)); h, t = h + x, np.maximum(t, y)
        x, y = stitched(collar, e, (-1.6, -3.4)); clear = ease(-16, -18, gap); h, t = h + x * clear, np.maximum(t, y * clear)
        # The zip: a tape with two rows of stitches and teeth
        tape = ease(9.3, 8.7, np.abs(zip_)) * ease(-2, 0, z) * (at.x < 197)
        teeth = np.where(np.abs(zip_) < 2.6, 0.9 * np.abs(np.sin(np.pi * (z / 2.6 + 0.5 * (zip_ > 0)))) ** 0.7, 0) - 0.5 * groove(np.abs(zip_) - 3.3, 0.6)
        x, y = stitched(9 - np.abs(zip_), z, (1.6,))
        h, t = h * (1 - tape) + tape * (0.5 + teeth + x) - 0.4 * groove(np.abs(zip_) - 9.4, 0.5) * (z > 0) * (at.x < 197), np.maximum(t * (1 - tape), y * tape)
        soft = np.maximum.reduce([ease(-0.4, 0.3, suede), strap, face]) * (1 - tape)
        at._panels = h * on * free, t * on * free, tongue * on, soft * on * free, rubber * on * (1 - tongue), tape * on * free
        return at._panels

    def height(self, at):
        h, t, tongue, suede, rubber, tape = self.panels(at)
        free = 1 - np.minimum(t * 2, 1)
        nap = 0.13 * noise(at.p, 1.1) + 0.10 * noise(at.p + 40, 2.6) + 0.5 * creased(at)
        nylon = 0.55 * woven(at, 1.9, 1.9, 2) - 0.28
        up = at.on('upper')
        h = h + up * free * (suede * nap + (1 - suede) * (1 - rubber) * (1 - tape) * nylon + tape * 0.10 * noise(at.p, 1))
        h = h + rubber * (0.06 * noise(at.p, 1.2) - 0.55 * groove(((at.of('bumper')[0]) % 6) - 3, 0.7) * ease(3, 5, at.of('bumper')[0]))
        return h + at.on('sole') * self.tread(at) + at.on('lace') * braid(at) + at.on('inside') * 0.4 * woven(at, 1.4, 1.4)

    def thread(self, at):
        return self.panels(at)[1]

    def rubber(self, at):
        return self.panels(at)[4]

    def matter(self, at, h):
        _, t, tongue, suede, rubber, tape = self.panels(at)
        teeth = tape * (np.abs(at.of('zip')[0]) < 2.6)
        rough = 0.93 * suede + 0.74 * (1 - suede) + 0.05 * noise(at.p, 12, 2)
        rough = np.where(np.maximum(rubber, at.on('sole')) > 0.5, 0.80, rough)
        metal = np.maximum(at.on('metal'), teeth)
        return np.clip(np.where(metal > 0.5, 0.42, np.where(at.on('lace', 'inside') > 0, 0.9, rough)), 0.2, 1), metal

    def spots(self, at):
        s = super().spots(at)
        s[:, 2] = np.maximum(s[:, 2], self.panels(at)[5] * (np.abs(at.of('zip')[0]) < 2.6))
        return s


class High(Cut):
    """High canvas shoes with a cap and a wall of rubber, tied in a bow. A ribbed sock goes on where they end"""
    SPRING, WELT, WIDER = 5, 17, 3.4
    TOPS = (26, 37, 44, 53, 76, 112, 138, 142, 132)
    OUTER = (216, 235, 246, 252, 249, 241, 236, 231, 222)
    INNER = (190, 173, 163, 160, 165, 172, 174, 177, 188)
    TOP = 152

    def shape(self):
        q = self.box
        self.d_upper = d = self.box.even(either(self.foot()[0], both(self.shaft(rx=(33, 34, 35, 37, 39, 40), front=(-60, -64, -60, -56, -56, -56), back=(48, 36, 30, 31, 34, 35)), 36 - q.y, k=2), k=30))
        self.y = q.y - self.spring(q.z)
        self.base = q.smooth(d)
        s, t, f, r = self.s, self.t, self.f, self.r
        self.curves = {
            'cap': Curve(self, [s(-1, -168, 10), s(-1, -174, 26), t(184, -186), t(207, -191), t(230, -185), s(1, -172, 26), s(1, -165, 10)], t(207, -210)),
            'gap': Curve(self, [f(186, 170), f(187, 140), f(190, 104), f(205, 70), f(219, 104), f(211, 140), f(210, 170)], f(198, 130)),
            'vamp': Curve(self, [s(-1, -92, 12), s(-1, -104, 34), t(184, -128), t(205, -138), t(230, -128), s(1, -104, 34), s(1, -92, 12)], s(1, -40, 50)),
            'back': Curve(self, [r(180, 40), r(180, 96), r(180, 170)]),
            'patch': Curve(self, [r(-100 + 24 * np.cos(a), 116 + 16.5 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 20)[:-1]], r(-100, 116), closed=True, soft=1.5),
        }
        self.badge = r(-100, 116)
        i, p = q.near(d, 9)
        gap, cap, vamp, patch = (self.curves[k].of(p)[0] for k in ('gap', 'cap', 'vamp', 'patch'))
        patch = np.where(np.linalg.norm(p - self.badge, axis=1) < 30, patch, -50)
        y, z = p[:, 1], p[:, 2]
        collar = self.TOP + 0.10 * (p[:, 2] - SHAFT[2]) - y
        more = 1.5 * ease(1.2, -1.2, gap) - 1.2 * ease(-1, 2, gap) + 1.3 * ease(-1.2, 0.8, cap)
        more += 1.2 * within(collar, 0, 4, 1.5)
        fold = np.abs(((y + 0.35 * np.abs(z + 14) + 9 * noise(p, 32)) % 21) - 10.5)
        more -= 1.5 * within(y, 88, 130, 14) * groove(fold, 3.6) * ease(-0.45, 0.45, noise(p + 9, 32)) * ease(-6, -14, gap) * ease(2, -6, patch)
        more -= 1.3 * within(z, -160, -126, 10) * ease(20, 40, y) * groove(((z + 6 * noise(p, 40)) % 14) - 7, 2.8) * ease(4, -4, cap)
        # Soft canvas is never even, the sock in it is thinner
        more = (more + 0.9 * noise(p, 22, 2)) * ease(-1.5, 0.5, collar) - 4.2 * ease(0.6, -0.6, collar)
        d = d.copy(); d[i] -= more
        d = self.slim(np.where(q.y > self.TOP + 0.10 * (q.z - SHAFT[2]) + 6, self.d_upper + 4.2, d))
        self.solid = q.smooth(d)
        y, plan = self.y, self.outline(self.WIDER)
        toe = ease(-176, -196, q.z)                              # a second strip over the toes
        side = np.minimum(plan + 0.02 * (y + 14), np.where(q.z < -120, both(plan - 1.7 * toe - 0.2, y - 13, k=2), 50))
        side = side + 0.9 * groove(y - 9.5, 0.8) - 0.6 * within(y, 11.5, 14, 0.4)
        rubber = both(both(side, y - self.WELT, self.FLOOR - y, k=2.5), -self.lugs(2.6, 9, 2.4), k=0.8)
        eyes = self.eyelets(self.rows(7, 74, 141), (17, 18.5))
        self.metal = np.full(d.shape, 50, np.float32)
        lace = self.lace(eyes, 2.3, bow=True)
        for pair in eyes:
            for e in pair:
                n = q.slope(self.solid, e[None])[0]
                self.ring(e + 1.2 * n, n, 3.0, 1.0)
        for z in (-78, -62):
            e = s(-1, z, 44); n = q.slope(self.solid, e[None])[0]
            self.ring(e + 0.6 * n, n, 2.8, 0.9)
        d, room = self.hollow(d)
        return self.gather(d, room, sole=rubber, lace=self.slim(lace), metal=self.slim(self.metal), sock=np.full(d.shape, 50))

    def where(self, p, n):
        at = Points(self, p, n)
        sock = (at.on('upper') > 0) & (at.y > self.TOP + 0.10 * (at.z - SHAFT[2]) + 1.1)
        at.kind = np.where(sock, at.names.index('sock'), at.kind)
        return at

    def panels(self, at):
        """height, thread, tongue, rubber of the cap, the patch"""
        if hasattr(at, '_panels'):
            return at._panels
        (cap, a), (gap, g), (vamp, v), (back, b), (patch, c) = (at.of(k) for k in ('cap', 'gap', 'vamp', 'back', 'patch'))
        on, tongue, rubber = at.on('upper'), ease(-0.6, 0.2, gap), ease(-0.4, 0.3, cap)
        free = (1 - tongue) * (1 - rubber)
        h, t = panel(vamp, v, 0.9)
        for x, y in (stitched(-gap, g, (2.0, 14.0, 16.0)), panel(8 - np.abs(back), b, 0.9, (1.6,)), stitched(self.TOP + 0.10 * (at.z - SHAFT[2]) - at.y, at.z, (2.2, 7.0))):
            h, t = h + x, np.maximum(t, y)
        patch = np.where(np.linalg.norm(at.p - self.badge, axis=1) < 30, patch, -50)
        round_ = ease(-0.4, 0.3, patch)
        x, y = panel(patch, c, 0.9, (1.5,))
        v_ = (at.p - self.badge)
        far, up = np.hypot(v_[:, 1], v_[:, 2]), np.minimum(np.abs(v_[:, 1]), np.abs(v_[:, 2]))
        sight = np.maximum(ease(0.9, 0.4, np.abs(far - 8.5)), np.maximum(ease(0.9, 0.4, up) * within(far, 5, 12.5, 0.4), ease(1.9, 1.3, far)))
        h, t = h * (1 - round_) + x + 0.35 * sight * round_, np.maximum(t * (1 - round_), y)
        at._panels = h * on * free, t * on * free, tongue * on, rubber * on * (1 - tongue), round_ * on * free, sight * round_ * on * free
        return at._panels

    def height(self, at):
        h, t, tongue, rubber, patch, sight = self.panels(at)
        free = 1 - np.minimum(t * 2, 1)
        h = h + at.on('upper') * free * (1 - rubber) * (1 - patch) * (0.44 * woven(at, 1.45, 1.45) - 0.22) + rubber * 0.03 * noise(at.p, 2)
        around = np.arctan2(at.x - SHAFT[0], SHAFT[2] - at.z)
        rib = at.on('sock') * (0.9 * np.abs(np.sin(around * 34)) ** 0.7 - 0.5 + 0.25 * np.abs(np.sin(np.pi * at.y / 1.5)))
        toe = at.on('sole') * (at.z < -196) * within(at.low, 0, 8, 0.5) * 0.7 * np.abs(np.sin(np.pi * (at.x + at.low) / 3.6)) * np.abs(np.sin(np.pi * (at.x - at.low) / 3.6))
        return h + rib + toe + at.on('sole') * 0.5 * self.tread(at) + at.on('lace') * braid(at) + at.on('inside') * 0.4 * woven(at, 1.4, 1.4)

    def thread(self, at):
        return self.panels(at)[1]

    def rubber(self, at):
        return self.panels(at)[3]

    def stripes(self, at):
        """Two lines around the wall of rubber"""
        return at.on('sole') * (at.n[:, 1] < 0.5) * (at.n[:, 1] > -0.5) * within(at.low, 11.4, 14.1, 0.3)

    def matter(self, at, h):
        rubber = np.maximum(self.rubber(at), at.on('sole'))
        return np.where(at.on('metal') > 0, 0.34, np.where(rubber > 0.5, 0.52 + 0.10 * noise(at.p, 14, 3), 0.93)), at.on('metal')

    def spots(self, at):
        s = super().spots(at)
        # The stripes and the sign on the patch have the colour of the player on white
        s[:, 0] = np.maximum(s[:, 0], self.panels(at)[4] * (1 - self.panels(at)[5])) * (1 - self.stripes(at))
        s[:, 1] = np.maximum(s[:, 1], at.on('sock'))
        return s


class Winter(Cut):
    """For snow: a shell of rubber around the foot, leather over it and a collar of fur"""
    SPRING, WELT, WIDER = 7, 13, 4.5
    TOPS = (34, 46, 54, 65, 92, 132, 152, 152, 142)

    def shape(self):
        q = self.box
        self.d_upper = d = self.upper()
        self.base = q.smooth(d)
        s, t, f, r = self.s, self.t, self.f, self.r
        self.curves = {
            'shell': Curve(self, [t(205, -108), t(232, -98), s(1, -60, 62), s(1, -20, 60), r(140, 68), r(180, 74), r(-140, 68), s(-1, -20, 60), s(-1, -60, 62), t(178, -98)], t(205, -180), closed=True),
            'moc': Curve(self, [t(180, -108), t(176, -140), t(181, -182), t(206, -203), t(231, -182), t(238, -140), t(232, -108)], t(205, -150)),
            'gap': Curve(self, [f(184, 196), f(184, 170), f(186, 140), f(191, 118), f(203, 103), f(215, 118), f(212, 140), f(211, 170), f(211, 196)], f(198, 150)),
            'back': Curve(self, [r(180, 74), r(180, 120), r(180, 160)]),
        }
        i, p = q.near(d, 11)
        gap, shell, moc = (self.curves[k].of(p)[0] for k in ('gap', 'shell', 'moc'))
        y, z = p[:, 1], p[:, 2]
        more = 1.8 * ease(1.2, -1.2, gap) * ease(-17, -15, gap) - 1.6 * ease(-1, 2, gap)
        fold = np.abs(((y + 0.30 * np.abs(z + 10) + 8 * noise(p, 34)) % 18) - 9)
        more -= 1.6 * within(y, 96, 136, 12) * ease(-17, -28, gap) * groove(fold, 3.2) * ease(-0.5, 0.5, noise(p + 9, 32))
        rubber = ease(-1.0, 1.0, shell)
        more = more * (1 - rubber) + rubber * (2.6 + 1.7 * groove(moc, 1.7) - 0.5 * ease(1.5, 4, moc))
        more += 0.9 * groove(shell - 4, 1.6) + rubber * 0.8 * sum(groove(y - self.spring(z) - k, 1.1) for k in (22, 27, 32)) * ease(2, -4, moc)
        d = d.copy(); d[i] -= more
        bare = self.slim(d)
        self.solid = q.smooth(bare)
        # Fur stands off the leg in tufts
        p = np.stack([q.x, q.y, q.z], -1)
        low = q.y > 138
        tuft = np.zeros(d.shape, np.float32)
        at = p[low]
        tuft[low] = 3.0 * noise(at * [1, 0.45, 1], 8, 2) + 1.2 * noise(at * [1, 0.4, 1] + 50, 4)
        fur = self.slim(np.where(low, self.d_upper - 8.0 * within(q.y + tuft, 156, 176, 9) - 0.6 * tuft + 1.0, 50))
        fur = np.where((q.y + tuft < 146) | (q.y > 190), 50, fur)
        y, plan = self.y, self.outline(self.WIDER)
        side = plan + 1.2 * groove(y - 5, 1.1) + 0.06 * (y + 14)
        lugs = self.lugs(6.5, 17, 5)
        sole = both(both(side, y - self.WELT, self.FLOOR + 7 * ease(-46, -52, q.z) * ease(-112, -96, q.z) - y, k=2.2), -lugs, k=1)
        eyes = self.eyelets(self.rows(5, 104, 144), (20, 21))
        self.metal = np.full(d.shape, 50, np.float32)
        lace = self.lace(eyes, 2.2, bow=True)
        for pair in eyes:
            for e in pair:
                n = q.slope(self.solid, e[None])[0]
                self.ring(e + 1.5 * n, n, 3.4, 1.2)
        bare, room = self.hollow(bare)
        return self.gather(bare, room, sole=sole, lace=self.slim(lace), metal=self.slim(self.metal), fur=np.maximum(fur, -room))

    def panels(self, at):
        """height, thread, tongue, rubber"""
        if hasattr(at, '_panels'):
            return at._panels
        (shell, a), (moc, m), (gap, g), (back, b) = (at.of(k) for k in ('shell', 'moc', 'gap', 'back'))
        on, tongue, rubber = at.on('upper'), ease(-0.6, 0.2, gap), ease(-0.4, 0.3, shell)
        h, t = stitched(-shell, a, (2.2, 4.4))
        for x, y in (panel(gap + 16, g, 1.0, (2.0,)), stitched(-gap, g, (2.4,)), panel(9 - np.abs(back), b, 0.9, (1.6,))):
            h, t = h + x, np.maximum(t, y)
        free = (1 - tongue) * (1 - rubber)
        # Thick thread over the ridge of the toes
        u = (m / 6.5) % 1
        sewn = within(u, 0.30, 0.70, 0.08) * ease(3.4, 2.6, np.abs(moc)) * rubber * ease(4, 7, shell)
        at._panels = (h * free - 0.5 * groove(shell + 0.6, 0.5) + 0.8 * sewn) * on, np.maximum(t * free, sewn) * on, tongue * on * (1 - rubber), rubber * on
        return at._panels

    def height(self, at):
        h, t, tongue, rubber = self.panels(at)
        free = 1 - np.minimum(t * 2, 1)
        h = h + at.on('upper') * free * ((1 - rubber) * ((1 - tongue) * (leather(at, 1.2) + creased(at)) + tongue * (0.4 * woven(at, 1.5, 1.5) - 0.2)) + rubber * 0.05 * noise(at.p, 1.6))
        p = at.p + 1.6 * np.stack([noise(at.p + k, 7) for k in (0, 40, 80)], 1)
        hair = at.on('fur') * (0.9 * noise(p * [1, 0.16, 1], 1.5) + 0.7 * noise(p * [1, 0.2, 1] + 30, 3.2))
        return h + hair + at.on('sole') * self.tread(at) + at.on('lace') * braid(at) + at.on('inside') * 0.4 * woven(at, 1.4, 1.4)

    def thread(self, at):
        return self.panels(at)[1]

    def rubber(self, at):
        return self.panels(at)[3]

    def matter(self, at, h):
        rubber = self.rubber(at)
        rough = np.where(rubber > 0.5, 0.46 + 0.12 * noise(at.p, 16, 3), 0.62 + 0.10 * noise(at.p, 14, 3))
        rough = np.where(at.on('fur', 'lace', 'inside') + (self.panels(at)[1] > 0.4) > 0, 0.95, np.where(at.on('sole') > 0, 0.82, rough))
        return np.where(at.on('metal') > 0, 0.36, rough), at.on('metal')


# --- Colours
flat = lambda at, colour: np.tile(np.asarray(colour, float), (len(at.x), 1))


def aged(at, paint, h, worn=0.12, dirt=0.10):
    """Darker in grooves, lighter on edges, dust near the ground"""
    k = 0.62 + 0.38 * ease(-0.9, 0.15, h) + 0.08 * noise(at.p, 22, 3) + 0.05 * noise(at.p, 1.4)
    paint = paint * k[:, None]
    edge = ease(0.9, 1.5, h) * ease(-0.1, 0.5, noise(at.p, 7, 3)) * worn
    paint = paint + (paint * 0.8 + 0.03) * edge[:, None]
    dust = dirt * ease(42, 2, at.low) * ease(-0.5, 0.6, noise(at.p, 12, 3)) * (1 - at.on('inside'))
    return over(paint, (0.20, 0.165, 0.12), dust * 0.6)


class Skin:
    def __init__(self, cut, paint, dyed=False, **how):
        self.cut, self.dyed, self._paint, self.how = cut, dyed, paint, how

    def paint(self, at, h):
        return aged(at, self._paint(at, h), h, **self.how)


def dressed(at, paint, sole, lace, thread, metal, inside=(0.02, 0.02, 0.022), tongue=None):
    """The usual places of a boot in these colours over the paint of the leather"""
    cut = at.cut
    if tongue is not None:
        paint = over(paint, tongue, cut.panels(at)[2])
    paint = over(paint, thread, cut.thread(at))
    for name, colour in (('sole', sole), ('lace', lace), ('metal', metal), ('inside', inside)):
        paint = over(paint, colour, at.on(name) * (1 - (cut.thread(at) if name == 'sole' else 0)))
    return paint


grey = lambda k: (GREY * k,) * 3
RUBBER, STEEL, BRASS = (0.018, 0.018, 0.019), (0.30, 0.30, 0.31), (0.62, 0.42, 0.17)


def dyed_leather(at, h):
    return dressed(at, flat(at, grey(1)), grey(1), grey(1), grey(1), grey(1), grey(1), tongue=grey(0.7))


def oxblood(at, h):
    """Polished, darker on the toes and the heel"""
    toe, heel = at.of('toe')[0], at.of('heel')[0]
    dark = np.clip(0.75 * ease(-20, 45, toe) + 0.6 * ease(-10, 30, heel) + 0.35 * noise(at.p, 24, 3), 0, 1)
    paint = over(flat(at, (0.075, 0.011, 0.011)), (0.016, 0.003, 0.004), dark)
    return dressed(at, paint, (0.030, 0.022, 0.017), (0.40, 0.29, 0.10), (0.46, 0.33, 0.10), BRASS, tongue=(0.050, 0.008, 0.008))


def croc(at, h):
    edge, i = at.cut.scaled_at(at)
    tone = 0.75 + 0.35 * np.sin(i * 7.7)
    paint = over(flat(at, (0.012, 0.050, 0.026)), (0.090, 0.150, 0.050), ease(0.6, 3.6, edge) * 0.55)
    paint = paint * tone[:, None]
    paint = over(paint, (0.004, 0.010, 0.006), ease(0.9, 0.1, edge))
    return dressed(at, paint, RUBBER, (0.012, 0.012, 0.012), (0.50, 0.36, 0.12), BRASS, tongue=(0.010, 0.018, 0.012))


def dyed_tactical(at, h):
    _, t, tongue, suede, rubber, tape = at.cut.panels(at)
    paint = over(flat(at, grey(0.82)), grey(1.05), suede)
    paint = over(paint, grey(0.55), np.maximum(tongue, tape))
    return dressed(at, over(paint, grey(1), rubber), grey(1), grey(1), grey(1), grey(1), grey(1))


def light(nylon, suede, rubber, sole, wave, lace, thread, metal, tongue):
    """Paint of a light boot: a colour or a pattern (at -> colours) for each material"""
    def paint(at, h):
        _, t, tongue_, soft, bumper, tape = at.cut.panels(at)
        of = lambda c: c(at) if callable(c) else flat(at, c)
        out = of(nylon) * (1 - soft[:, None]) + of(suede) * soft[:, None]
        out = over(out, tongue, np.maximum(tongue_, tape))
        out = over(out, metal, tape * (np.abs(at.of('zip')[0]) < 2.6))
        out = over(out, rubber, bumper)
        out = dressed(at, out, sole, lace, thread, metal)
        under = at.on('sole') * ease(0.6, -0.6, at.cut.wave(at.z, at.low)) * 1.0
        return out * (1 - under[:, None]) + of(wave) * under[:, None]
    return paint


def spotted(at):
    """Colours and size of the spots as on the trousers"""
    p = at.p * [0.75, 1.25, 0.75] + 9 * np.stack([noise(at.p + k, 28, 2) for k in (0, 40, 80)], 1)
    paint = flat(at, (0.088, 0.078, 0.048))
    for colour, size, more, shift in (((0.040, 0.050, 0.024), 40, -0.12, 0), ((0.040, 0.027, 0.016), 36, 0.20, 311), ((0.009, 0.009, 0.008), 30, 0.42, 733)):
        paint = over(paint, colour, ease(more - 0.02, more + 0.02, noise(p + shift, size, 2)))
    return paint


def glow(at):
    """From pink at the toes to blue at the heel"""
    k = ease(-220, 30, at.z)[:, None]
    return np.array([0.62, 0.03, 0.30]) * (1 - k) + np.array([0.02, 0.36, 0.62]) * k


def dyed_canvas(at, h):
    _, t, tongue, rubber, patch, sight = at.cut.panels(at)
    paint = over(flat(at, grey(1)), grey(0.9), tongue)
    paint = over(paint, grey(1.1), np.maximum(patch * (1 - sight), rubber))
    return over(dressed(at, paint, grey(1.1), grey(1.1), grey(1), grey(1), grey(1)), grey(1.05), at.on('sock'))


WHITE, CREAM = (0.56, 0.55, 0.52), (0.50, 0.45, 0.35)


def canvas(pattern, tongue, sign, stripe, lace=WHITE, thread=WHITE, rubber=WHITE, sock=WHITE):
    """Paint of a canvas shoe with a pattern: at -> colours"""
    def paint(at, h):
        _, t, tongue_, cap, patch, sight = at.cut.panels(at)
        out = over(pattern(at), tongue, tongue_)
        out = over(over(out, rubber, np.maximum(cap, patch)), sign, sight)
        out = over(dressed(at, out, rubber, lace, thread, STEEL), sock, at.on('sock'))
        rings = at.on('sock') * within(at.y, 162, 166, 0.6)
        return over(over(out, stripe, at.cut.stripes(at)), stripe, rings)
    return paint


def squares(at):
    """Black and white, straight on every side"""
    a, b, _ = (np.stack([c[k] for c in at.cloth()], 1)[np.arange(len(at.x)), np.argmax(np.stack([c[2] for c in at.cloth()], 1), 1)] for k in range(3))
    edge = np.sin(np.pi * a / 11) * np.sin(np.pi * (b + 0.6) / 11)
    return over(flat(at, (0.012, 0.012, 0.013)), WHITE, ease(-0.05, 0.05, edge))


def flames(at):
    """They rise from the sole and lean back to the heel"""
    paint = flat(at, (0.011, 0.010, 0.011))
    lean = at.z - 0.55 * at.low + 5 * noise(at.p, 30)
    for size, high, shift, colours in ((34, 104, 7, ((0.30, 0.012, 0.006), (0.42, 0.035, 0.007))), (27, 78, 0, ((0.55, 0.070, 0.008), (0.62, 0.17, 0.012))), (21, 52, 11, ((0.66, 0.30, 0.020), (0.72, 0.52, 0.12)))):
        k = (lean + shift) / size
        i = np.floor(k)
        tall = high * (0.70 + 0.30 * np.sin(i * 2.7 + shift))
        # A tongue: wide below, its point bent back
        u = k - i - 0.5 - 0.22 * np.sin(at.low / tall * 3.0)
        wide = 0.52 * np.clip(1 - at.low / tall, 0, 1) ** 0.75 + 0.05 * ease(24, 14, at.low)
        inside = ease(-0.02, 0.03, wide - np.abs(u)) * ease(tall, tall - 3, at.low)
        shade = ease(tall * 0.9, 12, at.low)[:, None]
        paint = paint * (1 - inside[:, None]) + (np.array(colours[0]) * (1 - shade) + np.array(colours[1]) * shade) * inside[:, None]
    return paint


def splashed(at):
    """White canvas somebody painted walls in"""
    rng = np.random.default_rng(12)
    paint = flat(at, (0.50, 0.49, 0.46))
    colours = ((0.02, 0.30, 0.55), (0.60, 0.035, 0.16), (0.70, 0.42, 0.015), (0.03, 0.36, 0.13), (0.24, 0.05, 0.42), (0.70, 0.14, 0.012))
    places = at.p[rng.integers(0, len(at.p), 260)]
    rough = noise(at.p, 5, 2)
    for i, c in enumerate(places):
        r = 1.2 + 13 * rng.random() ** 4 if i > 40 else 5 + 11 * rng.random()
        v = at.p - c
        near = np.abs(v).max(1) < 34
        a = v[near]
        run = np.clip(-a[:, 1], 0, 2.2 * r)                      # paint runs down
        d = np.minimum(np.linalg.norm(a, axis=1), np.hypot(np.linalg.norm(a * [1, 0, 1], axis=1) * 3.4, np.linalg.norm(a[:, 1:2] + run[:, None], axis=1)))
        paint[near] = over(paint[near], colours[i % len(colours)], ease(0.35, -0.35, d - r * (1 + 0.35 * rough[near])))
    return paint


def snowy(leather_, shell, sole, lace, thread, fur, metal, tongue):
    """Paint of a winter boot"""
    def paint(at, h):
        out = over(flat(at, leather_) * (1 + 0.25 * noise(at.p, 26, 3))[:, None], tongue, at.cut.panels(at)[2])
        out = over(out, shell, at.cut.rubber(at))
        out = dressed(at, out, sole, lace, thread, metal, tongue)
        hair = flat(at, fur) * (0.78 + 0.45 * ease(-0.6, 0.9, h))[:, None]
        on = at.on('fur')[:, None]
        return out * (1 - on) + hair * on
    return paint


combat, crocodile, tactical, high, winter = Combat('combat'), Croc('croc'), Tactical('tactical'), High('high'), Winter('winter')
SKINS = {
    'combat': Skin(combat, dyed_leather, dyed=True, dirt=0),
    'tactical': Skin(tactical, dyed_tactical, dyed=True, dirt=0),
    'high': Skin(high, dyed_canvas, dyed=True, dirt=0),
    'oxblood': Skin(combat, oxblood, dirt=0.05),
    'croc': Skin(crocodile, croc, dirt=0.03),
    'desert': Skin(tactical, light((0.27, 0.19, 0.105), (0.33, 0.225, 0.125), (0.10, 0.065, 0.038), (0.10, 0.065, 0.038), (0.24, 0.165, 0.09), (0.20, 0.135, 0.075), (0.42, 0.31, 0.18), (0.16, 0.12, 0.08), (0.19, 0.13, 0.07)), dirt=0.30),
    'woodland': Skin(tactical, light(spotted, (0.050, 0.052, 0.030), RUBBER, RUBBER, (0.050, 0.052, 0.030), (0.020, 0.021, 0.014), (0.090, 0.088, 0.055), (0.05, 0.05, 0.05), (0.022, 0.023, 0.016)), dirt=0.28),
    'neon': Skin(tactical, light((0.014, 0.014, 0.017), (0.022, 0.022, 0.027), (0.010, 0.010, 0.012), (0.012, 0.012, 0.014), glow, (0.42, 0.68, 0.015), (0.42, 0.68, 0.015), (0.06, 0.06, 0.07), (0.010, 0.010, 0.012)), dirt=0.02),
    'checker': Skin(high, canvas(squares, (0.012, 0.012, 0.013), (0.42, 0.012, 0.012), (0.42, 0.012, 0.012)), dirt=0.12),
    'flames': Skin(high, canvas(flames, (0.011, 0.010, 0.011), (0.62, 0.10, 0.010), (0.55, 0.070, 0.008), lace=(0.60, 0.13, 0.010), thread=(0.60, 0.13, 0.010), rubber=(0.013, 0.013, 0.014), sock=(0.014, 0.014, 0.015)), dirt=0.02),
    'splash': Skin(high, canvas(splashed, (0.50, 0.49, 0.46), (0.02, 0.30, 0.55), (0.60, 0.035, 0.16)), dirt=0.06),
    'snow': Skin(winter, snowy((0.155, 0.072, 0.030), (0.034, 0.024, 0.018), (0.12, 0.075, 0.035), (0.33, 0.24, 0.12), (0.46, 0.36, 0.20), (0.60, 0.52, 0.40), BRASS, (0.07, 0.034, 0.016)), dirt=0.10),
    'santa': Skin(winter, snowy((0.270, 0.010, 0.012), (0.012, 0.011, 0.012), (0.012, 0.011, 0.012), WHITE, WHITE, (0.72, 0.72, 0.72), (0.75, 0.52, 0.18), (0.10, 0.005, 0.006)), dirt=0.0),
}
