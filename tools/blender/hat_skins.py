"""Hats for hats.py: cuts = what they are sewn or knitted of, skins = a cut with a paint. All patterns are our own drawings.
A cut has parts(q) -> a field of every part, crown(q) -> only what goes around the head, height(at) -> mm of threads, seams and hems, rough(at), metal(at), covers(q) = where nothing of the mask may be seen.
Places are Place below. The parts are asked as fields for the mesh and as points for the pictures, so a paint knows what it is on: at.of['peak'].
A skin has paint(at, height) -> colour of every point, linear. dyed=True: light grey, the colour the player chose multiplies it. The names for the player and `dyed` are once more in duel/hats.js.
"""
import numpy as np

from mask_skins import GREY, RED, SMALL, SNOW, STAR, TREE, Sheet, Skin, both, curve, ease, fibres, flat, groove, knitted_in, noise, over, stitches, within, worn


class Place:
    """x = mm to the right, rise = over the eyes, z = back from the middle of the head, up = over the lower edge of a hat, turn = angle around from the front to the right. skin(melt) = mm from the skin
    Points have also way = mm from the top down along the cloth, wide = mm from the axis, across = mm around"""
    def __init__(self, p, eyes, sizes, skin):
        self.p, self.skin, self.sizes = p, skin, sizes
        self.x, self.rise, self.z = p[..., 0], p[..., 1] - eyes[1], p[..., 2] - sizes['middle']
        self.up = self.rise - 33 + 0.10 * (self.z + sizes['long'])
        self.turn = np.arctan2(self.x, -self.z)


def either(*fields, k=5.0):
    out = fields[0]
    for f in fields[1:]:
        h = np.clip(0.5 + 0.5 * (f - out) / k, 0, 1)
        out = f * (1 - h) + out * h - k * h * (1 - h)
    return out


def dome(q, thick, power=2.5, top=0.0, more=0.0):
    """A crown that stands by itself, at least `thick` mm over the skin. power: 2 = round, more = squarer. top, more = mm it is taller and wider than the common size"""
    s = q.sizes
    flat_ = (q.x / (s['wide'] + more)) ** 2 + (q.z / (s['long'] + more)) ** 2
    y = np.maximum(q.rise - 33, 0) / (s['tall'] - 33 + top)
    return either(((flat_ ** (power / 2) + y ** power + 1e-9) ** (1 / power) - 1) * 72, q.skin(6) - thick, k=8)


def sewn(d, along, pitch=2.7):
    """A row of stitches: thread that lies in its groove"""
    thread = ease(0.75, 0.35, np.abs(d)) * np.abs(np.sin(np.pi * along / pitch)) ** 0.45
    return 0.34 * thread - 0.30 * groove(d, 1.1), thread


def twill(at, u, v):
    """Cotton woven in slanting lines"""
    line = np.sin(2 * np.pi * (u + v) / 1.55)
    return 0.085 * line + 0.05 * np.sin(2 * np.pi * (u - v) / 1.55) * (line > 0) + 0.05 * noise(at.p, 2.2, 2)


def fur(at, u, v):
    """Tufts of hair that hang along v, each over the root of the next one and thin at its end"""
    u, v, out = u + 5 * noise(at.p, 26, 2), v + 4 * noise(at.p + 60, 20, 2), np.full(len(u), -0.9)
    chance = lambda c, k: (np.sin(c * 12.9898 + k * 78.233) * 43758.5453) % 1
    for wide, long_, k in ((5.2, 21, 1), (3.9, 16, 2), (6.1, 26, 3)):
        first = np.floor(u / wide)
        for c in (first - 1, first, first + 1):
            place = v / long_ + chance(c, k)
            row, t = np.floor(place), place % 1
            side = u - (c + 0.5 + 0.7 * (chance(c + 31 * row, k + 4) - 0.5) + 0.5 * (chance(c + 17 * row, k + 9) - 0.5) * t) * wide
            half = wide * 0.85 * (1 - t) ** 0.6 + 0.05
            on = np.clip(1 - (side / half) ** 2, 0, 1)
            hair = np.cos(side / half * 9 + 6 * chance(c + row, k)) * 0.16
            out = np.maximum(out, on ** 0.6 * (0.25 + 0.9 * t + hair + 0.35 * chance(c + 7 * row, k + 2)) - 0.65)
    return out


def ripple(h):
    return np.clip(h, -1.2, 1.2)


class Cut:
    room, count = ((-112, -12, -205), (112, 140, 128)), 5000

    def metal(self, at):
        return np.zeros(len(at.x))

    def covers(self, q):
        return np.ones(np.shape(q.x), bool)

    def rough(self, at):
        return 0.92


