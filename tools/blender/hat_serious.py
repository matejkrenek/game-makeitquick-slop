"""The serious hats for hats.py: a fedora and a tweed cap for agents, a peaked cap for parades, helmets for the army. Written the same way as hat_skins.py. SKINS = all hats of the game."""
import numpy as np

import hat_show
from hat_show import Cowboy, Mirrored, ball_at
from hat_skins import Cap, Cut, Flat, HatSkin, both, boonie, camouflage, cap, dome, either, light, of_cap, sewn, twill
from mask_skins import SNOW, Sheet, curve, ease, flat, groove, noise, over, within

BLACK, SILVER, BRASS = (0.011, 0.011, 0.012), (0.62, 0.62, 0.62), (0.70, 0.43, 0.13)
# Colours of the army, the same for every piece of clothes
KINDS = {
    'woodland': ((0.108, 0.095, 0.056), (0.045, 0.058, 0.030), (0.043, 0.030, 0.020), (0.010, 0.010, 0.009)),
    'field': ((0.26, 0.20, 0.115), (0.105, 0.105, 0.050), (0.075, 0.043, 0.022), (0.42, 0.34, 0.215)),
    'winter': ((0.60, 0.61, 0.62), (0.36, 0.38, 0.40), (0.68, 0.68, 0.67), (0.13, 0.14, 0.155)),
}


def box_at(x, y, z, *half, soft=2.0):
    """A block with rounded edges around 0"""
    a, b, c = (np.abs(k) - h + soft for k, h in zip((x, y, z), half))
    return np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2 + np.maximum(c, 0) ** 2) + np.minimum(np.maximum(np.maximum(a, b), c), 0) - soft


def rod(q, a, b, r):
    """A round bar with flat ends from a to b, (x, rise, z)"""
    a, b = np.array(a, float), np.array(b, float)
    long_ = np.linalg.norm(b - a)
    way = (b - a) / long_
    x, y, z = q.x - a[0], q.rise - a[1], q.z - a[2]
    t = x * way[0] + y * way[1] + z * way[2]
    out = np.sqrt(np.maximum(x * x + y * y + z * z - t * t, 0))
    return both(out - r, -t, t - long_, k=2.0)


# --- For agents
class Fedora(Cowboy):
    """Smooth felt, a crease on the top, two dents in front, the brim down over the eyes and up behind. A wide ribbon of silk with a flat bow"""
    name, count = 'fedora', 5200
    room = ((-150, -25, -178), (150, 172, 172))

    def crown(self, q):
        s = q.sizes
        ball = dome(q, 9.5, 3.5, 13, -2)
        crease = 17 * np.exp(-(q.x / 15) ** 2) * ease(s['long'] - 4, 40, np.abs(q.z + 4)) * ease(90, 122, q.rise)
        pinch = 13 * np.exp(-((np.abs(q.x) - 42) / 19) ** 2 - ((q.z + 66) / 32) ** 2) * ease(78, 114, q.rise)
        return either(ball + crease + pinch, q.skin(6) - 9, k=5) - 0.6 * noise(q.p, 50, 2)

    def plan_of(self, q):
        s = q.sizes
        return (np.sqrt((q.x / (s['wide'] + 47)) ** 2 + (q.z / (s['long'] + 52)) ** 2 + 1e-9) - 1) * 145

    def bow(self, q):
        """Two flat loops and a knot on the left: mm along it from the knot, and how thick it is"""
        return q.z - 2, 2.2 + 1.6 * within(np.abs(q.z - 2), 5, 26, 5) + 2.4 * ease(5.5, 4, np.abs(q.z - 2))

    def parts(self, q):
        ball = self.crown(q)
        out, ahead = np.maximum(ball, 0), np.cos(q.turn)
        low = 36 - 0.10 * (q.z + q.sizes['long']) - (0.24 * ease(-0.1, 0.9, ahead) + 0.02) * out + (0.0095 * ease(0.35, -0.7, ahead)) * out ** 2
        brim = both((np.abs(q.rise - low) - 1.9) * 0.85, self.plan_of(q), -(ball + 2), k=1.5)
        band = both(ball - 1.7, 4 - q.up, q.up - 40, k=1.2)
        along, thick = self.bow(q)
        bow = both(ball - 1.7 - thick, np.abs(along) - 27 + 3 * within(q.up, 18, 26, 6), 7 - q.up, q.up - 37, q.x, k=1.6)
        return {'crown': both(ball, -q.up, k=1.5), 'brim': brim, 'band': band, 'bow': bow}

    def height(self, at):
        h = 0.09 * noise(at.p, 1.2, 2) + 0.08 * noise(at.p, 5)
        hem = self.plan_of(at) + 6
        h = h + (sewn(hem, at.turn * 130)[0] + 0.4 * ease(0, 1, hem)) * at.of['brim']
        along, _ = self.bow(at)
        ribs = 0.14 * np.sin(2 * np.pi * at.across / 1.7)
        folds = 0.5 * np.sin(at.up * 0.55 + 0.6 * noise(at.p, 12)) * ease(20, 6, np.abs(along))
        h = np.where(at.of['band'], ribs - 0.4 * groove(np.minimum(at.up - 5, 39 - at.up), 0.6), h)
        return np.where(at.of['bow'], 0.14 * np.sin(2 * np.pi * at.up / 1.7) + folds - 0.8 * groove(np.abs(along) - 5, 0.7), h)

    def rough(self, at):
        return 0.93 - 0.45 * (at.of['band'] | at.of['bow'])

    def metal(self, at):
        return np.zeros(len(at.x))


