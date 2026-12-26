"""Serious tops of tops.py: suits, dinner jackets, a field jacket and a plate carrier. Lapels, collars, ties, pockets and plates are nets of their own, see tops_patch.py; all designs are our own.
The same rules as in tops_skins.py, whose CUTS and SKINS (with those of tops_prints.py) these are added to."""
import numpy as np
from scipy.interpolate import LinearNDInterpolator

from tops_body import unit
from tops_cloth import normals_of, smoothed
from tops_patch import Cloth, add, block, round_corners
import tops_prints                           # its cuts and skins
from tops_skins import CUTS, GREY, SKINS, Cut, Skin, around, box, combat, dyed_combat as combat_dyed, ease, flat, groove, noise, over, seamed, stitch, within


def twill(at, period=2.4, high=0.07):
    """Diagonal threads of wool"""
    return high * np.sin(2 * np.pi * (at.s + at.t) / period) + 0.04 * at.noise(1.6) + 0.05 * at.noise(22, 3)


def button(x, y, r=9.5):
    """A button with four holes: its height, and where it is"""
    d = np.hypot(x, y)
    on = ease(r + 0.5, r - 0.5, d)
    holes = groove(np.hypot(np.abs(x) - 2.1, np.abs(y) - 2.1), 0.9)
    return on * (2.4 - 0.8 * ease(r - 1.8, r - 3.2, d) - 1.6 * holes) - 0.6 * groove(d - r - 1.0, 1.0), on


def turned_collar(g, cloth, tall=(30, 38), lean=(24, 28), first=0.03, leaf=([0.03, 0.34, 0.5, 0.9, 1.6, np.pi], [60, 82, 78, 54, 36, 25]), aside=([0.1, 0.4, 1.0, 2], [0.30, 0.62, 0.35, 0.0]), thick=3.4):
    """A collar that stands around the neck and falls over. tall, lean = mm up from the neckline and in to the neck, in front and behind; leaf = how long what falls over is at every turn, aside = how much it points away from the middle"""
    turn = np.r_[first, first + 0.06, 0.26, 0.35, 0.46, 0.6, np.linspace(0.8, np.pi, 15)]
    ring, centre = cloth.ring(turn), g.man.neck * [0, 0, 1]
    out = unit((ring - centre) * [1, 0, 1])
    k = ease(0.4, 2.0, turn)
    top = ring + [0, 1, 0] * (tall[0] + (tall[1] - tall[0]) * k)[:, None] - out * (lean[0] + (lean[1] - lean[0]) * k)[:, None]
    for _ in range(12):                      # never in the neck
        top += out * np.maximum(8 - g.man.distance(top, 6), 0)[:, None]
    leaf, aside = np.interp(turn, *leaf), np.interp(turn, *aside)
    side = unit(np.cross([0, 1.0, 0], out)); side *= np.sign((side * np.gradient(top, axis=0)).sum())
    way = unit([0, -1.0, 0] + side * aside[:, None] + out * 0.25)
    over_ = top + out * thick
    rows = [ring - out * 3 + [0, -4, 0], (top + ring - out * 4) * 0.5, top - out * 1.2, top + out * 0.4 * thick + [0, 1.6, 0], over_]
    for b in (0.25, 0.5, 0.75, 0.97, 1.0):
        rows.append(cloth.clear(over_ + way * (leaf * b)[:, None] + out * 7 * b, thick + 1 if b < 1 else thick))
    rows.append(cloth.clear(over_ + way * (leaf - 3)[:, None], 1.0) - out * 1.5)
    net = np.stack(rows, 0); net[:, -1, 0] = 0
    add(g, 'points', oriented(net, cloth), mirror=True, stiff=5)


