"""The serious ski masks for masks.py: one of thin black cloth with sunglasses and an earpiece, a gas mask over a hood, and camouflage. Written the same way as mask_skins.py. SKINS = all masks of the game."""
import numpy as np

import mask_skins
from mask_skins import GREY, Fleece, Skin, both, curve, ease, flat, groove, hole_of, noise, operator, over, within

BLACK = (0.010, 0.010, 0.011)


def near(d, *more, k=2.0):
    """What is in any of them, joined softly"""
    for f in more:
        h = np.clip(0.5 + 0.5 * (f - d) / k, 0, 1)
        d = f * (1 - h) + d * h - k * h * (1 - h)
    return d


class Geared(Fleece):
    """A mask of cloth with things on it. things(box) -> their fields by names; at.of(name) = where a point is on one"""
    count = 8200

    def __init__(self, name):
        super().__init__(name, False)

    def shape(self, box):
        whole, cloth = super().shape(box)
        self.box, self.fields = box, self.things(box)
        self.cloth = cloth
        return whole, np.minimum.reduce([cloth, *self.fields.values()])

    def on(self, at):
        """The name of the nearest thing for every point, '' = cloth"""
        if getattr(at, 'near', None) is None:
            d = np.stack([self.box.sample(f, at.p) for f in (self.cloth, *self.fields.values())])
            at.near = np.array(['', *self.fields])[np.argmin(d, 0)]
        return at.near


class Shades(Geared):
    """Sunglasses, and an earpiece whose cord goes behind the ear into the collar"""
    CORD = curve(np.array([(-93, -14), (-104, -2), (-116, -18), (-112, -48), (-108, -80), (-116, -120), (-124, -160)], float))      # from the right side: front, rise

    @staticmethod
    def lens(x, rise):
        """mm outside of a lens"""
        a, r = np.abs(x) - 33, rise + 3
        half = 21 + 0.10 * a                                                   # taller outside
        return ((np.abs(a / 27.5) ** 3.2 + np.abs(r / half) ** 3.2 + 1e-9) ** (1 / 3.2) - 1) * 21

    @staticmethod
    def ahead(x):
        """How far in front of the eyes the glasses are"""
        return 25 - 0.0040 * x ** 2

    def things(self, box):
        x, rise, front = np.abs(box.x), box.rise, box.front
        d, far = self.lens(box.x, rise), (front - self.ahead(box.x) - 0.08 * rise) * 0.9
        glass = both(np.abs(far) - 1.7, d + 1, k=1)
        frame = both(np.abs(far) - 2.9, d - 3.4, -(d + 0.6), k=1.2)
        bridge = both(np.abs(far + 0.5) - 2.6, np.abs(rise - 6) - 3.4, x - 11, k=1.2)
        # The arms go straight back and lie on the head
        side = np.minimum(x - 63.5 - 0.10 * np.maximum(8 - front, 0), box.skin(5) - 7.5)
        arm = both(np.abs(side) - 2.0, np.abs(rise - 9 + 0.06 * np.maximum(-front, 0)) - 4.6, front - self.ahead(63) - 1, -front - 104, 40 - x, k=1.4)
        bud = np.sqrt((box.skin(5) - 6) ** 2 + (front + 92) ** 2 + (rise + 16) ** 2) - 8
        bud = np.where(box.x > 0, bud, 50)
        line = np.full(box.x.shape, 99.0)
        for f, r in self.CORD[::2]:
            line = np.minimum(line, np.hypot(front - f, rise - r))
        cord = np.where(box.x > 0, np.hypot(line, box.skin(10) - 6.5) - 3.0, 50)
        return {'glass': glass, 'frame': np.minimum(np.minimum(frame, bridge), arm), 'cord': np.minimum(bud, both(cord, -12 - box.collar, k=1))}

    def height(self, at):
        on = self.on(at)
        h = np.where(on == '', super().height(at), 0.0)
        return np.where(on == 'cord', 0.5 * np.sin((at.rise + 0.6 * at.front) * 2.4) * (at.rise < -28), h)

    def rough(self, at):
        on = self.on(at)
        return np.select([on == 'glass', on == 'frame', on == 'cord'], [0.04, 0.22, 0.35], 0.88)