class Tweed(Cut):
    """A flat cap: one piece of cloth pulled forward and sewn to a short peak"""
    name, count = 'tweed', 4400
    room = ((-118, -30, -172), (118, 142, 128))

    def crown(self, q):
        return dome(q, 9.5, 2.3, -2)

    def plan_of(self, q):
        ahead = -q.z - q.sizes['long']
        return (((np.abs(q.x) / 80) ** 2.5 + (np.abs(ahead + 40) / 82) ** 2.5 + 1e-9) ** (1 / 2.5) - 1) * 80

    def low(self, q, out):
        return 33 - 0.0042 * q.x ** 2 * ease(-4, 30, out) - 0.13 * out

    def parts(self, q):
        s = q.sizes
        ball = self.crown(q)
        folds = 2.2 * noise(q.p * np.array([1, 1.6, 0.7]), 38, 2) * ease(8, 40, q.up)
        front = ball_at(q, 0, 58, -46, 85, (s['wide'] + 8) / 85, 0.52, 1.03)
        cloth = both(either(ball, front, k=22) - folds - 1.0, -q.up, k=4)
        out = np.maximum(ball, 0)
        peak = both((np.abs(q.rise - self.low(q, out) - 1) - 2.4) * 0.85, self.plan_of(q), s['long'] - 45 + q.z, -(ball + 2), k=1.8)
        button = ball_at(q, 0, s['tall'] + 1, 0, 9, 1, 0.5, 1)
        return {'cloth': cloth, 'peak': peak, 'button': button}

    def threads(self, at):
        side = np.abs(at.x) - 52 - 0.05 * at.z
        top = at.of['cloth'] & (at.up > 12)
        h, t = np.zeros(len(at.x)), np.zeros(len(at.x))
        for mask, d, along in ((top, side - 4, at.z), (top, side + 4, at.z), (at.of['peak'], self.plan_of(at) + 6, at.x + at.z), (at.of['cloth'], at.up - 7, at.across)):
            a, b = sewn(d, along, 3.4)
            h, t = h + a * mask, np.maximum(t, b * mask)
        return h - 0.8 * groove(side, 0.8) * top, t

    def weave(self, at):
        """Herringbone: twill that turns every 11 mm. Returns the thread, 1 = the pale one"""
        flat_ = at.of['peak'] | (np.abs(at.n[:, 1]) > 0.5)
        u, v = np.where(flat_, at.x, at.across), np.where(flat_, at.z, at.way)
        zig = np.abs((u / 11) % 2 - 1) * 11
        return ease(-0.3, 0.3, np.sin(2 * np.pi * (v + zig) / 3.6))

    def height(self, at):
        return 0.30 * self.weave(at) + 0.16 * noise(at.p, 1.3, 2) - 0.2 + self.threads(at)[0]

    def rough(self, at):
        return 0.96


# --- For a parade
WREATH = Sheet()
for k in range(6):
    a = -1.25 + 0.42 * k
    x, y = 15.5 * np.cos(a), 15.5 * np.sin(a)
    WREATH.shape((x - 2.6 * np.sin(a) - 1.6 * np.cos(a), y + 2.6 * np.cos(a) - 1.6 * np.sin(a)), (x + 2.4 * np.cos(a) + 1.5 * np.sin(a), y + 2.4 * np.sin(a) - 1.5 * np.cos(a)), (x + 4.4 * np.sin(-a), y + 4.4 * np.cos(a)), (x - 2.0 * np.cos(a), y - 2.0 * np.sin(a)))
