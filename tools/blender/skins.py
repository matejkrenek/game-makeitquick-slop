"""Other gloves on the same hand and skeleton: how each one is shaped, what lies on its surface and what it is made of. Millimetres, axes as in arms.py.

A skin of SKINS is made by `arms.py <name>` as models/arm-<name>.gltf.json. It holds only the glove, the sleeve stays from arm.gltf.json. One skin:
  length   where its cuff ends on the forearm, over the sleeve
  thick    how much thicker it is than the glove of arms.py
  cuff     (v, z, reach) -> radius of the cuff, reach = the sleeve under it
  details  (v, n, w) -> height over the surface in the simple shape, in the detailed one, and masks for the material
  material (name) -> material of the detailed shape
  cage     how far rays of the baking start and look, the more the details stand out
The palm side of fingers must stay as thin as in arms.py, grips were fitted to it.
"""
import numpy as np

from hand import FINGERS, J, ease, groove, noise3, palm_side, places, plate, rounded
from surface import attr, make

SLEEVE_END = 23.0


def around_finger(P, f):
    """Angle around a finger in degrees and the way along it from its knuckle, both without jumps at the joints."""
    total = sum(P[f, k][0] for k in range(3)) + 1e-9
    s, c, way, before = 0, 0, 0, 0
    for k in range(3):
        weight, t, length, phi, _ = P[f, k]
        s, c = s + weight * np.sin(np.radians(phi)), c + weight * np.cos(np.radians(phi))
        way, before = way + weight * (t + before), before + length
    return np.degrees(np.arctan2(s, c)), way / total


def folds(v, P, w, inside, outside):
    """Folds across the joints of the fingers, deep inside them, shallow on their back."""
    out = np.zeros(len(v))
    for f in FINGERS:
        for k in range(3):
            _, t, _, phi, share = P[f, k]
            inner = ease(75, 125, np.abs(phi))
            span = np.exp(-(t / (4.6 if k else 6.0)) ** 2) * share * (0.5 if k == 0 else 1)
            out += (inside * inner + outside * (1 - inner)) * span * np.sin(t * 1.7 + 0.9 * np.sin(np.radians(phi) * 1.5 + k) + len(f))
    return out


# --- Rubber: a yellow household glove, shiny, with a pressed pattern in the palm and a long cuff
def rubber_cuff(z, reach):
    return reach + 1.6 + 2.0 * ease(30, 66, z)


def rubber_details(v, n, w):
    P = places(v, n, w)
    x, y, z = v.T
    fingers = np.clip(sum(P[f, 0][4] for f in FINGERS), 0, 1)
    palm = ease(0.05, 0.35, palm_side(v, n, P)) * ease(-8, -16, z)
    low, fine = np.zeros(len(v)), np.zeros(len(v))
    # Scales of the grip: a grid of rounded diamonds, along the fingers and across the palm
    a, b, plain, tips = x, z, np.zeros(len(v)), np.zeros(len(v))
    for f in FINGERS:
        phi, way = around_finger(P, f)
        share = P[f, 0][4]
        a, b = np.where(share > 0.5, np.radians(phi) * 9, a), np.where(share > 0.5, way, b)
        plain = np.maximum(plain, groove(share - 0.5, 0.28))      # smooth where the two grids meet
        tips = np.maximum(tips, P[f, 2][0] * ease(0.45, 0.9, P[f, 2][1] / P[f, 2][2]))
    size = 4.6
    p, q = (a + b * 0.62) / size, (a - b * 0.62) / size
    edge = np.maximum(np.abs(p - np.round(p)), np.abs(q - np.round(q)))
    scale = ease(0.47, 0.33, edge) * palm * (1 - plain)
    fine += 0.42 * scale
    # Thick rubber folds softly, and hangs a little loose on the back
    fine += folds(v, P, w, 0.42, 0.26)
    soft = 1 - 0.75 * palm
    fold = np.sin(z * 0.42 + 9 * noise3(v * 0.045, 2) + x * 0.07)
    fine += 0.62 * fold * ease(-30, -8, z) * ease(30, 12, z)
    web = np.exp(-(((x + 33) / 15) ** 2 + ((z + 68) / 17) ** 2))
    fine += 0.42 * np.sin((x * 0.55 - z * 0.33) + 6 * noise3(v * 0.07, 5)) * web * (1 - fingers)
    low += 1.3 * (noise3(v * 0.075, 7) - 0.5) * soft
    # The cuff: soft waves around it and a rolled bead at the end
    cuff = ease(20, 32, z)
    turn = np.arctan2(x, y)
    low += 0.9 * np.sin(turn * 5 + 1.5 * np.sin(z * 0.08)) * ease(30, 60, z)
    end = SKINS['rubber']['length']
    bead = np.exp(-((z - end + 1.6) / 1.9) ** 4) * (1 - ease(0.1, 0.5, w['hem']))
    low += 2.0 * bead
    fine += 0.30 * sum(groove(z - at, 0.8) for at in (end - 9, end - 12)) * cuff
    return low, fine, {'grip': scale, 'palm': palm, 'bead': bead, 'tips': tips}