class Gas(Geared):
    """A face of rubber with two round glasses, a valve to speak through, two filters and straps around the head"""
    @staticmethod
    def eye(x, rise, front):
        """A round glass that looks a little to its side: mm from its axis, mm in front of its middle"""
        way = np.array([0.36, 0.0, 0.933])
        a, b, c = np.abs(x) - 33, rise - 0, front - 20
        t = a * way[0] + c * way[2]
        return np.sqrt(np.maximum(a * a + b * b + c * c - t * t, 0)), t

    @staticmethod
    def filter(x, rise, front):
        way = np.array([0.72, -0.30, 0.626]) / np.linalg.norm([0.72, -0.30, 0.626])
        a, b, c = np.abs(x) - 38, rise + 66, front - 22
        t = a * way[0] + b * way[1] + c * way[2]
        return np.sqrt(np.maximum(a * a + b * b + c * c - t * t, 0)), t

    @staticmethod
    def valve(x, rise, front):
        way = np.array([0, -0.34, 0.94])
        b, c = rise + 58, front - 42
        t = b * way[1] + c * way[2]
        return np.sqrt(np.maximum(x * x + b * b + c * c - t * t, 0)), t

    def face(self, x, rise, front):
        """mm outside of the rubber, seen along the head"""
        a = np.abs(x) + np.maximum(8 - front, 0) * 0.85
        return ((np.abs(a / 78) ** 2.6 + np.abs((rise + 42) / 77) ** 2.6 + 1e-9) ** (1 / 2.6) - 1) * 75

    def things(self, box):
        x, rise, front, skin = box.x, box.rise, box.front, box.skin(10)
        edge = self.face(x, rise, front)
        rubber = both(box.skin(14) - 7.5 - 1.8 * np.exp(-((edge + 4) / 3) ** 2), edge, -front - 60, k=3)
        nose = np.sqrt((x / 1.05) ** 2 + ((rise + 56) / 1.1) ** 2 + ((front - 26) / 0.95) ** 2) - 31
        r, t = self.eye(x, rise, front)
        socket = both(r - 28.5 - 0.12 * np.maximum(-t, 0), t - 6.5, -t - 34, k=2)
        rubber = near(rubber, nose, socket, k=9)
        rubber = np.maximum(rubber, -both(r - 23, -t + 3.5, k=0.5))
        glass = both(r - 24, t - 4.6, -t - 2, k=1.5)
        rim = both(np.abs(r - 25.4) - 2.4, np.abs(t - 6) - 2.6, k=1.2)
        r, t = self.filter(x, rise, front)
        can = both(r - 27, t - 37, 13 - t, k=2.5)
        can = np.minimum(can, both(r - 17, t - 16, -t - 12, k=1))
        can = np.maximum(can, -both(np.abs(r - 13) - 8.5, 34.6 - t, k=0.8))
        r, t = self.valve(x, rise, front)
        valve = both(r - 17, t - 17, -t - 14, k=2.5)
        # Straps: over the ear, under it, both to the back of the head
        s = np.minimum(np.abs(rise - 8 + 0.10 * front) - 6, np.abs(rise + 52 - 0.42 * np.maximum(-front - 10, 0)) - 6)
        strap = both(np.abs(skin - 7.2) - 1.5, s, front + 8, k=1)
        buckle = both(np.abs(skin - 8.4) - 2.6, s - 3, np.abs(front + 46) - 7, k=1.5)
        return {'rubber': rubber, 'glass': glass, 'rim': np.minimum(rim, buckle), 'can': can, 'valve': valve, 'strap': strap}

    def height(self, at):
        on = self.on(at)
        h = np.where(on == '', super().height(at), 0.06 * noise(at.p, 2.0, 2))
        rubber = 0.06 * noise(at.p, 1.8, 2) + 0.10 * noise(at.p, 14) - 0.5 * groove(self.face(at.x, at.rise, at.front) + 11, 0.9)
        h = np.where(on == 'rubber', rubber, h)
        r, t = self.filter(at.x, at.rise, at.front)
        h = np.where(on == 'can', h + 0.55 * np.sin(t * 1.25) * within(t, 17, 31, 0.5) * (r > 25) + 0.6 * np.sin(r * 1.6) * (t > 30) * (r < 25), h)
        r, t = self.valve(at.x, at.rise, at.front)
        holes = np.hypot((at.x + 2.6) % 5.2 - 2.6, (at.rise + 2.6) % 5.2 - 2.6)
        h = np.where(on == 'valve', h - 1.3 * ease(1.7, 1.1, holes) * (r < 12.5) - 0.8 * groove(r - 14, 0.8) * (t > 10), h)
        h = np.where(on == 'strap', 0.20 * np.sin(2 * np.pi * at.front / 2.0), h)
        return np.where(on == 'glass', 0.0, h)

    def rough(self, at):
        on = self.on(at)
        return np.select([on == 'glass', on == 'rubber', on == 'rim', on == 'can', on == 'valve', on == 'strap'], [0.05, 0.50, 0.38, 0.55, 0.45, 0.92], 0.88)

    def metal(self, at):
        return (self.on(at) == 'rim') * 0.9