class Suit(Cut):
    """A jacket over a white shirt with a tie. notch = lapels with a notch, otherwise a shawl of satin; bow = a bow tie"""
    DEEP, WIDE = 372, 66                     # of the V of the shirt: from the neckline down to the button, half of it at the neckline
    def __init__(self, name, fit, notch=True, bow=False):
        super().__init__(name, fit, False)
        self.notch, self.bow = notch, bow

    def shirt(self, at):
        """1 where the shirt is seen on the front piece"""
        if at.name != 'front':
            return np.zeros_like(at.s) + (at.name in ('cuff', 'collar', 'points'))
        y = at.neck - at.t
        return ease(1, -1, np.abs(at.s) - self.WIDE * (1 - y / self.DEEP))

    # --- What is sewn on
    def swell(self, g):
        n = normals_of(smoothed(g.points, g.faces, 3), g.faces)
        piece = g.pieces['front']
        uv, used = piece['uv'], piece['used']
        neck = uv[np.abs(uv[:, 0]) < 6, 1].max()
        y = neck - uv[:, 1]
        inside = np.abs(uv[:, 0]) - self.WIDE * (1 - y / self.DEEP)
        out = np.full(len(g.points), 1.5)
        out[used] = 1.5 - 5.5 * ease(16, 2, inside) * ease(self.DEEP + 10, self.DEEP - 90, y)
        band = np.zeros(len(g.points), bool); band[np.unique(g.faces[np.isin(g.sheet, (2, 4, 5))])] = True
        g.points = g.points + n * np.where(band, 0, out)[:, None]
        g.cloth = cloth = Cloth(g)
        self.lapels(g, cloth, neck)
        turned_collar(g, cloth)
        (self.bow_ if self.bow else self.tie)(g, cloth, neck)
        self.flaps(g, cloth)

    def lapels(self, g, cloth, neck):
        """The lapel and the collar are one strip along the line where they are folded, from the button to the middle of the back"""
        y = np.linspace(self.DEEP + 4, 26, 30)
        # On the side of the man's right hand, which is to the left of who looks at him
        low = cloth.front(-self.WIDE * np.clip(1 - y / self.DEEP, 0.0, 1) - 1, neck - y)
        turn = np.linspace(1.62, np.pi, 26)
        ring = cloth.ring(turn)
        centre = g.man.neck * [0, 0, 1]
        out = unit((ring - centre) * [1, 0, 1])
        high = ring + out * (6 + 11 * ease(1.6, 2.4, turn))[:, None] + [0, 1, 0] * (15 + 4 * ease(1.6, 2.4, turn))[:, None]
        path = np.concatenate([low, high])
        for _ in range(3):                   # evenly spaced and smooth where the two meet
            far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
            even = np.linspace(0, far[-1], 160)
            path = np.stack([np.interp(even, far, path[:, k]) for k in range(3)], 1)
            for _ in range(60):
                path[1:-1] += (path[:-2] + path[2:] - 2 * path[1:-1]) * 0.25
        long = even[-1]
        at_neck = np.interp(1500, path[:, 1], even)          # where the strip passes the neckline
        gorge = at_neck - 48                                         # where the lapel is sewn to the collar
        # Rows of the strip: from the button up, close together at the notch
        if self.notch:
            t = np.r_[0, 6, 16, np.linspace(30, gorge - 24, 14), gorge - 12, gorge - 5, gorge - 1, gorge + 0.6, gorge + 7, gorge + 14, gorge + 15.5, gorge + 24, np.linspace(gorge + 40, long, 17)]
            wide = np.interp(t, [0, 30, gorge * 0.55, gorge - 1, gorge + 0.6, gorge + 14, gorge + 15.5, gorge + 60, at_neck + 60, long], [5, 25, 62, 82, 42, 42, 62, 57, 45, 44])
            lean = np.interp(t, [0, gorge - 40, gorge - 1, gorge + 0.6, gorge + 15.5, gorge + 60, long], [0, 0, 16, 0, -6, 0, 0])
        else:
            t = np.r_[0, 6, 16, np.linspace(30, long, 36)]
            wide = np.interp(t, [0, 30, gorge * 0.6, gorge, at_neck + 40, long], [5, 24, 62, 70, 50, 42])
            wide = np.convolve(np.pad(wide, 2, mode='edge'), np.ones(5) / 5, 'valid'); wide[0] = 5
            lean = 0 * t
        spot = lambda t: np.stack([np.interp(t, even, path[:, k]) for k in range(3)], -1)
        way = unit(spot(np.clip(t + 6, 0, long)) - spot(np.clip(t - 6, 0, long)))
        way[-1] = [-1, 0, 0]
        _, n = cloth.on(spot(t))
        side = unit(np.cross(way, n))
        if (side[:12, 0]).mean() < 0:        # away from the middle of the man
            side = -side
        rows = []
        at_back = ease(at_neck - 30, at_neck + 60, t)
        share = np.array([0, 0.03, 0.10, 0.25, 0.5, 0.75, 0.94, 1.0])
        roll = np.array([6.0, 7.5, 8.0, 7.0, 5.5, 4.8, 4.4, 3.4])
        base = spot(t)
        close = ease(0, 60, t)
        rows.append(cloth.off(base + side * 9, np.full(len(t), -1.0)) * (1 - at_back[:, None]) + (base + side * 5 - [0, 16, 0]) * at_back[:, None])
        for b, r in zip(share, roll):
            flat_ = cloth.walk(base + way * (lean * b)[:, None], side, wide * b, r * (0.45 + 0.55 * close) + 0.6)
            # Behind it stands up from the neckline and falls over
            q, m = cloth.on(base)
            lift = ((base - q) * m).sum(1) * (1 - b) ** 1.6
            rows.append(flat_ + m * np.maximum(lift, 0)[:, None])
        rows.append(cloth.walk(base + way * lean[:, None], side, wide - 1.5, -2.0))
        net = np.stack(rows, 0)              # rows go away from the fold, columns along it
        net[:, -1, 0] = 0
        away = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(net, axis=0), axis=2).max(1))])
        uv = np.stack(np.broadcast_arrays(t - long / 2, away[:, None]), -1)
        seen = oriented(net, cloth)
        turned = seen[0, 0, 1] != net[0, 0, 1]
        g.gorge = (gorge - long / 2) * (-1 if turned else 1)
        add(g, 'lapel', seen, mirror=True, stiff=5, uv=uv * [-1, 1] if turned else uv)

    def tie(self, g, cloth, neck):
        ring = cloth.ring(0.0)
        # Down from the knot: how far, how wide, how thick
        t = np.array([0, 3, 14, 28, 36, 41, 48, 70, 120, 180, 250, 320, self.DEEP - 10, self.DEEP + 16])
        wide = np.interp(t, [0, 3, 14, 28, 36, 41, 60, 200, 400], [18, 21, 19.5, 16.5, 13.5, 13.5, 19, 36, 44])
        far = np.interp(t, [0, 3, 14, 28, 36, 41, 60, 120, 300, 400], [9, 13, 15, 13, 9, 6, 7.5, 5, 3.6, 3])
        far = far - 7 * ease(self.DEEP - 60, self.DEEP, t - 22)
        wide = np.minimum(wide, self.WIDE * (1 - np.clip(t - 22, 0, self.DEEP) / self.DEEP) + 3)
        b = np.array([-1, -0.9, -0.5, 0, 0.5, 0.9, 1])
        bulge = np.array([0.45, 0.8, 1, 1.05, 1, 0.8, 0.45])
        s, y = b[None] * wide[:, None], neck + 22 - t[:, None] + 0 * b[None]
        q, n = cloth.on(cloth.front(s, np.minimum(y, neck + 3)))
        p = q + n * (far[:, None] * bulge)[..., None] + np.array([0, 1, 0]) * np.maximum(y - neck - 3, 0)[..., None]
        p += np.array([0, 0, -1]) * (3 * np.exp(-((t - 18) / 16) ** 2))[:, None, None]
        edge = np.pad(p, ((1, 1), (1, 1), (0, 0)), mode='edge')
        k = np.pad(np.ones(p.shape[:2]), 1)[..., None]
        foot, m = cloth.on(edge)
        net = np.where(k > 0, edge, np.where((edge[..., 1:2] > 1505), edge + [0, 0, 8], foot - m))
        add(g, 'tie', oriented(net.transpose(1, 0, 2), cloth), stiff=8)

    def bow_(self, g, cloth, neck):
        x = np.array([-64, -58, -40, -22, -11, -9.5, -5, 0, 5, 9.5, 11, 22, 40, 58, 64.0])
        tall = np.interp(np.abs(x), [0, 9.5, 11, 22, 40, 58, 64], [12.5, 12, 8, 13, 21, 25, 23.5])
        far = np.interp(np.abs(x), [0, 9.5, 11, 22, 40, 64], [14, 12, 7, 11, 11, 7])
        b = np.array([-1, -0.86, -0.4, 0, 0.4, 0.86, 1])
        bulge = np.array([0.5, 0.85, 1, 1, 1, 0.85, 0.5])
        front = cloth.ring(0.0)
        p = np.stack([x[None] + 0 * b[:, None], front[1] + 9 + b[:, None] * tall, front[2] - 5 + 0.0016 * x[None] ** 2 * 1.6 - far * bulge[:, None]], -1)
        p = cloth.clear(p, 6.0)
        edge = np.pad(p, ((1, 1), (1, 1), (0, 0)), mode='edge')
        k = np.pad(np.ones(p.shape[:2]), 1)[..., None]
        add(g, 'tie', oriented(np.where(k > 0, edge, edge + [0, 0, 9]), cloth), stiff=60)

    def flaps(self, g, cloth):
        """Over the pockets at the hips"""
        s, t = round_corners(68, 25, 9, 5, 10)
        t[-1] = 25                           # its upper corners are sewn in
        s[-1] = np.linspace(-68, 68, 10)
        here = lambda x: cloth.front(x + s, 126 + t + 0.10 * -(s) * np.sign(x) * -1)
        add(g, 'flap', oriented(block(cloth, here(-138), np.array([3.4, 3.2, 3, 2.6, 1.2])[:, None]), cloth), mirror=True, stiff=8)

    # --- Threads
    def height(self, at):
        rough, metal = np.full_like(at.s, 0.88), np.zeros_like(at.s)
        poplin = 0.03 * at.noise(1.6) + 0.10 * at.noise(30, 3)
        if at.name in ('cuff', 'collar', 'points'):
            h = poplin
            if at.name == 'points':
                h = h + stitch(at.edge - 9, at.s + at.t, 2.6, 0.45, 0.3)
            if at.name == 'cuff':
                h = h + stitch(at.edge - 3.5, at.s, 2.6, 0.45, 0.3)
            return h, 0.78, 0.0
        if at.name == 'tie':
            rib = 0.10 * np.sin(2 * np.pi * (at.s + at.t) / 2.0)
            return rib + 0.03 * at.noise(2), 0.46, 0.0
        if at.name == 'lapel':
            if self.notch:
                line = at.s - at.gorge             # where the lapel is sewn to the collar
                h = twill(at) + stitch(at.edge - 14, at.s, 4.2, 0.45, 0.22) - 1.0 * groove(line, 1.2)
                return h, rough, 0.0
            return 0.03 * at.noise(2) + 0.08 * at.noise(40, 2), 0.34, 0.0
        h = twill(at)
        if at.name == 'flap':
            return h + stitch(at.edge - 8, at.s + at.t, 4.2, 0.45, 0.22), rough, 0.0
        if at.name == 'sleeve':
            for i in range(4):
                b, on = button(at.s - 62, at.t - (at.high[1] - 22 - 15 * i), 6.2)
                h = np.where(on > 0.5, b, h + np.minimum(b, 0)); rough = rough - 0.5 * on
            slit = at.s - 72
            h = h - 0.9 * groove(slit, 1.2) * (at.t > at.high[1] - 92)
            return seamed(at, h, 1.6, 1.1), rough, metal
        if at.name == 'front':
            y = at.neck - at.t
            shirt = self.shirt(at)
            below = ease(self.DEEP - 6, self.DEEP + 2, y)
            edge = at.s + 15
            h = h + below * (1.1 * ease(-0.8, 0.8, edge) - 0.9 * groove(edge + 1.4, 1.3) + stitch(edge - 5, y, 4.2, 0.45, 0.22))
            for x, down in self.buttons():
                b, on = button(at.s - x, y - down)
                h = np.where(on > 0.5, b + 1.1, h + np.minimum(b, 0)); rough = rough - 0.5 * on
            # The pocket on the breast
            x, z = at.s - 116, y - 134 + 0.12 * (at.s - 116)
            d = box(x, z, 52, 12, 2)
            on = ease(0.6, -0.6, d)
            h = h + on * 1.3 - 0.9 * groove(d - 1.0, 1.1) + on * stitch(d + 3.5, around(x, z, 52, 12), 4.2, 0.45, 0.22)
            square = self.square(at)
            h = h * (1 - square) + square * (2.2 + 0.4 * np.sin(x / 5))
            for side in (-1, 1):             # darts
                h = h - 0.5 * groove(at.s - side * (92 + 0.04 * (y - 300)), 1.0) * within(y, 190, 420, 20)
            h = h * (1 - shirt) + shirt * (poplin + (0.5 * groove(np.abs(at.s) - 17, 0.8) if self.bow else 0))
            if self.bow:                     # pleats and studs
                k = (np.abs(at.s) - 20) / 7
                h = h + shirt * (np.abs(at.s) > 20) * (np.abs(at.s) < 55) * 0.9 * (k % 1)
                for down in (70, 125, 180, 235, 290):
                    b, on = button(at.s, y - down, 5)
                    h = np.maximum(h, on * 2.6 * shirt); rough = rough - 0.6 * on * shirt
            rough = rough * (1 - shirt * 0.1)
            return seamed(at, h, 1.6, 1.0), rough, metal
        h = h - 0.8 * groove(at.s, 1.2)      # the back is sewn in the middle and open at its sides
        for side in (-1, 1):
            d = (at.s - side * 118) * side
            h = h + (at.t < 190) * (1.2 * ease(-0.8, 0.8, -d) - 1.0 * groove(d - 1.2, 1.4))
        return seamed(at, h, 1.6, 1.0), rough, metal

    def buttons(self):
        return ((0, self.DEEP + 12),) if self.bow else ((0, self.DEEP + 12), (0, self.DEEP + 60))

    def square(self, at):
        """The folded handkerchief"""
        if at.name != 'front':
            return np.zeros_like(at.s)
        x, z = at.s - 116, at.neck - at.t - 134 + 0.12 * (at.s - 116)
        return ((np.abs(x) < 43) & (z < -12) & (z > -23 - 9 * (1 - np.abs((x + 14) / 29)).clip(0) - 7 * (1 - np.abs((x - 18) / 25)).clip(0))).astype(np.float32)