# --- Caps with a peak
class Cap(Cut):
    """Six panels and a bent peak. side = 1: the peak is in front, -1: behind. mesh: the four panels behind are a net and the front is one smooth foam"""
    def __init__(self, name, side=1, mesh=False, patch=False):
        self.name, self.side, self.mesh, self.patch = name, side, mesh, patch
        self.room = ((-112, -45, -205), (112, 140, 128)) if side > 0 else ((-112, -45, -128), (112, 140, 205))

    def crown(self, q):
        return dome(q, 9.5, 2.55, 3 if self.mesh else 0)

    def _ahead(self, q):
        """mm in front of the middle, the way the peak goes; and mm over the edge there"""
        return -q.z * self.side

    def parts(self, q):
        long_, ahead = q.sizes['long'], self._ahead(q)
        ball = self.crown(q)
        # The cloth is pulled to the button and between the seams it is a little fuller
        hoop = np.arctan2(q.x, ahead)
        full = np.abs(np.sin(hoop * 3)) ** 0.7 * within(q.up, 14, 85, 14)
        shell = both(ball - 0.9 * full - 0.5 * noise(q.p, 40, 2), -q.up, k=2)
        gap = np.where(ahead < 0, np.hypot(q.x / 1.25, np.maximum(q.up - 15, 0)) - 27, 50)      # an arch opposite the peak, with a strap in it
        shell = both(shell, -np.maximum(gap, 15 - q.up), k=1.5) - 0.8 * within(gap, 1, 8, 1) * (q.up > 14)
        strap = both(np.abs(ball + 0.8) - 1.4, np.abs(q.up - 8) - 8, ahead + 50, k=1.2)
        buckle = both(np.abs(ball - 0.6) - 1.4, np.abs(q.x - 12) - 9, np.abs(q.up - 8) - 10, ahead + 50, k=1.2) if not self.mesh else np.full(np.shape(ball), 50.0)
        root = 33 - 0.10 * (long_ - self.side * long_)                                           # rise of the edge where the peak is
        out = np.maximum(ahead - long_ + 10, 0)
        bent = 0.0024 if self.mesh else 0.0036
        way = root + 3 - bent * q.x ** 2 * ease(-4, 40, ball) - 0.10 * out - 0.0009 * np.maximum(out - 10, 0) ** 2
        plan = (((np.abs(q.x) / 82) ** 2.7 + (np.abs(ahead - long_ + 28) / 101) ** 2.7 + 1e-9) ** (1 / 2.7) - 1) * 84
        peak = both((np.abs(q.rise - way) - 2.2) * 0.85, plan, long_ - 48 - ahead, -(ball + 2.0), k=1.6)
        button = np.sqrt(q.x ** 2 + q.z ** 2 + ((q.rise - q.sizes['tall'] - (3 if self.mesh else 0)) * 1.9) ** 2) - 8
        self.plan = plan
        return {'crown': shell, 'strap': strap, 'buckle': buckle, 'peak': peak, 'button': button}

    def _panels(self, at):
        """mm from the nearest seam, mm from the middle of a panel, which panel"""
        hoop = np.arctan2(at.x, self._ahead(at)) / (np.pi / 3)
        return ((hoop + 0.5) % 1 - 0.5) * np.pi / 3 * at.wide, (hoop % 1 - 0.5) * np.pi / 3 * at.wide, hoop

    def net(self, at):
        """1 on the net, and mm from the middle of a hole"""
        _, _, hoop = self._panels(at)
        inside = at.of['crown'] * (np.abs(hoop) > 1.0) * ease(12.5, 13.5, at.up) if self.mesh else np.zeros(len(at.x))
        u, w = at.across / 3.6, at.way / 3.1
        odd = np.floor(w) % 2
        return inside, np.hypot((u + 0.5 * odd) % 1 - 0.5, (w % 1 - 0.5) * 0.86) * 3.6

    def badge(self, at):
        """mm outside of the hook and loop patch in front"""
        if not self.patch:
            return np.full(len(at.x), 50.0)
        return np.where(at.of['crown'] & (self._ahead(at) > 0), np.maximum(np.abs(at.x) - 36, np.abs(at.up - 37) - 20), 50)

    def threads(self, at):
        """Everything that is sewn: height and where thread is seen"""
        seam, middle, hoop = self._panels(at)
        crown, peak = at.of['crown'], at.of['peak']
        h, t = np.zeros(len(at.x)), np.zeros(len(at.x))
        def add(mask, d, along, pitch=2.7):
            nonlocal h, t
            a, b = sewn(d, along, pitch)
            h, t = h + a * mask, np.maximum(t, b * mask)
        front = np.abs(hoop) < 0.75
        joined = crown & ~(self.mesh & front) & (np.abs(self.badge(at)) > 0) & (self.badge(at) > 0)
        h = h + joined * (0.35 * ease(7.0, 6.0, np.abs(seam)) - 0.75 * groove(seam, 0.8))
        for side in (-4.6, 4.6):
            add(joined, seam - side, at.way)
        for up in (3.0, 24.0) if not self.mesh else (3.0, 11.5):
            add(crown, at.up - up, at.across)
        h = h - 0.5 * groove(at.up - (26 if not self.mesh else 13), 0.7) * crown
        # Holes for air, sewn around
        if not self.mesh:
            r = np.hypot(middle, at.way - 47)
            around = np.arctan2(middle, at.way - 47)
            ring = within(r, 2.3, 5.0, 0.4) * crown
            h = h + ring * (0.45 + 0.22 * np.sin(around * 22)) - 2.0 * ease(2.4, 1.6, r) * crown
            t = np.maximum(t, ring * 0.8)
        for k in range(7):
            add(peak, self.plan_of(at) + 5 + 7.2 * k, np.arctan2(at.x, self._ahead(at) - 40) * 75)
        h = h - 0.55 * groove(self.plan_of(at) + 1.8, 0.6) * peak
        d = self.badge(at)
        if self.patch:
            h = h + 0.8 * ease(1.0, 0.2, d) - 0.5 * groove(d - 1.6, 0.8)
            add(d < 3, d + 2.2, at.x + at.up)
        return h, t

    def plan_of(self, at):
        long_ = at.sizes['long']
        return (((np.abs(at.x) / 82) ** 2.7 + (np.abs(self._ahead(at) - long_ + 28) / 101) ** 2.7 + 1e-9) ** (1 / 2.7) - 1) * 84

    def height(self, at):
        peak, strap, buckle = at.of['peak'], at.of['strap'], at.of['buckle']
        inside, near = self.net(at)
        h = np.where(peak, twill(at, at.x, at.z), twill(at, at.across, at.way))
        loops = ease(-3.6, -4.6, self.badge(at))
        h = h * (1 - loops) + loops * (0.35 * noise(at.p, 0.9, 2) - 0.1)
        h = np.where(strap, 0.16 * np.sin(2 * np.pi * at.up / 2.2) + 0.1 * np.sin(2 * np.pi * at.x / 1.6), h)
        if self.mesh:
            h = np.where(strap, 0.9 * ease(2.6, 1.9, np.hypot((at.x + 4.5) % 9 - 4.5, at.up - 8)), h)          # snaps
            h = h * (1 - inside) + inside * (0.30 - 1.0 * ease(1.25, 0.75, near))
        h = np.where(buckle, 0.03 * noise(at.p, 3) - 1.2 * within(np.abs(at.x - 12), 0, 5.5, 0.5) * (np.abs(at.up - 8) < 7), h)
        return h + self.threads(at)[0]

    def rough(self, at):
        smooth = 0.38 * at.of['buckle'] + (0.5 * at.of['strap'] if self.mesh else 0)
        return 0.90 - smooth

    def metal(self, at):
        return at.of['buckle'] * 1.0

    def covers(self, q):
        return ~((self._ahead(q) < 0) & (np.abs(q.x) < 45) & (q.up < 50))


