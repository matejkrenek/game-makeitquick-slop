# Draws what grows and lies around the Sawmill from photographs: python tools/sawmill/leaves.py <folder with the 1K JPG files of ambientCG>
# Needs LeafSet007, 008, 019, 028, Foliage001, 006 and TreeEnd001 to 005 (CC0), each with _Color.jpg and _Opacity.jpg, numpy, scipy and Pillow. TreeEnd001 may be the 4K one
# Writes duel/maps/surfaces/sawmill-leaves.webp, 2048 x 2048 with a see-through background: a bough of a spruce, a twig of a beech, a twig of a maple (1024 x 1024 each, they grow from the middle of the lower edge),
# a tuft of grass (1024 x 512) and eight single leaves (256 x 256 each), and sawmill-ends.webp: four ends of logs, 512 x 512 each. Where everything is says duel/maps/sawmill/pictures.js
import glob, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

source, here = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'duel', 'maps', 'surfaces')
rnd = np.random.default_rng(12)
find = lambda id, kind: glob.glob(os.path.join(source, f'{id}*_{kind}.jpg'))[0]

# The things on one picture, each cut out on its own, larger ones first
def cut(id, least=1500):
    color, mask = (np.asarray(Image.open(find(id, k)).convert(m)) for k, m in (('Color', 'RGB'), ('Opacity', 'L')))
    label, n = ndimage.label(mask > 90)
    out = []
    for i, box in enumerate(ndimage.find_objects(label)):
        if (label[box] == i + 1).sum() < least: continue
        alpha = np.where(ndimage.binary_dilation(label[box] == i + 1, iterations=2), mask[box], 0)
        out.append(Image.fromarray(np.dstack([color[box], alpha]).astype(np.uint8), 'RGBA'))
    return sorted(out, key=lambda a: -a.width * a.height)

