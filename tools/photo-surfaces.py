# Makes the photographed surfaces of the maps small: python tools/photo-surfaces.py <folder with the 2K JPG of Poly Haven>
# The folder has <id>.Diffuse.jpg, <id>.nor_gl.jpg and <id>.arm.jpg (arm = shade of corners, roughness, metal). Writes duel/maps/surfaces/<name>.webp (colours, bumps and at half the size roughness, one under another) and photos.js with the average colour of each.
# The hospital has surfaces of ambientCG (CC0 too): <id>_Color.jpg, _NormalGL.jpg, _Roughness.jpg and _AmbientOcclusion.jpg of its 1K JPG files, marks() also some _Opacity.jpg, films() X-rays. What is not in the folder stays as it was.
# All together has to stay around 10 MB, an artifact holds 256 MB with the whole game. Needs numpy and Pillow
import io, os, sys
import numpy as np
from PIL import Image, ImageFilter

# name: [id, metres of the picture, turned so that the fibres go along u, pixels]
PHOTOS = {
    'concrete': ['concrete_wall_007', 2.16, False, 1024], 'floor': ['concrete_floor_worn_001', 3, False, 1024], 'rough': ['rough_plasterbrick_05', 1.5, False, 1024],
    'plaster': ['painted_plaster_wall', 2, False, 1024], 'cobble': ['cobblestone_floor_08', 2, False, 1024],
    'sand': ['gravelly_sand', 2.48, False, 1024], 'grass': ['leafy_grass', 2, False, 1024], 'leaves': ['forest_leaves_02', 3, False, 1024],
    'mud': ['brown_mud_03', 1.3, False, 1024], 'asphalt': ['asphalt_02', 3, False, 1024], 'timber': ['rough_wood', 0.5, True, 1024],
    'planks': ['raw_plank_wall', 1.87, False, 1024], 'bark': ['pine_bark', 2, False, 1024], 'parquet': ['herringbone_parquet', 3.4, False, 1024], 'rosewood': ['rosewood_veneer1', 2.43, True, 1024], 'leather': ['leather_red_02', 0.6, False, 512],
    'litter': ['leaves_forest_ground', 2, False, 1024], 'trail': ['rocky_trail', 2, False, 1024], 'mossy': ['mossy_rock', 2, False, 1024], 'iron': ['worn_corrugated_iron', 1.6, False, 1024],
    'chips': ['wood_chips', 1.5, False, 1024], 'pine': ['coated_pine', 1.4, False, 1024], 'falu': ['wood_peeling_paint_weathered', 1.2, False, 1024],
}
AMBIENT = {
    'glazed': ['Tiles133C', 1.8, False, 1024], 'terrazzo': ['Tiles040', 2.4, False, 1024], 'checker': ['Tiles012', 1.6, False, 1024], 'speckled': ['Terrazzo001', 1.2, False, 1024],
    'peeling': ['PaintedPlaster015', 2.6, False, 1024], 'panels': ['OfficeCeiling001', 3.6, False, 1024], 'enamel': ['PaintedMetal012', 1.8, False, 1024],
    'marble': ['Marble004', 2, False, 1024], 'blackmarble': ['Marble017', 2, False, 512], 'travertine': ['Travertine009', 1.6, False, 1024], 'veneer': ['Wood048', 1.5, False, 1024], 'wallpaint': ['Plaster001', 2, False, 512],
    'cast': ['Concrete002', 2, False, 1024], 'screed': ['Concrete034', 2, False, 1024],
    'linen': ['Fabric036', 0.35, False, 512], 'knit': ['Fabric018', 0.16, False, 512], 'hide': ['Leather028', 0.7, False, 512], 'pile': ['Carpet012', 1, False, 512],
}
SLABS = {'marble', 'blackmarble'}               # cut into 2 x 2 slabs, each one a different part of the stone, with thin joints
GREY = {'linen', 'knit', 'hide', 'pile', 'wallpaint'}   # only light and dark, their colour is the tint of the thing
CALM = {'enamel': 0.42, 'speckled': 0.5, 'veneer': 0.6}   # these are shown with only a part of their contrast, on things of every colour it would be too much
WOOD = {'pine': [0.80, 0.63, 0.43], 'chips': [0.78, 0.61, 0.40]}   # fresh wood without varnish: only light and dark are taken, and what is dark is redder
PAINT = {'falu': [0.40, 0.105, 0.075]}   # its paint gets this colour, the bare wood under it stays
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'duel', 'maps', 'surfaces')
source, total, lines = sys.argv[1], 0, []
light = lambda v: np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)