def oriented(net, cloth):
    """Rows and columns as they are seen from outside: faces look away from the cloth"""
    a = np.cross(net[1:, :-1] - net[:-1, :-1], net[:-1, 1:] - net[:-1, :-1])       # up x right looks inside
    _, n = cloth.on(net[:-1, :-1])
    size = np.linalg.norm(a, axis=-1)
    return net[:, ::-1] if ((a * n).sum(-1) * (size > 1)).sum() > 0 else net


# --- Army
def ripstop(at):
    """Thin cloth with a net of thicker threads"""
    net = np.maximum(groove((at.s + 700) % 6.4 - 3.2, 0.45), groove((at.t + 700) % 6.4 - 3.2, 0.45))
    return 0.10 * np.sin(2 * np.pi * at.s / 1.6) * np.sin(2 * np.pi * at.t / 1.6) + 0.18 * net + 0.06 * at.noise(7, 2)


def panel(at, h, x, y, w, l, r=4, high=1.4):
    """Another layer of cloth sewn on around x, y"""
    a, b = at.s - x, at.t - y
    d = box(a, b, w, l, r)
    on = ease(0.6, -0.6, d)
    return h + on * high + on * stitch(d + 3, around(a, b, w, l), 2.8) - 0.8 * groove(d - 1.2, 1.0), on


