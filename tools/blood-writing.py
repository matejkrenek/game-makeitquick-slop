# What is written in blood on the walls of the hospital: python tools/blood-writing.py [picture to look at.png]
# No font: every letter is a few strokes of a hand (HAND), written again each time it comes, with two fingers that press more and less, run dry, are dipped again, and leave what runs down the wall.
# Writes duel/maps/surfaces/writing.webp in the layout of photo-surfaces.py: in the place of colours how much blood lies there, under it its bumps. The hands and splashes come from marks.webp. Needs numpy and Pillow
import io, os, sys
import numpy as np
from PIL import Image, ImageFilter

# Two by two in the picture, each SIDE m large, in the order of WRITTEN in arena/maps/hospital-surfaces.js. A line: text, its middle from the left and from the top, height of letters, lean (all shares of the side)
SIDE, N, FINE = 1.6, 1024, 2
SAID = [
    [('THEY', .40, .18, .215, -.05), ('HEAR YOU', .50, .50, .20, .04)],
    [('DO NOT', .46, .19, .20, .03), ('SLEEP', .52, .48, .255, -.05)],
    [('NO', .27, .20, .27, -.04), ('WAY OUT', .50, .53, .225, .05)],
    [('HE IS', .30, .15, .16, .02), ('STILL', .52, .355, .175, -.03), ('OPERATING', .50, .585, .165, .05)],
]
# Strokes of letters in a box as high as 1, y goes down. The number first is how wide the letter is
HAND = {
    'A': (.78, [[(.02, 1), (.2, .5), (.42, 0)], [(.40, .02), (.6, .5), (.78, 1.02)], [(.14, .66), (.4, .62), (.68, .66)]]),
    'D': (.74, [[(.08, -.02), (.06, .5), (.09, 1)], [(.0, .04), (.45, .06), (.74, .42), (.56, .86), (.04, 1)]]),
    'E': (.62, [[(.1, 0), (.07, .5), (.1, 1.05)], [(.06, .03), (.35, .02), (.62, -.03)], [(.08, .5), (.3, .48), (.52, .47)], [(.08, .95), (.36, .97), (.66, .92)]]),
    'G': (.78, [[(.72, .16), (.5, -.01), (.18, .14), (.03, .52), (.2, .92), (.52, 1), (.72, .8), (.73, .58)], [(.44, .57), (.6, .56), (.84, .56)]]),
    'H': (.74, [[(.07, -.03), (.09, .5), (.05, 1.02)], [(.68, 0), (.66, .5), (.7, 1.05)], [(.08, .53), (.36, .48), (.7, .5)]]),
    'I': (.2, [[(.1, -.02), (.12, .5), (.09, 1.02)]]),
    'L': (.58, [[(.09, -.04), (.07, .5), (.08, 1.05)], [(.05, .94), (.3, .97), (.6, .91)]]),
    'N': (.76, [[(.07, 1.03), (.08, .5), (.06, 0)], [(.06, .0), (.36, .5), (.68, 1)], [(.69, 1.02), (.7, .5), (.72, -.05)]]),
    'O': (.8, [[(.42, -.02), (.14, .13), (.03, .52), (.18, .92), (.46, 1), (.73, .8), (.77, .42), (.66, .12), (.55, .05)]]),
    'P': (.66, [[(.08, 0), (.09, .5), (.06, 1.06)], [(.03, .05), (.4, -.02), (.66, .22), (.48, .5), (.1, .56)]]),
    'R': (.74, [[(.08, 0), (.09, .5), (.06, 1.03)], [(.03, .05), (.4, -.02), (.64, .2), (.46, .46), (.1, .54)], [(.22, .52), (.46, .74), (.76, 1.04)]]),
    'S': (.66, [[(.62, .12), (.36, -.02), (.08, .16), (.16, .42), (.5, .56), (.62, .82), (.36, 1.02), (.02, .88)]]),
    'T': (.7, [[(.0, .05), (.34, .02), (.74, -.02)], [(.37, .03), (.35, .5), (.38, 1.06)]]),
    'U': (.74, [[(.06, -.02), (.06, .5), (.18, .92), (.42, 1), (.64, .8), (.68, .4), (.7, -.04)]]),
    'W': (1.02, [[(.02, 0), (.12, .5), (.26, 1)], [(.26, 1), (.4, .6), (.5, .3)], [(.5, .3), (.6, .7), (.74, 1.02)], [(.74, 1.02), (.88, .5), (1.0, -.04)]]),
    'Y': (.74, [[(.02, 0), (.18, .26), (.38, .5)], [(.74, -.04), (.5, .36), (.36, .56), (.33, 1.06)]]),
}
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'duel', 'maps', 'surfaces')
M = N * FINE; PX = SIDE / M   # m of one pixel while it is drawn
soft = lambda a, b, v: (lambda k: k * k * (3 - 2 * k))(np.clip((v - a) / (b - a), 0, 1))
rnd = np.random.default_rng(1966)
GRID = rnd.random((512, 512)).astype(np.float32)
def cloud(u, v, n=0):   # soft noise, 0 to 1
    u, v = u + n * 37.7, v + n * 91.3
    i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = u - i, v - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    g = lambda x, y: GRID[y % 512, x % 512]
    return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b