# --- Knitted
class Beanie(Cut):
    """Thick yarn in ribs with a folded edge. ball: a pompom on the top"""
    COUNT, TALL = 176, 2.5

    def __init__(self, name, ball=False, ribbed=True):
        self.name, self.ball, self.ribbed = name, ball, ribbed
        self.room, self.count = ((-112, -30, -128), (112, 200 if ball else 160, 128)), 4600

    def edge(self, q):
        """mm over the lower edge, which goes down over the ears"""
        return q.rise - 32 + 0.17 * (q.z + q.sizes['long'])

    def crown(self, q):
        loose = 3.0 * noise(q.p, 46, 2) * ease(70, 100, q.rise)
        return either(q.skin(12) - 10.5, dome(q, 9.5, 2.1, 9), k=10) - loose

    def parts(self, q):
        ball, up = self.crown(q), self.edge(q)
        shell = both(ball, 12 - up, k=2)
        roll = np.sqrt(np.clip(1 - ((up - 25) / 26.5) ** 2, 0, 1)) ** 0.45
        cuff = both(ball - 5.5 * roll - 0.7 * noise(q.p, 30), -up, up - 50, k=4.5)
        out = {'crown': shell, 'cuff': cuff}
        if self.ball:
            out['ball'] = np.sqrt(q.x ** 2 + (q.z - 4) ** 2 + (q.rise - q.sizes['tall'] - 28) ** 2) - 27 - 2.4 * noise(q.p, 9, 2)
        return out

    def height(self, at):
        v, _, _, _ = stitches(at, self.COUNT, self.TALL)
        fourth = (at.turn / (2 * np.pi) * self.COUNT / 4) % 1
        up = within(fourth, 0.06, 0.50, 0.07)
        ribs = 1.7 * up - 0.85 + 0.55 * (v - 0.5) * (0.35 + 0.65 * up)
        plain = 0.95 * v - 0.5
        h = np.where(at.of['cuff'], ribs, ribs if self.ribbed else plain) * ease(6, 22, at.wide) + fibres(at)
        h = h - 0.9 * groove(self.edge(at) - 51.5, 1.4) * at.of['crown']
        if self.ball:
            q = at.p
            h = np.where(at.of['ball'], 0.55 * noise(q, 1.8, 2) + 0.55 * noise(q + 40, 5, 2) + 0.2, h)
        return ripple(h)

    def rough(self, at):
        return 0.96