def loops(at, x, y, w, l):
    """A soft field where patches hold: how high, and where it is"""
    on = ease(0.5, -0.5, box(at.s - x, at.t - y, w, l, 3))
    return on * (0.4 + 0.5 * noise(at.s, at.t, 1.5, 2, 7)), on


class FieldJacket(Cut):
    """A field jacket: a collar that falls over, a covered zip, four pockets with flaps, tabs on the shoulders, pads on the elbows"""
    PAD, FIELD = (-34, 306, 48, 76), (8, 128, 46, 56)

    def swell(self, g):
        g.cloth = cloth = Cloth(g)
        neck = cloth.neck()
        turned_collar(g, cloth, tall=(23, 30), lean=(18, 18), first=0.17, leaf=([0.1, 0.4, 0.9, np.pi], [66, 70, 58, 50]), aside=([0.1, 0.5, 1.2, 2], [0.12, 0.34, 0.25, 0.0]), thick=6.0)
        places = lambda x, y: ((x, neck - y), (-x, neck - y))
        spots_ = (*places(100, 212), *places(122, 452))
        s, t = round_corners(64, 68, 8, 7, 8)
        t[-1] = 68; s[-1] = np.linspace(-64, 64, 8)
        nets = [block(cloth, cloth.front(x + s, y + t), np.array([7, 9, 9.5, 9, 8, 6, 3])[:, None]) for x, y in spots_]
        add(g, 'pocket', *with_copies(nets, cloth), stiff=10)
        s, t = round_corners(69, 27, 12, 5, 8)
        t[-1] = 27; s[-1] = np.linspace(-69, 69, 8)
        nets = [block(cloth, cloth.front(x + s, y + 56 + t), np.array([10.5, 11, 10, 7, 2.5])[:, None]) for x, y in spots_]
        add(g, 'flap', *with_copies(nets, cloth), stiff=10)
        # Tabs lie on the seams of the shoulders
        x, b = np.meshgrid(np.r_[88, 91, 100, 120, 140, 160, 176], np.array([-1, -0.5, 0, 0.5, 1]))
        wide = np.interp(x, [88, 91, 100, 180], [6, 14, 21, 24])
        top = np.stack([x, 0 * x + 1640, b * wide - 6], -1)
        for _ in range(6):                   # straight down to the cloth
            q, n = cloth.on(top)
            top[..., 1] -= ((top - q) * n).sum(-1) / np.maximum(n[..., 1], 0.5)
        add(g, 'tab', oriented(block(cloth, top, 3.4), cloth), mirror=True, stiff=8)

    def height(self, at):
        rough = 0.87
        h = ripstop(at)
        if at.name == 'collar':
            return h, rough, 0.0
        if at.name == 'cuff':
            h, on = panel(at, h, 52, 24, 34, 15, 8)
            return h + stitch(at.t - 4, at.s) + stitch(at.t - 9, at.s) + stitch(at.t - 42, at.s), rough, 0.0
        if at.name in ('points', 'tab', 'flap'):
            h = h + stitch(at.edge - 9, at.s + at.t) + stitch(at.edge - 14, at.s + at.t)
            if at.name == 'tab':
                b, on = button(np.abs(at.s) - (at.high[0] - 20), at.t - (at.low[1] + at.high[1]) / 2, 6.5)
                return np.maximum(h, b), rough - 0.4 * on, 0.0
            return h, rough, 0.0
        if at.name == 'pocket':
            middle = np.abs(at.s) - 17       # a pleat
            return h + stitch(at.edge - 14, at.s + at.t) - 0.9 * groove(middle, 1.3) + 0.8 * ease(2, -2, middle), rough, 0.0
        if at.name == 'sleeve':
            x, y, w, l = self.PAD
            h, on = panel(at, h, x, y, w, l, 22)
            x, y, w, l = self.FIELD
            h, on = panel(at, h, x, y, w, l, 5)
            soft, fuzz = loops(at, x, y + 6, w - 8, l - 16)
            return seamed(at, h + soft, 1.8, 1.2), rough + 0.1 * fuzz, 0.0
        if at.name == 'front':
            y = at.neck - at.t
            edge = at.s + 26
            h = h + 1.3 * ease(-0.8, 0.8, edge) * ease(0.8, -0.8, at.s - 26) - 0.9 * groove(edge + 1.4, 1.2)
            for k in (-22, -17, 21):
                h = h + stitch(at.s - k, y)
            for x in (-100, 100):            # for a name, empty
                h, _ = panel(at, h, x, at.neck - 120, 62, 13, 2, 0.5)
                h = h + loops(at, x, at.neck - 120, 60, 11)[0]
        else:
            down = at.neck - at.t
            line = down - 66
            h = h + 1.0 * ease(0.8, -0.8, line) - 0.8 * groove(line - 1.4, 1.2) + stitch(line + 4, at.s) + stitch(line + 9, at.s)
            for side in (-1, 1):
                h = h - 1.0 * groove(at.s - side * 128, 1.6) * (line > 0)
        waist = at.t - 175                   # a lace is drawn in here
        h = h + 0.7 * within(waist, -9, 9, 1.0) + stitch(np.abs(waist) - 10, at.s) + 0.5 * at.noise(9, 2, 3) * within(waist, -14, 14, 8)
        h = h + stitch(at.t - 18, at.s) - 0.5 * groove(at.t - 19.5, 0.9)
        return seamed(at, h, 1.8, 1.2), rough, 0.0