def curve(points, step=1.0):   # through all points, one each `step` pixels
    p = np.array(points, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        t = np.linspace(0, 1, max(2, int(np.hypot(*(c - b)) / step)), endpoint=False)[:, None]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(out + [p[-2][None]])
def add(field, x0, y0, part):   # more blood on top of what is there
    h, w = part.shape; a, b, c, d = max(0, -y0), max(0, -x0), min(h, M - y0), min(w, M - x0)
    if c > a and d > b: f = field[y0 + a:y0 + c, x0 + b:x0 + d]; f[:] = 1 - (1 - f) * (1 - part[a:c, b:d])

y, x = np.mgrid[0:M, 0:M].astype(np.float32)
WALL = (.5 * cloud(x / 5, y / 5, 1) + .3 * cloud(x / 11, y / 11, 2) + .2 * cloud(x / 2.3, y / 2.3, 3)).astype(np.float32)   # the plaster it has to stick to
del x, y

def stroke(field, runs, points, wide, load, dry):   # returns what is left on the fingers
    p = curve(points); n = len(p); half = wide / 2; r = int(half * 1.7) + 4
    x0, y0 = np.floor(p.min(0)).astype(int) - r; x1, y1 = np.ceil(p.max(0)).astype(int) + r
    h, w = y1 - y0 + 1, x1 - x0 + 1
    near, along, side = np.full((h, w), 1e9, np.float32), np.zeros((h, w), np.float32), np.zeros((h, w), np.float32)
    way = np.gradient(p, axis=0); way /= np.hypot(way[:, 0], way[:, 1])[:, None] + 1e-9
    bent = np.abs(np.gradient(np.unwrap(np.arctan2(way[:, 1], way[:, 0]))))
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
    for i in range(n):
        cx, cy = int(round(p[i, 0])) - x0, int(round(p[i, 1])) - y0
        s = slice(cy - r, cy + r + 1), slice(cx - r, cx + r + 1)
        dx, dy = xx + cx + x0 - p[i, 0], yy + cy + y0 - p[i, 1]; d = dx * dx + dy * dy; m = d < near[s]
        near[s][m] = d[m]; along[s][m] = i + (dx * way[i, 0] + dy * way[i, 1])[m]; side[s][m] = (dy * way[i, 0] - dx * way[i, 1])[m]
    k, t, me = rnd.random() * 99, along / n, np.clip(along, 0, n - 1).astype(int)
    press = .66 + .62 * cloud(along / 90, 0 * along, k) + .12 * soft(.12, 0, t)
    edge = half * press * (1 + .1 * (cloud(along / 19, np.sign(side) * 3, k + 1) - .5) + .1 * (cloud(along / 5, np.sign(side) * 5, k + 2) - .5))
    far = np.sqrt(near) / edge; q = side / edge
    # Two fingers beside one another, the ridges of the skin leave lines along the way
    lines = .55 * cloud(side / 3.1, along / 210, k + 3) + .45 * cloud(side / 1.5, along / 120, k + 4)
    split = np.exp(-((q - .12 * np.sin(along / 70 + k)) / .13) ** 2) * (.35 + .65 * cloud(along / 60, 0 * along, k + 5))
    left = load * (1 - dry * np.clip(t, 0, 1) ** .8)                                      # it runs dry
    wet = .20 + .52 * left - .30 * split
    wet = wet + .42 * soft(.62, .9, far) * soft(1.1, .93, far)              # and is pushed to both sides
    wet = wet + .55 * soft(.13, 0, along / max(n, 260)) * left              # where the fingers came down there is the most
    wet = wet + np.clip(bent[me] * half * .5, 0, .22) * left
    skip = (1 - left) * 1.05 + .10
    wet = wet * soft(skip * .62 - .1, skip * .62 + .16, .6 * lines + .4 * WALL[np.clip(y0 + np.arange(h), 0, M - 1)][:, np.clip(x0 + np.arange(w), 0, M - 1)] + .1 * left)
    end = 1 - (.03 + .16 * lines * dry)
    wet = np.clip(wet, 0, 1) * soft(1.03, .94, far) * soft(end + .05, end - .02, t)
    add(field, x0, y0, (wet * .95).astype(np.float32))
    # Where a lot of it is, it runs down. From the lower side of the stroke
    i = 0
    while i < n:
        have = load * (1 - dry * i / n) + (.5 if i < half else 0)
        if rnd.random() < .85 * have ** 2.2: runs.append((p[i, 0] + rnd.uniform(-.3, .3) * half * abs(way[i, 1]), p[i, 1] + half * .55 * abs(way[i, 0]), have))
        i += int(rnd.uniform(.5, 2.2) * wide)
    return load * (1 - dry)

def run(field, x, y, have):   # one trickle: it wanders a little, gets thinner and stops with a drop
    long = min(.5, .035 + rnd.exponential(.13) * have ** 1.4) / PX; wide = min(.0125, .0035 * rnd.lognormal(.25, .42)) / PX * (.75 + .5 * have); n = int(long)
    ys = np.arange(n); k = rnd.random() * 999
    xs = x + (cloud(ys / 60, 0 * ys + k, 6) - .5) * 9 + (cloud(ys / 17, 0 * ys + k, 7) - .5) * 2.4
    xs -= xs[0] - x; r = int(wide * 2.4) + 3; x0, y0 = int(xs.min()) - r, int(y); w = int(xs.max()) + r - x0
    yy, xx = np.mgrid[0:n + r, 0:w].astype(np.float32); c = xs[np.clip(yy.astype(int), 0, n - 1)] - x0
    t = yy / n; half = wide / 2 * (1.5 - .75 * np.clip(t * 3, 0, 1) - .2 * t + .16 * (cloud(yy / 26, 0 * yy, k) - .5)) + wide * .9 * np.exp(-(yy / (wide * 1.6)) ** 2)
    d = np.abs(xx - c) / half
    body = (.40 + .22 * np.sqrt(np.clip(1 - d * d, 0, 1)) + .25 * soft(.45, .85, d) * soft(1.1, .9, d)) * soft(1.08, .85, d) * (yy < n) * (1 - .35 * soft(.1, .6, t) * cloud(yy / 40, 0 * yy, k + 2))
    e = np.hypot(xx - (xs[-1] - x0), (yy - n + wide * .5) * .72) / (wide * rnd.uniform(.62, .82))
    add(field, x0, y0, np.maximum(body, .97 * soft(1.05, .72, e)).astype(np.float32))

def drops(field, cx, cy, reach, many, small=1):
    for _ in range(many):
        a, d = rnd.random() * 6.3, reach * rnd.random() ** .7 / PX; r = min(7, rnd.lognormal(.75, .55)) * small; long = 1 + 1.6 * rnd.random() * (d * PX / reach)
        X, Y = cx + np.cos(a) * d, cy + np.sin(a) * d; s = int(r * long) + 3; x0, y0 = int(X) - s, int(Y) - s; yy, xx = np.mgrid[0:2 * s + 1, 0:2 * s + 1]
        u, v = xx + x0 - X, yy + y0 - Y; e = np.hypot((u * np.cos(a) + v * np.sin(a)) / long, v * np.cos(a) - u * np.sin(a)) / r
        add(field, x0, y0, (soft(1.1, .75, e) * rnd.uniform(.5, .95)).astype(np.float32))

old = Image.open(os.path.join(here, 'marks.webp')).convert('L'); cell = old.width // 3
def print_(field, i, cx, cy, size, turn, much):   # a photographed mark, by its number in MARKS
    a = old.crop((i % 3 * cell, i // 3 * cell, (i % 3 + 1) * cell, (i // 3 + 1) * cell)).resize((int(size / PX),) * 2, Image.LANCZOS).rotate(turn, Image.BICUBIC, expand=True)
    a = (np.asarray(a, np.float32) / 255) ** 2.2; add(field, int(cx * M - a.shape[1] / 2), int(cy * M - a.shape[0] / 2), np.clip(a * much, 0, .97))

def wipe(field, cx, cy, w, h, long, turn):   # a sleeve went over it while it was wet and took it along, to the right for a positive `long`
    x0, x1, y0, y1 = [int(v * M) for v in (cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2)]
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32); k = rnd.random() * 99; n = int(abs(long) * M); way = 1 if long > 0 else -1
    u, v = (xx - x0) / (x1 - x0), (yy - y0) / (y1 - y0) - .5; band = soft(.5, .28, np.abs(v) + .16 * (cloud(xx / 50, yy / 30, k) - .5)); lines = .5 * cloud(yy / 3.5, xx / 300, k + 1) + .5 * cloud(yy / 9, xx / 400, k + 2)
    out = np.zeros_like(xx)
    for d in range(4, n, 5):
        i = np.clip(np.arange(x0, x1) - way * d, 0, M - 1); j = np.clip(np.arange(y0, y1) - int(d * turn), 0, M - 1)
        out = np.maximum(out, field[j][:, i] * soft(1, 0, d / n) * .5)
    add(field, x0, y0, (out * band * soft(0, .25, u) * soft(1, .7, u) * soft(.42, .68, lines)).astype(np.float32))

def write(lines, wiped):
    field, runs, load = np.zeros((M, M), np.float32), [], 0
    for text, cx, cy, high, lean in lines:
        H = high * M; wide = min(.040 / PX, H * .15); sizes = [rnd.uniform(.84, 1.14) for _ in text]
        gap = .2; total = sum((.34 if c == ' ' else HAND[c][0] * .86 * s + gap) for c, s in zip(text, sizes)) - gap
        fit = min(1, .9 * M / (total * H)); H *= fit; at = np.clip(cx * M - total * H / 2, .05 * M, .95 * M - total * H)
        for c, s in zip(text, sizes):
            if c == ' ': at += .34 * H; load = 0; continue
            w, strokes = HAND[c]; tilt, drop = rnd.uniform(-.11, .11), rnd.uniform(-.06, .06) * H
            for points in strokes:
                if load < .42 or rnd.random() < .18: load = rnd.uniform(.82, 1)      # dipped again
                q = []
                for px, py in points:
                    px, py = (px + rnd.normal(0, .034)) * .86 * s, (py - .5 + rnd.normal(0, .034)) * s
                    X = at + (px - py * tilt) * H; q.append((X, cy * M + drop + py * H + (X - cx * M) * lean))
                load = stroke(field, runs, q, wide * rnd.uniform(.78, 1.25), load, rnd.uniform(.38, .72))
                if load < .5 and rnd.random() < .3: drops(field, *q[-1], .05, 5, .8)
            at += (w * .86 * s + gap) * H
    wipe(field, *wiped)
    for o in runs: run(field, *o)
    for _ in range(5): drops(field, rnd.uniform(.15, .85) * M, rnd.uniform(.15, .8) * M, .16, 16)
    return field

WIPED = [(.72, .50, .44, .15, .13, .12), (.78, .52, .42, .16, .14, -.1), (.55, .22, .5, .2, .16, .1), (.45, .60, .5, .12, .12, .1)]   # middle, width, height, how far, how much it falls
cells = []
HANDS = [[(5, .885, .20, .24, -24, .9), (5, .12, .80, .23, 18, .55)], [(5, .10, .80, .24, 20, .85), (6, .80, .80, .30, 82, .4)], [(5, .60, .17, .24, -12, .95), (5, .80, .23, .23, 22, .7)], [(5, .84, .12, .23, 28, .8), (5, .10, .83, .24, -20, .6)]]
for lines, hands, wiped in zip(SAID, HANDS, WIPED):
    f = write(lines, wiped)
    for h in hands: print_(f, *h)
    edge = np.minimum.reduce(np.meshgrid(*[np.minimum(np.arange(M), np.arange(M)[::-1])] * 2)) / M
    f = f * soft(0, .02, edge)
    cells.append(np.asarray(Image.fromarray(f).resize((N, N), Image.BOX)))
whole = np.clip(np.vstack([np.hstack(cells[:2]), np.hstack(cells[2:])]), 0, 1)
blur = np.asarray(Image.fromarray((whole * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255
u, v = -np.gradient(blur, axis=1) * 5, np.gradient(blur, axis=0) * 5; l = np.sqrt(u * u + v * v + 1)
S = N * 2; sheet = np.full((S * 5 // 2, S, 3), .5, np.float32)
sheet[:S], sheet[S:2 * S] = whole[..., None] ** (1 / 2.2), np.stack([u / l, v / l, 1 / l], -1) / 2 + .5
b = io.BytesIO(); Image.fromarray((sheet * 255 + .5).astype(np.uint8)).save(b, 'WEBP', quality=72, method=6)
open(os.path.join(here, 'writing.webp'), 'wb').write(b.getvalue()); print('writing', len(b.getvalue()) // 1024, 'KB')
if len(sys.argv) > 1:   # as the material shows it, see `written` in hospital-surfaces.js
    a = soft(.02, .3, whole)[..., None] * .97; k = soft(.25, .85, whole)[..., None]
    Image.fromarray(np.clip((np.array([.74, .75, .70]) * (1 - a) + (np.array([.42, .035, .02]) * (1 - k) + np.array([.15, .012, .01]) * k) * a) * 255, 0, 255).astype(np.uint8)).save(sys.argv[1])
