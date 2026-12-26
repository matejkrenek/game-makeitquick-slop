# What a building site leaves on fresh concrete, sixteen marks in one picture: python tools/cement-marks.py <folder with the 1K JPG of ambientCG, the same one as for photo-surfaces.py>
# Writes duel/maps/surfaces/cement.webp: colours, bumps and at half the size how much of it there is, one under another. MARKS in arena/maps/tower/cement.js has their names in the same order, from the top on the left.
# Uses Concrete042B and Concrete042C (iron that shows through), Concrete025 (gravel), Concrete034 (trowelled), AsphaltDamageSet001 (edges of what broke off), Leaking002 and Leaking003, all CC0. The rest is drawn here. Needs numpy and Pillow
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N, source, here = 512, sys.argv[1], os.path.dirname(os.path.abspath(__file__))
def file(id, kind, mode='RGB'):
    a = Image.open(os.path.join(source, f'{id}_{kind}.jpg'))
    if a.mode[0] == 'I': a = Image.fromarray((np.asarray(a) / 257).astype(np.uint8))
    return a.convert(mode)
num = lambda im: np.asarray(im, np.float32) / 255
pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
blur = lambda a, r: num(pic(a).filter(ImageFilter.GaussianBlur(r)))
soft = lambda a, b, v: (lambda k: k * k * (3 - 2 * k))(np.clip((v - a) / (b - a), 0, 1))
mix = lambda a, b, k: a + (b - a) * k[..., None]
rnd = np.random.default_rng(11)
y, x = (np.mgrid[0:N, 0:N] + 0.5) / N * 2 - 1
noise = lambda k: np.asarray(Image.fromarray(rnd.random((k, k)).astype(np.float32)).resize((N, N), Image.BICUBIC))
clouds = lambda *ks: sum(noise(k) / 2 ** i for i, k in enumerate(ks)) / sum(1 / 2 ** i for i in range(len(ks)))
rim = soft(1, 0.93, np.maximum(np.abs(x), np.abs(y)))                 # nothing touches the next mark
def bumps(h, power):                                                 # h = height, 0 to 1
    u, v = -np.gradient(h, axis=1) * power, np.gradient(h, axis=0) * power
    l = np.sqrt(u * u + v * v + 1)
    return np.stack([u / l, v / l, 1 / l], -1) / 2 + 0.5
plain = lambda *c: np.broadcast_to(np.array(c, np.float32), (N, N, 3))
flat = plain(0.5, 0.5, 1)

def iron(id, box):                                                   # a place where the iron shows through, box in pixels
    size = file(id, 'Color').size[0]
    cut = lambda kind, mode='RGB': num(Image.fromarray(np.tile(np.asarray(file(id, kind, mode)), (2, 2) + ((1,) if mode == 'RGB' else ()))).crop(box).resize((N, N), Image.LANCZOS))
    deep = cut('Displacement', 'L'); hole = soft(0.80, 0.62, deep)
    keep = soft(1.0, 0.82, np.maximum(np.abs(x), np.abs(y)) + 0.10 * (clouds(9, 20) - 0.5))
    color = cut('Color') * 1.5
    color = color * ((0.72 + 0.28 * soft(0.1, 0.8, deep)) * (0.4 + 0.6 * soft(0.45, 0.95, np.maximum(blur(hole, 9), 1 - hole))))[..., None]
    return color, cut('NormalGL'), np.clip(blur(hole, 1.5) * 1.3 + 0.28 * blur(hole, 8), 0, 1) * keep
def gravel(box):                                                     # the skin came off, stones show
    mask = num(file('AsphaltDamageSet001', 'Opacity', 'L').crop(box).resize((N, N), Image.LANCZOS)) * soft(1.0, 0.86, np.maximum(np.abs(x), np.abs(y)) + 0.35 * (clouds(5, 12, 30) - 0.5))
    at = [int(v) for v in rnd.integers(0, 512, 2)]
    cut = lambda kind: num(file('Concrete025', kind).crop((*at, at[0] + 300, at[1] + 300)).resize((N, N), Image.LANCZOS))
    inside = blur(mask, 7); wall = bumps(blur(mask, 2) * -1 + 1, 5)
    stones = cut('NormalGL'); b = np.clip(stones + (wall - flat), 0, 1)
    c = cut('Color'); c = np.clip(c.mean((0, 1)) * 0.86 + (c - c.mean((0, 1))) * 1.5, 0, 1)   # what lies between the stones is in their shade
    return c * np.array([0.80, 0.77, 0.72]) * (0.45 + 0.55 * soft(0.5, 1, inside))[..., None], b, mask