class Carrier(Cut):
    """Plates in a vest over a combat shirt: webbing to hang things on, three magazines in front, a wide belt around the sides"""
    parts = ('plate', 'behind', 'belt', 'strap', 'pouch')

    def swell(self, g):
        g.cloth = cloth = Cloth(g)
        p = cloth.points
        faces_front, faces_back = p[:, 2] < 5, p[:, 2] > 5
        depth = {k: LinearNDInterpolator(p[on][:, :2], p[on][:, 2]) for k, on in (('plate', faces_front), ('behind', faces_back))}
        self.sheet = {}
        for name, low, high, sign in (('plate', 1148, 1436, -1), ('behind', 1148, 1452, 1)):
            x, y = np.meshgrid(np.linspace(-1, 1, 11), np.linspace(-1, 1, 13))
            tall, middle = (high - low) / 2, (high + low) / 2
            y = y * tall
            cut_ = np.interp(y, [-tall, -tall + 14, tall - 90, tall], [118, 128, 128, 84])
            x, y = x * cut_, y + middle
            z = depth[name](np.stack([x, y], -1)) * sign
            good = ~np.isnan(z)
            m = np.c_[np.ones(good.sum()), x[good] ** 2, y[good] - middle]
            k = np.linalg.lstsq(m, z[good], rcond=None)[0]; k[1] = min(k[1], -0.0016)
            k[0] += np.percentile(z[good] - m @ k, 82)
            face = lambda x, y, far, k=k, middle=middle, sign=sign: np.stack([x, y, sign * (k[0] + k[1] * x ** 2 + k[2] * (y - middle) + far)], -1)
            self.sheet[name] = face
            rows = np.stack([np.pad(a, 2, mode='edge') for a in (x, y)], -1)
            # Up: its foot in the shirt, its round edge, its face
            level = np.full(rows.shape[:2], 1); level[1:-1, 1:-1] = 2; level[2:-2, 2:-2] = 3
            grow = np.where(level == 3, 0.0, 5.0)[..., None]
            edge_x = np.zeros(rows.shape[:2]); edge_x[:, :2] = -1; edge_x[:, -2:] = 1
            edge_y = np.zeros(rows.shape[:2]); edge_y[:2] = -1; edge_y[-2:] = 1
            q = rows + np.stack([edge_x, edge_y], -1) * grow
            net = face(q[..., 0], q[..., 1], np.select([level == 1, level == 2], [-16.0, 12.0], 19.0))
            add(g, name, oriented(net, cloth), stiff=80)
        # Magazines
        front = self.sheet['plate']
        nets = []
        for middle in (-80, 0, 80):
            x, y = np.meshgrid(np.r_[-37, -37, -33, -12, 12, 33, 37, 37] + middle, np.r_[1160, 1160, 1165, 1200, 1240, 1262, 1264, 1290, 1296, 1296])
            far = np.full(x.shape, 41.0)
            far[:, [1, -2]] = 35; far[6:] = 34; far[6:, [1, -2]] = 30; far[-2:] = 31; far[[0, -1]] = 16; far[:, [0, -1]] = 16
            x = np.where(np.arange(10)[:, None] >= 6, middle + (x - middle) * 0.82, x)
            nets.append(front(x, y, far))
        add(g, 'pouch', *with_copies(nets, cloth), stiff=80)
        # Around the side, from one plate to the other
        a = np.arctan2(p[:, 0], -(p[:, 2] - 10)); r = np.hypot(p[:, 0], p[:, 2] - 10)
        on = (p[:, 0] > -20) & (p[:, 1] < 1330)
        round_ = LinearNDInterpolator(np.c_[a[on] * 150, p[on, 1]], r[on])
        turn, y = np.meshgrid(np.linspace(0.72, np.pi - 0.62, 13), np.linspace(1156, 1290, 7))
        far = np.stack([round_(np.c_[turn.ravel() * 150, np.clip(y.ravel() + d, 1100, 1300)]).reshape(y.shape) for d in (-12, 0, 12)]).max(0) + 7
        far = np.maximum(far, far.mean(0) - 3)
        turn, y, far = (np.pad(q, 1, mode='edge') for q in (turn, y, far))
        wall = np.ones(far.shape); wall[1:-1, 1:-1] = 0
        far = far - 12 * wall
        add(g, 'belt', oriented(np.stack([np.sin(turn) * far, y, 10 - np.cos(turn) * far], -1), cloth), mirror=True, stiff=30)
        # Over the shoulder
        on = (p[:, 1] > 1340) & (p[:, 0] > 40) & (p[:, 0] < 170)
        a, r = np.arctan2(p[:, 2] - 15, p[:, 1] - 1360), np.hypot(p[:, 2] - 15, p[:, 1] - 1360)
        over_ = LinearNDInterpolator(np.c_[a[on] * 110, p[on, 0]], r[on])
        lean, x = np.meshgrid(np.linspace(-1.02, 1.05, 17), np.linspace(-1, 1, 5))
        x = x * np.interp(lean, [-1, -0.6, 0.6, 1], [20, 27, 27, 20]) + np.interp(lean, [-1, 0, 1], [68, 98, 68])
        far = over_(np.c_[lean.ravel() * 110, x.ravel()]).reshape(x.shape)
        far = np.where(np.isnan(far), np.nanmean(far, 0), far)
        far = far + 8 + 12 * ease(0.62, 0.95, np.abs(lean)) - 2 * (np.abs(np.linspace(-1, 1, 5)) == 1)[:, None]
        lean, x, far = (np.pad(q, ((1, 1), (0, 0)), mode='edge') for q in (lean, x, far))
        far[[0, -1]] -= 12
        add(g, 'strap', oriented(np.stack([x, 1360 + np.cos(lean) * far, 15 + np.sin(lean) * far], -1), cloth), mirror=True, stiff=30)

    def webbing(self, at, first, rows, half):
        """Rows of flat tape, sewn down every 38 mm"""
        h, on = np.zeros_like(at.s), np.zeros_like(at.s)
        for i in range(rows):
            y = at.t - first - 38 * i
            tape = ease(12.8, 12.0, np.abs(y)) * ease(half + 0.5, half - 0.5, np.abs(at.s))
            k = np.abs((at.s / 38 + 0.5) % 1 - 0.5) * 38
            h = h + tape * (1.5 + 0.5 * ease(1.0, 9.0, k) + 0.12 * np.sin(2 * np.pi * at.s / 1.5) + 0.05 * np.sin(2 * np.pi * at.t / 1.2)) - tape * 1.0 * groove(k, 1.4) - 0.7 * groove(np.abs(y) - 13.4, 0.9) * (np.abs(at.s) < half)
            on = np.maximum(on, tape)
        return h, on

    def height(self, at):
        if at.name not in self.parts:
            return combat.height(at)
        cloth = 0.10 * np.sin(2 * np.pi * at.s / 1.7) * np.sin(2 * np.pi * at.t / 1.7) + 0.08 * at.noise(9, 2)
        cloth = cloth + stitch(at.edge - 32, at.s + at.t) if at.name in ('plate', 'behind') else cloth
        rough = 0.84
        middle = (at.low[1] + at.high[1]) / 2
        if at.name == 'plate':
            tape, _ = self.webbing(at, at.low[1] + 60, 4, 112)
            soft, fuzz = loops(at, 0, at.high[1] - 98, 66, 32)
            return cloth + tape + soft + 0.8 * fuzz, rough + 0.1 * fuzz, 0.0
        if at.name == 'behind':
            tape, _ = self.webbing(at, at.low[1] + 60, 5, 112)
            soft, fuzz = loops(at, 0, at.high[1] - 92, 70, 24)
            handle = ease(0.6, -0.6, box(at.s, at.t - at.high[1] + 48, 46, 11, 5))
            return cloth + tape + soft + 0.8 * fuzz + 2.6 * handle, rough + 0.1 * fuzz, 0.0
        if at.name == 'belt':
            tape, _ = self.webbing(at, middle - 38, 3, 400)
            return cloth + tape, rough, 0.0
        if at.name == 'strap':
            quilt = np.abs((at.s / 26) % 1 - 0.5) * 26
            return cloth - 0.9 * groove(13 - quilt, 1.6) + stitch(at.edge - 20, at.s) + self.buckle(at) * 2.2, rough - 0.35 * self.buckle(at), 0.0
        magazine = self.magazine(at)
        band = within(at.t, at.low[1] + 92, at.low[1] + 104, 0.6)       # elastic
        ribs = 0.5 * np.abs(np.sin(np.pi * at.s / 14))
        return cloth * (1 - magazine) + magazine * ribs + band * (1.2 + 0.2 * np.sin(2 * np.pi * at.s / 2)) + (1 - magazine) * (stitch(np.abs(at.s) - 26, at.t) + stitch(at.t - at.low[1] - 40, at.s)), rough - 0.18 * magazine, 0.0

    def buckle(self, at):
        k = np.abs(at.s) - (at.high[0] - 62)
        return ease(0.6, -0.6, box(k, at.t - (at.low[1] + at.high[1]) / 2, 14, 20, 3)) if at.name == 'strap' else np.zeros_like(at.s)

    def magazine(self, at):
        return ease(-1, 1, at.t - at.high[1] + 58) if at.name == 'pouch' else np.zeros_like(at.s)


