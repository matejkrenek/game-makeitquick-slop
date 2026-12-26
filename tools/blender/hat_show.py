"""More hats for hats.py, those one puts on to be seen: a cone from the road, a duck, a frog, a crown. Written the same way as hat_skins.py, whose cuts get more paints here too. SKINS = all hats of the game."""
import numpy as np

import hat_skins
from hat_skins import Beanie, Cap, Cut, Flat, HatSkin, beanie, beret, both, cap, dome, either, light, of_cap, foam, pompom, sewn, trucker, turned, twill, ushanka
from mask_skins import SNOW, Sheet, Skin, ease, flat, groove, noise, over, stitches, within

BLACK, WHITE = (0.012, 0.012, 0.013), (0.62, 0.60, 0.55)


def ball_at(q, x, rise, z, r, wide=1.0, tall=1.0, long_=1.0):
    """An egg, r = mm of its half where the share is 1"""
    return (np.sqrt(((q.x - x) / wide) ** 2 + ((q.rise - rise) / tall) ** 2 + ((q.z - z) / long_) ** 2) - r) * min(wide, tall, long_)


class Plain(Skin):
    """Rubber, plastic and metal: a paint without threads"""
    def paint(self, at, h):
        at.cut = self.cut
        k = 0.80 + 0.20 * ease(-0.6, 0.1, h) + 0.05 * noise(at.p, 40, 2)
        return self._paint(at, h) * k[:, None]


# --- With a brim
class Bucket(Cut):
    """Six short panels and a brim that falls, sewn around and around"""
    name, count = 'bucket', 4600
    room = ((-150, -45, -175), (150, 142, 172))
    WIDE = 44

    def crown(self, q):
        return dome(q, 9.5, 3.6, -4) - 1.4 * noise(q.p, 46, 2) * ease(20, 60, q.up)

    def plan_of(self, q):
        s = q.sizes
        return (np.sqrt((q.x / (s['wide'] + self.WIDE)) ** 2 + (q.z / (s['long'] + self.WIDE)) ** 2 + 1e-9) - 1) * 140

    def parts(self, q):
        ball = self.crown(q)
        out = np.maximum(ball, 0)
        wave = (1.6 * np.sin(3 * q.turn + 1.0) + 1.8 * np.sin(5 * q.turn)) * (out / 40) ** 1.5
        low = 33 - 0.10 * (q.z + q.sizes['long']) + 4 - (0.72 + 0.22 * ease(0.6, 1.6, np.abs(q.turn))) * out + wave
        return {'crown': both(ball, -q.up, k=1.5), 'brim': both((np.abs(q.rise - low) - 2.4) * 0.75, self.plan_of(q), -(ball + 2), k=1.6)}

    def threads(self, at):
        h, t = np.zeros(len(at.x)), np.zeros(len(at.x))
        crown, brim = at.of['crown'], at.of['brim']
        edge = at.way - 76                                                     # where the round top is sewn on
        side = ((at.turn / np.pi + 0.5) % 1 - 0.5) * np.pi * at.wide
        for mask, d, along in [(brim, self.plan_of(at) + 3.5 + 6 * k, at.turn * 120) for k in range(7)] + [(crown, at.up - 6, at.across), (crown, edge - 4, at.across), (crown & (edge > 0), side - 4, at.way), (crown & (edge > 0), side + 4, at.way)]:
            a, b = sewn(d, along)
            h, t = h + a * mask, np.maximum(t, b * mask)
        h = h - 0.7 * (groove(edge, 0.8) + groove(side, 0.8) * (edge > 0)) * crown
        r = np.hypot((np.abs(np.abs(at.turn) - np.pi / 2) - 0.13) * at.wide, at.up - 46)
        ring = within(r, 2.5, 5.0, 0.4) * crown
        return h + ring * 0.7 - 2.0 * ease(2.6, 1.8, r) * crown, np.maximum(t, ring * 0.8)

    def height(self, at):
        brim = at.of['brim']
        return twill(at, np.where(brim, at.x, at.across), np.where(brim, at.z, at.way)) + self.threads(at)[0]