# --- With a brim all around
class Boonie(Cut):
    """A soft hat of the army: a flat top, a band of webbing with loops and a brim that waves"""
    name, count = 'boonie', 5600
    room = ((-162, -30, -190), (162, 142, 188))

    def crown(self, q):
        return dome(q, 9.5, 4.2, -7, 1) - 2.6 * noise(q.p, 44, 2) * ease(26, 60, q.up)

    def _band(self, q):
        return within(q.up, 5, 27, 0.7)

    def parts(self, q):
        ball = self.crown(q)
        shell = both(ball - 1.5 * self._band(q), -q.up, k=1.5)
        s = q.sizes
        a, b = q.x / (s['wide'] + 58), q.z / (s['long'] + 56)
        self_plan = (np.sqrt(a ** 2 + b ** 2 + 1e-9) - 1) * 150
        out = np.maximum(ball, 0)
        wave = 4.5 * np.sin(3 * q.turn + 0.8) + 3.0 * np.sin(5 * q.turn + 2.1) - 3.5 * (q.z > 0) * np.abs(np.sin(q.turn)) + 3 * noise(q.p, 90)
        low = 33 - 0.10 * (q.z + s['long']) + 2 - 0.12 * out - (0.26 * (q.x / (s['wide'] + 58)) ** 2 + 0.05 * (q.z > 0) * b ** 2) * out + wave * (out / 56) ** 1.4
        brim = both((np.abs(q.rise - low) - 1.7) * 0.9, self_plan, -(ball + 2), k=1.4)
        return {'crown': shell, 'brim': brim}

    def plan_of(self, at):
        s = at.sizes
        return (np.sqrt((at.x / (s['wide'] + 58)) ** 2 + (at.z / (s['long'] + 56)) ** 2 + 1e-9) - 1) * 150

    def loop(self, at):
        """mm from the middle of the nearest tack of the band"""
        n = 14
        return ((at.turn / (2 * np.pi) * n + 0.5) % 1 - 0.5) / n * 2 * np.pi * np.maximum(at.wide, 1)

    def threads(self, at):
        h, t = np.zeros(len(at.x)), np.zeros(len(at.x))
        crown, brim = at.of['crown'], at.of['brim']
        rows = [(brim, self.plan_of(at) + 4 + 6.5 * k, at.turn * 125) for k in range(8)]
        rows += [(crown, at.up - k, at.across) for k in (7.0, 25.0)]
        top = at.way - 74 + 6 * np.cos(2 * at.turn)                           # where the flat top is sewn to the side
        rows += [(crown, top - 4, at.across), (crown & (at.way > 74), np.where(np.abs(at.z) < 60, at.z - 6 * np.sign(at.x), 50) + 3.5, at.way), (crown & (at.way > 74), np.where(np.abs(at.z) < 60, at.z - 6 * np.sign(at.x), 50) - 3.5, at.way)]
        for mask, d, along in rows:
            a, b = sewn(d, along)
            h, t = h + a * mask, np.maximum(t, b * mask)
        d = self.loop(at)
        bar = within(np.abs(d), 0, 1.6, 0.3) * crown * self._band(at)
        h = h + bar * (0.35 + 0.2 * np.sin(2 * np.pi * at.up / 1.2)) - 0.7 * groove(top, 0.8) * crown
        # Holes for air with a net, two on each side
        r = np.hypot((np.abs(np.abs(at.turn) - np.pi / 2) - 0.17) * at.wide, at.up - 41)
        ring = within(r, 3.2, 5.6, 0.4) * crown
        h = h + ring * (0.5 + 0.2 * np.sin(24 * np.arctan2(at.up - 41, (np.abs(np.abs(at.turn) - np.pi / 2) - 0.17) * at.wide))) - 1.4 * ease(3.3, 2.5, r) * crown
        return h, np.maximum(t, np.maximum(bar * 0.6, ring * 0.7))

    def height(self, at):
        u, v = np.where(at.of['brim'], at.x, at.across), np.where(at.of['brim'], at.z, at.way)
        grid = 0.13 * np.maximum(ease(0.8, 0.95, np.cos(2 * np.pi * u / 5)), ease(0.8, 0.95, np.cos(2 * np.pi * v / 5)))        # ripstop
        h = 0.05 * np.sin(2 * np.pi * u / 1.4) * np.sin(2 * np.pi * v / 1.4) + grid + 0.05 * noise(at.p, 2.2, 2)
        band = self._band(at) * at.of['crown']
        h = h * (1 - band) + band * 0.22 * np.sin(2 * np.pi * at.up / 2.4) * (0.7 + 0.3 * np.sin(2 * np.pi * at.across / 1.6))
        return h + self.threads(at)[0]