def with_copies(nets, cloth):
    """The first net and the others as add() takes them"""
    nets = [oriented(n, cloth) for n in nets]
    return nets[0], nets[1:]


# --- Cloth of suits
WHITE = (0.50, 0.50, 0.48)
MIDNIGHT, NAVY, GREEN, BLACK, IVORY = (0.012, 0.013, 0.017), (0.010, 0.014, 0.030), (0.022, 0.030, 0.016), (0.007, 0.007, 0.009), (0.46, 0.42, 0.33)


class Suited(Skin):
    """cloth(at) and tie(at) are colours, silk = of the lapels if they are not of the same cloth, brass = colour of the buttons, square = of the handkerchief"""
    def __init__(self, name, cut, cloth, tie, silk=None, buttons=(0.010, 0.010, 0.011), square=WHITE, shirt=WHITE, more=None):
        super().__init__(name, cut, self.colours, 0.03)
        self.of = cloth, tie, silk, buttons, square, shirt, more

    def colours(self, at, h):
        cloth, tie, silk, buttons, square, shirt, more = self.of
        cut = self.cut
        make = lambda c: c(at) if callable(c) else flat(at, c)
        if at.name == 'tie':
            return make(tie)
        if at.name in ('cuff', 'collar', 'points'):
            return make(shirt)
        if at.name == 'lapel' and silk:
            return flat(at, silk)
        paint = make(cloth)
        if more:
            paint = more(at, paint, cut)
        if at.name == 'sleeve':
            for i in range(4):
                paint = over(paint, buttons, button(at.s - 62, at.t - (at.high[1] - 22 - 15 * i), 6.2)[1])
        if at.name == 'front':
            y = at.neck - at.t
            for x, down in cut.buttons():
                paint = over(paint, buttons, button(at.s - x, y - down)[1])
            if square:
                paint = over(paint, square, cut.square(at))
            on = cut.shirt(at)[..., None]
            white = make(shirt)
            if not cut.bow:                  # the last bit over the button is behind the tie
                white = over(white, make(tie), ease(cut.DEEP - 62, cut.DEEP - 58, y))
            if cut.bow:
                for down in (70, 125, 180, 235, 290):
                    white = over(white, buttons, button(at.s, y - down, 5)[1])
            paint = paint * (1 - on) + white * on
        return paint