class Cowboy(Cut):
    """Felt with a crease on the top, pinched in front, its brim curled up on the sides. A leather band with a star"""
    name, count = 'cowboy', 5200
    room = ((-172, -20, -192), (172, 178, 190))

    def crown(self, q):
        s = q.sizes
        ball = dome(q, 9.5, 3.4, 30)
        crease = 20 * np.exp(-(q.x / 17) ** 2) * ease(s['long'], 30, np.abs(q.z + 6)) * ease(100, 135, q.rise)
        pinch = 15 * np.exp(-((np.abs(q.x) - 44) / 20) ** 2 - ((q.z + 62) / 34) ** 2) * ease(92, 128, q.rise)
        return either(ball + crease + pinch, q.skin(6) - 9, k=5) - 0.8 * noise(q.p, 50, 2)

    def plan_of(self, q):
        s = q.sizes
        return (((np.abs(q.x) / (s['wide'] + 74)) ** 2.2 + (np.abs(q.z) / (s['long'] + 66)) ** 2.2 + 1e-9) ** (1 / 2.2) - 1) * 165

    def parts(self, q):
        ball = self.crown(q)
        out = np.maximum(ball, 0)
        side = np.abs(np.sin(q.turn)) ** 1.6
        low = 33 - 0.10 * (q.z + q.sizes['long']) + 3 - 0.16 * out * (1 - side) + side * (0.0135 * out ** 2 - 0.08 * out)
        brim = both((np.abs(q.rise - low) - 2.2) * 0.72, self.plan_of(q), -(ball + 2), k=1.6)
        band = both(ball - 2.6, 3 - q.up, q.up - 21, k=1.4)
        return {'crown': both(ball, -q.up, k=1.5), 'brim': brim, 'band': band}

    def star(self, at):
        """1 on the star in front"""
        return STAR.of(Flat(at.x, at.up - 12)) * (at.z < 0) * at.of['band']

    def height(self, at):
        h = 0.13 * noise(at.p, 1.3, 2) + 0.12 * noise(at.p, 5)
        hem = self.plan_of(at) + 5
        h = h + (sewn(hem, at.turn * 130)[0] + 0.5 * ease(0, 1, hem)) * at.of['brim']
        strap = 0.08 * noise(at.p, 1.8, 2) + sewn(at.up - 6, at.across)[0] + sewn(at.up - 18, at.across)[0]
        return np.where(at.of['band'], strap * (1 - self.star(at)) + 1.0 * self.star(at), h)

    def rough(self, at):
        return 0.95 - 0.40 * at.of['band'] - 0.30 * (self.star(at) > 0.5)

    def metal(self, at):
        return (self.star(at) > 0.5) * 1.0


def star_points(r, inner=0.42):
    a = np.arange(10) * np.pi / 5
    k = np.where(np.arange(10) % 2, r * inner, r)
    return list(zip(np.sin(a) * k, np.cos(a) * k))


STAR = Sheet().shape(*star_points(9.5), mirror=False, round_=False).done(0.1)


# --- For fun
class Propeller(Cap):
    """The cap of a child with a propeller on a pin"""
    def __init__(self):
        super().__init__('propeller')
        self.room, self.count = ((-112, -45, -205), (112, 178, 128)), 5400

    def parts(self, q):
        out = super().parts(q)
        top = q.sizes['tall']
        around = np.hypot(q.x, q.z)
        out['pin'] = both(either(np.maximum(around - 3.4, q.rise - top - 32), ball_at(q, 0, top + 32, 0, 7.5), ball_at(q, 0, top + 1, 0, 13, 1, 0.55, 1), k=3), top - 6 - q.rise, k=1)
        # Two blades, each turned the other way
        far = np.abs(q.x)
        half = 6 + 11 * ease(6, 44, far)
        low = top + 27 + 0.38 * q.z * np.sign(q.x) * ease(4, 26, far)
        out['blades'] = both((np.abs(q.rise - low) - 1.9) * 0.9, np.hypot(np.maximum(far - 58, 0), q.z) - 17, np.abs(q.z) - half, k=1.5)
        return out

    def height(self, at):
        plastic = at.of['pin'] | at.of['blades']
        return np.where(plastic, 0.02 * noise(at.p, 6), super().height(at))

    def rough(self, at):
        return super().rough(at) - 0.60 * (at.of['pin'] | at.of['blades'])