def toned(im, mul, add=0):
    a = np.asarray(im).astype(np.float32)
    a[..., :3] = np.clip(a[..., :3] * mul + add, 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')

# Puts a picture whose stalk is at its left (or right) end so that the stalk is at x, y and it goes the way `a`, 0 = to the right, up is negative
def put(sheet, im, x, y, a, long, light=1.0, stalk='left', thin=1.0):
    if stalk == 'right': im = im.transpose(Image.FLIP_LEFT_RIGHT)
    k = long / im.width
    im = toned(im.resize((max(2, int(long)), max(2, int(im.height * k * thin))), Image.LANCZOS), light)
    r = int(np.hypot(im.width, im.height)) + 2
    whole = Image.new('RGBA', (2 * r, 2 * r))
    whole.paste(im, (r, r - im.height // 2))
    whole = whole.rotate(-np.degrees(a), Image.BICUBIC)
    sheet.alpha_composite(whole, (max(0, int(x - r)), max(0, int(y - r))), (max(0, -int(x - r)), max(0, -int(y - r))))

def line(sheet, points, w, color):
    ImageDraw.Draw(sheet).line([tuple(p) for p in points], fill=color, width=int(max(2, w)), joint='curve')

def spruce(n=1024):
    sprigs, s, stem = cut('LeafSet019', 6000), Image.new('RGBA', (n, n)), []
    for k in np.linspace(0, 1, 24): stem.append((n / 2 + 12 * np.sin(k * 4), n * (0.995 - 0.9 * k)))
    line(s, stem, 13, (74, 57, 42, 255))
    for i in range(23):
        k = i / 23; x, y = stem[int(k * 23)]
        for side in (-1, 1):
            reach = n * 0.47 * (1 - 0.72 * k ** 1.5) * min(1, 0.55 + k * 2.4) * rnd.uniform(0.72, 1.06); a = -np.pi / 2 + side * (1.12 - 0.32 * k)
            tip = (x + np.cos(a) * reach * 0.62, y + np.sin(a) * reach * 0.62)
            line(s, [(x, y), tip], 5, (84, 64, 44, 255))
            for j, q in enumerate((0.12, 0.34, 0.58)):
                u, v = x + np.cos(a) * reach * q, y + np.sin(a) * reach * q
                for t in (-1, 1): put(s, sprigs[rnd.integers(len(sprigs))], u, v, a + t * rnd.uniform(0.35, 0.65), reach * 0.36, rnd.uniform(0.38, 0.85), 'right')
            put(s, sprigs[rnd.integers(len(sprigs))], x + np.cos(a) * reach * 0.52, y + np.sin(a) * reach * 0.52, a, reach * 0.48, rnd.uniform(0.7, 1.3), 'right')
    for i in range(1, 23):   # over the stem
        for t in (-1, 1): put(s, sprigs[rnd.integers(len(sprigs))], *stem[i], -np.pi / 2 + t * rnd.uniform(0.25, 0.6), n * 0.15, rnd.uniform(0.7, 1.05), 'right')
    put(s, sprigs[0], *stem[-3], -np.pi / 2, n * 0.17, 1.1, 'right')
    # Greener blue than a cypress, and paler
    a = np.asarray(s).astype(np.float32); grey = a[..., :3].mean(-1, keepdims=True)
    a[..., :3] = np.clip((grey + (a[..., :3] - grey) * 0.62) * [1.06, 1.05, 1.12] + 6, 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')

def broad(leaves, long, bark, n=1024, turn=0.7):
    s, spots = Image.new('RGBA', (n, n)), []
    def shoot(x, y, a, l, deep):
        u, v = x + np.cos(a) * l, y + np.sin(a) * l
        line(s, [(x, y), (u, v)], 3 + deep * 3, bark)
        for d in np.arange(l * 0.18, l, long * 0.42):
            for t in (-1, 1): spots.append((x + np.cos(a) * d, y + np.sin(a) * d, a + t * rnd.uniform(0.35, 1.25)))
        spots.append((u, v, a))
        if deep:
            for i in range(1, 8): shoot(x + np.cos(a) * l * i / 7.4, y + np.sin(a) * l * i / 7.4, a + (1 if i % 2 else -1) * rnd.uniform(0.55, 0.55 + turn * 0.6), l * rnd.uniform(0.46, 0.62), deep - 1)
    shoot(n / 2, n * 0.99, -np.pi / 2, n * 0.56, 2)
    keep = [p for p in spots if 60 < p[0] < n - 60 and 70 < p[1]]
    for i in rnd.permutation(len(keep))[:620]:
        x, y, a = keep[i]
        put(s, leaves[rnd.integers(len(leaves))], x, y, a, long * rnd.uniform(0.75, 1.2), rnd.uniform(0.62, 1.05), thin=rnd.uniform(0.6, 1))
    return s

def grass(w=1024, h=512):
    blades = [toned(b.rotate(90, expand=True), 1) for b in cut('Foliage001', 1500) + cut('Foliage006', 1200) if b.height > b.width * 1.6]
    s = Image.new('RGBA', (w, h))
    for i in range(300):
        b = blades[rnd.integers(len(blades))]; long = h * rnd.uniform(0.35, 0.93) * (0.75 + 0.25 * np.sin(i)); x = rnd.uniform(0.06, 0.94) * w
        old = np.array([1.75, 1.05, 1.3]) if rnd.random() < 0.38 else np.array([1.1, 0.95, 1.0])   # some have dried up
        put(s, toned(b, old), x, h + 4, -np.pi / 2 + np.clip(rnd.normal(0, 0.24), -0.5, 0.5), long, rnd.uniform(0.6, 1.1), thin=0.42)
    return s

# The colour of the nearest leaf also where nothing is seen, otherwise small copies of the picture get dark rims
def filled(s):
    a = np.asarray(s).copy(); near = ndimage.distance_transform_edt(a[..., 3] < 128, return_distances=False, return_indices=True)
    a[..., :3] = a[near[0], near[1], :3]
    return Image.fromarray(a, 'RGBA')

beech, maple, old = cut('LeafSet007'), cut('LeafSet028'), cut('LeafSet008')
sheet = Image.new('RGBA', (2048, 2048))
sheet.paste(spruce(), (0, 0))
sheet.paste(broad([toned(l, 0.92) for l in beech] * 2 + old[:3], 84, (92, 74, 58, 255)), (1024, 0))
sheet.paste(broad(maple, 128, (84, 62, 48, 255)), (0, 1024))
sheet.paste(grass(), (1024, 1024))
for i, l in enumerate([old[0], old[2], beech[1], old[4], maple[0], maple[3], maple[7], maple[10]]):
    k = 236 / max(l.size); l = l.resize((int(l.width * k), int(l.height * k)), Image.LANCZOS)
    sheet.paste(l, (1024 + i % 4 * 256 + (256 - l.width) // 2, 1536 + i // 4 * 256 + (256 - l.height) // 2))
filled(sheet).save(os.path.join(here, 'sawmill-leaves.webp'), quality=82, alpha_quality=85, method=6, exact=True)

ends = Image.new('RGB', (1024, 1024))
for i, id in enumerate(['TreeEnd001', 'TreeEnd002', 'TreeEnd003', 'TreeEnd005']):
    color, mask = Image.open(find(id, 'Color')).convert('RGB'), np.asarray(Image.open(find(id, 'Opacity')).convert('L').resize((1024, 1024))) > 128
    y, x = np.where(mask); im = np.asarray(color.resize((1024, 1024), Image.LANCZOS)).copy(); near = ndimage.distance_transform_edt(~mask, return_distances=False, return_indices=True)
    im = Image.fromarray(im[near[0], near[1]]).crop((x.min(), y.min(), x.max(), y.max())).resize((512, 512), Image.LANCZOS)
    ends.paste(im, (i % 2 * 512, i // 2 * 512))
ends.save(os.path.join(here, 'sawmill-ends.webp'), quality=82, method=6)
for f in ('leaves', 'ends'): print(f, os.path.getsize(os.path.join(here, f'sawmill-{f}.webp')) // 1024, 'KB')