def pinstripe(at):
    """Chalk lines every 14 mm. On lapels they run along"""
    x = at.t if at.name == 'lapel' else at.s + 7
    return over(flat(at, NAVY), (0.10, 0.11, 0.13), ease(0.75, 0.35, np.abs((x + 7) % 14 - 7)) * (0.75 + 0.25 * at.noise(3, 2)))


def tweed(at):
    """Herringbone with a thin check in rust"""
    k = np.floor(at.s / 14)
    x = at.s - 14 * k
    line = np.sin(2 * np.pi * (at.t + np.where(k % 2 == 0, x, 14 - x)) / 4.6)
    paint = over(flat(at, (0.075, 0.048, 0.026)), (0.13, 0.092, 0.055), ease(-0.35, 0.35, line))
    check = np.maximum(ease(1.4, 0.8, np.abs((at.s + 28) % 56 - 28)), ease(1.4, 0.8, np.abs((at.t + 28) % 56 - 28)))
    paint = over(paint, (0.17, 0.055, 0.020), 0.55 * check)
    return paint * (1 + 0.16 * at.noise(3, 2, 4))[..., None]


def striped(ground, *lines):
    """A tie with diagonal stripes: (colour, from, to) in mm of a repeat of 34"""
    def paint(at):
        k = (at.s * 0.72 + at.t * 0.72) % 34
        out = flat(at, ground)
        for colour, a, b in lines:
            out = over(out, colour, within(k, a, b, 0.4))
        return out
    return paint