WREATH.line((2, -15.5), (9, -13), (14.5, -7), (15.8, 0), (14, 7), wide=1.6, thin=False)
for k in range(8):                                                             # a star of eight points in the middle
    a, r = k * np.pi / 4, 9.5 if k % 2 == 0 else 6.5
    WREATH.shape((r * np.sin(a), r * np.cos(a)), (2.6 * np.sin(a + 0.5), 2.6 * np.cos(a + 0.5)), (0, 0), (2.6 * np.sin(a - 0.5), 2.6 * np.cos(a - 0.5)), mirror=False, round_=False)
WREATH.done(0.25)


class Officer(Cut):
    """A peaked cap: a wide top that rises in front, a band, a cord with two buttons and a peak of patent leather"""
    name, count = 'officer', 5200
    room = ((-138, -30, -178), (138, 172, 150))

    def crown(self, q):
        return dome(q, 9.5, 2.6, -2)

    def plan_of(self, q):
        ahead = -q.z - q.sizes['long']
        return (((np.abs(q.x) / 82) ** 2.4 + (np.abs(ahead + 36) / 86) ** 2.4 + 1e-9) ** (1 / 2.4) - 1) * 82

    def wall(self, q, wider):
        s = q.sizes
        oval = (np.sqrt((q.x / (s['wide'] + 1 + wider)) ** 2 + (q.z / (s['long'] + 1 + wider)) ** 2 + 1e-9) - 1) * (s['wide'] + wider)
        return either(oval, q.skin(6) - 9.5 - wider, k=8)

    def lift(self, q):
        """mm over the band, whose rim is at 1"""
        rim = q.sizes['tall'] - 17 - 0.17 * q.z + 0.0004 * np.maximum(-q.z, 0) ** 2
        low = 33 - 0.10 * (q.z + q.sizes['long']) + 40
        return (q.rise - low) / np.maximum(rim - low, 12), rim

    def parts(self, q):
        s = q.sizes
        t, rim = self.lift(q)
        wide = self.wall(q, 21 * ease(-0.15, 1.05, t) ** 1.2)
        top = q.rise - rim - 14 * np.clip(1 - (q.x / (s['wide'] + 22)) ** 2 - (q.z / (s['long'] + 22)) ** 2, 0, 1)
        cloth = both(wide - 0.6 * noise(q.p, 40, 2), top * 0.95, 30 - q.up, k=5)
        band = both(self.wall(q, 1.8), -q.up, q.up - 40, k=1.2)
        out = np.maximum(self.wall(q, 0), 0)
        low = 34 - 0.0046 * q.x ** 2 * ease(-4, 30, out) - 0.50 * out
        peak = both((np.abs(q.rise - low) - 1.9) * 0.78, self.plan_of(q), s['long'] - 52 + q.z, -(self.wall(q, 0) + 2), k=1.5)
        ring = self.wall(q, 3.6)
        cord = both(np.sqrt(ring ** 2 + (q.up - 8) ** 2) - 3.4, q.z + 30, k=1)
        near = Mirrored(q)
        side = np.sqrt(np.maximum(1 - (30 / (s['long'] + 5)) ** 2, 0)) * (s['wide'] + 5)
        button = ball_at(near, side, 33 - 0.10 * (s['long'] - 30) + 8, -30, 7.5, 0.7, 1, 1)
        plate = both(np.abs(wide - 1) - 2.6, np.hypot(q.x, q.up - 55) - 21, q.z, k=1.5)
        return {'cloth': cloth, 'band': band, 'peak': peak, 'cord': cord, 'button': button, 'badge': plate}

    def height(self, at):
        h = twill(at, at.x, at.z) * 0.8
        t, _ = self.lift(at)
        h = h + 0.9 * within(np.abs(t - 0.98), 0, 0.035, 0.02) * at.of['cloth']
        h = np.where(at.of['band'], 0.16 * np.sin(2 * np.pi * at.up / 1.9) + 0.6 * (within(at.up, 37, 39.5, 0.4)), h)
        rim = self.plan_of(at)
        h = np.where(at.of['peak'], 0.015 * noise(at.p, 9) + 0.8 * within(rim, -4.5, 0, 0.5), h)
        h = np.where(at.of['cord'], 0.6 * np.sin(at.turn * 95 + at.up * 0.9), h)
        return np.where(at.of['badge'], 1.5 * WREATH.of(Flat(at.x, at.up - 55)) - 0.4 + 0.1 * noise(at.p, 2.5), h)

    def bright(self, at):
        """1 on the metal"""
        return np.maximum(at.of['cord'] | at.of['button'], at.of['badge'] * WREATH.of(Flat(at.x, at.up - 55)))

    def rough(self, at):
        return np.where(at.of['peak'], 0.13, np.where(self.bright(at) > 0.5, 0.30, 0.92))

    def metal(self, at):
        return (self.bright(at) > 0.5) * 1.0