def crack(turns, forks, wide):
    k = 3; im = Image.new('L', (N * k, N * k)); d = ImageDraw.Draw(im)
    def go(px, py, a, w, left):
        lean = a
        while left > 0 and 12 < px < N - 12 and 12 < py < N - 12:
            a += rnd.normal(0, turns); a += (lean - a) * 0.12; s = rnd.uniform(4, 11); q = px + np.cos(a) * s, py + np.sin(a) * s
            d.line([px * k, py * k, q[0] * k, q[1] * k], fill=255, width=max(1, int(w * k * rnd.uniform(0.6, 1.4)))); px, py = q; left -= s
            if rnd.random() < forks and w > 0.7: go(px, py, a + rnd.choice([-1, 1]) * rnd.uniform(0.5, 1.2), w * 0.6, left * rnd.uniform(0.2, 0.6))
    go(16, N * 0.5, 0.0, wide, 560)
    line = num(im.resize((N, N), Image.LANCZOS)); edge = blur(line, 2.5)
    return mix(plain(0.50, 0.48, 0.45), plain(0.07, 0.065, 0.06), soft(0.12, 0.6, line)), bumps(1 - edge, 7), np.clip(line * 1.6 + edge * 0.55, 0, 1) * rim
def patch():                                                         # somebody mended it with a trowel
    r = np.maximum(np.abs(x) / 0.86, np.abs(y) / 0.72) + 0.30 * (clouds(5, 11, 26) - 0.5)
    cover = soft(0.95, 0.90, r); im = file('Concrete034', 'Color').resize((1024, 512)).crop((256, 0, 768, 512)); c = num(im); g = num(file('Concrete034', 'NormalGL').resize((1024, 512)).crop((256, 0, 768, 512)))
    sweep = np.sin((np.hypot(x + 0.7, y - 1.5) + 0.05 * clouds(6, 13)) * 60) * 0.5 + 0.5
    tone = c.mean(-1, keepdims=True); tone = 0.60 * (1 + (tone / tone.mean() - 1) * 2.4) * (0.95 + 0.07 * sweep[..., None])
    return tone * np.array([1, 0.985, 0.95]), np.clip(g + (bumps(blur(cover, 3), 5) - flat) + (bumps(sweep, 0.7) - flat), 0, 1), cover * rim
def splash():                                                        # cement that fell and dried
    wx, wy = x + 0.16 * (clouds(9, 22, 50) - 0.5), y + 0.16 * (clouds(9, 22, 50) - 0.5)
    h = np.zeros((N, N), np.float32)
    for i in range(120):
        a, far = rnd.random() * 6.3, rnd.uniform(0, 0.9) ** 0.7; r = rnd.uniform(0.012, 0.05) * (1.9 - 1.6 * far) * (3 if i < 9 else 1)
        if i < 9: far *= 0.3
        u, v = wx - np.cos(a) * far, wy - np.sin(a) * far; along, across = u * np.cos(a) + v * np.sin(a), -u * np.sin(a) + v * np.cos(a)
        h = np.maximum(h, np.clip(1 - (along / (1 + 1.4 * far)) ** 2 / r ** 2 - across ** 2 / r ** 2, 0, 1) ** 0.5 * min(1, r * 14))
    cover = soft(0.03, 0.16, h * (0.7 + 0.6 * clouds(20, 60)))
    return plain(0.66, 0.645, 0.60) * (0.85 + 0.25 * clouds(8, 30, 90))[..., None], bumps(blur(h, 1.2) + 0.05 * clouds(60, 120), 9), cover * rim