class Frog(Beanie):
    """A knitted hat with two eyes on the top"""
    def __init__(self):
        super().__init__('frog', ribbed=False)
        self.room, self.count = ((-112, -30, -128), (112, 178, 128)), 5200

    EYE = 43, 126, -34, 27                                                     # right, over the eyes, back, how large

    def parts(self, q):
        out = super().parts(q)
        x, rise, z, r = self.EYE
        near = Mirrored(q)
        out['lids'] = both(either(ball_at(near, x, rise, z, r), ball_at(near, x - 3, rise - 18, z + 8, r + 3), k=8) - 0.5 * noise(q.p, 14), 90 - q.rise, k=3)
        out['eyes'] = ball_at(near, x + 1.5, rise + 2.5, z - 7.5, r - 3)
        return out

    def height(self, at):
        soft = 0.35 * noise(at.p, 1.8, 2) + 0.15 * noise(at.p + 9, 5)
        h = np.where(at.of['lids'], soft, super().height(at))
        return np.where(at.of['eyes'], 0.02 * noise(at.p, 9), h)

    def rough(self, at):
        return 0.96 - 0.74 * at.of['eyes']


class Mirrored:
    """The same places with the left half laid over the right one"""
    def __init__(self, q):
        self.x, self.rise, self.z = np.abs(q.x), q.rise, q.z


class Cone(Cut):
    """From the road: soft plastic with a square foot"""
    name, count = 'cone', 4600
    room = ((-142, -30, -162), (142, 345, 160))
    TALL = 292

    def crown(self, q):
        return dome(q, 9.5, 2.4, 0)

    def side(self, q):
        """mm outside of the cone, whose top leans a little"""
        x = q.x - 0.00022 * np.maximum(q.up, 0) ** 2
        r = 118 - 0.335 * q.up
        return (np.hypot(x / 0.93, q.z) - r) * 0.93 - 1.2 * noise(q.p, 45, 2)          # never quite straight, which also keeps its triangles even

    def parts(self, q):
        body = both(self.side(q), q.up - self.TALL, k=5)
        ring = 2.2 * within(q.up, 14, 22, 3)
        x, z = np.abs(q.x), np.abs(q.z)
        square = np.hypot(np.maximum(x - 98, 0), np.maximum(z - 112, 0)) + np.minimum(np.maximum(x - 98, z - 112), 0) - 26
        foot = both(square, np.abs(q.up - 2) - 8, k=2.5)
        return {'cone': both(either(body, self.crown(q), k=6) - ring, -q.up, k=2), 'foot': foot}

    def sleeve(self, at):
        """1 on the two bands that shine in the light of cars"""
        return (within(at.up, 88, 152, 0.4) + within(at.up, 190, 232, 0.4)) * at.of['cone']

    def height(self, at):
        dents = 0.05 * noise(at.p, 3, 2) - 0.6 * ease(0.62, 0.9, noise(at.p * [1, 3, 1], 9, 2))
        band = self.sleeve(at)
        honey = 0.07 * np.sin(at.turn * 60) * np.sin(at.up * 1.4)
        return dents * (1 - band) + band * (0.5 + honey)

    def rough(self, at):
        return 0.55 - 0.18 * self.sleeve(at)


