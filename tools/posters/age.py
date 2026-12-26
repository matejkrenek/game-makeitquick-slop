# python tools/posters/age.py <folder of draw.mjs>   makes duel/maps/surfaces/posters.webp, posters2.webp and posters3.webp: every paper gets creases, stains, torn corners and tape, every sign of metal chips, rust and screws.
# The picture is as photoSurface() wants it: colours, bumps, roughness, one under another. Papers are 4 in a row, three rows, under them drawings of children, 5 in a row, two rows. In the second picture are 30 papers, 6 in a row, in the third one 6 large ones pasted on walls, 3 in a row, see arena/maps/tower/posters.js. All squeezed into a square, see sheet() in arena/maps/hospital-pictures.js
import os, sys
import numpy as np
from PIL import Image, ImageFilter

SIZE, MORE = 2560, 3000
BIG = ['eyes', 'smoking', 'calendar', 'voltage', 'danger', 'pills', 'scale', 'grass', 'stare', 'straftat', 'mac', 'gold']
SMALL = ['house', 'family', 'monster', 'dino', 'bed', 'rainbow', 'cat', 'needle', 'robot']
SECOND = ['skill', 'mewing', 'wifi', 'milk', 'energy', 'jab', 'aura', 'delulu', 'rizz', 'rot', 'legday', 'hydrate', 'kidney', 'bitr', 'reviews', 'wanted', 'film', 'basement', 'band', 'ai', 'shrimp', 'paylater', 'diploma', 'employee', 'menu', 'slivovice', 'bite', 'parking', 'fire', 'feed']
THIRD = ['mayor', 'hugs', 'puppy', 'perfume', 'flip', 'fashion']      # pasted on: no tape, seams between the sheets they came in
PLATES = {'smoking', 'voltage', 'danger', 'bite', 'parking', 'fire', 'feed'}
DULL = {'eyes', 'calendar', 'wifi', 'aura', 'wanted', 'diploma', 'menu'}      # paper that does not shine
FOLDED = {'eyes': (1, 1), 'pills': (1, 2), 'grass': (1, 1), 'mac': (1, 2), 'stare': (0, 1), 'straftat': (1, 1), 'house': (1, 0), 'dino': (0, 1), 'needle': (1, 1), 'monster': (1, 1),
    'skill': (0, 1), 'mewing': (1, 1), 'wifi': (1, 1), 'milk': (0, 2), 'jab': (1, 2), 'aura': (0, 2), 'rizz': (1, 0), 'rot': (1, 1), 'legday': (1, 1), 'kidney': (0, 1), 'reviews': (1, 1), 'wanted': (1, 1), 'film': (1, 2), 'band': (1, 1), 'shrimp': (0, 1), 'employee': (1, 0), 'slivovice': (1, 1), **{n: (1, 2) for n in THIRD}}
source, here = sys.argv[1], os.path.dirname(os.path.abspath(__file__))
to = os.path.join(here, '..', '..', 'duel', 'maps', 'surfaces')