# --- Beret
class Beret(Cut):
    """Felt pulled down to the right, a band of leather and a badge over the left eye"""
    name, count = 'beret', 4200
    room = ((-125, -25, -150), (160, 172, 150))

    def crown(self, q):
        return either(q.skin(12) - 9.5, q.skin(6) - 9, k=4)

    def parts(self, q):
        s = q.sizes
        ball = self.crown(q)
        board = 2.0 * ease(26, 18, np.abs(q.x + 38)) * (q.z < 0)               # stiff behind the badge
        inside = both(ball - board, 6 - q.up, k=2)
        band = both(ball - 1.4, -q.up, q.up - 12, k=1.6)
        # A flat bag of felt, turned down on the right
        a = 0.30
        x, y = q.x - 20, q.rise - 91 - 0.10 * q.z
        u, w = x * np.cos(a) - y * np.sin(a), x * np.sin(a) + y * np.cos(a)
        w = w + 0.0011 * np.maximum(u, 0) ** 2 * 1.2
        bag = ((np.abs(np.hypot(u / (s['wide'] + 25), (q.z - 4) / (s['long'] + 9))) ** 2.6 + np.abs(w / 33) ** 2.6 + 1e-9) ** (1 / 2.6) - 1) * 40
        fold = 1.3 * np.sin(0.085 * q.z + 0.05 * q.x + 5 * noise(q.p, 70)) * ease(30, 85, q.x) + 3.0 * noise(q.p, 48, 2)
        felt = both(either(bag - fold, inside, k=16), 9 - q.up, k=4)
        return {'felt': felt, 'band': band}

    def badge(self, at):
        """mm outside of the badge, a shield"""
        x, y = at.x + 38, at.up - 31
        return np.where(at.z < 0, np.maximum(np.abs(x) - 11.5 + 0.030 * np.maximum(4 - y, 0) ** 2, np.abs(y) - 14.5), 50)

    def height(self, at):
        h = 0.16 * noise(at.p, 1.3, 2) + 0.12 * noise(at.p, 4)
        a, _ = sewn(at.up - 2.4, at.across); b, _ = sewn(at.up - 9.8, at.across)
        h = np.where(at.of['band'], 0.10 * noise(at.p, 1.8, 2) + a + b, h)
        d = self.badge(at)
        x, y = at.x + 38, at.up - 31
        sign = EMBLEM.of(Flat(x, y))
        return h * (d > 0) + ease(0.6, -0.4, d) * (0.9 + 0.5 * within(d, -2.2, -0.6, 0.3) + 0.6 * sign) - 0.5 * groove(d - 1.3, 0.8)

    def rough(self, at):
        return 0.97 - 0.45 * at.of['band'] - 0.60 * (self.badge(at) < 0)

    def metal(self, at):
        return (self.badge(at) < 0) * 1.0


class Flat:
    """Points as a Sheet asks for them, on a plane"""
    def __init__(self, x, y, p=None):
        self.across, self.rise, self.p = x, y, p


# A dagger with two wings, for the badge
EMBLEM = Sheet().shape((-1.1, 9), (0, 11), (1.1, 9), (1.1, -5), (0, -12), (-1.1, -5), mirror=False, round_=False).shape((1.5, 1.5), (8, 6), (7.5, 2.5), (6, 0), (4, -2), (1.5, -2.5)).done(0.1)


# --- A hat with ears of fur
class Ushanka(Cut):
    """Cloth on the top, fur turned up in front and on the sides, tied over the crown"""
    name, count = 'ushanka', 5200
    room = ((-135, -40, -152), (135, 160, 140))

    def edge(self, q):
        return q.rise - 33 + 0.16 * (q.z + q.sizes['long'])

    def crown(self, q):
        return dome(q, 10, 3.0, 6, 3)

    def flaps(self, q):
        """How high the fur goes, and how near a gap between two flaps is"""
        a = np.abs(q.turn)
        front, side = ease(0.88, 0.80, a), within(a, 0.92, 2.35, 0.05)
        return 56 * front + 84 * side + 50 * ease(2.38, 2.46, a), np.maximum(groove(a - 0.86, 0.035), groove(a - 2.40, 0.035))

    def parts(self, q):
        ball, up = self.crown(q), self.edge(q)
        tall, gap = self.flaps(q)
        shell = both(ball - 0.8 * noise(q.p, 40, 2), 3 - up, k=2)
        rough = 3.0 * noise(q.p * np.array([1, 0.6, 1]), 9, 2) + 2.0 * noise(q.p, 34)
        away = 4 * ease(0, 60, up) * (np.abs(q.turn) < 0.86)                  # the one in front leans forward
        ring = both(ball - 12 - rough - away + 7 * gap, -up - rough * 0.8, (up - tall - rough) * 0.8, -(ball + 3), k=10)
        # Strings with a bow
        bow = both(np.hypot(np.abs(q.z) - 0, (ball - 1.2) * 1.0) - 1.9, 60 - q.rise, k=1)
        return {'crown': shell, 'fur': ring, 'string': bow}

    def height(self, at):
        cloth = twill(at, at.across, at.way)
        for d in (((at.turn / (np.pi / 2)) % 1 - 0.5) * np.pi / 2 * at.wide,):
            cloth = cloth - 0.7 * groove(d, 0.8) + sewn(np.abs(d) - 4, at.way)[0]
        h = np.where(at.of['fur'], fur(at, at.across, at.way), cloth)
        return np.where(at.of['string'], 0.3 * np.sin(2 * np.pi * (at.x + at.z) / 2.4), h)

    def rough(self, at):
        return 0.90