class Duck(Cut):
    """The one from the bath, as large as the head"""
    name, count = 'duck', 5000
    room = ((-135, -30, -190), (135, 262, 192))

    def crown(self, q):
        return dome(q, 9.5, 2.3, 0)

    def parts(self, q):
        near = Mirrored(q)
        body = either(ball_at(q, 0, 50, 4, 112, 1.0, 0.72, 1.18), self.crown(q), k=10)
        # The tail goes up behind
        s = np.clip((q.z - 88) / 70, 0, 1)
        tail = np.sqrt((q.x / 1.5) ** 2 + (q.rise - 74 - 46 * s ** 1.5) ** 2 + (q.z - 88 - 70 * s) ** 2) - (34 - 26 * s)
        neck = ball_at(q, 0, 122, -48, 46)
        head = ball_at(q, 0, 180, -56, 61)
        body = both(either(either(body, tail, k=22), either(neck, head, k=16), k=26), 2 - q.up, k=9)
        wing = either(ball_at(near, 101, 72, 14, 44, 0.42, 0.72, 1.25), ball_at(near, 101, 86, 58, 22, 0.45, 0.8, 1.4), k=12)
        beak = np.minimum(ball_at(q, 0, 173, -116, 30, 1.0, 0.36, 1.05), ball_at(q, 0, 163, -112, 26, 0.95, 0.30, 0.95))
        return {'body': body, 'wings': wing, 'beak': beak}

    def height(self, at):
        return 0.02 * noise(at.p, 7, 2) - 0.45 * groove(at.x + 200 * at.of['beak'], 0.5)        # where two halves of the mould met

    def rough(self, at):
        return np.full(len(at.x), 0.34)


class Crown(Cut):
    """Gold with stones, velvet inside"""
    name, count = 'crown', 5600
    room = ((-122, -20, -142), (122, 152, 142))
    N = 9

    def crown(self, q):
        return dome(q, 9.5, 2.2, 2) - 2.2 * np.abs(np.cos(q.turn * 4)) * ease(30, 60, q.up) - 1.5 * noise(q.p, 30, 2)

    def wall(self, q):
        """mm outside of the ring, which opens upwards"""
        s = q.sizes
        return (np.sqrt((q.x / (s['wide'] + 6)) ** 2 + (q.z / (s['long'] + 6)) ** 2 + 1e-9) - 1) * 100 - 0.17 * q.up

    def at_tip(self, q):
        """Angle to the nearest point of the crown: 0 there, 1 between two"""
        return np.abs(((q.turn / (2 * np.pi) * self.N + 0.5) % 1) - 0.5) * 2

    def tips(self, q):
        s, out = q.sizes, None
        for k in range(self.N):
            a = 2 * np.pi * k / self.N
            # The ring is an ellipse, so the angle is that of the place, not of its parameter
            r = 1 / np.sqrt((np.sin(a) / (s['wide'] + 6)) ** 2 + (np.cos(a) / (s['long'] + 6)) ** 2) * (1 + 0.17 * 74 / 100)
            x, z = r * np.sin(a), -r * np.cos(a)
            d = np.sqrt((q.x - x) ** 2 + (q.z - z) ** 2 + (q.up - 78) ** 2) - 8
            out = d if out is None else np.minimum(out, d)
        return out

    def stone(self, q):
        """mm outside of the stones: one under each point"""
        turn = q.turn / (2 * np.pi) * self.N
        side = ((turn + 0.5) % 1 - 0.5) / self.N * 2 * np.pi * 105
        return np.hypot(side / 1.0, (q.up - 15) * 1.15) - 8.5, np.round(turn).astype(int) % self.N

    def parts(self, q):
        wall, far = self.wall(q), self.at_tip(q)
        top = 30 + 46 * (1 - far) ** 1.25
        rim = 1.7 * (within(q.up, 0, 5, 1) + within(q.up, 25, 30, 1))
        gold = both(np.abs(wall) - 2.4 - rim, (q.up - top) * 0.62, -1 - q.up, k=1.6)
        d, _ = self.stone(q)
        stones = np.sqrt(np.maximum(d + 8.5, 0) ** 2 + ((wall - 1) * 1.5) ** 2) - 8.5
        return {'velvet': both(self.crown(q), 1 - q.up, k=2), 'gold': gold, 'tips': self.tips(q), 'stones': stones}

    def height(self, at):
        d, _ = self.stone(at)
        beads = 0.7 * within(np.abs(d - 3.2), 0, 1.3, 0.4) * (0.6 + 0.4 * np.sin(np.arctan2(at.up - 15, at.across) * 18))
        lines = -0.5 * groove(at.up - (24 + 46 * (1 - self.at_tip(at)) ** 1.25), 0.9)
        h = np.where(at.of['gold'], beads + lines + 0.05 * noise(at.p, 5, 2), 0.0)
        facets = 0.5 * np.abs(np.sin(at.across * 0.55)) * np.abs(np.sin(at.up * 0.55))
        h = np.where(at.of['stones'], facets, h)
        return np.where(at.of['velvet'], 0.20 * noise(at.p, 1.2, 2) + 0.2 * noise(at.p, 6), h)

    def rough(self, at):
        return np.where(at.of['velvet'], 0.95, np.where(at.of['stones'], 0.10, 0.27 + 0.06 * noise(at.p, 14, 2)))

    def metal(self, at):
        return (at.of['gold'] | at.of['tips']) * 1.0