def read(id, kind, size, turned):
    file = os.path.join(source, f'{id}.{kind}.jpg')
    if not os.path.exists(file): file = os.path.join(source, f'{id}_{({"Diffuse": "diff"}).get(kind, kind)}_1k.jpg')   # the 1K files have other names
    if id in [a[0] for a in AMBIENT.values()]:
        other = lambda k: os.path.join(source, f'{id}_{k}.jpg')
        if kind == 'arm':   # put together from two pictures
            grey = lambda f: np.asarray(Image.open(f).convert('L').resize((size, size), Image.LANCZOS), np.float32) / 255 if os.path.exists(f) else np.ones((size, size), np.float32)
            return np.stack([grey(other('AmbientOcclusion')), grey(other('Roughness')), np.zeros((size, size), np.float32)], -1)
        file = other({'Diffuse': 'Color', 'nor_gl': 'NormalGL'}[kind])
    if not os.path.exists(file): return None
    a = np.asarray(Image.open(file).convert('RGB').resize((size, size), Image.LANCZOS), np.float32) / 255
    return np.rot90(a) if turned else a

def write(name, a, quality):
    global total
    b = io.BytesIO()
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(b, 'WEBP', quality=quality, method=6)
    open(os.path.join(here, name + '.webp'), 'wb').write(b.getvalue())
    total += len(b.getvalue())
    return len(b.getvalue()) // 1024

