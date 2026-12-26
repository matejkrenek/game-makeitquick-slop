# Surfaces of the clay houses on Desert town: python tools/adobe.py <folder with the 1K JPG of Poly Haven: <id>_diff_1k.jpg, <id>_nor_gl_1k.jpg, <id>_arm_1k.jpg>
# Writes to duel/maps/surfaces: mudplaster.webp (rough_plaster_broken, smoothed by hands), mudbrick.webp (clay_block_wall), paintedwood.webp (blue_painted_planks), cane.webp (bamboo_wall), all as photo-surfaces.py does,
# and mudmarks.webp: what years leave on such a wall. Colours, bumps and at half the size how much of it there is, one under another. MARKS in duel/maps/sand/clay.js has their places. All pictures are CC0, the rest is drawn here. Needs numpy and Pillow
import os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

source, out = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'duel', 'maps', 'surfaces')
SURFACES = {'mudplaster': ['rough_plaster_broken', 3, 1024], 'mudbrick': ['clay_block_wall', 1.5, 1024], 'paintedwood': ['blue_painted_planks', 1, 1024], 'cane': ['bamboo_wall', 1.3, 512]}
rnd = np.random.default_rng(23)
num = lambda im: np.asarray(im, np.float32) / 255
pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
photo = lambda id, kind, n: num(Image.open(os.path.join(source, f'{id}_{kind}_1k.jpg')).convert('RGB').resize((n, n), Image.LANCZOS))
blur = lambda a, r: num(pic(a).filter(ImageFilter.GaussianBlur(r)))
soft = lambda a, b, v: (lambda k: k * k * (3 - 2 * k))(np.clip((v - a) / (b - a), 0, 1))
mix = lambda a, b, k: a + (b - a) * k[..., None]
light = lambda v: np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
noise = lambda k, w, h=None: np.asarray(Image.fromarray(rnd.random((max(2, round(k * (h or w) / w)), k)).astype(np.float32)).resize((w, h or w), Image.BICUBIC))
clouds = lambda ks, w, h=None: sum(noise(k, w, h) / 1.7 ** i for i, k in enumerate(ks)) / sum(1 / 1.7 ** i for i in range(len(ks)))
def slope(h, power):                                                 # h = height
    u, v = -np.gradient(h, axis=1) * power, np.gradient(h, axis=0) * power
    return np.stack([u, v], -1)