bucket, cowboy, propeller, frog, cone, duck, crown = Bucket(), Cowboy(), Propeller(), Frog(), Cone(), Duck(), Crown()


# --- Paints of the new cuts
def dyed_bucket(at, h):
    return over(flat(at, light(1.0)), light(1.3), bucket.threads(at)[1] * 0.75)


def cow(at, h):
    """White with black spots and a pink edge"""
    p = at.p * [1, 1.15, 1] + 5 * np.stack([noise(at.p + k, 17, 2) for k in (0, 40, 80)], 1)
    paint = over(flat(at, WHITE), BLACK, ease(0.13, 0.17, noise(p + 211, 38)))
    paint = over(paint, (0.62, 0.19, 0.22), ease(-8, -7.4, bucket.plan_of(at)) * at.of['brim'])
    return over(paint, WHITE, bucket.threads(at)[1] * 0.4)


FACE = Sheet().shape(*[(16 * np.sin(a), 16 * np.cos(a)) for a in np.arange(16) * np.pi / 8], mirror=False).done(0.1)
SMILE = Sheet().shape((5.2, 7.5), (7.0, 4.5), (5.2, 1.2), (3.4, 4.5)).line((0, -8.3), (5, -7.0), (8.6, -3.4), (10.2, 0.2), wide=2.4, thin=False).done(0.1)


def smiley(at, h):
    """Violet with yellow faces around, every other one upside down"""
    turn = at.turn / (2 * np.pi) * 10
    n = np.round(turn)
    x, y = (turn - n) / 10 * 2 * np.pi * 105, at.up - 42
    y = np.where(n % 2 == 0, y, -y)
    on, seen = Flat(x, y, at.p), at.of['crown'] * (at.wide > 60)
    paint = over(flat(at, (0.105, 0.030, 0.33)), (0.045, 0.012, 0.16), at.of['brim'])
    paint = over(paint, (0.78, 0.52, 0.015), FACE.of(on) * seen)
    paint = over(paint, BLACK, SMILE.of(on) * seen)
    return over(paint, (0.78, 0.52, 0.015), bucket.threads(at)[1] * 0.6)


def dyed_cowboy(at, h):
    paint = over(flat(at, light(1.0)), light(0.34), at.of['band'])
    return over(paint, (0.80, 0.78, 0.72), cowboy.star(at))


