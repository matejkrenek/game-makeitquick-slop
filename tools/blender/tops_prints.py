"""Cuts and skins of tops.py that came later: a sports jersey and a puffer jacket, and skins printed with pictures. All drawings and names on them are our own.
Sheet = a piece of cloth to draw on in mm, see there. The rest works as in tops_skins.py, whose CUTS and SKINS these are added to.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
from scipy.spatial import cKDTree

from tops_body import unit
from tops_cloth import normals_of, smoothed
from tops_skins import CUTS, GREY, SKINS, Cut, Skin, box, combat, ease, ends, fibres, flat, fleece, groove, knit, level, noise, over, put, ribbed, seamed, stitch, with_laces, within, yarn

BRIGHT = 0.66                                # the lamp of first person is right over the sleeves, white would glow


def ink(colour):
    """'#rrggbb' as it is worn: linear and a little darker"""
    c = np.array([int(colour[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return tuple(np.where(c < 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4) * BRIGHT)


class Sheet:
    """A piece laid flat as a picture. Shapes are in mm around a place `at` of the piece, y up as it is worn, turned by `turn` radians and `size` times larger. Sleeves are mirrored for the other arm, so no letters there"""
    K = 3                                    # points for a mm

    def __init__(self, at, ground):
        self.piece, self.down = at, at.name == 'sleeve'
        w, h = np.ceil((at.high - at.low) * self.K).astype(int) + 1
        self.picture = Image.new('RGB', (int(w), int(h)), ground)
        self.pen = ImageDraw.Draw(self.picture)

    def places(self, points, at=(0, 0), turn=0.0, size=1.0):
        p = np.asarray(points, float) * size
        c, s = np.cos(turn), np.sin(turn)
        x, y = p[:, 0] * c - p[:, 1] * s + at[0], p[:, 0] * s + p[:, 1] * c
        y = at[1] - y - self.piece.low[1] if self.down else self.piece.high[1] - at[1] - y
        return [(float(a), float(b)) for a, b in zip((x - self.piece.low[0]) * self.K, y * self.K)]

    def poly(self, points, colour, **where):
        self.pen.polygon(self.places(points, **where), fill=colour)

    def round(self, w, h, colour, middle=(0, 0), **where):
        a = np.linspace(0, 2 * np.pi, 40, endpoint=False)
        self.poly(np.c_[np.cos(a) * w + middle[0], np.sin(a) * h + middle[1]], colour, **where)

    def line(self, points, wide, colour, **where):
        q, w = self.places(points, **where), wide * self.K * where.get('size', 1)
        self.pen.line(q, fill=colour, width=max(1, round(w)), joint='curve')
        for x, y in (q[0], q[-1]):
            self.pen.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=colour)

    def text(self, words, high, colour, at=(0, 0), turn=0.0, bold=0.1, outline=None):
        """Letters `high` mm high around a place"""
        font = ImageFont.load_default(size=high * self.K * 1.38)
        thick = round(high * self.K * bold)
        edge = thick + round(self.K * (2 + high * 0.035))
        l, t, r, b = font.getbbox(words, stroke_width=edge)
        for more, c in ((edge, outline), (thick, colour)):
            if c:
                mask = Image.new('L', (int(r - l), int(b - t)))
                ImageDraw.Draw(mask).text((-l, -t), words, font=font, fill=255, stroke_width=more)
                mask = mask.rotate(np.degrees(turn), expand=True, resample=Image.BICUBIC)
                x, y = self.places([(0, 0)], at=at)[0]
                self.picture.paste(c, (int(x - mask.width / 2), int(y - mask.height / 2)), mask)

    def scatter(self, apart, seed):
        """Places all over the piece, none nearer to another than `apart`, each with a turn"""
        rnd, out = np.random.default_rng(seed + sum(map(ord, self.piece.name))), []
        low, high = self.piece.low - 20, self.piece.high + 20
        for _ in range(4000):
            p = rnd.uniform(low, high)
            if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > apart ** 2 for q, _ in out):
                out.append((tuple(p), rnd.uniform(0, 2 * np.pi)))
        return out

    def paint(self):
        a = np.asarray(self.picture, np.float32) / 255
        a = np.where(a < 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4) * BRIGHT
        at = self.piece
        y = (at.t - at.low[1] if self.down else at.high[1] - at.t) * self.K
        where = [y, (at.s - at.low[0]) * self.K]
        return np.stack([ndimage.map_coordinates(a[..., i], where, order=1, mode='nearest') for i in range(3)], -1)


# --- Cuts
class Jersey(Cut):
    """Smooth sports cloth with little holes, sewn flat"""
    def height(self, at):
        if at.band:
            h, _ = ribbed(at, 1.7, 1.7, 0.6, 1)
            return seamed(at, h, 1.6, 1.1), 0.80, 0.0
        row = np.floor(at.t / 2.6)
        x, y = (at.s / 3.0 + 0.5 * (row % 2)) % 1 - 0.5, at.t / 2.6 - row - 0.5
        h = 0.14 - 0.34 * np.exp(-((x * 3.0) ** 2 + (y * 2.6) ** 2) / 0.45) + 0.05 * at.noise(3.0)
        h = h + sum(stitch(at.edge - k, at.s + at.t, 2.8, 0.45, 0.3) for k in (4.0, 8.0))
        return seamed(at, h, 1.6, 1.0), 0.74, 0.0


class Puffer(Cut):
    """A quilted jacket full of down: pillows one over another, a zip in front"""
    HIGH, FULL = 64.0, 17.0

    def swell(self, g):
        man, arm = g.man, np.zeros(len(g.home), bool)
        arm[np.unique(g.faces[np.isin(g.sheet, (2, 4))])] = True
        down = man.down(g.home)
        g.phase = {'trunk': (g.home[:, 1] - g.fit['hem'] - g.fit['ribs'][0]) / self.HIGH, 'sleeve': (man.cuff - g.fit['ribs'][1] - down) / self.HIGH}
        phase = np.where(arm, g.phase['sleeve'], g.phase['trunk'])
        full = self.FULL * np.abs(np.sin(np.pi * phase)) ** 0.62
        # It is flat where pieces meet, at the zip and under the arm
        on = np.zeros((len(g.home), 6), bool)
        for k in range(3):
            on[g.faces[:, k], g.sheet] = True
        trunk = on[:, :2].any(1)
        seams = trunk & on[:, 2:].any(1) | on[:, 2] & on[:, 4] | on[:, 3:].any(1)
        full *= ease(0, 20, cKDTree(g.home[seams]).query(g.home)[0])
        full *= np.where(on[:, 0], ease(7, 24, np.abs(g.home[:, 0])), 1)
        side = np.abs(g.home) * [1, 1, 0] + g.home * [0, 0, 1]
        full *= 0.25 + 0.75 * ease(30, 130, np.linalg.norm(side - np.abs(man.pit) * [1, 1, 0] - man.pit * [0, 0, 1], axis=1))
        g.points = g.points + unit(normals_of(smoothed(g.points, g.faces, 4), g.faces)) * full[:, None]

    def zip(self, at):
        """Where the band of the zip is, and its teeth"""
        if at.name != 'front':
            return np.zeros_like(at.s), np.zeros_like(at.s)
        x = np.abs(at.s)
        return within(x, -1, 9, 0.7), within(x, -1, 2.8, 0.5) * (0.35 + 0.65 * (np.sin(2 * np.pi * (at.t / 3.0 + (at.s > 0) * 0.5)) > 0))

    def height(self, at):
        if at.band:
            h, _ = ribbed(at, 2.8, 2.6, 1.4)
            return seamed(at, h + fibres(at, 0.5)), 0.90, 0.0
        d = np.abs(at.phase - np.round(at.phase)) * self.HIGH
        near = np.exp(-d / 13)
        pleats = noise(at.s, at.t * 0.22, 11, 2, 4) * near * 1.5 + noise(at.s + at.t * 0.4, at.t * 0.3, 26, 2, 6) * 0.7
        h = pleats + 0.35 * at.noise(24, 3) - 1.5 * groove(d, 2.2) + stitch(d, at.s, 3.4, 0.5, 0.5)
        band, teeth = self.zip(at)
        h = h * (1 - band) + band * (0.6 + 0.10 * np.sin(2 * np.pi * at.t / 1.4)) + 1.1 * teeth - 1.2 * groove(np.abs(at.s) - 10, 1.2) * (at.name == 'front')
        return seamed(at, h), 0.47 + 0.35 * band - 0.35 * teeth, 0.85 * teeth


jersey, puffer = Jersey('jersey', 'jersey', False), Puffer('puffer', 'puffer')


# --- The jersey
def contestant(at, h):
    """The shirt of a game show: loud blocks, a number and the name of the one who pays"""
    pink, yellow, black, cyan, white = '#ff2a7d', '#ffd21c', '#17151c', '#18c8e6', '#fff8ee'
    if at.band:
        return flat(at, ink({'hem': black, 'cuff': black, 'collar': yellow}[at.name]))
    p = Sheet(at, pink)
    checks = lambda x, y, n, rows, q, **on: [p.poly([(x + i * q, y + j * q), (x + i * q + q, y + j * q), (x + i * q + q, y + j * q + q), (x + i * q, y + j * q + q)], yellow if (i + j) % 2 else black, **on) for i in range(n) for j in range(rows)]
    if at.name == 'sleeve':
        p.poly([(-400, -40), (400, 60), (400, -60), (-400, -160)], cyan, at=(0, 150))
        p.poly([(-400, -160), (400, -60), (400, -900), (-400, -900)], black, at=(0, 150))
        checks(-330, -22, 30, 2, 22, at=(0, 330), turn=0.124)
        p.poly([(-400, 0), (400, 100), (400, 86), (-400, -14)], white, at=(0, 118))
        return p.paint()
    high = at.neck
    p.poly([(-400, -250), (400, -90), (400, -900), (-400, -900)], black, at=(0, high))
    p.poly([(-400, -205), (400, -45), (400, -90), (-400, -250)], cyan, at=(0, high))
    p.poly([(-400, -192), (400, -32), (400, -45), (-400, -205)], white, at=(0, high))
    checks(-396, -22, 36, 2, 22, at=(0, 88), turn=0.197)
    for side in (-1, 1):
        p.poly([(side * 206, 300), (side * 330, 300), (side * 330, -900), (side * 176, -900)], yellow, at=(0, high))
    if at.name == 'front':
        p.text('RATOS', 42, white, at=(0, high - 92), turn=0.197, bold=0.09, outline=black)
        p.text('07', 74, yellow, at=(78, high - 268), turn=0.197, bold=0.10)
    else:
        p.text('MAKE IT QUICK', 25, white, at=(0, high - 76), turn=0.197, bold=0.08, outline=black)
        p.text('07', 165, yellow, at=(0, high - 262), turn=0.10, bold=0.09, outline=pink)
    return p.paint()


def heart(p, colour, at, size=1.0, turn=0.0):
    a = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    p.poly(np.c_[16 * np.sin(a) ** 3, 13 * np.cos(a) - 5 * np.cos(2 * a) - 2 * np.cos(3 * a) - np.cos(4 * a)], colour, at=at, size=size, turn=turn)


def tuxedo(at, h):
    """A dinner jacket that is only printed"""
    black, silk, white, grey, red = '#1d1c22', '#3a3944', '#f3efe6', '#b9b4aa', '#c3122b'
    if at.band:
        paint = flat(at, ink({'hem': black, 'cuff': white, 'collar': white}[at.name]))
        return over(paint, ink('#d9a520'), np.hypot(np.abs(at.s) - 40, at.t - 24) < 7) if at.name == 'cuff' else paint
    p = Sheet(at, black)
    if at.name == 'sleeve':
        for y in (500, 482, 464):
            p.round(6.5, 6.5, silk, at=(62, y)); p.round(3.5, 3.5, '#07070a', at=(62, y))
        return p.paint()
    top = (0, at.neck)
    if at.name == 'back':
        p.line([(0, 60), (0, -230)], 1.6, silk, at=top)
        p.poly([(-9, -330), (9, -330), (5, -700), (-5, -700)], '#08080b', at=top)
        p.text('JUST', 50, white, at=(-14, at.neck - 100), turn=0.10, bold=0.07)
        p.text('MARRIED', 50, white, at=(0, at.neck - 176), turn=0.06, bold=0.07)
        for x, y, size, turn in ((104, -84, 1.7, -0.3), (-128, -112, 1.2, 0.3), (-34, -246, 1.3, 0.2), (12, -262, 1.9, -0.15)):
            heart(p, red, (x, at.neck + y), size, turn)
        for i, x in enumerate((-92, -30, 36, 98)):                       # cans on strings
            y = -372 - 26 * (i % 2)
            p.line([(x * 0.5, -300), (x * 0.8, (y - 300) / 2), (x, y)], 1.8, grey, at=top)
            p.poly([(-15, 0), (15, 0), (15, -42), (-15, -42)], grey, at=(x, at.neck + y), turn=0.25 * (-1) ** i)
            p.poly([(-15, -9), (15, -9), (15, -31), (-15, -31)], red, at=(x, at.neck + y), turn=0.25 * (-1) ** i)
        return p.paint()
    p.poly([(-96, 90), (96, 90), (74, -60), (0, -300), (-74, -60)], white, at=top)
    for side in (-1, 1):
        for i, x in enumerate((14, 25, 36, 47, 58)):                     # pleats
            p.line([(side * x, 60), (side * x, -278 + x * 3.7)], 1.5, grey, at=top)
        p.poly([(side * 84, 90), (side * 150, 60), (side * 112, -66), (side * 132, -74), (side * 4, -322), (side * 0, -296), (side * 66, -60)], silk, at=top)
        p.line([(side * 112, -66), (side * 74, -52)], 1.6, '#08080b', at=top)
        p.poly([(side * 78, -424), (side * 168, -414), (side * 168, -440), (side * 78, -450)], silk, at=top)
    for y in (-86, -134, -182, -230):
        p.round(5, 5, black, at=(0, at.neck + y))
    p.line([(0, -300), (3, -700)], 1.8, '#07070a', at=top)
    p.round(9, 9, silk, at=(4, at.neck - 338)); p.round(5.5, 5.5, '#07070a', at=(4, at.neck - 338))
    p.poly([(0, 7), (-46, 24), (-46, -24), (0, -7), (46, -24), (46, 24)], red, at=(0, at.neck - 34)); p.round(10, 12, '#8d0b1d', at=(0, at.neck - 34))
    p.poly([(88, -148), (100, -112), (112, -140), (124, -108), (136, -148)], white, at=top)
    p.line([(84, -150), (142, -146)], 4.5, silk, at=top)
    p.line([(-96, -108), (-88, -150)], 3, '#2c7a35', at=top)
    for r, c in ((19, red), (13, '#e2344c'), (8, red), (4, '#7d0918')):
        p.round(r, r * 0.92, c, at=(-98, at.neck - 100))
    return p.paint()


def bulges(x, y, list_):
    """Round muscles: how high the nearest one is from 0 to 1, for (x, y, half width, half height, turn)"""
    out = np.zeros_like(x)
    for a, b, w, l, turn in list_:
        u, v = (x - a) * np.cos(turn) + (y - b) * np.sin(turn), (y - b) * np.cos(turn) - (x - a) * np.sin(turn)
        out = np.maximum(out, np.sqrt(np.clip(1 - np.abs(u / w) ** 2.4 - np.abs(v / l) ** 2.4, 0, 1)))
    return out


def muscles(at, h):
    """Years of training, printed"""
    skin = np.asarray(ink('#d98f63'), np.float32)
    if at.name == 'collar':                                              # a golden chain
        return over(flat(at, skin * 0.8), ink('#f0b428'), np.abs(np.hypot((at.s % 13 - 6.5) / 1.5, at.t - 11) - 4) < 1.7)
    if at.name == 'cuff':
        return over(flat(at, ink('#d3202c')), ink('#f5f0e6'), within(at.t, 22, 36, 0.6))
    if at.name == 'hem':                                                 # leopard underwear
        n = at.noise(15, 2, 3)
        return over(over(flat(at, ink('#d9a04a')), ink('#8a4f1c'), n > 0.30), ink('#22150d'), np.abs(n - 0.30) < 0.13)
    x, a = at.s, np.abs(at.s)
    tattoo = None
    if at.name == 'front':
        y = at.neck - at.t
        v = bulges(a, y, [(70, 92, 76, 62, 0.10), (29, 186, 27, 25, 0), (29, 240, 27, 26, 0), (29, 296, 26, 27, 0), (26, 366, 25, 40, 0.1), *((92 + 8 * i, 186 + 40 * i, 34, 15, 0.55) for i in range(5)), (130, 10, 80, 30, 0.3), (175, 180, 34, 110, 0)])
    elif at.name == 'back':
        y = at.neck - 56 - at.t
        v = bulges(a, y, [(52, 20, 60, 70, 0.35), (108, 96, 52, 40, -0.3), (44, 126, 42, 46, 0.4), (100, 210, 74, 96, 0.25), (24, 260, 21, 130, 0), (80, 366, 50, 46, 0.3)])
    else:
        y = at.t
        v = bulges(x, y, [(0, 56, 92, 88, 0), (74, 196, 56, 88, 0), (-66, 206, 58, 104, 0.05), (-140, 170, 40, 100, 0), (150, 190, 40, 90, 0), (44, 370, 44, 92, 0.12), (-36, 376, 42, 100, -0.10), (110, 370, 34, 90, 0), (-110, 380, 36, 90, 0)])
        tattoo = Sheet(at, '#ffffff')
        heart(tattoo, '#c81f38', (0, 128), 2.3)
        tattoo.line([(-52, -30), (54, 34)], 4.5, '#2b3a63', at=(0, 128))
        tattoo.poly([(54, 34), (34, 36), (46, 16)], '#2b3a63', at=(0, 128), size=1.25)
        for k in (0, 1, 2):
            tattoo.line([(-52 + 8 * k, -30 + 5 * k), (-62 + 8 * k, -22 + 5 * k)], 3.5, '#2b3a63', at=(0, 128))
        tattoo = tattoo.paint() / BRIGHT
    light = 0.42 + 0.66 * ndimage.gaussian_filter(v, 4) + 0.05 * at.noise(30, 2)
    paint = skin * light[..., None]
    paint = paint * (1 - 0.25 * (1 - light[..., None]) * np.array([0, 0.6, 0.9], np.float32))
    if tattoo is not None:
        paint = paint * (0.15 + 0.85 * tattoo)
    if at.name == 'front':
        r = np.hypot(a - 84, y - 118)
        paint = over(paint, skin * [0.55, 0.36, 0.34], ease(11, 9.5, r)); paint = over(paint, skin * [0.42, 0.24, 0.24], ease(4.5, 3.5, r))
        paint = over(paint, skin * 0.22, ease(1.1, 0.8, np.hypot(x / 6, (y - 334) / 9)))
        curls = np.abs(at.noise(9, 2, 5)) < 0.10                          # hair on the chest, and a trail down
        hairy = np.maximum(ease(1.1, 0.5, np.hypot(x / 62, (y - 84) / 50)), ease(9, 4, a) * ease(120, 160, y)) * (1 + 0.5 * at.noise(14, 2, 8))
        paint = over(paint, (0.022, 0.012, 0.008), curls * ease(0.35, 0.6, hairy))
    return paint


def aloha(at, h):
    """Holiday: palm leaves, flowers and flamingos"""
    if at.band:
        return flat(at, ink('#0a6d7c'))
    p = Sheet(at, '#0c8c9b')
    for (x, y), turn in p.scatter(84, 1):                                # leaves
        for k in range(11):
            for side in (-1, 1):
                foot, long = -62 + 11 * k, 44 - 0.9 * abs(k - 4) ** 1.7
                p.poly([(foot, 0), (foot + 0.55 * long, side * 0.52 * long), (foot + long, side * 0.74 * long), (foot + 0.62 * long, side * 0.36 * long), (foot + 7, 0)], ('#0b5a4a', '#13805a')[k % 2], at=(x, y), turn=turn)
        p.line([(-74, 0), (62, 0)], 2.2, '#4fae6a', at=(x, y), turn=turn)
    spots = p.scatter(86, 5)
    for i, (where, turn) in enumerate(spots):
        if i % 3 == 0:
            lean, side = 0.25 * np.sin(turn), 1 if turn > 3 else -1
            q = lambda list_: [(side * a, b) for a, b in list_]
            for list_ in ([(2, -14), (4, -58)], [(8, -14), (20, -32), (6, -40)]):
                p.line(q(list_), 3, '#e0608a', at=where, turn=lean)
            p.line(q([(-20, 2), (-30, 18), (-20, 32), (-26, 48)]), 8, '#ff7fa8', at=where, turn=lean)
            p.round(27, 18, '#ff7fa8', at=where, turn=lean)
            p.poly(q([(4, 8), (42, 10), (30, -10), (0, -10)]), '#ff4f88', at=where, turn=lean)
            p.round(9, 8, '#ff7fa8', middle=(-27 * side, 50), at=where, turn=lean)
            p.poly(q([(-33, 54), (-48, 44), (-46, 36), (-31, 46)]), '#231a20', at=where, turn=lean)
            p.round(1.8, 1.8, '#231a20', middle=(-28 * side, 52), at=where, turn=lean)
        else:
            petal, inner = (('#ffd23f', '#ff8a1f'), ('#ff4d5e', '#a80f3a'), ('#fff3e0', '#ff6f91'))[i % 3 if i % 2 else 0]
            for k in range(5):
                a = turn + k * 2 * np.pi / 5
                p.round(20, 15, petal, middle=(20, 0), at=where, turn=a); p.line([(5, 0), (26, 0)], 3, inner, at=where, turn=a)
            p.round(8, 8, inner, at=where); p.line([(0, 0), (24, 8)], 3, '#ffe98a', at=where, turn=turn + 0.6)
    return p.paint()


# --- The puffer
def with_zip(at, paint, band, teeth):
    a, b = puffer.zip(at)
    return over(over(paint, band, a), teeth, b)


pillow = lambda at: np.floor(at.phase).astype(int)


def dyed_puffer(at, h):
    return with_zip(at, flat(at, (GREY * (0.7 if at.band else 1),) * 3), (GREY * 0.35,) * 3, (0.80,) * 3)


def bee(at, h):
    """Bzz"""
    black, yellow = ink('#1b1713'), ink('#ffc414')
    if at.band:
        return flat(at, black)
    return with_zip(at, over(flat(at, yellow), black, pillow(at) % 2 == 0), black, (0.6,) * 3)


def retro(at, h):
    """A ski slope long ago"""
    colours = np.array([ink(c) for c in ('#5a2fb0', '#ff3f8e', '#ffd02e', '#14b8a6')], np.float32)
    if at.band:
        return flat(at, colours[0] * 0.8)
    n = pillow(at)
    which = np.select([n <= 1, n == 2, n == 3], [0, 1, 2], 3)
    return with_zip(at, colours[which], ink('#ffd02e'), (0.7,) * 3)


def golden(at, h):
    """For the one who won it all"""
    if at.band:
        return flat(at, ink('#1a1714'))
    f = at.phase - np.floor(at.phase)                                    # light on the upper half of every pillow, deeper under it
    gold = over(flat(at, ink('#c98208')), ink('#ffc42e'), 0.5 + 0.5 * np.sin(2 * np.pi * (f - 0.32)))
    if at.name == 'back':
        p = Sheet(at, '#ffffff')
        y = at.neck - 250
        p.poly([(-92, -46), (92, -46), (112, 62), (54, 14), (0, 88), (-54, 14), (-112, 62)], '#1a1714', at=(0, y))
        p.poly([(-92, -56), (92, -56), (90, -74), (-90, -74)], '#1a1714', at=(0, y))
        for x, top in ((-112, 70), (0, 98), (112, 70)):
            p.round(12, 12, '#1a1714', middle=(x, top), at=(0, y))
        for x in (-48, 0, 48):
            p.round(9, 12, '#ffffff', middle=(x, -18), at=(0, y))
        gold = gold * np.clip(p.paint() / BRIGHT, 0.03, 1)
    return with_zip(at, gold, ink('#1a1714'), (0.55, 0.36, 0.08))


# --- Hoodies
def shark(at, h):
    """The hood has eyes, and teeth around its edge"""
    grey, white, dark = '#4d7186', '#e9ebe4', '#1d2c37'
    if at.band:
        return flat(at, ink(grey))
    p = Sheet(at, grey)
    wave = np.linspace(-330, 330, 60)
    if at.name == 'front':
        p.poly([(-118, -20), *((x, 330 - 0.006 * x * x + 3 * np.sin(x / 9)) for x in np.linspace(-118, 118, 40)), (118, -20)], white)
        for side in (-1, 1):
            for i in range(4):                                           # gills
                p.line([(side * (142 + 3 * i), 372 - 24 * i), (side * 172, 362 - 24 * i), (side * 200, 368 - 24 * i)], 5, dark)
    elif at.name == 'sleeve':                                            # fins get darker to their ends
        p.poly([(x, -380 + 10 * np.sin(x / 21)) for x in wave] + [(330, -900), (-330, -900)], dark)
    elif at.name == 'hood':
        edge = at.turn
        p.poly([(-900, 300), (900, 300), (900, -9), (-900, -9)], '#8e1626', at=(0, edge))
        for x in np.arange(-608, 609, 32):
            p.poly([(-16, 12), (16, 12), (0, -44)], white, at=(x, edge))
        for side in (-1, 1):
            where = (side * 92, edge - 88)
            p.round(24, 24, white, at=where); p.round(15, 15, '#0b0e12', at=where, turn=0); p.round(5, 5, white, middle=(5, 6), at=where)
            p.line([(-28, 22 + side * 9), (28, 22 - side * 9)], 8, dark, at=where)
    return with_laces(at, p.paint(), ink(white))


def pizza(at, h):
    """With everything"""
    if at.band:
        paint = flat(at, ink('#d99a4e'))
        return over(paint, ink('#8f5320'), ease(0.1, 0.9, at.noise(26, 3, 4)) * 0.8)
    p = Sheet(at, '#f2b53c')
    for (x, y), turn in p.scatter(40, 2):                                # where cheese is brown or sauce is seen
        a = np.linspace(0, 2 * np.pi, 14, endpoint=False)
        r = 1 + 0.35 * np.sin(3 * a + turn) + 0.2 * np.sin(5 * a)
        p.poly(np.c_[np.cos(a) * r, np.sin(a) * r], ('#ffd87a', '#e58a26', '#c9401c')[int(turn * 9) % 3], at=(x, y), size=11 + 4 * np.sin(turn * 7))
    for i, (where, turn) in enumerate(p.scatter(66, 6)):
        kind = i % 5
        if kind in (0, 1, 2):
            p.round(30, 29, '#8c1a12', at=where); p.round(26, 25, '#c22f1f', at=where)
            for k in range(6):
                p.round(3.6, 2.6, ('#e8705a', '#8c1a12')[k % 2], middle=(10 + 7 * (k % 3), 0), at=where, turn=turn + k * 1.1)
        elif kind == 3:
            p.round(13, 13, '#2a2422', at=where); p.round(5.5, 5.5, '#e9a63a', at=where)
            a = where[0] + 27 * np.cos(turn), where[1] + 27 * np.sin(turn)
            p.round(12, 12, '#2a2422', at=a); p.round(5, 5, '#e9a63a', at=a)
        else:
            for k in (-0.5, 0.6):
                p.poly([(0, 0), (12, 12), (32, 10), (46, 0), (32, -10), (12, -12)], '#2f7d32', at=where, turn=turn + k); p.line([(4, 0), (40, 0)], 1.6, '#7cc06a', at=where, turn=turn + k)
    paint = p.paint()
    return with_laces(at, paint, ink('#fff0c4'))                         # strings of cheese


def cash(at, h):
    """Nobody counted them"""
    if at.band:
        return flat(at, ink('#14301f'))
    p = Sheet(at, '#14301f')
    for i, (where, turn) in enumerate(p.scatter(39, 3)):
        paper, dark = (('#a9c9a0', '#2c5a3c'), ('#93ba91', '#24503a'), ('#bfd4ac', '#38664a'))[i % 3]
        rect = lambda w, l: [(-w, -l), (w, -l), (w, l), (-w, l)]
        on = dict(at=where, turn=turn)
        p.poly(rect(65, 29.5), '#0d2015', **on); p.poly(rect(63, 27.5), paper, **on); p.poly(rect(58, 23), dark, **on); p.poly(rect(56, 21), paper, **on)
        p.round(17, 19, dark, **on); p.round(15, 17, paper, **on)
        p.round(8.5, 9, dark, middle=(0, -2), **on)                      # the president is a cat
        for side in (-1, 1):
            p.poly([(side * 1.5, 5), (side * 8.6, 0), (side * 8.6, 13)], dark, **on); p.round(1.6, 1.6, paper, middle=(side * 3.4, 0), **on)
            p.line([(side * 26, 9), (side * 34, 9)], 1.6, dark, **on); p.line([(side * 26, 3), (side * 36, 3)], 1.6, dark, **on)
            for y in (-14, 13):
                for r, c in ((5.6, dark), (3.0, paper)):
                    p.round(r * 0.8, r * 0.62, c, middle=(side * 48, y + 3.2), **on); p.round(r * 0.8, r * 0.62, c, middle=(side * 48, y - 3.2), **on)
    return with_laces(at, p.paint(), ink('#f0c53a'))


# --- Knitted
def laser_cat(at, h):
    """A cat in space that shoots from its eyes"""
    space, stars = ink('#1b1440'), ink('#fff3d6')
    if at.band:
        return ends(at, space, ink('#ff2f6e'))
    c, r = yarn(at)
    x, y = (c + 0.5) * knit.WIDE, (r + 0.5) * knit.TALL
    cloud = noise(x, y, 130, 3, 6)
    paint = over(over(flat(at, space), ink('#46238c'), cloud > 0.15), ink('#8a2f9e'), cloud > 0.62)
    chance = np.random.default_rng(8).random((400, 400))[r % 400, c % 400]
    paint = over(paint, stars, chance > 0.985)
    red, hot = ink('#ff1f3d'), ink('#ffe9c0')
    def beam(x0, y0, x1, y1, wide):
        nonlocal paint
        way = np.array([x1 - x0, y1 - y0]); long = np.hypot(*way); way = way / long
        a, b = (x - x0) * way[0] + (y - y0) * way[1], np.abs((y - y0) * way[0] - (x - x0) * way[1])
        on = (a > 0) & (a < long)
        paint = over(paint, red, on & (b < wide)); paint = over(paint, hot, on & (b < wide * 0.42))
    if at.name == 'sleeve':
        for i in range(5):
            beam(-260, 60 + 118 * i, 260, 150 + 118 * i, 11)
        return paint
    y = y - 165
    a = np.abs(x)
    fur, stripe, pale, pink, black = ink('#ff9d2e'), ink('#b8560f'), ink('#fff1dc'), ink('#ff8fa3'), ink('#120d1c')
    head = (a / 104) ** 2.3 + (np.abs(y) / 82) ** 2.3 < 1
    ear = (y < -20) & (y > -132) & (np.abs(a - 72 - (y + 60) * -0.10) < (y + 132) * 0.42)
    paint = over(paint, fur, head | ear)
    paint = over(paint, pink, (y > -112) & (y < -62) & (np.abs(a - 75) < (y + 112) * 0.30))
    paint = over(paint, stripe, head & ((y < -38) & (a < 34) & ((a < 5) | (np.abs(a - 22) < 5)) | (a > 74) & (np.abs((y + 4) % 26 - 13) < 5) & (y > -20)))
    muzzle = (a - 19) ** 2 / 27 ** 2 + (y - 37) ** 2 / 22 ** 2 < 1
    paint = over(paint, pale, muzzle | (a ** 2 / 26 ** 2 + (y - 58) ** 2 / 16 ** 2 < 1) & head)
    paint = over(paint, pink, (np.abs(y - 21) < 8) & (a < 13 - (y - 13) * 0.6))
    paint = over(paint, black, (a < 3) & (y > 28) & (y < 42) | (np.abs(np.hypot(a - 15, y - 38) - 14) < 3) & (y > 40))
    paint = over(paint, pale, ((np.abs(y - 34 - (a - 60) * 0.12) < 2.6) | (np.abs(y - 48 - (a - 60) * 0.30) < 2.6)) & (a > 52) & (a < 138))
    paint = over(paint, black, np.hypot(a - 42, (y + 12) * 1.1) < 25)
    for side in (-1, 1):
        beam(side * 42, -12, side * 42 + 250, 235, 13)
    for wide, colour in ((19, red), (11, hot)):
        paint = over(paint, colour, np.hypot(a - 42, y + 12) < wide)
    return paint


DUCK = ('    ####        ', '   ######       ', '   ##o###       ', ' xx######       ', 'xxx######      #', ' xx#####      ##', '    ####     ###', '   ############ ', '  ############# ', ' ###...######## ', ' ###....####### ', ' ####...######  ', '  ############  ', '    ########    ')
duck = lambda letters: np.array([[q in letters for q in row] for row in DUCK])


def ducks(at, h):
    """Rubber ducks in a bath, some of them are cooler"""
    water, foam, yellow, orange, black = ink('#2f8fd0'), ink('#eef6f5'), ink('#ffd21f'), ink('#ff7a1a'), ink('#14141a')
    if at.band:
        return ends(at, water, yellow)
    c, r = yarn(at)
    paint = flat(at, water)
    for top in range(-26, 150, 28):
        shift = 11 * (top // 28 % 2)
        wave = top + 17 + np.round(1.6 * np.sin((c + shift) * 2 * np.pi / 11)).astype(int)
        for letters, colour in (('#.', yellow), ('.', ink('#e0a312')), ('x', orange), ('o', black)):
            paint = over(paint, colour, put(c, r, duck(letters), top, 22, shift, True))
        cool = (c + shift + 11) // 22 % 3 == 0                              # every third one has sunglasses
        glasses = np.zeros((14, 16), bool); glasses[2, 2:9] = True; glasses[3, 3:6] = True
        paint = over(paint, black, put(c, r, glasses, top, 22, shift, True) & cool)
        paint = over(paint, foam, (r == wave) | (r == wave + 1) & (c % 3 == 0))
    paint = over(paint, foam, (np.random.default_rng(2).random((400, 400))[r % 400, c % 400] > 0.985) & (paint == np.asarray(water, np.float32)).all(-1))
    return paint


# --- The combat shirt
def crew(at, h):
    """The one who puts everything back after the show"""
    loud, orange, dark, silver = '#d8f21c', '#ff6a13', '#20262c', '#c6ccd0'
    if at.band:
        return flat(at, ink(dark))
    p = Sheet(at, loud if at.trunk else dark)
    def strip(points):
        p.line(points, 58, orange); p.line(points, 40, silver)
    if at.trunk:
        for side in (-1, 1):
            strip([(side * 104, 700), (side * 104, 236)])
        strip([(-400, 236), (400, 236)]); strip([(-400, 132), (400, 132)])
        p.poly([(-400, 60), (400, 60), (400, -60), (-400, -60)], dark)
        if at.name == 'back':
            p.poly([(-158, -30), (158, -30), (158, 30), (-158, 30)], dark, at=(0, at.neck - 128)); p.text('SHOW CREW', 32, loud, at=(0, at.neck - 128), bold=0.08)
    else:
        p.poly([(-400, 100), (400, 100), (400, -226), (-400, -226)], loud)
        for y in (232, 452):
            for wide, colour in ((58, orange), (40, silver)):
                p.poly([(-400, -wide / 2), (400, -wide / 2), (400, wide / 2), (-400, wide / 2)], colour, at=(0, y))
    paint = p.paint()
    shine = 0.86 + 0.14 * (np.abs((at.s + at.t) / 5 % 1 - 0.5) < 0.36) * (np.abs((at.s - at.t) / 5 % 1 - 0.5) < 0.36)
    grey = np.abs(paint[..., 0] - paint[..., 2]) < 0.06
    paint = np.where((grey & (paint[..., 0] > 0.2))[..., None], paint * shine[..., None], paint)
    if at.name == 'front':
        x, y = at.s, at.neck - at.t
        paint = over(paint, ink(dark), within(np.abs(x), -1, 13, 0.7) * ease(158, 157, y))
        paint = over(paint, (0.5,) * 3, within(np.abs(x), -1, 2.6, 0.5) * (y < 146))
    if at.name == 'sleeve':
        x, y, w, l = combat.PAD
        paint = over(paint, ink('#0f1215'), ease(0.6, -0.6, box(at.s - x, at.t - y, w, l, 22)))
        x, y, w, l = combat.FIELD
        paint = over(paint, ink('#39424a'), ease(0.5, -0.5, box(at.s - x, at.t - y + 8, w - 9, l - 19, 3)))
    return paint


CUTS.update({c.name: c for c in (jersey, puffer)})
PRINTS = (
    Skin('contestant', jersey, contestant, 0.05), Skin('tuxedo', jersey, tuxedo, 0.05), Skin('muscles', jersey, muscles, 0.04), Skin('aloha', jersey, aloha, 0.05),
    Skin('puffer', puffer, dyed_puffer, 0.04), Skin('bee', puffer, bee, 0.04), Skin('retro', puffer, retro, 0.04), Skin('golden', puffer, golden, 0.04),
    Skin('shark', fleece, shark, 0.10), Skin('pizza', fleece, pizza, 0.08), Skin('cash', fleece, cash, 0.08),
    Skin('laser', knit, laser_cat), Skin('ducks', knit, ducks), Skin('crew', combat, crew, 0.05),
)
for skin in PRINTS:
    skin.quality = 70                        # many small shapes, and there is little room left in the page
    SKINS[skin.name] = skin