def medals(at, paint, cut):
    """Rows of ribbons on the breast, stripes on the cuffs, brass on the shoulders"""
    brass = (0.36, 0.215, 0.050)
    if at.name == 'sleeve':
        for d in (112, 126):
            paint = over(paint, brass, within(at.high[1] - at.t, d, d + 7, 0.5))
    if at.name == 'front':
        rows = (((0.16, 0.012, 0.014), WHITE), ((0.012, 0.030, 0.100), (0.36, 0.215, 0.05)), ((0.020, 0.075, 0.035), WHITE), ((0.25, 0.09, 0.012), (0.012, 0.012, 0.014)), ((0.012, 0.030, 0.100), (0.16, 0.012, 0.014)), ((0.05, 0.05, 0.055), (0.36, 0.215, 0.05)))
        for i in range(6):
            x, y = at.s - 118 - 34 * (i % 3 - 1), at.neck - at.t - 108 + 12 * (i // 3) + 0.12 * (at.s - 118)
            one, two = rows[i]
            on = (np.abs(x) < 16.4) & (np.abs(y) < 5.2)
            paint = over(paint, one, on)
            paint = over(paint, two, on & ((np.abs(x) < 2.5) | (np.abs(np.abs(x) - 11) < 2)))
    return paint


# --- Cloth of the army
FIELD = (0.26, 0.20, 0.115), (0.105, 0.105, 0.050), (0.075, 0.043, 0.022), (0.42, 0.34, 0.215)
COYOTE, COVERT, GEAR = (0.20, 0.135, 0.070), (0.016, 0.017, 0.019), (0.010, 0.010, 0.011)
FIELD = tuple(tuple(x * 0.8 for x in c) for c in FIELD)      # the lamp of first person is right over the sleeves


def camouflage(at, cut):
    """Our own: soft patches of olive over sand, narrow brown ones and pale crumbs, all lying"""
    shift = {'front': 0, 'back': 5, 'sleeve': 28}.get(at.name, 23 + len(at.name))
    a, b = at.s * 0.62 + 12 * at.noise(50, 2, shift), at.up * 1.35 + 12 * at.noise(50, 2, shift + 1)
    one = lambda size, more, seed, soft=0.10: ease(more, more + soft, noise(a, b, size, 3, seed + shift))
    paint = flat(at, FIELD[0])
    paint = over(paint, FIELD[1], one(92, -0.05, 20, 0.35))
    paint = over(paint, FIELD[2], one(58, 0.46, 31))
    return over(paint, FIELD[3], one(40, 0.66, 42))


def army(cloth, dark, soft):
    """cloth(at, cut) with webbing and pads of `dark`, soft fields of `soft`"""
    def paint(at, h):
        out = cloth(at, jacket)
        if at.name == 'sleeve':
            out = over(out, dark, ease(0.6, -0.6, box(at.s - jacket.PAD[0], at.t - jacket.PAD[1], *jacket.PAD[2:], 22)))
            x, y, w, l = jacket.FIELD
            out = over(out, soft, loops(at, x, y + 6, w - 8, l - 16)[1])
        if at.name == 'front':
            for x in (-100, 100):
                out = over(out, soft, loops(at, x, at.neck - 120, 60, 11)[1])
        return out
    return paint


def plates(shirt, gear, soft, metal):
    """shirt(at, h) under it, the vest of `gear`, magazines of `metal`"""
    def paint(at, h):
        if at.name not in carrier.parts:
            return shirt(at, h)
        out = flat(at, gear)
        if at.name == 'plate':
            out = over(out, soft, loops(at, 0, at.high[1] - 98, 66, 32)[1])
        if at.name == 'behind':
            out = over(out, soft, loops(at, 0, at.high[1] - 92, 70, 24)[1])
        if at.name in ('plate', 'behind', 'belt'):
            out = out * (1 + 0.16 * carrier.webbing(at, at.low[1] + 60 if at.name != 'belt' else (at.low[1] + at.high[1]) / 2 - 38, 5 if at.name == 'behind' else 3 if at.name == 'belt' else 4, 400 if at.name == 'belt' else 112)[1])[..., None]
        return over(over(out, metal, carrier.magazine(at)), metal, carrier.buckle(at))
    return paint


def field_shirt(at, h):
    """The combat shirt in the camouflage, its trunk plain"""
    plain = tuple(x * 0.75 for x in COYOTE)
    if at.band or at.trunk:
        return flat(at, plain)
    x, y, w, l = combat.FIELD
    return over(camouflage(at, combat), plain, ease(0.5, -0.5, box(at.s - x, at.t - y + 8, w - 9, l - 19, 3)))


suit, dinner = Suit('agent', 'suit'), Suit('gala', 'suit', notch=False, bow=True)
jacket, carrier = FieldJacket('jacket', 'field'), Carrier('carrier', 'slim')
CUTS.update({c.name: c for c in (suit, dinner, jacket, carrier)})
grey = lambda k: (GREY * k,) * 3
TAILORED = (
    Suited('agent', suit, MIDNIGHT, (0.008, 0.008, 0.010)),
    Suited('pinstripe', suit, pinstripe, striped((0.085, 0.008, 0.014), ((0.30, 0.26, 0.17), 0, 2.2)), square=(0.085, 0.008, 0.014)),
    Suited('tweed', suit, tweed, (0.028, 0.045, 0.022), buttons=(0.045, 0.022, 0.010), square=(0.17, 0.055, 0.020), shirt=(0.40, 0.42, 0.45)),
    Suited('parade', suit, GREEN, (0.010, 0.011, 0.010), buttons=(0.36, 0.215, 0.050), square=None, shirt=(0.36, 0.33, 0.23), more=medals),
    Suited('gala', dinner, BLACK, (0.007, 0.007, 0.008), silk=(0.010, 0.010, 0.012)),
    Suited('ivory', dinner, IVORY, (0.007, 0.007, 0.008), silk=(0.43, 0.39, 0.30), square=(0.13, 0.008, 0.012)),
    Skin('jacket', jacket, army(lambda at, cut: flat(at, grey(1)), grey(0.72), grey(0.6)), 0.05),
    Skin('field', jacket, army(camouflage, tuple(x * 0.7 for x in COYOTE), tuple(x * 0.6 for x in COYOTE)), 0.05),
    Skin('carrier', carrier, plates(combat_dyed, grey(0.5), grey(0.36), (0.035, 0.035, 0.037)), 0.05),
    Skin('covert', carrier, plates(lambda at, h: combat_dyed(at, h) * (np.array(COVERT) / GREY), GEAR, (0.018, 0.018, 0.019), (0.014, 0.014, 0.015)), 0.05),
    Skin('assault', carrier, plates(field_shirt, tuple(x * 0.8 for x in COYOTE), tuple(x * 0.55 for x in COYOTE), (0.016, 0.016, 0.016)), 0.05),
)
for skin in TAILORED:
    skin.quality = 70
    SKINS[skin.name] = skin