# Dark for the same reason as in arms.py
YELLOW, YELLOW_DEEP, SOOT = (0.185, 0.108, 0.005), (0.122, 0.060, 0.003), (0.034, 0.027, 0.015)


def rubber_material(name):
    def rubber(n, p):
        grip, palm, bead, tips = (attr(n, a) for a in ('grip', 'palm', 'bead', 'tips'))
        colour = n.colour(p['colour'], YELLOW_DEEP, n.math('MULTIPLY', n.math('SUBTRACT', palm, n.math('MULTIPLY', grip, 0.8)), 0.55))
        colour = n.colour(colour, YELLOW_DEEP, n.math('MULTIPLY', bead, 0.45))
        # Smudges of powder and oil, most of them on the finger ends
        dirt = n.math('MULTIPLY', n.ramp(n.noise(0.10, 6), 0.50, 0.78), n.math('ADD', 0.16, n.math('MULTIPLY', tips, 0.35)))
        p['colour'] = n.colour(colour, SOOT, dirt)
        p['rough'] = n.math('ADD', n.math('ADD', p['rough'], n.math('MULTIPLY', palm, 0.12)), n.math('MULTIPLY', dirt, 0.4))
        p['normal'] = n.bump(n.noise(1.1, 3), 0.10, p['normal'])
    return make(name, YELLOW, YELLOW, rough=0.36, wear=0, edge=0, smudge=0.05, extra=rubber)


# --- Christmas: knitted from thick wool, a snowflake on the back, a cuff of white fleece
WIDE, HIGH = 2.7, 2.5                # one stitch


def star(i, j):
    """The Norwegian star with eight petals, 21 x 21 stitches, and a dot in each of its corners."""
    p, q = np.maximum(np.abs(i), np.abs(j)), np.minimum(np.abs(i), np.abs(j))
    return (q >= 1) & (q <= 5) & (q < p) & (p <= q + 5) | (q >= 8) & (p <= 9)


def across_hand(x, y, z):
    """Way around the hand in mm from the middle of its back, as threads go: the same number of stitches in every row."""
    wide, high = np.interp(z, (-105, -80, -30, 0), (43, 43, 33, 27)), np.interp(z, (-105, -30, 0), (13, 17, 18))
    psi = np.arctan2((x - 1) / wide, (y + np.interp(z, (-105, 0), (9, 1))) / high)
    s = np.linspace(-np.pi, np.pi, 721)
    step = np.hypot(np.cos(s) * 38, np.sin(s) * 15)
    way = np.cumsum(step) * (s[1] - s[0])
    return np.interp(psi, s, way - way[360])


def stitches(across, along):
    """Height of the wool from 0 to 1, and which stitch it is."""
    u, r = across / WIDE + 0.5, along / HIGH
    column = np.floor(u)
    m = np.abs(u - column - 0.5) * 2                # 0 in the middle of the V, 1 between two columns
    r = r + 0.85 * m
    row = np.floor(r)
    leg = np.sqrt(np.clip(1 - (2 * m - 1) ** 2, 0, 1))
    return leg * np.sqrt(np.clip(np.sin(np.pi * (r - row)), 0, 1)) ** 0.7, column.astype(int), row.astype(int)


