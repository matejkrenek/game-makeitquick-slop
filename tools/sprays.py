# Sprayed paint on the walls of the Rooftop map: python tools/sprays.py <folder with fonts> writes duel/maps/rooftop/sprays.webp and sprays.js (where each one is in it, shares of the picture from its upper left corner).
# Letters are placed one by one, a map of distances around them makes outlines, blocks and light edges, then come drips and the fine mist a can leaves. Needs numpy, scipy and Pillow.
# Fonts, all of Google Fonts under the OFL or the Apache licence, only their shapes are used: Modak, Titan One, Knewave, Permanent Marker, Sedgwick Ave Display, as <Name>.ttf without spaces
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur

here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'duel', 'maps', 'rooftop')
fonts, SIZE, UP = sys.argv[1], 2048, 2
rnd = np.random.default_rng(42)
rgb = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
step = lambda a, b, v: (lambda k: k * k * (3 - 2 * k))(np.clip((v - a) / (b - a), 0, 1))

def noise(w, h, cell):
    small = rnd.random((max(2, h // cell + 2), max(2, w // cell + 2))).astype(np.float32)
    return np.asarray(Image.fromarray(small).resize((w, h), Image.BICUBIC))

class Wall:
    def __init__(self, w, h): self.w, self.h, self.c, self.a = w, h, np.zeros((h, w, 3), np.float32), np.zeros((h, w), np.float32)
    def grid(self): return np.mgrid[0:self.h, 0:self.w].astype(np.float32)
    # Paint: much = how much lies there, 0 to 1, color = one or a picture. thin = how uneven the can covers, mist = fine drops around
    def paint(self, much, color, thin=0.1, mist=0.35, reach=9):
        much = blur(much, 0.8)
        if thin: much = much * (1 - thin * step(0.45, 0.75, 0.6 * noise(self.w, self.h, 34) + 0.4 * noise(self.w, self.h, 5)))
        if mist:
            near = blur(much, reach); drops = (rnd.random(much.shape) < near * 0.10 * mist).astype(np.float32)
            much = np.maximum(much, np.clip(blur(drops, 0.8) * 3.5, 0, 1) * 0.75); much = np.maximum(much, near * 0.22 * mist)
        color = rgb(color) if isinstance(color, str) else color
        whole = much + self.a * (1 - much)
        self.c = (color * much[..., None] + self.c * (self.a * (1 - much))[..., None]) / np.maximum(whole, 1e-4)[..., None]
        self.a = whole
    # Letters one by one: [text, x, y of the middle, size, turn, stretch]
    def letters(self, font, list):
        out = np.zeros((self.h, self.w), np.float32)
        for text, x, y, size, turn, wide in list:
            f = ImageFont.truetype(os.path.join(fonts, font + '.ttf'), int(size * UP)); a, b, c, d = f.getbbox(text); pad = 20
            im = Image.new('L', (c - a + 2 * pad, d - b + 2 * pad)); ImageDraw.Draw(im).text((pad - a, pad - b), text, 255, f)
            im = im.resize((int(im.width * wide / UP), im.height // UP), Image.LANCZOS).rotate(turn, Image.BICUBIC, expand=True)
            whole = Image.new('L', (self.w, self.h)); whole.paste(im, (int(x - im.width / 2), int(y - im.height / 2)))
            out = np.maximum(out, np.asarray(whole, np.float32) / 255)
        return out
    def draw(self, fn, k=2):
        im = Image.new('L', (self.w * k, self.h * k)); fn(ImageDraw.Draw(im), k); return np.asarray(im.resize((self.w, self.h), Image.LANCZOS), np.float32) / 255
    # Paint that ran down from the lower edge of a shape
    def drips(self, mask, n, long, width=2.4):
        out = np.zeros_like(mask); ys, xs = self.grid(); free = np.nonzero(mask.max(0) > 0.5)[0]
        for x in rnd.choice(free, n):
            y = np.nonzero(mask[:, x] > 0.5)[0].max(); l = long * rnd.uniform(0.25, 1); w = width * rnd.uniform(0.7, 1.3)
            y1 = min(y + l, self.h - 8); wide = w * (1 - 0.35 * np.clip((ys - y) / max(1, l), 0, 1))
            out = np.maximum(out, step(wide + 0.7, wide - 0.7, np.abs(xs - x - np.sin(ys * 0.05) * 0.6)) * (ys > y - 6) * (ys < y1))
            out = np.maximum(out, step(w * 1.35 + 0.7, w * 1.35 - 0.7, np.hypot(xs - x - np.sin(y1 * 0.05) * 0.6, ys - y1)))
        return out
grown = lambda m, r: step(r + 1, r - 1, edt(m < 0.5))
inside = lambda m, r: step(r - 1, r + 1, edt(m > 0.5))
moved = lambda m, x, y: np.roll(np.roll(m, y, 0), x, 1)
def block(m, x, y):
    out, n = m.copy(), max(abs(x), abs(y))
    for i in range(1, n + 1): out = np.maximum(out, moved(m, round(x * i / n), round(y * i / n)))
    return out
def fade(w, *stops):
    ys = np.linspace(0, 1, w.h)[:, None] + (noise(w.w, w.h, 60) - 0.5) * 0.25
    return np.stack([np.interp(ys, np.linspace(0, 1, len(stops)), [rgb(c)[i] for c in stops]) for i in range(3)], -1)

# A piece: letters over one another, block, outline, light edge, bubbles
def piece(w, h, font, list, stops, dark, side, rim, cloud=None, deep=(14, 13)):
    s = Wall(w, h); masks = [s.letters(font, [l]) for l in list]; whole = np.max(masks, 0)
    if cloud: s.paint(blur(grown(whole, 30) * (0.75 + 0.5 * noise(w, h, 40)), 7).clip(0, 1), cloud, 0.25, 1)
    s.paint(grown(block(whole, *deep), 11), rim, 0.05, 0.6)
    s.paint(grown(block(whole, *deep), 5), dark, 0.03, 0)
    s.paint(block(whole, *deep), side, 0.08, 0)
    color = fade(s, *stops)
    for m in masks:
        s.paint(grown(m, 5.5), dark, 0, 0); s.paint(m, color, 0.08, 0)
        s.paint(m * (1 - inside(m, 7)) * np.clip(m - moved(m, 5, 6), 0, 1) * 0.9, '#fff8ea', 0.1, 0)
        ys, xs = np.nonzero(inside(m, 9) > 0.5)
        if len(ys):
            k = np.argmin(ys * 1.0 + xs * 0.6); gy, gx = s.grid(); s.paint(step(8, 6, np.hypot((gx - xs[k] - 9) * 0.6, gy - ys[k] - 7)), '#ffffff', 0, 0)
    s.paint(s.drips(grown(whole, 5), 7, 70), dark, 0, 0)
    return s
def tag(w, h, font, list, color, drips=4, long=60, under=None):
    s = Wall(w, h); m = s.letters(font, list)
    if under: s.paint(grown(m, 5), under, 0.1, 0.6)
    s.paint(np.maximum(m, s.drips(m, drips, long)), color, 0.18, 0.8); return s

ALL = {}
ALL['stunt'] = piece(1024, 512, 'Modak', [['S', 165, 250, 420, 8, 1.1], ['T', 335, 262, 400, -5, 1.1], ['U', 505, 246, 410, 6, 1.1], ['N', 685, 258, 400, -4, 1.1], ['T', 855, 244, 410, 9, 1.1]], ['#8ef0e2', '#22b8c4', '#1c5fa8'], '#141424', '#d8327c', '#f3efe2', '#e7c03a')
ALL['send'] = piece(1024, 512, 'TitanOne', [['S', 120, 262, 330, 10, 1], ['E', 255, 242, 320, -4, 1], ['N', 412, 262, 330, 5, 1], ['D', 580, 246, 320, -6, 1], ['I', 752, 262, 340, 8, 1], ['T', 872, 244, 350, -5, 1]], ['#ffe04a', '#ff8a24', '#d8322a'], '#1a1016', '#4a2a86', '#f6f0e0', None, (-14, 14))
def flip():
    s = Wall(1024, 384); m = s.letters('Knewave', [['FLIP', 205, 165, 200, 4, 1], ['OR', 478, 200, 120, -6, 1], ['DIE', 765, 185, 300, 3, 1]])
    line = s.draw(lambda d, k: d.line([(70 * k, 322 * k), (420 * k, 300 * k), (960 * k, 318 * k)], 255, 13 * k, 'curve'))
    m = np.maximum(m, line); s.paint(np.maximum(m, s.drips(m, 16, 66, 3)), '#c3241f', 0.14, 1); return s
ALL['flip'] = flip()
# A man in five phases of a backflip, cut out of cardboard and sprayed over
def man():
    s = Wall(1024, 384)
    POSE = [  # hip x, y, turn of the body, then angles from it: arm, forearm, thigh, shin
        (95, 250, 6, 150, 160, 24, -30), (270, 160, -14, 172, 176, 8, -6), (480, 105, -115, 60, 88, 118, 30), (690, 130, -205, 40, 62, 112, 22), (900, 240, -350, 82, 70, 52, -18)]
    def fn(d, k):
        for x, y, turn, a, b, c, e in POSE:
            at = lambda p, deg, l: (p[0] + np.sin(np.radians(deg)) * l, p[1] - np.cos(np.radians(deg)) * l)
            hip = (x, y); neck = at(hip, turn, 62); head = at(neck, turn + 6, 27)
            def limb(p, l, w0, w1):
                for (p0, p1, w) in ((p[0], p[1], w0), (p[1], p[2], w1)):
                    d.line([(p0[0] * k, p0[1] * k), (p1[0] * k, p1[1] * k)], 255, int(w * k))
                    for q in (p0, p1): d.ellipse([(q[0] - w / 2) * k, (q[1] - w / 2) * k, (q[0] + w / 2) * k, (q[1] + w / 2) * k], fill=255)
            limb([neck, hip, hip], 0, 30, 26)
            for off in (-9, 9):
                elbow = at(neck, turn + a + off * 1.6, 34); limb([neck, elbow, at(elbow, turn + b + off * 1.6, 32)], 0, 13, 11)
                knee = at(hip, turn + 180 - c + off * 1.4, 46); limb([hip, knee, at(knee, turn + 180 - e + off * 1.4, 46)], 0, 18, 14)
            d.ellipse([(head[0] - 16) * k, (head[1] - 17) * k, (head[0] + 16) * k, (head[1] + 17) * k], fill=255)
    m = s.draw(fn)
    way = s.draw(lambda d, k: [d.arc([80 * k, 28 * k, 920 * k, 640 * k], a, a + 4, 255, 6 * k) for a in range(200, 342, 9)])
    s.paint(blur(grown(np.maximum(m, 0), 16), 8) * 0.55, '#e9e4d4', 0.4, 1); s.paint(way * 0.9, '#c3241f', 0.15, 0.4); s.paint(m, '#17171b', 0.12, 0.7); return s
ALL['man'] = man()
# The skull of the logo, a stencil
def skull():
    s = Wall(512, 512); shape = json.loads(re.search(r'LETTERS = (\[.*\]);', open(os.path.join(here, 'logo.js')).read()).group(1))[3]
    xs, ys = shape[0][::2], shape[0][1::2]; cx, cy, q = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, 330 / (max(xs) - min(xs))
    m = s.draw(lambda d, k: [d.polygon([((256 + (x - cx) * q) * k, (240 - (y - cy) * q) * k) for x, y in zip(r[::2], r[1::2])], fill=0 if i else 255) for i, r in enumerate(shape)])
    s.paint(blur(grown(m, 26) * (0.7 + 0.6 * noise(512, 512, 30)), 9).clip(0, 1), '#20242a', 0.2, 1); s.paint(m, '#e9e5d8', 0.12, 0.3); s.paint(s.drips(m, 7, 80, 2.8), '#e9e5d8', 0.1, 0); return s
ALL['skull'] = skull()
def smile():
    s = Wall(512, 512); gy, gx = s.grid(); r = np.hypot(gx - 256, (gy - 225) * 1.03); face = step(166, 162, r)
    s.paint(face, '#f2c524', 0.12, 1, 12)
    ink = s.draw(lambda d, k: ([d.line([((x + a * 26) * k, (180 - 30) * k), ((x - a * 26) * k, (180 + 30) * k)], 255, 17 * k) for x in (195, 317) for a in (-1, 1)], d.arc([160 * k, 150 * k, 352 * k, 330 * k], 20, 160, 255, 17 * k), d.ellipse([92 * k, 66 * k, 420 * k, 385 * k], None, 255, 15 * k), d.pieslice([268 * k, 290 * k, 322 * k, 372 * k], 0, 180, 255)))
    s.paint(np.maximum(ink, s.drips(ink, 8, 96, 3.4)), '#15151a', 0.08, 0.6); return s
ALL['smile'] = smile()
ALL['dead'] = piece(1024, 512, 'Modak', [['D', 180, 262, 430, 7, 1.15], ['E', 395, 246, 420, -5, 1.15], ['A', 610, 262, 420, 4, 1.15], ['D', 838, 246, 430, -7, 1.15]], ['#f4f5f3', '#b9c0c2', '#7e888c'], '#121216', '#121216', '#c3241f', None, (8, 9))
ALL['gravity'] = tag(768, 384, 'PermanentMarker', [['GRAVITY', 384, 120, 128, 4, 1.1], ['IS A LIAR', 392, 250, 118, 3, 1.1]], '#efeade', 9, 74)
def crown():
    s = Wall(384, 384); m = s.draw(lambda d, k: (d.line([(x * k, y * k) for x, y in [(70, 250), (52, 110), (130, 185), (192, 84), (250, 185), (332, 104), (312, 252), (70, 250), (75, 240)]], 255, 17 * k, 'curve'), d.line([(82 * k, 286 * k), (306 * k, 284 * k)], 255, 15 * k), [d.ellipse([(x - 12) * k, (y - 12) * k, (x + 12) * k, (y + 12) * k], fill=255) for x, y in ((52, 100), (192, 72), (332, 94))]))
    s.paint(np.maximum(m, s.drips(m, 7, 60, 3)), '#e8b81f', 0.12, 0.9); return s
ALL['crown'] = crown()
ALL['kolt'] = tag(512, 384, 'SedgwickAveDisplay', [['Kolt', 250, 170, 250, 9, 1.1], ['42', 420, 290, 90, 6, 1]], '#17171b', 6, 90)
ALL['mink'] = tag(384, 384, 'SedgwickAveDisplay', [['MiNK', 190, 180, 170, 12, 1]], '#2d56b8', 5, 80)
def arrow():
    s = Wall(512, 256); m = s.draw(lambda d, k: (d.line([(50 * k, 170 * k), (180 * k, 120 * k), (300 * k, 150 * k), (440 * k, 100 * k)], 255, 24 * k, 'curve'), d.line([(370 * k, 48 * k), (452 * k, 96 * k), (392 * k, 178 * k)], 255, 24 * k, 'curve')))
    s.paint(np.maximum(m, s.drips(m, 6, 60, 3)), '#e8562a', 0.12, 0.9); return s
ALL['arrow'] = arrow()
ALL['slop'] = tag(512, 256, 'SedgwickAveDisplay', [['slop!!', 250, 118, 118, 5, 1.2]], '#b3267a', 6, 60)
# What the landlord painted over with a roller
def roller():
    s = Wall(512, 256); m = s.draw(lambda d, k: [d.rectangle([(30 + a) * k, y * k, (470 + b) * k, (y + 52) * k], fill=255) for a, b, y in ((14, -20, 24), (0, 8, 70), (22, -4, 118), (6, -34, 164))])
    s.paint(m * (0.82 + 0.25 * noise(512, 256, 7)).clip(0, 1), '#a8a69c', 0.35, 0); return s
ALL['roller'] = roller()
ALL['jump'] = tag(512, 256, 'PermanentMarker', [['DON\'T LOOK', 256, 80, 78, 3, 1], ['DOWN', 256, 165, 92, 2, 1.1]], '#17171b', 5, 50)

AT = {'stunt': (0, 0), 'send': (1024, 0), 'flip': (0, 512), 'man': (1024, 512), 'skull': (0, 896), 'smile': (512, 896), 'dead': (1024, 896), 'gravity': (0, 1408), 'crown': (768, 1408), 'kolt': (1152, 1408), 'mink': (1664, 1408), 'arrow': (0, 1792), 'slop': (512, 1792), 'roller': (1024, 1792), 'jump': (1536, 1792)}
C, A = np.zeros((SIZE, SIZE, 3), np.float32), np.zeros((SIZE, SIZE), np.float32)
for name, s in ALL.items():
    x, y = AT[name]; gy, gx = s.grid(); rim = np.minimum(np.minimum(gx, s.w - 1 - gx), np.minimum(gy, s.h - 1 - gy))
    A[y:y + s.h, x:x + s.w] = s.a * step(1, 9, rim)
    # Colours go on under what is clear, so no dark rim appears from afar
    c, much, fill = s.c, s.a[..., None], np.zeros_like(s.c); left = np.ones((s.h, s.w, 1), np.float32)
    for r in (2, 8, 40):
        k = blur(s.a, r)[..., None]; near = np.stack([blur(c[..., i] * s.a, r) for i in range(3)], -1) / np.maximum(k, 1e-5); w = left * np.clip(k * 40, 0, 1); fill += near * w; left = left - w
    fill += left * (c * much).sum((0, 1)) / much.sum()
    C[y:y + s.h, x:x + s.w] = c * much + fill * (1 - much)
im = Image.fromarray((np.dstack([C, A]).clip(0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')
im.save(os.path.join(here, 'sprays.webp'), quality=82, alpha_quality=85, method=6, exact=True)
open(os.path.join(here, 'sprays.js'), 'w', newline='\n').write('// Written by tools/sprays.py: each spray in sprays.webp, [x, y, width, height] in pixels of ' + str(SIZE) + '\nexport const SIZE = ' + str(SIZE) + ';\nexport const SPRAYS = {\n' + ',\n'.join(f'  {n}: [{AT[n][0]}, {AT[n][1]}, {s.w}, {s.h}]' for n, s in ALL.items()) + '\n};\n')
print(os.path.getsize(os.path.join(here, 'sprays.webp')) // 1024, 'KB')
if len(sys.argv) > 2:   # a look at it on grey
    a = A[..., None]; Image.fromarray(((C * a + 0.62 * (1 - a)) * 255).astype(np.uint8)).save(sys.argv[2], quality=90)