def rhinestone(at, h):
    """Hot pink with silver stars"""
    paint = flat(at, (0.62, 0.030, 0.23))
    stars = np.zeros(len(at.x))
    for n, up, size, shift in ((7, 52, 1.35, 0.0), (7, 88, 0.95, 0.5)):
        turn = at.turn / (2 * np.pi) * n + shift
        x = (turn - np.round(turn)) / n * 2 * np.pi * np.where(up > 60, 88, 100)
        stars = np.maximum(stars, STAR.of(Flat(x / size, (at.up - up) / size)) * at.of['crown'])
    paint = over(paint, (0.80, 0.78, 0.84), stars)
    paint = over(paint, (0.80, 0.78, 0.84), at.of['brim'] * ease(-9, -8, cowboy.plan_of(at)))
    paint = over(paint, (0.045, 0.040, 0.060), at.of['band'])
    return over(paint, (0.80, 0.78, 0.72), cowboy.star(at))


TOYS = (0.56, 0.018, 0.016), (0.70, 0.43, 0.012), (0.016, 0.10, 0.50), (0.025, 0.27, 0.050)


def toy(at, h):
    """Every panel another colour"""
    _, _, hoop = propeller._panels(at)
    panel = np.floor(hoop + 3 + 1e-6).astype(int) % 6
    colours = np.array([TOYS[k] for k in (0, 1, 2, 3, 1, 2)])
    paint = np.where(at.of['crown'][:, None], colours[panel], flat(at, TOYS[0]))
    paint = over(paint, (0.10, 0.10, 0.10), ease(-3.4, -4.4, at.cut.badge(at)))
    paint = of_cap(at, h, paint, (0.62, 0.60, 0.55))
    paint = over(paint, TOYS[1], at.of['pin'])
    paint = over(paint, TOYS[0], at.of['blades'] & (at.x > 0))
    return over(paint, TOYS[2], at.of['blades'] & (at.x <= 0))


MOUTH = Sheet().line((0, 0), (22, 2.0), (42, 9), (55, 20), wide=4.2, thin=False).shape((5, 11), (7, 12.6), (8.4, 11), (6.6, 9.6)).done(0.2)


def frog_paint(at, h):
    green, pale = (0.085, 0.27, 0.035), (0.26, 0.44, 0.10)
    paint = over(flat(at, green), pale, at.of['cuff'] * ease(0.95, 0.80, np.abs(at.turn)))
    front, y = at.of['cuff'] * (at.z < 0), at.rise - 46
    paint = over(paint, (0.60, 0.16, 0.15), front * ease(10.5, 8.5, np.hypot(np.abs(at.across) - 72, (y - 21) * 1.2)))
    paint = over(paint, BLACK, front * MOUTH.of(Flat(at.across, y)))
    # Eyes look ahead and a little apart
    x, rise, z, r = Frog.EYE
    way = np.stack([np.abs(at.x) - x - 1.5, at.rise - rise - 2.5, at.z - z + 7.5], 1)
    way /= np.linalg.norm(way, axis=1, keepdims=True) + 1e-9
    off = np.degrees(np.arccos(np.clip(way @ (np.array([0.20, 0.10, -1.0]) / np.sqrt(1.05)), -1, 1)))
    eye = over(over(flat(at, (0.74, 0.73, 0.68)), BLACK, ease(33, 31, off)), (0.85, 0.85, 0.85), ease(9, 7.5, np.degrees(np.arccos(np.clip(way @ (np.array([-0.05, 0.42, -0.95]) / np.linalg.norm([0.05, 0.42, 0.95])), -1, 1)))))
    return np.where(at.of['eyes'][:, None], eye, paint)


def road(at, h):
    paint = flat(at, (0.74, 0.105, 0.010))
    paint = over(paint, (0.70, 0.70, 0.68), cone.sleeve(at))
    paint = over(paint, (0.018, 0.018, 0.019), at.of['foot'])
    dirt = ease(0.1, 0.9, noise(at.p, 34, 3)) * 0.35 + 0.45 * ease(45, 8, at.up) * ease(-0.4, 0.5, noise(at.p, 12, 3))
    # Black where wheels have touched it
    dirt = np.maximum(dirt, 0.8 * ease(0.62, 0.85, noise(at.p * [1, 3, 1], 9, 2)))
    paint = over(paint, (0.060, 0.050, 0.042), dirt * ~at.of['foot'])
    return over(paint, (0.012, 0.010, 0.010), (at.up > cone.TALL - 4) & (np.hypot(at.x - 0.00022 * at.up ** 2, at.z) < 12.5))