shades, gas = Shades('shades'), Gas('gas')


class Clean(Skin):
    """Cloth as on the other masks, things on it without its fluff"""
    def paint(self, at, h):
        thing = (self.cut.on(at) != '')[:, None]
        return np.where(thing, self._paint(at, h), super().paint(at, h))


def coloured(at, cloth, **things):
    paint, on = flat(at, cloth), at.near
    for name, colour in things.items():
        paint = np.where((on == name)[:, None], np.asarray(colour), paint)
    return paint


def agent(at, h):
    paint = coloured(at, (0.014, 0.014, 0.016), glass=(0.006, 0.006, 0.007), frame=BLACK, cord=(0.42, 0.34, 0.27))
    # A little lighter to the lower edge, as such glass is
    return over(paint, (0.030, 0.024, 0.020), (at.near == 'glass') * ease(4, -22, at.rise))


def geared(at, cloth, rubber, dark=BLACK):
    paint = coloured(at, cloth, glass=(0.012, 0.012, 0.011), rubber=rubber, rim=(0.10, 0.10, 0.105), can=dark, valve=dark, strap=dark)
    dust = ease(0.2, 0.9, noise(at.p, 15, 3)) * (at.near == 'rubber')
    return paint * (1 + 0.5 * dust)[:, None]


def dyed_gas(at, h):
    """The hood and the filters take the colour, rubber is nearly black"""
    return geared(at, (GREY,) * 3, (0.060,) * 3, (GREY * 0.55,) * 3)


def covert(at, h):
    return geared(at, (0.016, 0.017, 0.019), (0.014, 0.014, 0.015))


def in_kind(colours, web, size=1.0):
    """Camouflage of the army with a panel of its own colour"""
    def paint(at, h):
        p = at.p * [0.75, 1.0, 0.75] / size + 9 * np.stack([noise(at.p + k, 28, 2) for k in (0, 40, 80)], 1)
        out = flat(at, colours[0])
        for colour, wide, more, shift in ((colours[1], 46, -0.12, 0), (colours[2], 42, 0.20, 311), (colours[3], 36, 0.42, 733)):
            out = over(out, colour, ease(more - 0.02, more + 0.02, noise(p + shift, wide, 2)))
        inside, hole = operator.mesh(at)
        out = over(out, tuple(k * 0.8 for k in web), inside)
        out = over(out, (0.02, 0.018, 0.015), inside * ease(1.25, 0.8, hole))
        return over(out, web, np.maximum(operator.threads(at)[1] * 0.8, ease(9.8, 9.0, hole_of(at.wide_x, at.rise)) * 0.7))
    return paint


SKINS = {
    **mask_skins.SKINS,
    'agent': Clean(shades, agent),
    'gas': Clean(gas, dyed_gas, dyed=True),
    'covert': Clean(gas, covert),
    'field': Skin(operator, in_kind(((0.26, 0.20, 0.115), (0.105, 0.105, 0.050), (0.075, 0.043, 0.022), (0.42, 0.34, 0.215)), (0.20, 0.135, 0.070))),
    'winter': Skin(operator, in_kind(((0.60, 0.61, 0.62), (0.36, 0.38, 0.40), (0.68, 0.68, 0.67), (0.13, 0.14, 0.155)), (0.48, 0.49, 0.50))),
}