def bent(bumps, add):                                                # the same bumps on ground that is not flat
    n = bumps * 2 - 1; n = np.concatenate([n[..., :2] / np.maximum(n[..., 2:], 0.2) + add, np.ones(n.shape[:2] + (1,), np.float32)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True) / 2 + 0.5
def write(name, a):
    file = os.path.join(out, name + '.webp'); pic(a).save(file, 'WEBP', quality=80, method=6); print(name, os.path.getsize(file) // 1024, 'KB')

lines = {}
for name, (id, metres, n) in SURFACES.items():
    color, bumps, arm = photo(id, 'diff', n), photo(id, 'nor_gl', n), photo(id, 'arm', n)
    color = color * (0.45 + 0.55 * arm[..., :1])
    if name == 'mudplaster':
        # Hands smoothed it: shallow hollows that repeat with the picture
        y, x = (np.mgrid[0:n, 0:n] + 0.5) / n * 2 * np.pi; h = np.zeros((n, n), np.float32)
        for _ in range(46): a, b = rnd.integers(-9, 10, 2); h += np.sin(a * x + b * y + rnd.random() * 6.3) / max(2.5, np.hypot(a, b)) ** 1.25
        bumps = bent(bumps, slope(h / h.std(), 1.5))
        grey = color.mean(-1, keepdims=True); color = grey + (color - grey) * 0.72      # the tint of a house is seen better
    if name == 'cane': grey = color.mean(-1, keepdims=True); color = grey * np.array([1.12, 1.0, 0.76])
    sheet = np.full((n * 5 // 2, n, 3), 0.5, np.float32)
    sheet[:n], sheet[n:2 * n], sheet[2 * n:, :n // 2] = color, bumps, num(pic(arm).resize((n // 2, n // 2), Image.LANCZOS))[..., 1:2]
    write(name, sheet)
    lines[name] = f"  {name}: {{ metres: {metres}, mean: {[round(float(v), 4) for v in light(np.clip(color, 0, 1)).mean((0, 1))]} }}"

# ---- Marks. C = side of one cell
C = 512
brick, dents = [photo('clay_block_wall', k, 1024) for k in ('diff', 'nor_gl')]
plain = lambda c, w, h: np.broadcast_to(np.array(c, np.float32), (h, w, 3))
flat = lambda w, h: plain((0.5, 0.5, 1), w, h)
def grid(w, h): y, x = np.mgrid[0:h, 0:w]; return (x + 0.5) / w * 2 - 1, (y + 0.5) / h * 2 - 1
rim = lambda x, y: soft(1, 0.95, np.maximum(np.abs(x), np.abs(y)))
def bricks(w, h, at, sag=0.0):                                       # the plaster has fallen off, under it are bricks
    x, y = grid(w, h); wave = clouds([4, 9, 21, 48, 110], w, h) - 0.5
    r = (np.abs(x) ** 2.6 + np.abs(y + sag * x * x) ** 2.6) ** (1 / 2.6) * 1.08 + 1.2 * wave
    hole, coat = soft(0.735, 0.72, r), soft(0.84, 0.825, r + 0.12 * (noise(14, w, h) - 0.5))   # a rougher coat of clay was under the smooth one
    cut = lambda a: np.tile(a, (2, 2, 1))[at[1]:at[1] + h, at[0]:at[0] + w]
    c, b = cut(brick), cut(dents); grey = c.mean(-1, keepdims=True); c = np.clip(c.mean((0, 1)) * 1.18 + (c - c.mean((0, 1))) * 1.45, 0, 1)
    under = plain((0.60, 0.46, 0.31), w, h) * (0.8 + 0.4 * clouds([9, 30, 90], w, h))[..., None]
    drop = lambda m, d: np.clip(np.roll(np.roll(blur(1 - m, d), d, 0), d // 2, 1), 0, 1)              # the edge above throws a shadow
    c = c * (1 - 0.62 * drop(hole, 9))[..., None]; under = under * (1 - 0.4 * drop(coat, 5))[..., None]
    height = 1 - 0.55 * blur(coat, 1.6) - 0.45 * blur(hole, 1.6)
    return mix(under, c, hole), bent(mix(flat(w, h), b, hole), slope(height, 5.5)), np.maximum(coat, 0.22 * soft(1.0, 0.8, r)) * rim(x, y)
def crack(turn, forks, wide):
    k = 3; im = Image.new('L', (C * k, C * k)); d = ImageDraw.Draw(im)
    def go(px, py, a, w, left):
        lean = a
        while left > 0 and 12 < px < C - 12 and 12 < py < C - 12:
            a += rnd.normal(0, turn); a += (lean - a) * 0.12; s = rnd.uniform(4, 11); q = px + np.cos(a) * s, py + np.sin(a) * s
            d.line([px * k, py * k, q[0] * k, q[1] * k], fill=255, width=max(1, int(w * k * rnd.uniform(0.5, 1.5)))); px, py = q; left -= s
            if rnd.random() < forks and w > 0.7: go(px, py, a + rnd.choice([-1, 1]) * rnd.uniform(0.5, 1.2), w * 0.6, left * rnd.uniform(0.2, 0.6))
    go(C * 0.45, 16, np.pi / 2, wide, 600)
    line = num(im.resize((C, C), Image.LANCZOS)); edge = blur(line, 2.5); x, y = grid(C, C)
    return mix(plain((0.60, 0.48, 0.34), C, C), plain((0.12, 0.085, 0.055), C, C), soft(0.12, 0.6, line)), bent(flat(C, C), slope(1 - edge, 7)), np.clip(line * 1.5 + edge * 0.45, 0, 1) * rim(x, y)
def run():                                                           # rain brought clay down from the roof
    x, y = grid(C, C); a = np.zeros((C, C), np.float32)
    for _ in range(26):
        at, w, long = rnd.normal(0, 0.3), rnd.uniform(0.02, 0.11), rnd.uniform(0.5, 1.9)
        a = np.maximum(a, soft(w, w * 0.2, np.abs(x - at - 0.03 * np.sin(y * rnd.uniform(2, 6) + rnd.random() * 6))) * soft(long - 1, long - 1.9, y) * rnd.uniform(0.35, 0.9))
    return plain((0.30, 0.215, 0.14), C, C), flat(C, C), blur(a, 2) * (0.55 + 0.6 * clouds([30, 90], C)) * soft(-1, -0.97, y) * soft(1, 0.75, np.abs(x))
def soot():                                                          # over a lamp or a fire
    x, y = grid(C, C); wide = 0.16 + 0.34 * (1 - y) / 2
    return plain((0.05, 0.04, 0.035), C, C), flat(C, C), soft(1.7, 0, np.abs(x) / wide + 0.5 * (clouds([5, 12], C) - 0.5)) * soft(0.95, 0.55, y) * soft(-1, 0.1, y) * 0.85
def patch():                                                         # mended with fresh clay, the fingers are seen
    x, y = grid(C, C); r = np.hypot(x / 0.9, y / 0.75) + 0.6 * (clouds([4, 9, 24], C) - 0.5); m = soft(0.86, 0.80, r)
    sweep = np.sin((np.hypot(x + 0.9, y - 1.3) + 0.05 * clouds([5, 14], C)) * 74) * 0.5 + 0.5
    return plain((0.66, 0.51, 0.35), C, C) * (0.84 + 0.22 * clouds([7, 40, 120], C) + 0.05 * sweep)[..., None], bent(flat(C, C), slope(sweep * 0.5 + blur(m, 4), 3.2)), m * rim(x, y)
def foot(w, h):                                                      # water rose from the ground and salt ate the plaster
    x, y = grid(w, h); top = 0.10 + 0.9 * (clouds([6, 14, 40, 120], w, h) - 0.5); m = soft(top - 0.02, top + 0.05, y); tide = soft(0.16, 0.0, np.abs(y - top + 0.10))
    c = plain((0.47, 0.345, 0.225), w, h) * (0.7 + 0.6 * clouds([20, 60, 180], w, h))[..., None]; h2 = 1 - blur(m, 2) + 0.35 * clouds([60, 170], w, h)
    return mix(c, plain((0.86, 0.79, 0.68), w, h), tide * (1 - m)), bent(flat(w, h), slope(h2, 4)), np.maximum(m * 0.92, tide * 0.4 * clouds([20, 70], w, h)) * soft(1, 0.8, np.abs(x))
def hands():                                                         # blue hands against the evil eye
    im = Image.new('L', (C * 2, C * 2)); d = ImageDraw.Draw(im)
    for cx, cy, s, t in [(330, 380, 1, -0.12), (700, 330, 0.92, 0.1), (520, 760, 0.8, 0.02)]:
        at = lambda u, v: (cx + s * (u * np.cos(t) - v * np.sin(t)), cy + s * (u * np.sin(t) + v * np.cos(t)))
        def pad(u0, v0, u1, v1, r):
            for k in np.linspace(0, 1, 14): px, py = at(u0 + (u1 - u0) * k, v0 + (v1 - v0) * k); q = r * s * (1 - 0.18 * k); d.ellipse([px - q, py - q, px + q, py + q], fill=255)
        pad(-24, 26, 24, 34, 50); pad(-18, -4, 20, -8, 46)
        for u0, u1, v1, r in [(-50, -66, -128, 17), (-17, -22, -162, 19), (18, 20, -156, 18), (50, 62, -118, 15)]: pad(u0, -48, u1, v1, r)
        pad(-62, 20, -122, -38, 19)
    a = num(im.resize((C, C), Image.LANCZOS)); worn = soft(0.34, 0.56, clouds([12, 40, 110], C))
    return plain((0.12, 0.29, 0.47), C, C), flat(C, C), blur(a, 1.2) * (0.25 + 0.7 * worn)
def chalk():                                                         # somebody counted here
    im = Image.new('L', (C * 2, C * 2)); d = ImageDraw.Draw(im)
    for j in range(4):
        for i in range([4, 3, 4, 2][j]):
            u, v = 130 + i * 205 + rnd.uniform(-9, 9), 150 + j * 200 + rnd.uniform(-9, 9)
            for k in range(4): d.line([u + k * 32 + rnd.uniform(-5, 5), v, u + k * 32 + rnd.uniform(-9, 9), v + 115 + rnd.uniform(-9, 9)], fill=255, width=11)
            d.line([u - 22, v + 92, u + 120, v + 22], fill=255, width=11)
    a = num(im.resize((C, C), Image.LANCZOS))
    return plain((0.90, 0.86, 0.78), C, C), flat(C, C), blur(a, 0.8) * soft(0.3, 0.62, noise(170, C) * 0.6 + noise(50, C) * 0.4) * 0.8

cells = [(0, 0, 2, 2, bricks(2 * C, 2 * C, (100, 40))), (2, 0, 2, 1, bricks(2 * C, C, (400, 300), 0.35)), (2, 1, 1, 1, bricks(C, C, (700, 560))), (3, 1, 1, 1, crack(0.30, 0.06, 1.8)),
         (0, 2, 1, 1, run()), (1, 2, 1, 1, soot()), (2, 2, 1, 1, crack(0.42, 0.14, 1.4)), (3, 2, 1, 1, patch()), (0, 3, 2, 1, foot(2 * C, C)), (2, 3, 1, 1, hands()), (3, 3, 1, 1, chalk())]
N, h = 4 * C, C // 2
sheet = np.full((N * 5 // 2, N, 3), 0.5, np.float32); sheet[2 * N:] = 0
for i, j, w, t, (color, bump, much) in cells:
    a, b = np.s_[j * C:(j + t) * C], np.s_[i * C:(i + w) * C]
    sheet[:N][a, b], sheet[N:2 * N][a, b] = color, mix(flat(w * C, t * C), bump, soft(0, 0.25, much))
    sheet[2 * N + j * h:2 * N + (j + t) * h, i * h:(i + w) * h] = num(pic(much).resize((w * h, t * h), Image.LANCZOS))[..., None]
write('mudmarks', sheet)
lines['mudmarks'] = '  mudmarks: { metres: 1, mean: [1, 1, 1] }'

# Their lines in photos.js, the others stay
file = os.path.join(out, 'photos.js'); text = open(file, encoding='utf-8').read()
old = [l for l in text[text.index('{\n') + 2:text.rindex('\n};')].split('\n') if re.match(r'\s*(\w+)', l)[1] not in lines]
open(file, 'w', encoding='utf-8', newline='\n').write(text[:text.index('{\n') + 2] + ',\n'.join([l.rstrip(',') for l in old] + list(lines.values())) + '\n};\n')