# --- The one of Father Christmas
class Santa(Cut):
    """Plush that falls over to the right with a ball on its end"""
    name, count = 'santa', 5200
    room = ((-122, -30, -135), (175, 205, 140))
    # Its middle from the head to the ball: x, rise, z, and how thick it is
    LINE = np.array([(0, 66, 0, 84), (4, 104, 3, 70), (18, 136, 8, 52), (46, 152, 14, 39), (80, 142, 20, 31), (106, 112, 24, 24), (117, 78, 25, 17), (120, 52, 24, 11)], float)

    def __init__(self):
        self.line = curve(self.LINE)

    def edge(self, q):
        return q.rise - 31 + 0.13 * (q.z + q.sizes['long'])

    def crown(self, q):
        return either(q.skin(12) - 11, dome(q, 10, 2.2, 0), k=8)

    def bag(self, q):
        out, near, best = None, None, None
        for i, (x, y, z, r) in enumerate(self.line[::3]):
            d = np.sqrt((q.x - x) ** 2 + (q.rise - y) ** 2 + (q.z - z) ** 2) - r
            if out is None:
                out, near = d, np.zeros(np.shape(d))
            near = np.where(d < out, i, near)
            out = np.minimum(out, d)
        return out, near / (len(self.line[::3]) - 1)

    def parts(self, q):
        ball, up = self.crown(q), self.edge(q)
        bag, t = self.bag(q)
        folds = 3.2 * noise(q.p * np.array([1, 1.3, 0.7]), 34, 2) + 2.2 * np.sin(q.x * 0.13 + q.rise * 0.10 + 4 * noise(q.p, 50)) * within(q.x, 15, 95, 15)
        cloth = both(either(bag - folds, ball, k=14), 14 - up, k=3)
        rough = 1.8 * noise(q.p, 12, 2)
        round_ = np.sqrt(np.clip(1 - ((up - 21) / 23) ** 2, 0, 1)) ** 0.7
        band = both(ball - 13 * round_ - rough, -up - rough * 0.6, up - 42 - rough * 0.6, k=7)
        pom = np.sqrt((q.x - 121) ** 2 + (q.rise - 34) ** 2 + (q.z - 24) ** 2) - 21 - rough
        return {'cloth': cloth, 'band': band, 'ball': pom}

    def height(self, at):
        white = at.of['band'] | at.of['ball']
        wool = 0.45 * noise(at.p, 1.8, 2) + 0.55 * noise(at.p + 30, 4.5, 2) + 0.25
        return np.where(white, ripple(wool), 0.20 * noise(at.p, 1.2, 2) + 0.25 * noise(at.p, 5, 2))

    def rough(self, at):
        return 0.95 - 0.12 * at.of['cloth']


cap, turned, trucker = Cap('cap', patch=True), Cap('turned', side=-1), Cap('trucker', mesh=True)
beanie, pompom = Beanie('beanie'), Beanie('pompom', ball=True, ribbed=False)
boonie, beret, ushanka, santa = Boonie(), Beret(), Ushanka(), Santa()

# --- Colours chosen by the player
STEEL = (0.75, 0.73, 0.70)
light = lambda k: (GREY * k,) * 3


def of_cap(at, h, paint, thread):
    """What every cap has beside its cloth: threads, metal and the loops of the patch"""
    cut = at.cut
    paint = paint * (1 - 0.16 * ease(7.5, 5.5, np.abs(cut._panels(at)[0])) * at.of['crown'] * (0.5 + 0.5 * noise(at.p, 7, 2)))[:, None]
    paint = over(paint, thread, cut.threads(at)[1] * 0.75)
    # Rubbed pale where hands take the peak
    edge = ease(-7, -1, cut.plan_of(at)) * at.of['peak'] * ease(-0.2, 0.5, noise(at.p, 11, 3))
    paint = paint * (1 + 0.45 * edge)[:, None]
    return over(paint, STEEL, at.of['buckle'])


def dyed_cap(at, h):
    paint = flat(at, light(1.0))
    if at.cut.patch:
        paint = over(paint, light(0.62), ease(-3.4, -4.4, at.cut.badge(at)))
    return of_cap(at, h, paint, light(1.3))