def bath(at, h):
    paint = over(flat(at, (0.80, 0.50, 0.010)), (0.78, 0.17, 0.008), at.of['beak'])
    line = np.abs(at.rise - 168 - 0.004 * at.x ** 2)
    paint = over(paint, (0.30, 0.045, 0.004), at.of['beak'] * ease(1.4, 0.7, line))
    # Eyes on the sides of the head
    d = np.hypot((np.abs(at.x) - 40) * 0.9, at.rise - 197)
    seen = at.of['body'] * (at.z < -60) * (at.rise > 150)
    paint = over(paint, (0.75, 0.75, 0.72), seen * ease(12.4, 11.6, d))
    paint = over(paint, BLACK, seen * ease(9.2, 8.4, np.hypot((np.abs(at.x) - 38.5) * 0.9, at.rise - 197)))
    return over(paint, (0.85, 0.85, 0.85), seen * ease(3.0, 2.4, np.hypot(np.abs(at.x) - 36.5, at.rise - 200.5)))


def king(at, h):
    paint = over(flat(at, (0.92, 0.56, 0.13)), (0.20, 0.006, 0.030), at.of['velvet'])
    _, n = crown.stone(at)
    for k, colour in enumerate(((0.55, 0.006, 0.020), (0.010, 0.060, 0.50), (0.008, 0.30, 0.080))):
        paint = over(paint, colour, at.of['stones'] & (n % 3 == k))
    return paint


# --- More paints of the older cuts
def hazard(at, h):
    """The tape around things that fall or explode"""
    yellow = (0.72, 0.42, 0.006)
    u = np.where(at.of['peak'], at.x + at.z, at.turn * 95 + at.up)
    paint = over(flat(at, yellow), BLACK, ease(-0.05, 0.05, np.sin(2 * np.pi * u / 42.6)))
    paint = over(paint, BLACK, ease(0.4, -0.4, at.cut.badge(at)))
    return of_cap(at, h, paint, yellow)


def finish_line(at, h):
    """Black and white squares, a red peak"""
    square = np.sin(at.turn * 11) * np.sin(2 * np.pi * (at.way - 6) / 48)
    paint = over(flat(at, WHITE), BLACK, ease(-0.02, 0.02, square))
    paint = over(paint, (0.50, 0.012, 0.012), at.of['peak'] | at.of['button'] | at.of['strap'])
    return of_cap(at, h, paint, (0.30, 0.29, 0.27))


def sunset(at, h):
    """A sun that sets into lines, violet above and a net of turquoise"""
    inside, near = trucker.net(at)
    white, y = foam(at), at.up - 45
    paint = over(flat(at, (0.55, 0.022, 0.25)), (0.010, 0.27, 0.32), inside)
    paint = over(paint, (0.004, 0.030, 0.045), inside * ease(1.35, 0.85, near))
    sky = over(flat(at, (0.030, 0.010, 0.11)), (0.30, 0.018, 0.24), ease(30, -30, y))
    paint = np.where(white[:, None] > 0.5, sky, paint)
    seen = white * (at.z < 0)
    lines = np.zeros(len(at.x))
    for k in range(5):
        lines = np.maximum(lines, within(y, -24 + 7 * k, -20.6 + 6.5 * k, 0.2))
    sun = ease(27.4, 26.6, np.hypot(at.x, y)) * (1 - lines)
    paint = over(paint, over(flat(at, (0.80, 0.42, 0.02)), (0.78, 0.035, 0.20), ease(22, -20, y)), sun * seen)
    return of_cap(at, h, paint, (0.80, 0.25, 0.45))