# Nine marks people and water leave, 3 x 3: colours = how much of it there is, bumps = its thickness. Two walls water ran down, one pipe, two of dirt, a hand, something wiped, splashes, a pool
def marks():
    n, names = 512, ['Leaking001', 'Leaking004', 'Leaking010C', 'SurfaceImperfections015', 'SurfaceImperfections014', 'Fingerprints004', 'Smear001', 'SurfaceImperfections012']
    file = lambda a: os.path.join(source, f'{a}_{"Color" if a == "Smear001" else "Opacity"}.jpg')
    if not all(os.path.exists(file(a)) for a in names): return None
    soft = lambda a, b, v: (lambda k: k * k * (3 - 2 * k))(np.clip((v - a) / (b - a), 0, 1))
    y, x = (np.mgrid[0:n, 0:n] + 0.5) / n * 2 - 1
    rnd, cells = np.random.default_rng(5), []
    noise = lambda k: np.asarray(Image.fromarray(rnd.random((k, k)).astype(np.float32)).resize((n, n), Image.BICUBIC))
    uneven = 0.5 * noise(4) + 0.3 * noise(9) + 0.2 * noise(22)
    r = np.hypot(x, y)
    for i, a in enumerate(names):
        c = np.asarray(Image.open(file(a)).convert('L').resize((n, n), Image.LANCZOS), np.float32) / 255
        if i < 2: c = c * soft(1, 0.55, np.abs(x) + 0.5 * (uneven - 0.5)) * soft(-1, -0.9, y)
        elif i in (3, 4): c = soft(0.12, 0.75, c) * soft(1.0, 0.25, r + 0.9 * (uneven - 0.5))
        elif i == 6: c = soft(0.04, 0.42, c)
        elif i == 7: c = soft(0.3, 0.6, c) * soft(0.98, 0.5, r + 0.5 * (uneven - 0.5))
        cells.append(c * soft(1, 0.95, np.maximum(np.abs(x), np.abs(y))))
    pool = soft(0.60, 0.56, r + 0.75 * (uneven - 0.5))
    for _ in range(46):
        a, d, q = rnd.random() * 6.3, rnd.uniform(0.6, 0.93), rnd.uniform(0.006, 0.03)
        pool = np.maximum(pool, soft(q, q * 0.75, np.hypot(x - np.cos(a) * d, (y - np.sin(a) * d) * rnd.uniform(0.7, 1.3))))
    cells.append(pool)
    whole = np.block([[cells[j * 3 + i] for i in range(3)] for j in range(3)])
    small = np.asarray(Image.fromarray((whole * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)), np.float32) / 255
    u, v = -np.gradient(small, axis=1) * 9, np.gradient(small, axis=0) * 9
    l = np.sqrt(u * u + v * v + 1)
    sheet = np.full((n * 3 * 5 // 2, n * 3, 3), 0.5, np.float32)
    sheet[:n * 3], sheet[n * 3:n * 6] = whole[..., None] ** (1 / 2.2), np.stack([u / l, v / l, 1 / l], -1) / 2 + 0.5
    return sheet

# X-rays on a lamp in the hospital, 2 x 2: chest, skull, hand and a sheet with twelve slices of a head. All CC0 from Wikimedia Commons: "Normal posteroanterior (PA) chest radiograph (X-ray)" as xray-chest.jpg,
# "Chevallet fracture - x-ray lateral view of skull and neck" as xray-skull.jpg, "X-ray of normal hand by dorsoplantar projection" as xray-hand.jpg and "CT of a normal brain, axial 30, 28 ... 8" as ct-00.png to ct-11.png. Only the colours are used
def films():
    n, wide = 768, 0.42 / 0.52   # a film is 42 x 52 cm, squeezed into a square here
    if not os.path.exists(os.path.join(source, 'xray-chest.jpg')): return None
    grey = lambda f, box=None: np.asarray(Image.open(os.path.join(source, f)).convert('L').crop(box) if box else Image.open(os.path.join(source, f)).convert('L'), np.float32) / 255
    fit = lambda a: np.clip(np.asarray(Image.fromarray(a).resize((n, n), Image.BICUBIC)), 0, 1)
    soften = lambda a, r: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
    level = lambda a, lo, hi, bend=1: np.clip((a - lo) / (hi - lo), 0, 1) ** bend
    chest = grey('xray-chest.jpg'); side = int((chest.shape[1] - chest.shape[0] * wide) / 2)
    skull = grey('xray-skull.jpg', (12, 10, 494, 552)); yy, xx = np.mgrid[0:542, 0:482]; skull[xx > 477 - yy * 0.03] = 0.1;   # a frame was around it
    skull = np.pad(skull, ((int((skull.shape[1] + 12) / wide) - skull.shape[0], 0), (0, 12)), constant_values=0.1)
    skull = soften(fit(skull), 1.6)   # it was taken from a screen, its lines go away
    hand = grey('xray-hand.jpg')[:1330]; more = int(hand.shape[0] * wide - hand.shape[1]) // 2; hand = np.pad(hand, ((0, 0), (more, more)), mode='edge')
    heads = np.zeros((1300, 1050), np.float32)
    for i in range(12):
        head = Image.fromarray(grey(f'ct-{i:02}.png', (6, 22, 326, 424))).resize((239, 300), Image.LANCZOS)
        heads[20 + i // 3 * 320:, 65 + i % 3 * 340:][:300, :239] = np.asarray(head)
    rnd, y, x = np.random.default_rng(3), *np.mgrid[0:n, 0:n] / n
    cells = []
    for a in [level(chest[:, side:-side], 0.12, 0.96, 1.25), level(skull, 0.1, 0.97, 1.15), level(hand, 0.13, 0.92, 1.1), level(heads, 0, 1)]:
        a = fit(a.astype(np.float32)) + soften(rnd.normal(0.5, 0.05, (n, n)), 0.7) - 0.5
        a = 0.045 + 0.9 * np.clip(a, 0, 1)                                    # even black film lets some light through
        a = a * (1 - 0.22 * ((x - 0.5) ** 2 + (y - 0.45) ** 2) / 0.5)         # the tubes behind it shine the most in the middle
        edge = np.minimum(np.minimum(x, 1 - x) * wide, np.minimum(y, 1 - y))  # an unexposed rim
        a = np.where(edge < 0.012, 0.05, a)
        cells.append(np.stack([a ** 1.12 * 0.93, a ** 1.02 * 0.985, a ** 0.92], -1))   # films have a blue base
    sheet = np.full((n * 5, n * 2, 3), 0.5, np.float32)
    sheet[:n * 2] = np.vstack([np.hstack(cells[:2]), np.hstack(cells[2:])])
    return sheet

known = {l.split(':')[0].strip(): l.rstrip().rstrip(',') for l in open(os.path.join(here, 'photos.js'), encoding='utf-8') if l.startswith('  ')}
for name, (id, metres, turned, size) in {**PHOTOS, **AMBIENT}.items():
    if read(id, 'nor_gl', 8, False) is None:
        if name in known: lines.append(known[name])
        continue
    color, bumps, arm = read(id, 'Diffuse', size, turned), read(id, 'nor_gl', size, turned), read(id, 'arm', size // 2, turned)
    if turned: bumps = np.stack([1 - bumps[..., 1], bumps[..., 0], bumps[..., 2]], -1)   # what went to the right goes up now
    if name in SLABS:
        half, rnd = size // 2, np.random.default_rng(8)
        whole, dents = read(id, 'Diffuse', half * 3 // 2, False), read(id, 'nor_gl', half * 3 // 2, False)
        color, bumps = np.zeros((size, size, 3), np.float32), np.zeros((size, size, 3), np.float32)
        for k in range(4):
            at, off, turn = np.s_[k // 2 * half:(k // 2 + 1) * half, k % 2 * half:(k % 2 + 1) * half], rnd.integers(0, half * 3 // 2, 2), 2 * (k % 2)
            color[at] = np.rot90(np.roll(whole, off, (0, 1))[:half, :half], turn) * rnd.uniform(0.94, 1.0)
            flat = np.roll(dents, off, (0, 1))[:half, :half]; bumps[at] = flat if not turn else np.rot90(np.stack([1 - flat[..., 0], 1 - flat[..., 1], flat[..., 2]], -1), 2)
        d = np.abs((np.arange(size) + 0.5) % half - half / 2) - half / 2 + size / 1024 * 1.6; joint = np.clip(np.maximum(d[None, :], d[:, None]) * 1024 / size, 0, 1)[..., None]
        color = color * (1 - joint) + np.array([0.42, 0.39, 0.35]) * joint * color.mean() ** 0.5
        arm[..., 1] = np.clip(arm[..., 1], 0.12, 1)
    if name in WOOD and color is not None: k = color.mean(-1, keepdims=True); k = k / k.mean(); color = np.array(WOOD[name]) * k ** (np.array([0.8, 1.05, 1.35]) * (0.75 if name == 'pine' else 0.5))
    if name in PAINT and color is not None:
        bare = np.clip(((color[..., 0] - color[..., 2]) - 0.03) / 0.12, 0, 1)[..., None]; grey = color.mean(-1, keepdims=True)
        color = np.array(PAINT[name]) * (0.35 + 0.65 * grey / grey.mean()) * (1 - bare) + (grey + (color - grey) * 0.45) * 0.9 * bare
    if name in GREY and color is not None: grey = color.mean(-1, keepdims=True); color = np.clip(np.repeat((1 + (grey / grey.mean() - 1) * (0.4 if name == 'pile' else 1)) * 0.72, 3, -1), 0, 1)
    mean, sheet = None, np.full((size * 5 // 2, size, 3), 0.5, np.float32)
    if color is not None:
        shade = read(id, 'arm', size, turned)[..., :1]
        color = color * (0.45 + 0.55 * shade)
        if name in CALM: color = color.mean((0, 1)) + (color - color.mean((0, 1))) * CALM[name]
        mean = [round(float(v), 4) for v in light(color).mean((0, 1))]
        sheet[:size] = color
    sheet[size:2 * size], sheet[2 * size:, :size // 2] = bumps, arm[..., 1:2]
    kb = write(name, sheet, 80)
    lines.append(f"  {name}: {{ metres: {metres}, mean: {mean or 'null'} }}")
    print(name, kb, 'KB', mean, 'rough', round(float(arm[..., 1].mean()), 2))
sheet = marks()
if sheet is not None: print('marks', write('marks', sheet, 80), 'KB')
if sheet is not None or 'marks' in known: lines.append('  marks: { metres: 1, mean: [1, 1, 1] }')
sheet = films()
if sheet is not None: print('films', write('films', sheet, 80), 'KB')
if sheet is not None or 'films' in known: lines.append('  films: { metres: 1, mean: [1, 1, 1] }')
lines += [known[k] for k in ('posters', 'posters2') if k in known]   # made by tools/posters
if 'writing' in known: lines.append('  writing: { metres: 1, mean: [1, 1, 1] }')   # made by blood-writing.py
if 'cement' in known: lines.append('  cement: { metres: 1, mean: [1, 1, 1] }')   # made by cement-marks.py
lines += [known[k] for k in ('mudplaster', 'mudbrick', 'paintedwood', 'cane', 'mudmarks') if k in known]   # made by adobe.py
open(os.path.join(here, 'photos.js'), 'w', encoding='utf-8', newline='\n').write('// Written by tools/photo-surfaces.py. metres = size of the picture, mean = its average colour as light\nexport const PHOTOS = {\n' + ',\n'.join(lines) + '\n};\n')
print(round(total / 1e6, 2), 'MB')