# --- For the army
class Helmet(Cut):
    """Cut high over the ears: rails with slots, a plate for goggles in front, headphones and a strap under the chin. goggles: night vision turned up"""
    # The strap from the side, (back, rise): in front, behind and to the chin
    STRAPS = ((-42, 34), (-24, -58)), ((48, 30), (-24, -58)), ((-24, -58), (-104, -128))

    def __init__(self, name, goggles=False):
        self.name, self.goggles, self.count = name, goggles, 7600 if goggles else 6400
        self.room = ((-122, -150, -200 if goggles else -150), (122, 205 if goggles else 158, 152))

    def crown(self, q):
        return dome(q, 17, 2.25, 6, 9)

    def edge(self, q):
        """mm over the lower edge: straight in front, high over the ears, low behind"""
        a = np.abs(q.turn)
        return q.up - 2 - 27 * within(a, 1.15, 1.95, 0.32) + 10 * ease(2.1, 2.6, a)

    def strap(self, q):
        """mm outside of the nearest strap seen from the side, and along it"""
        out, way = np.full(np.shape(q.x), 99.0), np.zeros(np.shape(q.x))
        for a, b in self.STRAPS:
            a, b = np.array(a, float), np.array(b, float)
            long_ = np.linalg.norm(b - a)
            u, v = (b - a) / long_
            y, z = q.rise - a[1], q.z - a[0]
            t = np.clip(z * u + y * v, 0, long_)
            d = np.hypot(z - t * u, y - t * v) - 8.5
            way = np.where(d < out, t, way)
            out = np.minimum(out, d)
        return out, way

    def rail(self, q):
        """Along the edge over the ear: mm forward, mm over its middle"""
        return q.z - 6, q.up - 38 + 0.0016 * (q.z - 6) ** 2

    def parts(self, q):
        s, near = q.sizes, Mirrored(q)
        ball, up = self.crown(q), self.edge(q)
        shell = both(ball, -up, k=2.5)
        trim = both(np.abs(ball) - 1.6, np.abs(up - 2) - 4.5, k=1.5)
        pads = both(ball + 6, -up - 5, k=3)
        along, over_ = self.rail(q)
        side = ease(0.5, 0.8, np.abs(np.sin(q.turn)))
        slots = 2.6 * within(np.abs(over_), 0, 2.2, 0.8) * within(np.abs(((along + 11) % 22) - 11), 0, 6.5, 1)
        rails = both(ball - 6.5 * side + slots, np.abs(along) - 58, np.abs(over_) - 9.5, k=1.8)
        plate = both(ball - 4.5, np.abs(q.x) - 17 + 0.12 * np.maximum(q.up - 40, 0), np.abs(q.up - 46) - 20, q.z, k=1.8)
        cups = either(ball_at(near, s['wide'] - 2, 1, 8, 36, 0.60, 1.0, 0.82), box_at(near.x - s['wide'] - 9, q.rise - 1, q.z - 8, 11, 23, 18, soft=7), k=5)
        arms = both(np.abs(near.x - s['wide'] - 9) - 3, np.abs(q.z - 8) - 5, 10 - q.rise, q.rise - 52, k=1.5)
        d, _ = self.strap(q)
        strap = both(np.abs(q.skin(10) - 7.5) - 1.6, d, q.rise - 40, k=1.0)
        out = {'shell': shell, 'trim': trim, 'pads': pads, 'rails': rails, 'plate': plate, 'cups': np.minimum(cups, arms), 'strap': strap}
        if self.goggles:
            out.update(self.night(q, near))
        return out

    def night(self, q, near):
        """Two tubes on an arm, turned up"""
        z = -q.sizes['long'] - 12
        arm = either(box_at(q.x, q.rise - 88, q.z - z + 2, 10, 17, 13), box_at(q.x, q.rise - 116, q.z - z + 16, 9, 17, 9), k=5)
        bridge = box_at(q.x, q.rise - 130, q.z - z + 21, 32, 8, 8)
        a, b = (32, 105, z - 26), (32, 178, z - 32)
        mid = lambda t: tuple(np.array(a) * (1 - t) + np.array(b) * t)
        tube = either(rod(near, a, mid(0.30), 15.5), rod(near, mid(0.26), mid(0.72), 18), rod(near, mid(0.70), b, 21), k=2)
        glass = np.minimum(rod(near, mid(0.93), mid(1.012), 16.5), rod(near, mid(-0.012), mid(0.1), 11.5))
        tube = np.maximum(tube, -np.minimum(rod(near, mid(0.95), mid(1.1), 17.5), rod(near, mid(-0.1), mid(0.05), 12.5)))
        pack = both(self.crown(q) - 17, np.abs(q.x) - 27, np.abs(q.up - 58) - 21, 20 - q.z, k=4)
        return {'mount': np.minimum(arm, bridge), 'tubes': tube, 'glass': glass, 'pack': pack}

    def covers(self, q):
        return self.edge(q) > 2

    def gear(self, at):
        return np.any([at.of[k] for k in at.of if k != 'shell'], 0)

    def height(self, at):
        shell = 0.07 * noise(at.p, 1.5, 2) + 0.03 * noise(at.p, 8)
        # Hook and loop for patches: on the sides of the top and behind
        d = self.fuzzy(at)
        shell = np.where(d < 0, 0.55 + 0.30 * noise(at.p, 0.9, 2), shell) - 0.4 * groove(d - 0.8, 0.7)
        for x, y in ((58, 0),):                                               # bolts
            r = np.hypot(at.z - 6 - x, at.up - 62)
            shell = shell + 0.8 * ease(5, 4.2, r) - 0.9 * ease(2.4, 1.8, r)
        h = np.where(at.of['shell'], shell, 0.05 * noise(at.p, 1.6, 2))
        _, way = self.strap(at)
        h = np.where(at.of['strap'], 0.20 * np.sin(2 * np.pi * way / 2.2) + sewn(self.strap(at)[0] + 2.5, way)[0], h)
        r = np.maximum(np.abs(at.x) - 0, 0)
        screws = np.hypot(r - 10, np.abs(at.up - 46) - 13)
        h = np.where(at.of['plate'], h + 0.6 * ease(3.6, 3.0, screws) - 0.8 * ease(1.8, 1.2, screws) - 1.6 * ease(1.2, 0.2, np.maximum(np.abs(at.x) - 5, np.abs(at.up - 46) - 8)), h)
        cup = np.maximum(np.abs(at.rise - 1) - 15, np.abs(at.z - 8) - 11)
        h = np.where(at.of['cups'], h - 0.8 * groove(cup, 0.8) + 0.5 * np.sin(at.rise * 1.3) * ease(-2, -3, cup), h)
        if self.goggles:
            rings = 0.45 * np.sin(np.arctan2(np.abs(at.x) - 32, at.z + at.sizes['long'] + 40) * 26) * within(at.rise, 162, 172, 0.7)
            h = np.where(at.of['tubes'], h + rings - 0.7 * (groove(at.rise - 126, 0.8) + groove(at.rise - 157, 0.8)), h)
            h = np.where(at.of['pack'], h - 0.7 * groove(np.abs(at.up - 58) - 12, 0.8) + 0.5 * ease(1, 0, np.abs(at.x) - 14) * (np.abs(at.up - 58) < 9), h)
            h = np.where(at.of['glass'], 0, h)
        return h

    def fuzzy(self, at):
        on = at.of['shell']
        top = np.maximum(np.abs(np.abs(at.x) - 44) - 15, np.abs(at.z + 8) - 34)
        back = np.maximum(np.abs(at.x) - 34, np.abs(at.up - 66) - 15)
        d = np.where((at.rise > 92), top, 50)
        return np.where(on, np.where((at.z > 40) & (at.rise < 100) & (not self.goggles), back, d), 50)

    def rough(self, at):
        k = np.where(at.of['shell'], np.where(self.fuzzy(at) < 0, 0.97, 0.74), 0.60)
        k = np.where(at.of['strap'] | at.of['pads'], 0.93, k)
        return np.where(at.of['glass'], 0.05, k) if self.goggles else k

    def metal(self, at):
        return at.of['plate'] * 0.6