def dyed_trucker(at, h):
    inside, near = trucker.net(at)
    paint = over(flat(at, light(1.0)), light(0.80), inside)
    paint = over(paint, (0.05,) * 3, inside * ease(1.35, 0.85, near))
    paint = over(paint, light(1.45), foam(at) * ~at.of['peak'])
    return of_cap(at, h, paint, light(1.3))


def foam(at):
    """The two panels in front of a trucker cap"""
    return at.of['crown'] * (np.abs(trucker._panels(at)[2]) < 1.0) * ease(12.5, 13.5, at.up)


def dyed_beanie(at, h):
    return over(flat(at, light(1.0)), light(0.84), at.of['cuff'])


def dyed_boonie(at, h):
    paint = over(flat(at, light(1.0)), light(0.78), boonie._band(at) * at.of['crown'])
    return over(paint, light(1.3), boonie.threads(at)[1] * 0.7)


def dyed_beret(at, h):
    paint = over(flat(at, light(1.0)), light(0.35), at.of['band'])
    return over(paint, (0.75, 0.75, 0.72), beret.badge(at) < 0)


def dyed_ushanka(at, h):
    paint = over(flat(at, light(0.72)), light(1.25), at.of['fur'])
    return over(paint, light(0.5), at.of['string']) * np.where(at.of['fur'], 0.62 + 0.50 * ease(-0.7, 0.8, h), 1)[:, None]


# --- Those with colours of their own
def camouflage(at, colours, size=1.0):
    p = at.p * [0.75, 1.0, 0.75] / size + 9 * np.stack([noise(at.p + k, 28, 2) for k in (0, 40, 80)], 1)
    paint = flat(at, colours[0])
    for colour, wide, more, shift in ((colours[1], 46, -0.12, 0), (colours[2], 42, 0.20, 311), (colours[3], 36, 0.42, 733)):
        paint = over(paint, colour, ease(more - 0.02, more + 0.02, noise(p + shift, wide, 2)))
    return paint


def woodland(at, h):
    paint = camouflage(at, ((0.108, 0.095, 0.056), (0.045, 0.058, 0.030), (0.043, 0.030, 0.020), (0.010, 0.010, 0.009)), 0.8)
    paint = over(paint, (0.050, 0.052, 0.034), ease(-3.4, -4.4, at.cut.badge(at)))
    return of_cap(at, h, paint, (0.095, 0.090, 0.055))


def desert(at, h):
    paint = camouflage(at, ((0.46, 0.34, 0.20), (0.29, 0.19, 0.10), (0.60, 0.48, 0.31), (0.145, 0.085, 0.042)), 0.9)
    paint = over(paint, (0.30, 0.22, 0.13), boonie._band(at) * at.of['crown'])
    return over(paint, (0.50, 0.40, 0.26), boonie.threads(at)[1] * 0.7)


def flames(at, h):
    """Black with fire that climbs from the peak and burns lower to the back"""
    u = at.across + 6 * noise(at.p, 26, 2)
    def fire(more):
        tall = (52 - 26 * ease(0.3, 2.6, np.abs(at.turn))) * more
        tongue = np.abs(((u / 27) % 1) - 0.5) * 2                             # 0 = the tip
        second = np.abs(((u / 27 + 0.42) % 1) - 0.5) * 2
        top = np.maximum(tall * (1.12 - 1.05 * tongue ** 0.62), tall * 0.62 * (1.12 - 1.05 * second ** 0.62))
        return ease(-0.7, 0.7, top - at.up + 1.2 * noise(at.p, 6)) * at.of['crown']
    paint = flat(at, (0.012, 0.012, 0.013))
    for more, colour in ((1.13, (0.30, 0.012, 0.006)), (1.0, (0.52, 0.075, 0.006)), (0.72, (0.62, 0.23, 0.012)), (0.42, (0.68, 0.48, 0.07))):
        paint = over(paint, colour, fire(more))
    return of_cap(at, h, paint, (0.42, 0.055, 0.008))


def tartan(at, h):
    red, green, navy, yellow = (0.215, 0.010, 0.012), (0.012, 0.048, 0.026), (0.010, 0.016, 0.050), (0.42, 0.30, 0.04)
    def stripes(u):
        u, paint = u % 40, flat(at, red)
        for low, wide, colour in ((0, 12, green), (4.4, 3.2, navy), (15, 1.5, yellow), (23, 7, navy), (33, 1.5, yellow)):
            paint = over(paint, colour, within(u, low, low + wide, 0.35))
        return paint
    peak = at.of['peak']
    one, two = stripes(np.where(peak, at.x, at.across) + 6), stripes(np.where(peak, at.z, at.way))
    line = ease(0.35, 0.65, ((np.where(peak, at.x + at.z, at.across + at.way)) / 1.5) % 1)[:, None]
    return of_cap(at, h, one * line + two * (1 - line), (0.30, 0.22, 0.05))