def egg(at, h):
    """White with a yolk, brown where it was in the pan too long"""
    paint = over(flat(at, (0.70, 0.68, 0.62)), (0.36, 0.16, 0.035), at.of['felt'] * ease(8, -4, at.rise - 48 - 7 * noise(at.p, 16, 2)) * 0.8)
    d = np.hypot(at.x - 22, (at.z + 34) * 0.95) + 2.5 * noise(at.p, 40)
    top = at.of['felt'] * (at.rise > 70)
    paint = over(paint, (0.80, 0.33, 0.006), top * ease(44, 42, d))
    paint = over(paint, (0.86, 0.50, 0.02), top * ease(38, 20, d) * 0.8)
    paint = over(paint, (0.90, 0.86, 0.72), top * ease(7.5, 5.5, np.hypot((at.x - 8) * 0.7, at.z + 50)))
    paint = over(paint, (0.012, 0.012, 0.013), at.of['band'])
    return over(paint, (0.75, 0.75, 0.72), beret.badge(at) < 0)


def bee(at, h):
    _, _, row, _ = stitches(at, Beanie.COUNT, Beanie.TALL)
    paint = over(flat(at, (0.72, 0.40, 0.010)), (0.014, 0.013, 0.012), (row // 7) % 2 == 1)
    paint = np.where((at.of['cuff'] | at.of['ball'])[:, None], flat(at, (0.014, 0.013, 0.012)), paint)
    return paint


def melon(at, h):
    """Red with seeds, the cuff is the rind"""
    _, column, row, _ = stitches(at, Beanie.COUNT, Beanie.TALL)
    seed = (row % 9 < 2) & ((column + 5 * ((row // 9) % 2)) % 11 == 0) & (at.wide > 30)
    paint = over(flat(at, (0.56, 0.030, 0.045)), BLACK, seed)
    up = beanie.edge(at)
    rind = over(flat(at, (0.030, 0.16, 0.030)), (0.13, 0.36, 0.070), ease(-0.1, 0.25, np.sin(at.turn * 14) + 0.7 * noise(at.p, 15, 2)))
    rind = over(rind, (0.52, 0.60, 0.36), ease(39.5, 40.5, up))
    return np.where(at.of['cuff'][:, None], rind, paint)


def leopard(at, h):
    """Pink fur with black spots, black leather"""
    p = at.p + 3 * np.stack([noise(at.p + k, 12, 2) for k in (0, 40, 80)], 1)
    cell = noise(p + 90, 11)
    ring = within(cell, 0.22, 0.50, 0.04) * ease(-0.75, -0.55, noise(p, 6))
    paint = over(flat(at, (0.66, 0.085, 0.30)), (0.42, 0.030, 0.17), ease(0.46, 0.54, cell))
    paint = over(paint, BLACK, ring)
    paint = np.where(at.of['fur'][:, None], paint, flat(at, (0.020, 0.018, 0.022)))
    return paint * np.where(at.of['fur'], 0.62 + 0.50 * ease(-0.7, 0.8, h), 1)[:, None]


SKINS = {
    **hat_skins.SKINS,
    'bucket': HatSkin(bucket, dyed_bucket, dyed=True),
    'cow': HatSkin(bucket, cow),
    'smiley': HatSkin(bucket, smiley),
    'cowboy': HatSkin(cowboy, dyed_cowboy, dyed=True),
    'rhinestone': HatSkin(cowboy, rhinestone),
    'propeller': HatSkin(propeller, toy),
    'frog': HatSkin(frog, frog_paint),
    'cone': Plain(cone, road),
    'duck': Plain(duck, bath),
    'crown': Plain(crown, king),
    'hazard': HatSkin(cap, hazard),
    'finish': HatSkin(turned, finish_line),
    'sunset': HatSkin(trucker, sunset),
    'egg': HatSkin(beret, egg),
    'bee': HatSkin(pompom, bee),
    'melon': HatSkin(beanie, melon),
    'leopard': HatSkin(ushanka, leopard),
}