fedora, tweed, officer, helmet, night = Fedora(), Tweed(), Officer(), Helmet('helmet'), Helmet('night', goggles=True)


# --- Paints
def felt(at, colour, ribbon):
    return over(flat(at, colour) * (1 + 0.10 * noise(at.p, 22, 2))[:, None], ribbon, at.of['band'] | at.of['bow'])


def dyed_fedora(at, h):
    return felt(at, light(1.0), light(0.16))


def agent(at, h):
    """Midnight black with black silk"""
    return felt(at, (0.017, 0.018, 0.022), (0.008, 0.008, 0.009))


def ivory(at, h):
    """Pale straw colour with a black ribbon"""
    return felt(at, (0.56, 0.49, 0.37), (0.012, 0.012, 0.013))


def dyed_tweed(at, h):
    return over(flat(at, light(0.62)), light(1.25), tweed.weave(at))


def country(at, h):
    """Brown herringbone with a thin square of blue and rust over it"""
    paint = over(flat(at, (0.060, 0.036, 0.020)), (0.235, 0.165, 0.095), tweed.weave(at))
    flat_ = at.of['peak'] | (np.abs(at.n[:, 1]) > 0.5)
    u, v = np.where(flat_, at.x, at.across), np.where(flat_, at.z, at.way)
    for k, colour in ((0, (0.030, 0.060, 0.100)), (22, (0.24, 0.060, 0.016))):
        paint = over(paint, colour, 0.60 * np.maximum(within((u + k) % 44, 21, 22.6, 0.3), within((v + k) % 44, 21, 22.6, 0.3)))
    return over(paint, (0.10, 0.065, 0.035), tweed.threads(at)[1] * 0.7)