def fleece_cuff(z, reach):
    end = SKINS['christmas']['length']
    return reach + 2.5 + 4.5 * np.sqrt(np.clip(1 - ((z - (end - 4) / 2) / (end / 2 + 4)) ** 2, 0, 1))


def curls(v, size, seed):
    """Balls of fleece: 1 in the middle of each, 0 between them."""
    from scipy.spatial import cKDTree
    v = v + 0.35 * size * np.stack([noise3(v * 1.1 / size, seed + i) - 0.5 for i in range(3)], 1) * 2
    low, high = v.min(0) - size, v.max(0) + size
    count = int(np.prod((high - low) / size) * 1.6)
    seeds = np.random.default_rng(seed).uniform(low, high, (count, 3))
    d, _ = cKDTree(seeds).query(v, k=2)
    return ease(0, 0.55 * size, d[:, 1] - d[:, 0])


def christmas_details(v, n, w):
    P = places(v, n, w)
    x, y, z = v.T
    fleece = ease(-5.5, -2.5, z + 1.6 * (noise3(v * 0.35, 4) - 0.5))
    on_finger = np.zeros(len(v), bool)
    height, column, row = stitches(across_hand(x, y, z), z)
    # The pattern of the hand, counted in stitches from the middle of the star
    middle = round(-58 / HIGH)
    i, j = column, row - middle
    back = np.abs(i) <= 12
    white = star(i, j) & back
    band = row - round(-24 / HIGH)                  # rows over the wrist: a line, teeth, a line
    white |= (band == 0) | (band == 4) | ((band == 2) & (i % 2 == 0))
    green = (band >= 1) & (band <= 3) & ~white
    white |= ~back & (i % 4 == 0) & (j % 4 == 0) & (band < -2)
    for f in FINGERS:
        phi, way = around_finger(P, f)
        mine = P[f, 0][4] > 0.5
        count = 24 if f != 'little' else 21          # an even number of stitches around
        h, c, r = stitches(phi / 360 * count * WIDE, way)
        height, on_finger = np.where(mine, h, height), on_finger | mine
        length = sum(P[f, k][2] for k in range(3))
        last = r - int(length * 0.42 / HIGH)
        dots = (c % 4 == 0) & (r % 4 == 2) & (last < -1)
        lines = (last == 0) | (last == 3) | ((last > 0) & (last < 3) & ((c + last) % 2 == 0))
        white = np.where(mine, dots | lines, white)
        green &= ~mine
    knit = 1 - fleece
    joint = groove(sum(P[f, 0][4] for f in FINGERS) - 0.5, 0.10)
    palm = ease(-0.12, 0.12, palm_side(v, n, P)) * knit
    fine = knit * ((0.62 - 0.12 * palm) * (height - 0.6) - 0.25 * joint + 0.5 * folds(v, P, w, 0.45, 0.2))
    fine += 0.5 * (noise3(v * 0.14, 7) - 0.5) * knit
    low = 0.35 * knit * (1 - palm) + 0.9 * (noise3(v * 0.07, 3) - 0.5) * knit * (1 - palm)
    big, small = curls(v, 9.0, 11), curls(v, 4.2, 12)
    low += fleece * 2.2 * big
    fine += fleece * (1.15 * small - 0.55)
    return low, fine, {'white': white * knit, 'green': green * knit, 'yarn': height * knit, 'fleece': fleece, 'curl': small * (0.6 + 0.4 * big) * fleece}


RED, WOOL, PINE, FLEECE = (0.120, 0.0055, 0.0065), (0.225, 0.208, 0.174), (0.008, 0.040, 0.017), (0.200, 0.188, 0.166)


