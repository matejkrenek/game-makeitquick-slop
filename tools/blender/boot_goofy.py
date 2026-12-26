"""Boots that nobody would go to war in, for boots.py: more cuts and paints of the same kind as in boot_skins.py, read that one first.
Cuts here: plush slippers with the head of an animal on the toes, a boot blown up as in a cartoon, and a thick sneaker of a game show. All of them end low and a ribbed sock goes on under the trousers.
A part that stands on the toes (a head, ears) belongs to the foot, not to the leg: LEG says from where on the shaft begins.
"""
import numpy as np
from scipy.spatial import cKDTree

from boot_skins import HIGH, SHAFT, STEEL, WHITE, Curve, Cut, Skin, both, braid, canvas, combat, dressed, ease, either, flat, groove, high, leather, light, panel, stitched, tactical, unit, within, woven
from boot_skins import SKINS as PLAIN
from mask_skins import noise, over


def egg(q, middle, r, tilt=0):
    """An ellipsoid, tilt = radians its top leans back"""
    y, z = q.y - middle[1], q.z - middle[2]
    c, s = np.cos(tilt), np.sin(tilt)
    y, z = c * y + s * z, c * z - s * y
    far = np.sqrt(((q.x - middle[0]) / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2)
    return ((far - 1) * min(r)).astype(np.float32)


def strewn(at, gap, seed=3, stretch=(1, 1, 1)):
    """Spots all over the boot, at least `gap` mm from each other: how far the nearest one is, which one, and the way from its middle"""
    rng = np.random.default_rng(seed)
    kept, cells = [], {}
    for p in at.p[rng.integers(0, len(at.p), 9000)]:
        k = tuple((p // gap).astype(int))
        if all(((p - b) ** 2).sum() > gap ** 2 for i in (-1, 0, 1) for j in (-1, 0, 1) for l in (-1, 0, 1) for b in cells.get((k[0] + i, k[1] + j, k[2] + l), ())):
            cells.setdefault(k, []).append(p); kept.append(p)
    kept = np.array(kept)
    _, i = cKDTree(kept).query(at.p, workers=-1)
    v = at.p - kept[i]
    return np.linalg.norm(v * stretch, axis=1), i, v


def tiles(at):
    """Two ways along the surface, without a blend between its sides"""
    ways = at.cloth()
    side = np.argmax(np.stack([w[2] for w in ways], 1), 1)
    return tuple(np.stack([w[k] for w in ways], 1)[np.arange(len(at.x)), side] for k in (0, 1))


class Low(Cut):
    """What ends at the ankle, with a sock in it. TOP = where it ends"""
    TOP, LEG = 150, (-112, -84)

    def sock(self):
        q = self.box
        d = both(self.shaft(rx=(33, 34, 35, 37, 39, 40), front=(-60, -64, -60, -56, -56, -56), back=(48, 36, 30, 31, 34, 35)), 40 - q.y, k=2)
        self.bare = self.slim(d)
        return self.hollow(self.bare, 3.2)

    def ribs(self, at):
        around = np.arctan2(at.x - SHAFT[0], SHAFT[2] - at.z)
        return at.on('sock') * (0.9 * np.abs(np.sin(around * 34)) ** 0.7 - 0.5 + 0.25 * np.abs(np.sin(np.pi * at.y / 1.5)))

    def slab(self, wider, round_, deep, step, wide):
        """A plain sole with round edges"""
        plan = self.outline(wider)
        return both(both(plan, self.y - self.WELT, self.FLOOR - self.y, k=round_), -self.lugs(deep, step, wide), k=1)

    def thread(self, at):
        return np.zeros(len(at.p))


# --- Plush
class Plush(Low):
    """A fat soft slipper with a roll around the ankle. head() adds the animal"""
    SPRING, WELT, WIDER, TOP, FRONT = 3, 2, 1.5, 98, -292
    TOE = -226
    OUTER = (222, 246, 259, 266, 264, 257, 251, 246, 236)
    INNER = (184, 160, 149, 145, 149, 157, 158, 162, 174)
    TOPS = (38, 52, 60, 70, 92, 118, 128, 126, 112)

    def shape(self):
        q = self.box
        foot, self.y = self.foot()
        self.d_upper = foot = self.box.even(foot)
        sock, room = self.sock()
        body = both(foot, q.y - self.TOP - 0.05 * (q.z + 10), k=8)
        self.roll = (np.hypot(self.bare - 5, (q.y - self.TOP - 2) * 0.9) - 11).astype(np.float32)
        parts = self.head()
        body = either(body, parts.pop('upper'), k=9)
        p = np.stack([q.x, q.y, q.z], -1)
        body = body - 1.1 * noise(p, 17, 2) * (body < 14)               # tufts
        self.roll = self.roll - 1.3 * noise(p + 60, 11, 2) * (self.roll < 14)
        self.curves = {}
        return self.gather(body, room, sock=sock, roll=self.roll, sole=self.slab(self.WIDER, 4, 2.5, 13, 3), **parts)

    def height(self, at):
        fur = at.on('upper', 'roll')
        p = at.p + 2.2 * np.stack([noise(at.p + k, 9) for k in (0, 40, 80)], 1)
        hair = 0.75 * noise(p * [1, 0.45, 0.45], 1.7) + 0.8 * noise(p * [1, 0.5, 0.5] + 30, 4.2) + 0.2 * noise(p + 9, 9)
        return fur * (0.55 * hair + 0.35) + self.ribs(at) + at.on('sole') * self.tread(at) + at.on('soft') * 0.16 * noise(at.p, 1.2) + at.on('inside') * 0.4 * woven(at, 1.4, 1.4)

    def deep(self, at, h):
        return 0.86 + 0.14 * ease(-0.5, 0.5, h)

    def matter(self, at, h):
        return np.where(at.on('eye') > 0, 0.20, np.where(at.on('sole') > 0, 0.85, np.where(at.on('soft') > 0, 0.72, 0.96))), np.zeros(len(at.p))


class Duck(Plush):
    def head(self):
        q = self.box
        head = egg(q, (204, 58, -186), (46, 47, 45))
        curl = either(egg(q, (204, 107, -176), (6, 13, 7), -0.5), egg(q, (209, 104, -170), (5, 11, 6), -0.9), k=5)
        tail = egg(q, (205, 62, 58), (17, 11, 20), -0.6)
        wings = np.minimum(*(egg(q, (205 + s * 60, 44, -46), (11, 21, 40), -0.25) for s in (-1, 1)))
        # The beak: two halves, open a little, wider at its end
        up, down = egg(q, (204, 55, -237), (27, 7.5, 27), 0.14), egg(q, (204, 42, -231), (22, 6, 22), -0.16)
        eyes = np.minimum(*(egg(q, (204 + s * 25, 74, -217), (8.2, 9.5, 7)) for s in (-1, 1)))
        return {'upper': either(either(head, tail, k=5), np.minimum(curl, wings), k=5), 'soft': either(up, down, k=5), 'eye': eyes}


class Bunny(Plush):
    def head(self):
        q = self.box
        head = egg(q, (204, 52, -186), (50, 42, 46))
        cheeks = np.minimum(*(egg(q, (204 + s * 13, 42, -227), (16, 12.5, 12)) for s in (-1, 1)))
        ears = []
        for s, lean in ((-1, 0.62), (1, 0.34)):
            ears.append(egg(q, (204 + s * 23, 118, -157 + 30 * (lean - 0.34)), (14, 46, 9), lean))
        tail = egg(q, (205, 46, 56), (19, 19, 18))
        nose = egg(q, (204, 52, -237), (8.5, 6, 6))
        teeth = np.minimum(*(egg(q, (204 + s * 4.6, 28, -229), (4.4, 8.5, 4.2)) for s in (-1, 1)))
        eyes = np.minimum(*(egg(q, (204 + s * 27, 68, -221), (6.6, 8.4, 6)) for s in (-1, 1)))
        return {'upper': either(either(head, cheeks, k=4), np.minimum(np.minimum(*ears), tail), k=5), 'soft': nose, 'tooth': teeth, 'eye': eyes}


def animal(fur, roll, soft, sock, stripe, sole, more=None):
    """Paint of plush: its fur is lighter where it stands up. more(at, paint) = what the animal has besides"""
    def paint(at, h):
        out = flat(at, fur)
        out = more(at, out) if more else out
        out = out * (0.84 + 0.22 * ease(-0.4, 1.0, h))[:, None]
        for name, colour in (('roll', roll), ('soft', soft), ('tooth', (0.72, 0.70, 0.64)), ('sole', sole), ('sock', sock), ('inside', sock)):
            out = over(out, colour, at.on(name))
        rings = at.on('sock') * ease(-0.15, 0.15, np.sin(np.pi * (at.y - 3) / 12))
        out = over(out, stripe, rings)
        # Eyes: black buttons with a light painted on them
        shine = ease(3.0, 2.3, np.hypot(np.abs(at.x - 204) - 27.5, at.y - 78.5 + (6 if at.cut.name == 'bunny' else 0)))
        return over(over(out, (0.006, 0.006, 0.008), at.on('eye')), (0.8, 0.8, 0.8), at.on('eye') * shine)
    return paint


def bill(at, paint):
    """Orange also where the wings end"""
    return over(paint, (0.70, 0.33, 0.010), 0.6 * ease(-14, -2, at.z) * within(np.abs(at.x - 205), 60, 80, 3) * within(at.low, 20, 70, 4))


def pink_ears(at, paint):
    ear = (at.y > 90) & (at.n[:, 2] < 0) & (at.on('upper') > 0) & (at.z < -95)
    side = np.where(at.x > 204, 1, -1)
    inner = np.hypot((at.x - 204 - side * 23) / 8.5, (at.y - 121) / 31)
    paint = over(paint, (0.62, 0.17, 0.22), ear * ease(1.08, 0.92, inner))
    blush = ease(13, 5, np.hypot(np.abs(at.x - 204) - 36, at.y - 48)) * (at.z < -195)
    return over(paint, (0.62, 0.20, 0.24), 0.6 * blush)


# --- Blown up as in a cartoon
class Toon(Low):
    """One smooth piece of rubber: a ball for toes, a thick sole, a roll above"""
    TOE, FRONT, SPRING, FLOOR, WELT, WIDER, TOP = -238, -292, 6, -14, 16, 4, 150
    OUTER = (222, 244, 257, 263, 260, 254, 249, 238, 222)
    INNER = (184, 164, 152, 149, 153, 159, 161, 170, 186)
    TOPS = (40, 56, 60, 64, 92, 130, 128, 100, 74)

    def shape(self):
        q = self.box
        foot, self.y = self.foot()
        sock, room = self.sock()
        leg = both(self.shaft(rx=(48, 49, 50, 52, 52, 52), front=(-74, -78, -74, -71, -71, -71), back=(56, 52, 49, 49, 49, 49)), 36 - q.y, k=2)
        ball = egg(q, (205, 33, -204), (65, 49, 60))
        d = self.box.even(either(either(foot, ball, k=16), leg, k=34))
        p = np.stack([q.x, q.y, q.z], -1)
        crease = within(q.y, 92, 132, 10) * groove(((q.y + 0.25 * np.abs(q.z + 10) + 5 * noise(p, 40)) % 20) - 10, 4) * ease(-20, -50, q.z)
        self.d_upper = d + 1.5 * crease
        body = both(self.d_upper, q.y - self.TOP - 6, k=8)
        roll = (np.hypot(self.bare - 9, q.y - self.TOP) - 10.5).astype(np.float32)
        self.curves = {}
        return self.gather(body, room, sock=sock, roll=roll, sole=self.slab(self.WIDER, 9, 4, 24, 5))

    def toe(self, at):
        """mm inside of the cap on the toes"""
        return -158 - 0.0035 * (at.x - 205) ** 2 - at.z

    def edge(self, at):
        """mm from where two parts meet"""
        return np.minimum(np.minimum(np.abs(at.over['sole']) + 9 * at.on('sole'), np.abs(at.over['roll']) + 9 * at.on('roll')), np.where(at.on('upper') > 0, np.abs(self.toe(at)), 50))

    def height(self, at):
        up = at.on('upper')
        return up * (-1.0 * groove(self.toe(at), 1.4) + 0.05 * noise(at.p, 2.4)) + self.ribs(at) + at.on('sole') * 0.5 * self.tread(at) + at.on('inside') * 0.4 * woven(at, 1.4, 1.4)

    def matter(self, at, h):
        smooth = 0.27 + 0.05 * noise(at.p, 20, 3) + 0.06 * ease(0.2, 0.8, noise(at.p, 6, 3))
        return np.where(at.on('sock', 'inside') > 0, 0.94, np.where((at.on('sole') > 0) & (at.n[:, 1] < -0.5), 0.8, smooth)), np.zeros(len(at.p))


def blown(body, toe, sole, roll, sock, stripe, more=None):
    """Paint of a blown up boot, more(at, paint) comes last"""
    def paint(at, h):
        of = lambda c: c(at) if callable(c) else flat(at, c)
        k = ease(-0.4, 0.4, at.cut.toe(at))[:, None]
        out = of(body) * (1 - k) + of(toe) * k
        for name, colour in (('sole', sole), ('roll', roll), ('sock', sock), ('inside', sock)):
            on = at.on(name)[:, None]
            out = out * (1 - on) + of(colour) * on
        out = over(out, stripe, at.on('sock') * ease(-0.15, 0.15, np.sin(np.pi * (at.y - 3) / 11)))
        return more(at, out) if more else out
    return paint


def inked(at, paint):
    """Drawn by a pen: lines where parts meet, light and shade as patches with hard edges"""
    side = at.n @ (np.array([0.35, 0.8, -0.45]) / 1.0)
    paint = over(paint, paint * 0.42, (1 - at.on('sock', 'inside')) * ease(0.02, -0.02, side - 0.10 + 0.05 * noise(at.p, 30)))
    wet = np.hypot((at.x - 226) / 13, (at.z + 214 + 0.4 * (at.x - 226)) / 5.5)
    wet = np.minimum(wet, np.hypot((at.x - 243) / 4.5, (at.z + 200) / 4.5))
    paint = over(paint, (0.80, 0.80, 0.78), at.on('upper') * (at.n[:, 1] > 0.3) * ease(1.05, 0.95, wet))
    pen = 2.1 + 0.9 * noise(at.p, 26)
    return over(paint, (0.006, 0.006, 0.007), ease(pen + 0.3, pen - 0.3, at.cut.edge(at)) * (1 - at.on('sock', 'inside')))


def dotted(at):
    d, i, _ = strewn(at, 27, 8)
    colours = np.array([(0.015, 0.12, 0.60), (0.02, 0.33, 0.10), (0.55, 0.03, 0.30)])
    k = ease(8.4, 7.9, d)[:, None]
    return flat(at, (0.78, 0.50, 0.020)) * (1 - k) + colours[i % 3] * k


def flesh(at):
    """Of a melon: seeds in it, paler near the rind"""
    d, i, v = strewn(at, 19, 5, (1.9, 1, 1))
    paint = flat(at, (0.62, 0.030, 0.040)) * (1 + 0.16 * noise(at.p, 7, 3))[:, None]
    paint = over(paint, (0.70, 0.25, 0.20), 0.8 * ease(30, 18, at.low))
    paint = over(paint, (0.40, 0.012, 0.018), 0.7 * ease(5.6, 4.2, d))
    paint = over(paint, (0.012, 0.007, 0.005), ease(4.3, 3.8, d))
    return over(paint, (0.30, 0.25, 0.2), ease(1.1, 0.5, np.hypot(d, 0) + 0.6 * np.abs(v[:, 1] - 1.6)))


def rind(at):
    """Stripes of two greens, white where the flesh begins"""
    wave = at.z + 0.7 * at.x + 7 * noise(at.p, 16, 2)
    paint = over(flat(at, (0.16, 0.42, 0.07)), (0.012, 0.085, 0.020), ease(-0.15, 0.25, np.sin(np.pi * wave / 13)))
    return over(paint, (0.62, 0.70, 0.42), at.on('sole') * ease(9, 11.5, at.low))


def cow(at):
    return over(flat(at, (0.66, 0.65, 0.62)), (0.010, 0.009, 0.010), ease(-0.02, 0.02, noise(at.p + 5, 38, 2) + 0.10 * noise(at.p, 9) - 0.10))


def muzzle(at):
    """The toes are the pink nose of the cow"""
    paint = flat(at, (0.68, 0.27, 0.27)) * (1 + 0.10 * noise(at.p, 12, 2))[:, None]
    hole = np.hypot((np.abs(at.x - 205) - 20 - 0.25 * (at.y - 50)) / 6.0, (at.y - 50) / 9.0)
    return over(paint, (0.10, 0.018, 0.020), (at.z < -225) * ease(1.06, 0.94, hole))


# --- Of a game show
class Show(Low):
    """A thick sneaker: a sole with windows, a clip of metal on the heel, a strap over the laces, arrows on its sides"""
    SPRING, WELT, WIDER, TOP, FRONT = 9, 24, 6, 156, -270
    TOPS = (34, 45, 52, 62, 90, 130, 152, 152, 142)

    def shape(self):
        q = self.box
        foot, self.y = self.foot()
        leg = both(self.shaft(rx=(36, 38, 40, 43, 43, 43), front=(-68, -73, -69, -63, -62, -62), back=(53, 43, 38, 41, 41, 41)), 36 - q.y, k=2)
        self.d_upper = d = self.box.even(either(foot, leg, k=30))
        self.base = q.smooth(d)
        s, t, f, r = self.s, self.t, self.f, self.r
        self.curves = {
            'cap': Curve(self, [s(-1, -140, 22), s(-1, -164, 40), t(184, -182), t(205, -190), t(228, -180), s(1, -160, 40), s(1, -130, 22)], t(205, -210)),
            'gap': Curve(self, [f(184, 176), f(185, 140), f(190, 106), f(204, 86), f(218, 106), f(213, 140), f(212, 176)], f(198, 140)),
            'heel': Curve(self, [s(-1, 8, 22), s(-1, 14, 60), r(-150, 104), r(180, 122), r(150, 104), s(1, 14, 60), s(1, 8, 22)], r(180, 70)),
            'strap': Curve(self, [r(a, 135 + 7 * np.cos(np.radians(a))) for a in range(0, 360, 30)], closed=True),
            'quarter': Curve(self, [s(-1, -70, 20), s(-1, -96, 46), t(182, -124), t(205, -140), t(230, -124), s(1, -96, 46), s(1, -70, 20)], s(1, -30, 60)),
        }
        i, p = q.near(d, 10)
        gap, cap, heel = (self.curves[k].of(p)[0] for k in ('gap', 'cap', 'heel'))
        rise = self.TOP + 0.06 * (p[:, 2] - SHAFT[2]) - p[:, 1]
        more = 1.8 * ease(1.2, -1.2, gap) - 1.5 * ease(-1, 2, gap) + 1.4 * ease(-1.2, 0.8, cap) + 2.6 * ease(-1.0, 0.8, heel)
        more += 4.0 * np.sqrt(np.clip(1 - ((rise - 11) / 13) ** 2, 0, 1)) * ease(0, -8, gap)              # a padded collar
        more -= 1.2 * within(p[:, 2], -150, -122, 10) * ease(24, 42, p[:, 1]) * groove(((p[:, 2] + 5 * noise(p, 40)) % 13) - 6.5, 2.6) * ease(3, -4, cap)
        d = d.copy(); d[i] -= more
        body = both(d, q.y - self.TOP - 0.06 * (q.z - SHAFT[2]), k=5)
        self.solid = q.smooth(d)
        y, plan = self.y, self.outline(0)
        back = ease(-60, 20, q.z)
        side = plan - self.WIDER - 5 * back * within(y, -14, 6, 8) - 4 * ease(-150, -200, q.z) + 2.4 * groove(y - 13 - 3 * np.sin(q.z / 30), 2.0) + 0.03 * (y + 14)
        windows = self.window(q.z, y)
        side = side + 2.6 * ease(-0.6, 0.6, windows)
        sole = both(both(side, y - self.WELT - 7 * ease(-190, -225, q.z) - 5 * ease(20, 50, q.z), self.FLOOR + 6 * within(q.z, -86, -60, 8) - y, k=4), -self.lugs(5, 16, 4), k=1)
        eyes = self.eyelets(self.rows(5, 90, 128), (18, 19))
        self.metal = np.full(d.shape, 50, np.float32)
        lace = self.lace(eyes, 2.7)
        for pair in eyes:
            for e in pair:
                n = q.slope(self.solid, e[None])[0]
                self.ring(e + 1.3 * n, n, 3.5, 1.3)
        # The strap goes over all of it, with a buckle outside
        band = self.curves['strap']
        near = np.abs(q.y - 135) < 30
        at = np.stack([q.x[near], q.y[near], q.z[near]], 1).astype(float)
        far = band.of(at)[0]
        strap = np.full(d.shape, 50, np.float32)
        hull = either(d, self.close(self.cords[1], 2.6, 9), k=6)
        strap[near] = both(hull[near] - 3.8, np.abs(far) - 11, k=1.5)
        self.buckle = c = r(62, 138)
        n = q.slope(self.solid, c[None])[0]
        v = np.stack([q.x - c[0], q.y - c[1], q.z - c[2]], -1)
        up, a = v @ n, unit(np.array([0, 1.0, 0]) - n * n[1]); b = np.cross(n, a)
        box = np.maximum(np.maximum(np.abs(v @ a) - 13.5, np.abs(v @ b) - 10), np.abs(up - 7) - 4)
        self.metal = np.minimum(self.metal, both(box, -np.maximum(np.maximum(np.abs(v @ a) - 7.5, np.abs(v @ b) - 4), 6.2 - up), k=1.2).astype(np.float32))
        sock, room = self.sock()
        return self.gather(body, room, sock=sock, sole=sole, lace=self.slim(lace), strap=strap, metal=self.slim(self.metal))

    def window(self, z, y):
        """mm inside of the windows in the heel, through which its springs are seen"""
        k = ((z + 60) / 21 + 0.5) % 1 - 0.5
        return 5.0 - np.hypot(np.maximum(np.abs(k * 21) - 3.2, 0), y - 0.5) - 60 * ((z < -52) | (z > 48))

    def panels(self, at):
        """height, thread, tongue, cap, clip on the heel, stripes, quarter"""
        if hasattr(at, '_panels'):
            return at._panels
        (cap, a), (gap, g), (heel, b), (quarter, c) = (at.of(k) for k in ('cap', 'gap', 'heel', 'quarter'))
        on, tongue, clip, rubber = at.on('upper'), ease(-0.6, 0.2, gap), ease(-0.4, 0.3, heel), ease(-0.4, 0.3, cap)
        free = (1 - tongue) * (1 - clip) * (1 - rubber)
        lean = at.z - 0.8 * np.abs(at.low - 64)         # arrows that point forwards
        u = lean % 27
        bar = np.where(np.abs(at.n[:, 0]) > 0.45, np.minimum(np.minimum(np.minimum(u, 27 - u) - 5.5, np.minimum(lean + 81, 27 - lean)), np.minimum(at.low - 34, 94 - at.low)), -9)
        stripes = ease(-0.3, 0.3, bar) * ease(-15, -17, gap)
        h, t = panel(quarter, c, 1.0)
        x, y = panel(gap + 14, g, 1.0, (2.0,)); face = ease(-0.4, 0.3, gap + 14)
        h, t = h * (1 - face) + x + face * 0.4, np.maximum(t * (1 - face), y)
        h = h + 1.1 * stripes
        t = t * (1 - stripes)
        rise = self.TOP + 0.06 * (at.z - SHAFT[2]) - at.y
        x, y = stitched(rise, at.z + at.x, (24.0,)); h, t = h + x, np.maximum(t, y * (1 - face))
        at._panels = h * on * free, t * on * free, tongue * on, rubber * on * (1 - tongue), clip * on, stripes * on * free, ease(-0.4, 0.3, quarter) * on * free
        return at._panels

    def height(self, at):
        h, t, tongue, cap, clip, stripes, quarter = self.panels(at)
        on, free = at.on('upper'), 1 - np.minimum(t * 2, 1)
        plain = on * free * (1 - tongue) * (1 - cap) * (1 - clip) * (1 - stripes)
        u, v = tiles(at)
        mesh = -0.5 * ease(1.35, 0.9, np.hypot(((u + 2 * (np.floor(v / 3.4) % 2)) % 4) - 2, (v % 3.4) - 1.7))       # small holes
        h = h + plain * ((1 - quarter) * mesh + quarter * 0.7 * leather(at)) + on * tongue * (0.45 * woven(at, 1.7, 1.7, 2) - 0.2)
        h = h - 0.7 * clip * sum(groove(at.y - k, 0.9) for k in (52, 60, 68))
        strap = at.on('strap')
        h = h + strap * (0.4 * woven(at, 1.8, 1.8, 2) - 0.2)
        return h + self.ribs(at) + at.on('sole') * 0.6 * self.tread(at) + at.on('lace') * braid(at) + at.on('inside') * 0.4 * woven(at, 1.4, 1.4)

    def thread(self, at):
        return self.panels(at)[1]

    def glass(self, at):
        return at.on('sole') * (np.abs(at.n[:, 1]) < 0.75) * ease(-0.2, 0.4, self.window(at.z, at.low))

    def matter(self, at, h):
        _, t, tongue, cap, clip, stripes, quarter = self.panels(at)
        rough = 0.80 - 0.36 * quarter - 0.40 * np.maximum(stripes, cap)
        rough = np.where(np.maximum(tongue, t) > 0.5, 0.92, rough + 0.05 * noise(at.p, 12, 3))
        rough = np.where(at.on('sole') > 0, 0.60, np.where(at.on('lace', 'inside', 'sock', 'strap') > 0, 0.92, rough))
        metal = np.maximum(at.on('metal'), clip)
        return np.clip(np.where(metal > 0.5, 0.27 + 0.05 * noise(at.p, 5, 2), np.where(self.glass(at) > 0.5, 0.2, rough)), 0.2, 1), metal


def worn_on_air(mesh, quarter, cap, stripes, tongue, sole, glass, line, lace, strap, metal, sock, ring, thread):
    """Paint of the sneaker, a colour or a pattern (at -> colours) for each part"""
    def paint(at, h):
        _, t, tongue_, cap_, clip, bars, side = at.cut.panels(at)
        of = lambda c: c(at) if callable(c) else flat(at, c)
        mix = lambda a, c, k: a * (1 - k[:, None]) + of(c) * k[:, None]
        out = of(mesh)
        for colour, k in ((quarter, side), (cap, cap_), (stripes, bars), (tongue, tongue_)):
            out = mix(out, colour, k)
        out = over(out, thread, t)
        for colour, k in ((metal, np.maximum(clip, at.on('metal'))), (sole, at.on('sole')), (lace, at.on('lace')), (strap, at.on('strap')), (sock, at.on('sock', 'inside'))):
            out = mix(out, colour, k)
        out = mix(out, line, at.on('sole') * (np.abs(at.n[:, 1]) < 0.8) * within(at.low - 13 - 3 * np.sin(at.z / 30), -2, 2, 0.4))
        out = mix(out, glass, at.cut.glass(at))
        return mix(out, ring, at.on('sock') * np.maximum(within(at.y, 163, 167, 0.5), within(at.y, 171, 175, 0.5)))
    return paint


def fade(a, b, low=-60, high_=40):
    def of(at):
        k = ease(low, high_, at.z)[:, None]
        return np.array(a) * (1 - k) + np.array(b) * k
    return of


def broken(at):
    """A picture that went wrong: blocks of light in rows, some of them shifted"""
    u, v = tiles(at)
    row = np.floor(v / 4.2)
    chance = lambda a, b=0: np.abs(np.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1
    u = u + 40 * chance(row)
    long_ = 6 + 30 * chance(row, 3)
    block = np.floor(u / long_)
    r = chance(block, row)
    paint = flat(at, (0.014, 0.010, 0.026))
    for low, colour in ((0.55, (0.09, 0.02, 0.22)), (0.70, (0.015, 0.45, 0.60)), (0.82, (0.66, 0.02, 0.32)), (0.93, (0.62, 0.70, 0.66))):
        paint = over(paint, colour, r > low)
    return paint * np.where((v % 1.4) < 0.4, 0.55, 1)[:, None]


# --- More paints for the cuts of boot_skins.py
def pizza(at):
    """Cheese with everything on it"""
    paint = over(flat(at, (0.72, 0.42, 0.075)), (0.58, 0.16, 0.022), 0.8 * ease(0.0, 0.7, noise(at.p, 17, 3)))
    paint = over(paint, (0.76, 0.58, 0.24), ease(0.25, 0.8, noise(at.p + 90, 9, 3)))
    paint = over(paint, (0.42, 0.030, 0.010), ease(16, 5, at.low - 14 + 5 * noise(at.p, 9)))                     # sauce runs out below
    d, i, _ = strewn(at, 25, 14)
    d = d + 0.7 * noise(at.p, 9)
    kind = i % 4
    salami = kind < 2
    paint = over(paint, (0.30, 0.035, 0.010), salami * ease(10.9, 10.2, d))
    paint = over(paint, (0.50, 0.050, 0.022), salami * ease(9.6, 9.0, d))
    paint = over(paint, (0.66, 0.24, 0.13), salami * ease(9.2, 8.8, d) * ease(0.38, 0.62, noise(at.p, 3.2)))
    olive = kind == 2
    paint = over(paint, (0.016, 0.014, 0.012), olive * ease(5.8, 5.4, d) * ease(2.0, 2.4, d))
    leaf = (kind == 3) * ease(0.5, -0.5, np.abs(np.hypot(d, 0) - 0) - 7.5 + 2.2 * np.abs(noise(at.p + 7, 8)) * 2)
    return over(over(paint, (0.018, 0.15, 0.018), leaf), (0.07, 0.30, 0.05), leaf * ease(0.35, 0.7, noise(at.p, 2.6)))


def spotted_cat(at, h):
    d, i, v = strewn(at, 15.5, 21)
    d = d + 2.6 * noise(at.p, 6, 2)
    paint = over(flat(at, (0.50, 0.25, 0.060)), (0.62, 0.42, 0.17), 0.7 * ease(60, 12, at.low))
    paint = over(paint, (0.25, 0.085, 0.018), ease(5.0, 4.2, d))
    ring = ease(2.9, 3.5, d) * ease(6.7, 6.1, d) * ease(-0.20, -0.10, noise(at.p + 3 * (i % 7)[:, None], 6.5))
    paint = over(paint, (0.010, 0.007, 0.006), ring)
    return dressed(at, paint, (0.018, 0.018, 0.019), (0.012, 0.012, 0.012), (0.50, 0.34, 0.10), (0.75, 0.50, 0.17), tongue=(0.014, 0.012, 0.011))


def warned(at):
    """Slanted stripes of a tape on something that falls on one's head"""
    return over(flat(at, (0.72, 0.42, 0.008)), (0.011, 0.011, 0.012), ease(-0.06, 0.06, np.sin(np.pi * (at.z + 0.9 * at.y + 0.35 * (at.x - 204)) / 15)))


BLACK, GOLD, PINK, YELLOW, CYAN = (0.011, 0.011, 0.013), (0.80, 0.52, 0.16), (0.72, 0.030, 0.24), (0.78, 0.55, 0.012), (0.015, 0.42, 0.62)
duck, bunny, toon, show = Duck('duck'), Bunny('bunny'), Toon('toon'), Show('show')
SKINS = {
    **PLAIN,
    'duck': Skin(duck, animal((0.78, 0.50, 0.018), (0.80, 0.62, 0.10), (0.74, 0.20, 0.008), WHITE, (0.74, 0.22, 0.010), (0.66, 0.24, 0.012), bill), dirt=0, worn=0),
    'bunny': Skin(bunny, animal((0.66, 0.63, 0.60), (0.68, 0.30, 0.34), (0.62, 0.10, 0.14), (0.66, 0.62, 0.60), (0.66, 0.24, 0.30), (0.52, 0.22, 0.25), pink_ears), dirt=0, worn=0),
    'toon': Skin(toon, blown((0.60, 0.014, 0.010), (0.60, 0.014, 0.010), (0.76, 0.52, 0.020), (0.76, 0.52, 0.020), WHITE, WHITE, inked), dirt=0, worn=0),
    'clown': Skin(toon, blown(dotted, (0.62, 0.012, 0.012), (0.66, 0.65, 0.62), (0.62, 0.012, 0.012), WHITE, (0.015, 0.14, 0.60)), dirt=0.02, worn=0),
    'melon': Skin(toon, blown(flesh, flesh, rind, rind, (0.03, 0.20, 0.04), (0.20, 0.46, 0.09)), dirt=0, worn=0),
    'cow': Skin(toon, blown(cow, muzzle, (0.035, 0.026, 0.022), (0.66, 0.65, 0.62), (0.66, 0.65, 0.62), (0.68, 0.27, 0.27)), dirt=0.05, worn=0),
    'contestant': Skin(show, worn_on_air(WHITE, (0.62, 0.61, 0.59), PINK, PINK, YELLOW, (0.66, 0.65, 0.63), CYAN, YELLOW, YELLOW, BLACK, (0.72, 0.72, 0.74), WHITE, PINK, PINK), dirt=0.02),
    'cashout': Skin(show, worn_on_air((0.013, 0.013, 0.015), (0.020, 0.019, 0.020), (0.66, 0.37, 0.055), (0.66, 0.37, 0.055), BLACK, (0.014, 0.014, 0.015), (0.80, 0.50, 0.06), (0.66, 0.37, 0.055), (0.66, 0.37, 0.055), BLACK, GOLD, BLACK, (0.66, 0.37, 0.055), (0.66, 0.37, 0.055)), dirt=0, worn=0),
    'glitch': Skin(show, worn_on_air(broken, broken, (0.030, 0.016, 0.060), fade(CYAN, PINK), (0.014, 0.010, 0.026), (0.020, 0.014, 0.038), fade((0.02, 0.62, 0.80), (0.80, 0.03, 0.42)), fade(CYAN, PINK, -200, 40), (0.02, 0.55, 0.70), (0.66, 0.02, 0.32), (0.42, 0.36, 0.62), (0.020, 0.014, 0.038), CYAN, (0.02, 0.45, 0.60)), dirt=0, worn=0),
    'pizza': Skin(high, canvas(pizza, (0.42, 0.030, 0.012), (0.42, 0.030, 0.012), (0.24, 0.085, 0.020), lace=(0.74, 0.60, 0.30), thread=(0.42, 0.030, 0.012), rubber=(0.44, 0.19, 0.045), sock=(0.56, 0.030, 0.020)), dirt=0.03),
    'leopard': Skin(combat, spotted_cat, dirt=0.03),
    'hazard': Skin(tactical, light((0.014, 0.014, 0.015), warned, BLACK, BLACK, (0.72, 0.42, 0.008), (0.72, 0.13, 0.006), (0.70, 0.42, 0.012), STEEL, (0.012, 0.012, 0.013)), dirt=0.18),
}