def uniform(at, cloth, band, metal):
    paint = over(flat(at, cloth), band, at.of['band'])
    paint = over(paint, tuple(k * 1.4 for k in band), at.of['cloth'] * within(np.abs(officer.lift(at)[0] - 0.98), 0, 0.03, 0.01))
    paint = over(paint, (0.006, 0.006, 0.007), at.of['peak'])
    paint = over(paint, (0.010, 0.010, 0.011), at.of['badge'])
    return over(paint, metal, officer.bright(at))


def parade(at, h):
    return uniform(at, (0.022, 0.030, 0.016), (0.012, 0.016, 0.009), BRASS)


def admiral(at, h):
    return uniform(at, (0.62, 0.61, 0.58), (0.010, 0.012, 0.020), BRASS)


def on_helmet(at, shell, gear, web):
    cut = at.cut
    paint = over(shell, shell.mean(0) * 0.75, cut.fuzzy(at) < 0)
    # Rubbed on the edges by use
    paint = paint * (1 + 0.35 * ease(0.35, 0.8, noise(at.p, 13, 3)))[:, None]
    paint = np.where(cut.gear(at)[:, None], flat(at, gear), paint)
    paint = over(paint, web, at.of['strap'])
    paint = over(paint, tuple(0.6 * k for k in web), at.of['pads'])
    if cut.goggles:
        paint = over(paint, (0.004, 0.030, 0.020), at.of['glass'])
    return paint


def dyed_helmet(at, h):
    return on_helmet(at, flat(at, light(1.0)), light(0.22), light(0.35))


def in_kind(kind, web, size=0.95):
    return lambda at, h: on_helmet(at, camouflage(at, KINDS[kind], size), (0.016, 0.016, 0.016), web)


def covert(at, h):
    return on_helmet(at, flat(at, (0.021, 0.022, 0.024)), (0.010, 0.010, 0.011), (0.013, 0.013, 0.014))


SKINS = {
    **hat_show.SKINS,
    'fedora': HatSkin(fedora, dyed_fedora, dyed=True),
    'agent': HatSkin(fedora, agent),
    'ivory': HatSkin(fedora, ivory),
    'flatcap': HatSkin(tweed, dyed_tweed, dyed=True),
    'country': HatSkin(tweed, country),
    'parade': HatSkin(officer, parade),
    'admiral': HatSkin(officer, admiral),
    'helmet': HatSkin(helmet, dyed_helmet, dyed=True),
    'infantry': HatSkin(helmet, in_kind('woodland', (0.045, 0.045, 0.026))),
    'field': HatSkin(helmet, in_kind('field', (0.20, 0.135, 0.070))),
    'winter': HatSkin(helmet, in_kind('winter', (0.30, 0.31, 0.32))),
    'covert': HatSkin(night, covert),
}