def run(id, color, power):                                           # what water brought down a wall
    a = num(file(id, 'Opacity', 'L').resize((N, N), Image.LANCZOS)); a = a / max(a.max(), 0.1)
    return plain(*color) * (0.8 + 0.4 * clouds(10, 40))[..., None], flat, np.clip(a * power, 0, 1) * soft(1, 0.5, np.abs(x) + 0.5 * (clouds(4, 9) - 0.5)) * soft(-1, -0.94, y) * soft(1, 0.3, y)
def paint(draw, color):                                              # a spray can, the lines are soft and here and there run
    im = Image.new('L', (N, N)); draw(ImageDraw.Draw(im)); a = num(im); fog = blur(a, 14)
    dots = (rnd.random((N, N)) < fog * 0.35).astype(np.float32)
    return plain(*color), flat, np.clip(blur(a, 3.5) * (0.72 + 0.3 * clouds(20, 70)) + 0.35 * blur(dots, 0.7) + 0.12 * fog, 0, 0.95) * rim
def level(d):                                                        # one metre over the floor that is to come
    d.line([60, 300, 452, 300], fill=255, width=11); d.polygon([(256, 298), (206, 218), (306, 218)], fill=255)
    for p in ([(96, 120), (96, 180)], [(66, 150), (126, 150)], [(160, 110), (182, 92), (182, 190)], [(290, 92), (252, 112), (252, 172), (290, 190), (326, 172), (326, 112), (290, 92)], [(384, 92), (348, 112), (348, 172), (384, 190), (420, 172), (420, 112), (384, 92)]): d.line(p, fill=255, width=11, joint='curve')
    d.ellipse([212, 180, 226, 194], fill=255)
def tyre():                                                          # one wheel went through what was still wet, along y without an end
    v = (np.arange(N) + 0.5)[:, None] / N; u = np.abs(x); bars = ((v * 16 + u * 1.4 + (x > 0) * 0.5) % 1 < 0.55).astype(np.float32)
    a = np.asarray(pic(np.vstack([bars] * 3)).filter(ImageFilter.GaussianBlur(2)), np.float32)[N:2 * N] / 255
    return plain(0.17, 0.165, 0.155), flat, a * soft(0.62, 0.5, u) * soft(0.03, 0.08, u) * (0.25 + 0.6 * soft(0.35, 0.65, np.vstack([clouds(8, 24)]))) * soft(1, 0.8, np.abs(y))

cells = [
    iron('Concrete042B', (175, 90, 495, 450)), iron('Concrete042B', (690, 150, 830, 350)), iron('Concrete042C', (0, 560, 360, 930)), iron('Concrete042B', (930, 720, 1130, 930)),
    gravel((560, 0, 900, 260)), gravel((60, 740, 480, 1024)), gravel((540, 740, 1000, 1024)), gravel((20, 505, 400, 740)),
    crack(0.30, 0.05, 1.7), crack(0.42, 0.13, 1.3), patch(), splash(),
    run('Leaking002', (0.33, 0.15, 0.065), 1.5), run('Leaking003', (0.80, 0.79, 0.75), 1.5), paint(level, (0.72, 0.12, 0.05)), tyre(),
]
sheet = np.full((N * 10, N * 4, 3), 0.5, np.float32); sheet[N * 8:] = 0
for i, (color, bump, much) in enumerate(cells):
    a, b = np.s_[i // 4 * N:(i // 4 + 1) * N], np.s_[i % 4 * N:(i % 4 + 1) * N]; h = N // 2
    sheet[:N * 4][a, b], sheet[N * 4:N * 8][a, b] = color, mix(flat, bump, soft(0, 0.25, much))
    sheet[N * 8 + i // 4 * h:N * 8 + (i // 4 + 1) * h, i % 4 * h:(i % 4 + 1) * h] = num(pic(much).resize((h, h), Image.LANCZOS))[..., None]
out = os.path.join(here, '..', 'duel', 'maps', 'surfaces', 'cement.webp')
pic(sheet).save(out, 'WEBP', quality=80, method=6)
print(os.path.getsize(out) // 1024, 'KB')