def christmas_material(name):
    def wool(n, p):
        white, green, yarn, fleece, curl = (attr(n, a) for a in ('white', 'green', 'yarn', 'fleece', 'curl'))
        fibre = n.noise(1.9, 4)
        colour = n.colour(n.colour(p['colour'], WOOL, white), PINE, green)
        shade = n.math('MULTIPLY', n.math('SUBTRACT', 1.0, yarn), 0.62)
        colour = n.colour(colour, (0.013, 0.004, 0.004), n.math('ADD', shade, n.math('MULTIPLY', n.math('SUBTRACT', fibre, 0.5), 0.35), clamp=True))
        fluff = n.colour(FLEECE, (0.052, 0.046, 0.037), n.math('MULTIPLY', n.math('SUBTRACT', 1.0, curl), 0.62))
        p['colour'] = n.colour(colour, fluff, fleece)
        p['rough'] = n.math('ADD', 0.90, n.math('MULTIPLY', n.math('SUBTRACT', fibre, 0.5), 0.12))
        strands = n.math('ADD', n.math('MULTIPLY', fibre, 0.45), n.math('MULTIPLY', n.noise(1.1, 5, rough=0.75), n.math('MULTIPLY', fleece, 1.6)))
        p['normal'] = n.bump(strands, 0.32, p['normal'])
    return make(name, RED, RED, rough=0.9, wear=0, edge=0, smudge=0.02, extra=wool)


SKINS = {
    'rubber': {'length': 68.0, 'thick': 0.1, 'cuff': rubber_cuff, 'details': rubber_details, 'material': rubber_material, 'cage': (0.8, 1.8)},
    'christmas': {'length': 50.0, 'thick': 0.1, 'cuff': fleece_cuff, 'details': christmas_details, 'material': christmas_material, 'cage': (1.2, 2.6)},
}


def lengthened(points, faces, groups, skin):
    """The glove goes on over the sleeve: rings of points added behind its end, the last two are the edge folded inside."""
    end = SKINS[skin]['length']
    edges = {}
    for q in faces:
        for a, b in zip(q, q[1:] + q[:1]):
            edges[a, b] = 1
    loop = {b: a for a, b in edges if (b, a) not in edges and points[a][2] > 15}   # the other way round, so that new faces look out
    at = next(iter(loop))
    ring = [at]
    while loop[ring[-1]] != at:
        ring.append(loop[ring[-1]])
    assert len(ring) == len(loop), 'the end of the hand is not one ring'
    points = points.copy()
    points[ring, 2] = start = points[ring, 2].mean()
    levels = [(z, 0.0) for z in np.linspace(start, end, round((end - start) / 6) + 1)[1:]] + [(end - 0.5, 0.6), (end - 7, 1.0)]
    faces, groups, rows = list(faces), {k: list(g) for k, g in groups.items()}, [ring]
    groups['hem'] = []
    for z, hem in levels:
        first, before = len(points), rows[-1]
        points = np.concatenate([points, points[ring] * [1, 1, 0] + [0, 0, z]])
        new = list(range(first, first + len(ring)))
        faces += [[before[i], before[(i + 1) % len(ring)], new[(i + 1) % len(ring)], new[i]] for i in range(len(ring))]
        groups['twist'] += [(i, 1.0) for i in new]
        groups['hem'] += [(i, hem) for i in new if hem]
        rows.append(new)
    return points, faces, groups


def shaped(v, w, sleeve, skin):
    """Lays the cuff over the sleeve. sleeve = its points as (rings, around, 3)."""
    x, y, z = v.T
    r, turn = np.hypot(x, y), np.arctan2(y, x)
    s = sleeve.reshape(-1, 3)
    sr, st = np.hypot(s[:, 0], s[:, 1]), np.arctan2(s[:, 1], s[:, 0])
    reach = np.zeros(len(v))
    for i in np.flatnonzero(z > 0):
        near = (np.abs(s[:, 2] - max(z[i], SLEEVE_END + 3)) < 7) & (np.abs((st - turn[i] + np.pi) % (2 * np.pi) - np.pi) < 0.33)
        reach[i] = sr[near].max()
    want = SKINS[skin]['cuff'](z, reach) - 7.0 * w['hem']
    grown = r + (np.maximum(want, r * (w['hem'] < 0.01)) - r) * ease(3, 21, z)
    k = np.where(z > 0, grown / np.maximum(r, 1e-6), 1)
    return np.stack([x * k, y * k, z], 1)