# A rat from the side of its teeth: ears, a pointed face, whiskers
RAT = Sheet().shape((0, 14), (9, 13), (13, 6), (11, -3), (6, -12), (2.4, -17), (0, -18), (-2.4, -17), (-6, -12), (-11, -3), (-13, 6), (-9, 13), mirror=False).shape((6, 12), (8, 21), (15, 25), (21, 20), (20, 11), (12, 6))
RAT.shape((9.5, 13), (11, 18.5), (15.5, 20.5), (17.5, 16), (14.5, 11), fill=0).shape((3.6, 1.5), (6, 5), (9.4, 4.4), (8.4, 0.8), (5.6, -0.6), fill=0).shape((0, -12.4), (2.6, -13), (1.6, -15.6), (0, -16.4), (-1.6, -15.6), (-2.6, -13), fill=0, mirror=False)
RAT.shape((0.25, -18.2), (2.5, -17.6), (2.2, -23.5), (0.35, -23.5), round_=False)
for k in range(3):
    RAT.line((6.5, -9 - 1.6 * k), (14, -8 - 3.0 * k), (23, -5.5 - 5.2 * k), wide=1.0)
RAT.done(0.12)


def rat(at, h):
    """Red net and peak, a white front with a black rat in a ring"""
    inside, near = trucker.net(at)
    paint = over(flat(at, (0.30, 0.014, 0.012)), (0.24, 0.011, 0.010), inside)
    paint = over(paint, (0.012, 0.006, 0.006), inside * ease(1.35, 0.85, near))
    white = foam(at)
    paint = over(paint, (0.58, 0.55, 0.48), white)
    x, y = at.x, at.up - 47
    r = np.hypot(x, y + 1)
    seen = white * (at.z < 0)
    paint = over(paint, (0.30, 0.014, 0.012), seen * within(r, 28.5, 31.5, 0.3))
    paint = over(paint, (0.014, 0.013, 0.013), seen * RAT.of(Flat(x, y, at.p), 0.15))
    return of_cap(at, h, paint, (0.36, 0.05, 0.04))


BONES = '''
..#######..
.#########.
###########
#...###...#
#...###...#
##.##.##.##
.####.####.
..#######..
..#.#.#.#..'''.split()


def skulls(at, h):
    """Black with a row of white skulls and two rings"""
    _, column, row, _ = stitches(at, Beanie.COUNT, Beanie.TALL)
    first = round(SKULLS / Beanie.TALL)
    white = knitted_in(BONES, column, row, first, 16) * at.of['crown'] * (at.wide > 62)
    for k in (-3, 11):
        white = np.maximum(white, (row == first + k) * at.of['crown'])
    return over(flat(at, (0.014, 0.014, 0.015)), SNOW, white)


SKULLS = 84


def nordic(at, h):
    """Red and white wool with stars and trees, colours change by whole stitches"""
    _, column, row, _ = stitches(at, Beanie.COUNT, Beanie.TALL)
    white = np.zeros(len(at.x))
    big = at.wide > 62
    for rows, first, period in ((SMALL, 26, 4), (STAR, 31, 22), (SMALL[::-1], 50, 4)):
        white = np.maximum(white, knitted_in(rows, column, row, first, period) * (big | (len(rows) < 5)))
    for first in (24, 29, 49):
        white = np.maximum(white, row == first)
    white = np.maximum(white, (row < 24) & (column % 4 == 0) & (row % 4 == 0) | (row < 24) & (column % 4 == 2) & (row % 4 == 2))
    paint = over(flat(at, RED), SNOW, white * at.of['crown'])
    paint = over(paint, (0.012, 0.060, 0.030), at.of['cuff'])
    return over(paint, SNOW, at.of['ball'])


def father(at, h):
    white = at.of['band'] | at.of['ball']
    paint = flat(at, (0.36, 0.012, 0.012)) * (1 + 0.25 * noise(at.p, 18, 2))[:, None]
    return over(paint, (0.66, 0.64, 0.60), white)


class HatSkin(Skin):
    def paint(self, at, h):
        at.cut = self.cut
        return worn(at, self._paint(at, h), h, 0.22 if isinstance(self.cut, (Beanie, Santa)) else 0.06)


SKINS = {
    'cap': HatSkin(cap, dyed_cap, dyed=True),
    'turned': HatSkin(turned, dyed_cap, dyed=True),
    'trucker': HatSkin(trucker, dyed_trucker, dyed=True),
    'beanie': HatSkin(beanie, dyed_beanie, dyed=True),
    'boonie': HatSkin(boonie, dyed_boonie, dyed=True),
    'beret': HatSkin(beret, dyed_beret, dyed=True),
    'ushanka': HatSkin(ushanka, dyed_ushanka, dyed=True),
    'woodland': HatSkin(cap, woodland),
    'flames': HatSkin(cap, flames),
    'tartan': HatSkin(turned, tartan),
    'rat': HatSkin(trucker, rat),
    'skulls': HatSkin(beanie, skulls),
    'nordic': HatSkin(pompom, nordic),
    'desert': HatSkin(boonie, desert),
    'santa': HatSkin(santa, father),
}
