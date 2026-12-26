"""Shoes and boots for a job that is not a joke, for boots.py: a low dress shoe for a suit, and paints of an agent and of an army for the cuts of boot_skins.py. Read that one first.
All of them were made with `1024`, that is enough for smooth leather. Agent, Field and Covert belong to the clothes of the same names.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree

from boot_goofy import SKINS as GOOFY, Low
from boot_skins import RUBBER, STEEL, Curve, Skin, both, braid, combat, dressed, ease, either, flat, grey, groove, light, panel, snowy, stitched, tactical, unit, winter, within, woven
from mask_skins import noise, over


class Oxford(Low):
    """A dress shoe with a cap on its toes and closed lacing: a thin leather sole with a welt, a heel under it, a fine sock above. The foot stands on the heel, so its front is lower than that of a boot"""
    TOE, FRONT, WELT, WIDER, LEG = -244, -268, 2.5, 4.0, None
    OUTER = (208, 224, 236, 248, 247, 238, 233, 230, 221)
    INNER = (196, 180, 169, 161, 167, 176, 176, 178, 189)
    TOPS = (24, 32, 38, 51, 82, 118, 128, 126, 112)
    DROP = 8.5

    def spring(self, z):
        return 8 * ease(self.TOE + 75, self.TOE - 25, z) - self.DROP * ease(-38, -112, z)

    def top(self, z):
        """Where the shoe ends: low under the ankle, higher behind it and at the laces"""
        return PchipInterpolator((-110, -78, -58, -30, 0, 28, 60), (124, 113, 98, 84, 80, 87, 97))(np.clip(z, -110, 60))

    def shape(self):
        q = self.box
        foot, self.y = self.foot()
        leg = both(self.shaft(rx=(34, 38.5, 40, 41, 42, 42), front=(-60, -71, -67, -63, -60, -60), back=(50, 42, 38, 38, 39, 39)), 36 - q.y, k=2)
        # The back is round and closes over the heel
        back = PchipInterpolator((-20, 8, 32, 62, 96, 130), (47, 52, 54, 49, 40.5, 38))(np.clip(q.y, -20, 130)).astype(np.float32)
        self.d_upper = d = q.even(both(either(foot, leg, k=30), q.z - back + 0.006 * (q.x - 205) ** 2, k=10))
        self.base = q.smooth(d)
        s, t, f = self.s, self.t, self.f
        rise = lambda z: float(self.top(z))
        self.curves = {
            'cap': Curve(self, [s(-1, -172, 0), s(-1, -176, 16), t(186, -181), t(204, -183), t(226, -180), s(1, -174, 16), s(1, -169, 0)], t(204, -215)),
            'quarter': Curve(self, [s(-1, -88, 0), s(-1, -100, 24), t(180, -116), t(193, -128), t(204, -131), t(216, -128), t(231, -116), s(1, -100, 24), s(1, -86, 0)], s(1, -30, 50)),
            'gap': Curve(self, [f(197.5, 176), f(197.5, 140), f(199, 112), f(203, 84), f(207, 112), f(205.5, 140), f(204.5, 176)], f(201, 130)),
            'heel': Curve(self, [s(-1, -2, 4), s(-1, 6, 34), s(-1, 24, 60), self.r(180, 74), s(1, 24, 60), s(1, 6, 34), s(1, -2, 4)], self.r(180, 40)),
            'top': Curve(self, [self.r(a, rise(-11 - 45 * np.cos(np.radians(a)))) for a in range(15, 346, 15)]),
        }
        i, p = q.near(d, 9)
        gap, cap, quarter = (self.curves[k].of(p)[0] for k in ('gap', 'cap', 'quarter'))
        more = 0.9 * ease(-1, 1, quarter) - 1.6 * ease(-0.8, 1.2, gap) + 0.5 * ease(-0.8, 0.8, cap)
        # A few soft folds where the toes bend, more of them inside
        bend = within(p[:, 2], -160, -132, 10) * ease(6, 26, p[:, 1])
        more -= 0.75 * bend * groove(((p[:, 2] + 4 * noise(p, 34) + 0.012 * (p[:, 0] - 204) ** 2) % 10.5) - 5.2, 1.7) * ease(-0.5, 0.4, noise(p + 9, 30))
        collar = self.top(p[:, 2]) - p[:, 1]
        more += 0.9 * within(collar, 0, 2.2, 1.0) + 0.45 * within(collar, 5, 14, 7) * ease(-60, -30, p[:, 2])
        d = d.copy(); d[i] -= more
        self.solid = q.smooth(d)
        body = both(d, q.y - self.top(q.z).astype(np.float32), k=1.8)
        plan, y = self.outline(0), self.y
        wide = self.WIDER * ease(-20, -110, q.z) + 1.6 - 5.0 * within(q.z, -62, -34, 26)
        under = -5.5 - 1.5 * ease(-70, -30, q.z)
        sole = both(plan - wide + 0.10 * np.maximum(1 - y, 0) * ease(-30, -90, q.z), y - self.WELT, under - y, k=1.4)
        side = plan - 1.0 + 0.10 * (q.y + 14) * 0.6
        heel = both(both(side + 0.35 * groove(q.y + 9.5, 0.7), q.y + 3.5, -14 - q.y, k=1.2), -(q.z + 16 + 0.0045 * (q.x - 204) ** 2), k=1.2)
        eyes = self.eyelets(self.rows(5, 93, 143, (203, 201)), (10.5, 12))
        self.holes = np.array([e for pair in eyes for e in pair])
        lace = self.lace(eyes)
        sock, room = self.sock()
        self.curves['welt'] = Curve(self, self.rim(self.WIDER - 0.4, self.WELT), closed=True, lay=False, soft=0)
        return self.gather(body, room, sock=sock, sole=np.minimum(sole, heel), lace=lace)

    def lace(self, eyes, r=1.35):
        """Straight bars, as a dress shoe is laced, and a small bow"""
        self.lines = []
        for a, b in eyes:
            self.cord([a, (a + b) / 2, b], r, [-1.2, 0.5, -1.2])
        a, b = eyes[-1]
        m = (a + b) / 2 + [0, 1, -3]
        for s in (-1, 1):
            self.cord([m, m + [s * 11, 3, -4], m + [s * 24, -3, -1], m + [s * 21, -10, -4], m + [s * 9, -5, -5], m], r, [1.6, 3.0, 1.6, 0.6, 1.2, 2.4])
            self.cord([m, m + [s * 7, -9, -6], m + [s * 13, -20, -16], m + [s * 15, -28, -26]], r, [1.6, 1.0, 0.6, 0.2])
        self.knot = m
        line = np.concatenate(self.lines)
        way = np.concatenate([unit(np.gradient(w, axis=0)) for w in self.lines])
        self.cords = cKDTree(line), line, way, np.concatenate([np.arange(len(w)) * 0.4 for w in self.lines])
        q = self.box
        ball = np.sqrt((q.x - m[0]) ** 2 + ((q.y - m[1]) / 0.8) ** 2 + (q.z - m[2] + 1) ** 2) - 3.0
        return either(self.close(line, r, 6), ball, k=1.2)

    def panels(self, at):
        """height, thread, tongue"""
        if hasattr(at, '_panels'):
            return at._panels
        (cap, a), (quarter, b), (gap, g), (heel, c), (top, e) = (at.of(k) for k in ('cap', 'quarter', 'gap', 'heel', 'top'))
        on, tongue = at.on('upper'), ease(-0.5, 0.2, gap)
        out = [panel(cap, a, 0.7, (1.6, 3.4)), panel(quarter, b, 0.8, (1.6, 3.4)), stitched(-gap, g, (2.0, 21.0), 2.4), panel(heel, c, 0.5, (1.6,)), stitched(self.top(at.z) - at.y, e, (3.2,), 2.4)]
        away = [1, 1, (quarter > 3) * ease(40, 60, at.y + 30), quarter > 0, gap < -4]
        h = sum(x * k for (x, _), k in zip(out, away))
        t = np.max([y * k for (_, y), k in zip(out, away)], 0)
        at._panels = h * on * (1 - tongue), t * on * (1 - tongue), tongue * on
        return at._panels

    def hole(self, at):
        """The holes for laces"""
        d = np.min([np.linalg.norm(at.p - e, axis=1) for e in self.holes], 0)
        return at.on('upper') * ease(2.3, 1.7, d)

    def stitches(self, at):
        d, along = at.of('welt')
        return [k * at.on('sole') * (at.n[:, 1] > 0.5) for k in stitched(np.abs(d), along, (0,), 3.4)]

    def height(self, at):
        h, t, tongue = self.panels(at)
        up = at.on('upper')
        ball = within(at.z, -160, -130, 12) * ease(4, 22, at.y)
        fine = 0.10 * noise(at.p, 1.5) * 0.45 - 0.08 * ball * ease(0.2, 1, 1 - np.abs(noise(at.p * [0.35, 1, 1.6], 5, 2)) * 3)
        h = h + up * (1 - np.minimum(t * 2, 1)) * fine - 0.7 * self.hole(at)
        around = np.arctan2(at.x - 197.3, -11.1 - at.z)
        rib = at.on('sock') * (0.42 * np.abs(np.sin(around * 48)) ** 0.8 - 0.2)
        return h + rib + self.stitches(at)[0] + at.on('sole') * 0.03 * noise(at.p, 2) + at.on('lace') * 0.6 * braid(at) + at.on('inside') * 0.3 * woven(at, 1.4, 1.4)

    def thread(self, at):
        return np.maximum(self.panels(at)[1], self.stitches(at)[1])

    def matter(self, at, h):
        """A mirror on the toes and the heel, a little duller where it bends"""
        _, t, tongue = self.panels(at)
        cap, heel = at.of('cap')[0], at.of('heel')[0]
        bend = within(at.z, -165, -125, 12) * ease(0, 20, at.y)
        rough = 0.27 + 0.10 * bend - 0.07 * np.maximum(ease(0, 5, cap), ease(0, 5, heel)) + 0.04 * noise(at.p, 18, 3) + 0.05 * ease(0.2, 0.8, noise(at.p, 7, 2))
        rough = np.where(np.maximum(t, tongue) > 0.5, 0.6, rough)
        rough = np.where(at.on('sole') > 0, np.where(at.n[:, 1] < -0.6, 0.7, 0.55), np.where(at.on('lace', 'sock', 'inside') > 0, 0.85, rough))
        return np.clip(rough, 0.16, 1), np.zeros(len(at.p))

    def spots(self, at):
        s = super().spots(at)
        s[:, 1] = np.maximum(s[:, 1], at.on('sock'))
        return s


TAN = (0.24, 0.125, 0.055)


def polished(leather_, burnt, edge, lace, thread, sock, tongue=None, bottom=TAN, cap=None, quarter=None, more=None):
    """Paint of a dress shoe. burnt = the darker polish on its toes and heel, cap and quarter = other leather there, more(at, paint) comes over the leather"""
    def paint(at, h):
        cut = at.cut
        k, side, back = (at.of(n)[0] for n in ('cap', 'quarter', 'heel'))
        out = flat(at, leather_) * (1 + 0.14 * noise(at.p, 26, 3))[:, None]
        if quarter is not None:
            out = over(out, quarter, ease(-0.4, 0.3, side))
        dark = 0.85 * ease(-6, 42, k) + 0.7 * ease(-4, 26, back) + 0.45 * groove(k, 5) + 0.4 * groove(side, 5) + 0.5 * ease(12, 0, at.low) + 0.25 * noise(at.p, 20, 3)
        out = over(out, burnt, np.clip(dark, 0, 1) * (0.9 if cap is None else 0.45))
        if cap is not None:
            out = over(out, cap, np.maximum(ease(-0.4, 0.3, k), ease(-0.4, 0.3, back)))
        if more:
            out = more(at, out)
        out = over(out, (0.006, 0.005, 0.005), cut.hole(at))
        out = dressed(at, out, edge, lace, thread, STEEL, inside=sock, tongue=tongue or tuple(0.7 * c for c in leather_))
        under = at.on('sole') * ease(-0.55, -0.75, at.n[:, 1])
        out = over(out, bottom, under * (at.z < -20))
        out = over(out, (0.012, 0.012, 0.012), at.on('sole') * (at.z > -20) * ease(-8.6, -9.4, at.y))         # rubber under the heel
        return over(out, sock, at.on('sock'))
    return paint


def dyed_polish(at, h):
    """Light grey, darker on the toes and the heel"""
    k, back = at.of('cap')[0], at.of('heel')[0]
    out = over(flat(at, grey(1)), grey(0.62), np.clip(0.8 * ease(-6, 42, k) + 0.6 * ease(-4, 26, back), 0, 1))
    out = over(out, grey(0.1), at.cut.hole(at))
    return over(dressed(at, out, grey(1), grey(1), grey(1), grey(1), grey(1), tongue=grey(0.7)), grey(1), at.on('sock'))


def punched(at, paint):
    """Holes of a brogue: along both seams, large and small in turn, and a flower on the toes"""
    dark = np.zeros(len(at.p))
    for name in ('cap', 'quarter'):
        d, along = at.of(name)
        for row, step, big, small in ((6.6, 7.0, 1.55, 0.75),):
            u = (along % step) - step / 2
            v = ((along + step / 2) % step) - step / 2
            dark = np.maximum(dark, np.maximum(ease(big + 0.3, big - 0.3, np.hypot(d - row, u)), ease(small + 0.3, small - 0.3, np.hypot(d - row, v))))
    x, z = at.x - 204, at.z + 214
    far, turn = np.hypot(x, z), np.arctan2(x, z)
    for r, count, big in ((0, 1, 1.9), (6.2, 8, 1.2), (11.5, 8, 1.6), (15.5, 16, 0.8)):
        a = 2 * np.pi / count
        t = ((turn + (a / 2 if r == 11.5 else 0) + a / 2) % a) - a / 2
        dark = np.maximum(dark, ease(big + 0.3, big - 0.3, np.sqrt((far - r) ** 2 + (r * t) ** 2) if r else far))
    return over(paint, (0.018, 0.007, 0.003), dark * (at.n[:, 1] > 0.05) * at.on('upper'))


COYOTE = (0.20, 0.135, 0.070)


def field_spots(at):
    """The camouflage of the outfit Field: sand with olive, brown and pale spots"""
    p = at.p * [0.75, 1.25, 0.75] + 8 * np.stack([noise(at.p + k, 26, 2) for k in (0, 40, 80)], 1)
    paint = flat(at, (0.26, 0.20, 0.115))
    for colour, size, more, shift in (((0.105, 0.105, 0.050), 38, 0.02, 0), ((0.075, 0.043, 0.022), 26, 0.36, 311), ((0.42, 0.34, 0.215), 22, 0.48, 733)):
        paint = over(paint, colour, ease(more - 0.05, more + 0.05, noise(p + shift, size, 2)))
    return paint


def snow_spots(at):
    """White cloth with patches of grey, as winter camouflage"""
    p = at.p * [0.8, 1.2, 0.8] + 7 * np.stack([noise(at.p + k, 24, 2) for k in (0, 40, 80)], 1)
    paint = flat(at, (0.56, 0.57, 0.58))
    for colour, size, more, shift in (((0.27, 0.29, 0.31), 30, 0.02, 0), ((0.085, 0.095, 0.105), 22, 0.32, 311)):
        paint = over(paint, colour, ease(more - 0.03, more + 0.03, noise(p + shift, size, 2)))
    return paint


def arctic(at, h):
    plain = snowy((0.5, 0.51, 0.52), (0.115, 0.125, 0.135), (0.040, 0.044, 0.048), (0.30, 0.32, 0.34), (0.22, 0.24, 0.26), (0.66, 0.67, 0.68), STEEL, (0.13, 0.14, 0.15))(at, h)
    _, thread, tongue, rubber = at.cut.panels(at)
    k = (at.on('upper') * (1 - tongue) * (1 - rubber) * (1 - thread))[:, None]
    return plain * (1 - k) + snow_spots(at) * k


def jungle(at, h):
    """Black leather around the foot, olive canvas up the leg"""
    canvas = ease(-0.4, 0.3, at.of('quarter')[0]) * (1 - ease(-0.4, 0.3, at.of('heel')[0])) * (1 - ease(-17.6, -17, at.of('gap')[0]))
    out = over(flat(at, (0.020, 0.018, 0.016)), (0.078, 0.085, 0.042), canvas)
    out = out * (1 + 0.16 * noise(at.p, 20, 3) + canvas * 0.35 * (woven(at, 1.7, 1.7) - 0.6))[:, None]
    return dressed(at, out, RUBBER, (0.055, 0.060, 0.030), (0.110, 0.110, 0.060), (0.10, 0.10, 0.09), tongue=(0.060, 0.066, 0.033))


def parade(at, h):
    """Polished for hours, laces of the guard"""
    shine = np.maximum(ease(0, 20, at.of('toe')[0]), ease(0, 20, at.of('heel')[0]))
    out = over(flat(at, (0.014, 0.014, 0.016)), (0.005, 0.005, 0.007), shine)
    return dressed(at, out, (0.010, 0.010, 0.011), (0.60, 0.59, 0.56), (0.020, 0.020, 0.022), (0.78, 0.53, 0.18), tongue=(0.012, 0.012, 0.013))


def veteran(at, h):
    """Brown leather that has been through a war: scuffed on the toes, dark from oil"""
    out = over(flat(at, (0.088, 0.036, 0.015)), (0.030, 0.013, 0.007), ease(-0.3, 0.7, noise(at.p, 30, 3)))
    rubbed = np.maximum(ease(4, 34, at.of('toe')[0]), 0.8 * ease(0, 30, at.of('heel')[0])) * ease(-0.35, 0.45, noise(at.p, 9, 3) + 0.4 * noise(at.p, 2.2))
    out = over(out, (0.21, 0.110, 0.055), 0.55 * rubbed)
    return dressed(at, out, (0.030, 0.020, 0.014), (0.105, 0.060, 0.028), (0.32, 0.23, 0.12), (0.26, 0.19, 0.10), tongue=(0.060, 0.026, 0.011))


INK, IVORY, GOLD = (0.0095, 0.0095, 0.011), (0.60, 0.56, 0.47), (0.78, 0.50, 0.14)
oxford = Oxford('oxford')
SKINS = {
    **GOOFY,
    'oxford': Skin(oxford, dyed_polish, dyed=True, dirt=0, worn=0.04),
    'agent': Skin(oxford, polished(INK, (0.0035, 0.0035, 0.0045), (0.008, 0.008, 0.009), INK, (0.075, 0.077, 0.084), (0.012, 0.013, 0.017), bottom=(0.020, 0.020, 0.022)), dirt=0, worn=0.03),
    'brogue': Skin(oxford, polished((0.185, 0.068, 0.020), (0.045, 0.014, 0.006), (0.030, 0.014, 0.008), (0.060, 0.026, 0.011), (0.30, 0.16, 0.06), (0.030, 0.035, 0.060), more=punched), dirt=0, worn=0.06),
    'spectator': Skin(oxford, polished(IVORY, (0.30, 0.25, 0.17), (0.012, 0.011, 0.011), INK, (0.06, 0.055, 0.05), INK, cap=INK, quarter=IVORY, tongue=IVORY), dirt=0, worn=0.0),
    'roller': Skin(oxford, polished((0.075, 0.007, 0.012), (0.010, 0.002, 0.003), (0.36, 0.21, 0.055), (0.012, 0.010, 0.010), GOLD, (0.014, 0.012, 0.013), bottom=GOLD), dirt=0, worn=0.03),
    'field': Skin(tactical, light(field_spots, COYOTE, (0.075, 0.050, 0.028), (0.085, 0.058, 0.032), (0.16, 0.108, 0.056), (0.150, 0.100, 0.052), (0.28, 0.20, 0.11), (0.07, 0.055, 0.04), (0.13, 0.088, 0.045)), dirt=0.22),
    'covert': Skin(tactical, light((0.016, 0.017, 0.019), (0.021, 0.022, 0.024), (0.010, 0.010, 0.011), (0.010, 0.010, 0.011), (0.014, 0.014, 0.016), (0.012, 0.012, 0.013), (0.040, 0.041, 0.045), (0.055, 0.056, 0.060), (0.011, 0.011, 0.012)), dirt=0.03, worn=0.05),
    'jungle': Skin(combat, jungle, dirt=0.32),
    'parade': Skin(combat, parade, dirt=0, worn=0.02),
    'veteran': Skin(combat, veteran, dirt=0.25),
    'arctic': Skin(winter, arctic, dirt=0.04),
}