def soft(a, r):
    lo, hi = float(a.min()), float(a.max()) or 1; k = max(hi - lo, 1e-6)
    return np.asarray(Image.fromarray(((a - lo) / k * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255 * k + lo
def noise(rnd, h, w, cell, octaves=4):
    out, total = np.zeros((h, w), np.float32), 0
    for o in range(octaves):
        c = max(1.5, cell / 2 ** o); g = rnd.random((int(h / c) + 3, int(w / c) + 3)).astype(np.float32)
        out += np.asarray(Image.fromarray(g).resize((w, h), Image.BICUBIC)) * 0.5 ** o; total += 0.5 ** o
    return out / total
step = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
over = lambda under, colour, a: under * (1 - a[..., None]) + np.asarray(colour, np.float32) * a[..., None]

def aged(name, seed):
    im = Image.open(os.path.join(source, name + '.png')).convert('RGBA'); small = name in SMALL
    W, H = (480, 640) if small else (900, 1200)
    rnd, plate, glued = np.random.default_rng(seed), name in PLATES, name in THIRD
    rim = 0 if plate or glued else round(W * 0.03)      # room around for the tape
    art = np.asarray(im.resize((W - 2 * rim, H - 2 * rim), Image.LANCZOS), np.float32) / 255
    c = np.ones((H, W, 3), np.float32) * art[4:30, 4:30, :3].mean((0, 1)); c[rim:H - rim, rim:W - rim] = art[..., :3]
    a = np.zeros((H, W), np.float32); a[rim:H - rim, rim:W - rim] = art[..., 3]
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); u, v = (x - rim) / (W - 2 * rim), (y - rim) / (H - 2 * rim)
    edge = np.minimum(np.minimum(x - rim, W - rim - x), np.minimum(y - rim, H - rim - y)) / W   # from the edge of the paper, in shares of its width
    big, fine, grain = noise(rnd, H, W, W / 3), noise(rnd, H, W, W / 14), noise(rnd, H, W, 3, 2)
    height = np.zeros((H, W), np.float32)      # in pixels
    if plate:
        rough = 0.32 + 0.25 * fine
        # Chipped enamel at the edge and where something has hit it, rust in it and running down from it
        hits = np.zeros((H, W), np.float32)
        for _ in range(9): p, q, r = rnd.random() * W, rnd.random() * H, rnd.uniform(0.008, 0.03) * W; hits = np.maximum(hits, 1 - np.hypot(x - p, y - q) / r / (0.6 + 0.9 * fine))
        screws = [(0.075, 0.056), (0.925, 0.056), (0.075, 0.944), (0.925, 0.944)]
        near = np.min([np.hypot(x - p * W, y - q * H) for p, q in screws], 0) / W
        chip = np.clip(np.maximum(step(0.0, 0.1, hits), step(0.028, 0.0, edge - 0.034 * (fine - 0.35) * step(0.45, 0.7, big))), 0, 1); chip = step(0.35, 0.6, chip); ring = np.clip(soft(chip, 4) * 1.7, 0, 1)
        run = np.zeros_like(chip); drip = noise(rnd, 1, W, 9, 3)[0]
        for k in range(1, 26): run = np.maximum(run, np.roll(chip, k * 5, 0) * (1 - k / 26))
        run = soft(run, 2) * step(0.45, 0.75, drip)[None, :]
        for p, q in screws: run = np.maximum(run, np.exp(-((x - p * W) / (0.008 * W)) ** 2) * step(0, 0.01 * H, y - q * H) * step(0.13 * H, 0.0, y - q * H) * 0.7)
        c = c * (0.86 + 0.2 * big)[..., None]; c = over(c, [0.36, 0.17, 0.07], np.clip(run * 0.65 + (ring - chip).clip(0) * 0.45, 0, 1)); c = over(c, [0.24, 0.12, 0.06], chip * 0.92) * (1 - 0.35 * chip * grain)[..., None]
        c = over(c, [0.2, 0.17, 0.13], step(0.52, 0.8, fine * 0.6 + big * 0.4) * 0.3 + step(0.05, 0, edge) * 0.25)
        for _ in range(16):      # scratches
            p, q, t, l = rnd.random() * W, rnd.random() * H, rnd.uniform(-0.6, 0.6), rnd.uniform(0.05, 0.25) * W; d, e = (x - p) * -np.sin(t) + (y - q) * np.cos(t), (x - p) * np.cos(t) + (y - q) * np.sin(t)
            c = over(c, [0.78, 0.76, 0.7], np.exp(-(d / 0.8) ** 2) * step(l, l * 0.7, np.abs(e)) * step(0.4, 0.55, grain) * 0.55)
        height -= 2.4 * soft(chip, 1); height += 5 * step(0.012, 0.0, edge) * -1; rough = rough + 0.5 * chip + 0.25 * run
        head = step(0.0185, 0.0165, near); c = over(c, [0.05, 0.04, 0.03], step(0.027, 0.017, near) * 0.6)
        for p, q in screws:
            t = rnd.random() * 3; d = np.abs((x - p * W) * np.sin(t) + (y - q * H) * np.cos(t)) / W; m = np.hypot(x - p * W, y - q * H) / W < 0.03; slot = step(0.0032, 0.0022, d) * head * m; c = np.where((head * m)[..., None] > 0.5, (np.asarray([0.5, 0.49, 0.46]) * (0.75 + 0.4 * fine[..., None])) * (1 - 0.75 * slot[..., None]), c); height += np.sqrt(np.clip(1 - (near / 0.0185) ** 2, 0, 1)) * m * 7 - slot * 4
        height += 3 * soft(big, 20)
    else:
        rough = np.full((H, W), 0.78 if small or name in DULL else 0.42, np.float32)
        # Folds: the ink has cracked along them
        for n, along, size in ((FOLDED.get(name, (0, 0))[0], u, W), (FOLDED.get(name, (0, 0))[1], v, H)):
            for k in range(n): d = (along - (k + 1) / (n + 1) + 0.0016 * (fine - 0.5)) * size; crack = np.exp(-(d / 1.3) ** 2) * step(0.36, 0.6, grain + 0.35 * fine); c = over(c, [0.93, 0.91, 0.85], crack * 0.75); c *= (1 - 0.14 * np.exp(-((d - 5) / 5) ** 2))[..., None]; height += 7 * np.exp(-np.abs(d) / 9) * (1 if k % 2 else -1); rough += 0.25 * np.exp(-(d / 4) ** 2)
        # Crumpled a little: ridges between flat pieces
        for _ in range(9 if small else 12):
            p, q, t, l = rnd.random() * W, rnd.random() * H, rnd.random() * np.pi, rnd.uniform(0.12, 0.42) * W; d, e = (x - p) * -np.sin(t) + (y - q) * np.cos(t), (x - p) * np.cos(t) + (y - q) * np.sin(t); at = step(l, l * 0.4, np.abs(e)); d = d + 9 * (big - 0.5); height += rnd.choice([-1, 1]) * 3.2 * np.exp(-np.abs(d) / 11) * at; c = over(c, [0.95, 0.93, 0.87], np.exp(-(d / 1.0) ** 2) * at * step(0.45, 0.62, grain) * 0.4)
        height += 5 * soft(big, 14) + 0.5 * grain
        # Old paper: yellow, browner at the edge, stains of water with a rim
        c = c * (np.array([1, 0.965, 0.87]) * (0.9 + 0.12 * big)[..., None]) ; c = over(c, [0.42, 0.32, 0.18], step(0.09, 0.0, edge + 0.05 * (fine - 0.5)) * 0.3)
        for _ in range(3): p, q, r = rnd.random() * W, rnd.choice([rnd.uniform(0, 0.2), rnd.uniform(0.75, 1)]) * H, rnd.uniform(0.09, 0.22) * W; d = np.hypot(x - p, y - q) / r + 0.9 * (fine - 0.5); c = over(c, [0.38, 0.27, 0.13], (step(1, 0.93, d) * 0.12 + np.exp(-((d - 0.97) / 0.028) ** 2) * 0.3)); rough += 0.1 * step(1, 0.9, d)
        spots = step(0.7, 0.82, noise(rnd, H, W, 11, 3)) * step(0.52, 0.72, big); c = over(c, [0.3, 0.22, 0.12], spots * 0.3); c = over(c, [0.16, 0.13, 0.1], step(0.6, 0.85, fine) * 0.12)
        # Edges are worn, a corner or two are gone
        gone = edge < 0.022 * noise(rnd, H, W, 34, 4) ** 2 * step(0.42, 0.62, big) - 0.0006; torn = rnd.permutation(4)[:rnd.integers(1, 3)]
        lift = np.zeros_like(height)
        for k in range(4):
            p, q = (u if k % 2 == 0 else 1 - u) * W, (v if k < 2 else 1 - v) * H; s = p * rnd.uniform(0.7, 1.4) + q
            if k in torn: r = rnd.uniform(0.045, 0.1) * W; d = s - r + 16 * (fine - 0.5) + 5 * (grain - 0.5); gone |= d < 0; c = over(c, [0.95, 0.93, 0.87], step(7, 4, d) * (d >= 0)); height += 2 * step(7, 0, d)
        a[gone] = 0
        # Tape over the corners that are left, pins for drawings
        for k in range(4):
            if k in torn or glued: continue
            p, q = (rim if k % 2 == 0 else W - rim), (rim if k < 2 else H - rim); t = (0.785 if k in (1, 2) else -0.785) + rnd.uniform(-0.25, 0.25); d, e = (x - p) * -np.sin(t) + (y - q) * np.cos(t), (x - p) * np.cos(t) + (y - q) * np.sin(t); wide, long = (0.036 * W, 0.105 * W)
            tape = (np.abs(d) < wide) & (np.abs(e) < long + 3 * np.sign(np.sin(d * 1.1))); film = [0.80, 0.70, 0.45] if (seed + k) % 3 else [0.86, 0.84, 0.76]
            k1 = 0.62 + 0.25 * fine; c = np.where((tape & (a > 0.5))[..., None], c * (1 - k1[..., None]) + np.asarray(film) * k1[..., None], np.where(tape[..., None], np.asarray(film) * (0.72 + 0.35 * fine[..., None]), c)); a[tape] = 1; rough[tape] = 0.35; height += tape * 1.6 + tape * 1.2 * np.sin(e * 0.5 + 6 * fine)
    return np.clip(c, 0, 1), a, height, np.clip(rough, 0.05, 1), rim

def picture(file, SIZE, places, seed):      # places = [name, x, y, w, h] in pixels
    sheet, normal, rough = np.zeros((SIZE, SIZE, 4), np.uint8), np.full((SIZE, SIZE, 3), (128, 128, 255), np.uint8), np.full((SIZE, SIZE), 200, np.uint8)
    sheet[..., :3] = 190
    for i, (name, x0, y0, w, t) in enumerate(places):
        c, a, h, r, _ = aged(name, seed + i)
        # Slopes in shares of the real size, so that squeezing does not change them
        dy, dx = np.gradient(soft(h, 0.8) * (1.0 if name in SMALL else 0.75)); n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        fit = lambda b, how=Image.LANCZOS: np.asarray(Image.fromarray((np.clip(b, 0, 1) * 255).astype(np.uint8)).resize((w, t), how))
        sheet[y0:y0 + t, x0:x0 + w, :3], sheet[y0:y0 + t, x0:x0 + w, 3] = fit(c), fit(a, Image.BILINEAR); normal[y0:y0 + t, x0:x0 + w] = fit(n / 2 + 0.5, Image.BILINEAR); rough[y0:y0 + t, x0:x0 + w] = fit(r, Image.BILINEAR)
        Image.fromarray(np.dstack([(c * (0.75 + 0.5 * (n @ np.array([-0.4, 0.5, 0.6]))[..., None]).clip(0, 1.3)).clip(0, 1) * 255, a * 255]).astype(np.uint8)).save(os.path.join(source, 'aged-' + name + '.png'))   # to look at
    half = SIZE // 2; whole = np.zeros((SIZE * 5 // 2, SIZE, 4), np.uint8); whole[..., :3], whole[..., 3] = 128, 255
    whole[:SIZE], whole[SIZE:2 * SIZE, :, :3], whole[2 * SIZE:, :half, :3] = sheet, normal, np.asarray(Image.fromarray(rough).resize((half, half), Image.BILINEAR))[..., None]
    file = os.path.join(to, file); Image.fromarray(whole).save(file, quality=82, method=6, exact=True, alpha_quality=90); print(file, os.path.getsize(file) // 1000, 'KB')

only = sys.argv[2:]      # python age.py <folder> second   makes only that picture, first, second or third
if not only or 'first' in only: q = SIZE // 4; picture('posters.webp', SIZE, [(n, i % 4 * q, i // 4 * q, q, q) for i, n in enumerate(BIG)] + [(n, i % 5 * SIZE // 5, SIZE * 3 // 4 + i // 5 * SIZE // 8, SIZE // 5, SIZE // 8) for i, n in enumerate(SMALL)], 100)
if not only or 'second' in only: w, t = MORE // 6, MORE // 5; picture('posters2.webp', MORE, [(n, i % 6 * w, i // 6 * t, w, t) for i, n in enumerate(SECOND)], 200)
if not only or 'third' in only: picture('posters3.webp', SIZE, [(n, round(i % 3 * SIZE / 3), i // 3 * SIZE // 2, SIZE // 3, SIZE // 2) for i, n in enumerate(THIRD)], 300)
