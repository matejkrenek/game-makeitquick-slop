"""Other gloves on the same hand and skeleton: how each one is shaped, what lies on its surface and what it is made of. Millimetres, axes as in arms.py.

A skin of SKINS is made by `arms.py <name>` as models/arm-<name>.gltf.json. It holds only the glove, the sleeve stays from arm.gltf.json. One skin:
  melt     how much the nails melt away, 7 = no trace of them
  thick    how thick it is, 1 = the glove of arms.py
  details  (v, n, w) -> height over the surface in the simple shape, in the detailed one, and masks for the material
  material (name) -> material of the detailed shape
  cage     how far rays of the baking start and look, the more the details stand out
All of them end under the sleeve, so no edge is seen: behind the wrist nothing may stand out by more than 2.5 mm.
The palm side of fingers must stay as thin as in arms.py, grips were fitted to it.
"""
import numpy as np

from hand import FINGERS, ease, groove, noise3, palm_side, places
from surface import attr, make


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


# --- Rubber: a thin black nitrile glove, as cooks wear. It is stretched over the hand, so its shape shows and small folds run where it pulls
def rubber_details(v, n, w):
    P = places(v, n, w)
    x, y, z = v.T
    fingers = np.clip(sum(P[f, 0][4] for f in FINGERS), 0, 1)
    palm = ease(0.05, 0.35, palm_side(v, n, P)) * ease(-8, -16, z)
    dorsal = ease(0.1, 0.5, n[:, 1]) * (1 - fingers)
    low, fine, tips = np.zeros(len(v)), np.zeros(len(v)), np.zeros(len(v))
    patches = lambda size, seed: ease(0.42, 0.72, noise3(v / size, seed))      # folds come in groups, not everywhere
    crease = lambda t, sharp=2.5: np.abs(np.sin(t)) ** sharp                   # narrow ridges, wide valleys
    for f in FINGERS:
        phi, way = around_finger(P, f)
        share, length = P[f, 0][4], sum(P[f, k][2] for k in range(3))
        tips = np.maximum(tips, P[f, 2][0] * ease(0.35, 0.8, P[f, 2][1] / P[f, 2][2]))
        # Rings around the finger, slanted and broken, densest at the joints
        joints = sum(np.exp(-(P[f, k][1] / 7.0) ** 2) * share for k in (1, 2))
        slant = way + 1.6 * np.sin(np.radians(phi) + len(f)) + 6.0 * noise3(v * 0.11, 21)
        fine += 0.25 * crease(slant * 0.85) * share * (0.75 * joints + 0.30 * patches(7, 22)) * ease(length, length * 0.8, way)
        # Between the fingers it is pulled lengthwise
        fine += 0.22 * crease(np.radians(phi) * 5 + 2 * noise3(v * 0.1, 23)) * share * np.exp(-((way - 6) / 9) ** 2) * patches(9, 24)
    # From the root of the thumb over the back of the hand, and across the wrist
    web = np.exp(-(((x + 30) / 17) ** 2 + ((z + 62) / 22) ** 2)) * (1 - fingers)
    fine += 0.50 * crease((x * 0.42 - z * 0.24) + 4 * noise3(v * 0.05, 5)) * web
    fine += 0.26 * crease((x * 0.10 + z * 0.33) + 5 * noise3(v * 0.045, 6)) * dorsal * patches(16, 25)
    wrist = ease(-30, -10, z)
    fold = crease(z * 0.36 + 11 * noise3(v * 0.05, 2) + x * 0.09, 2.0) * (0.35 + 0.65 * patches(14, 28))
    low += 0.55 * fold * wrist
    fine += 0.40 * crease(z * 0.75 + 13 * noise3(v * 0.06, 3) - x * 0.10, 2.0) * wrist * patches(10, 26)
    # The hollow of the palm is not touched, there it hangs in soft waves
    fine += 0.30 * crease((x * 0.30 + z * 0.16) + 5 * noise3(v * 0.05, 8)) * palm * (1 - fingers) * patches(13, 27)
    return low, fine, {'grip': tips * ease(0.05, 0.35, palm_side(v, n, P)), 'palm': palm}


# Not quite black, otherwise its folds are lost in the dark
NITRILE, NITRILE_WORN = (0.0075, 0.0078, 0.0085), (0.013, 0.013, 0.0135)


def rubber_material(name):
    def nitrile(n, p):
        grip, palm = (attr(n, a) for a in ('grip', 'palm'))
        smudge = n.ramp(n.noise(0.09, 6), 0.45, 0.75)
        p['colour'] = n.colour(p['colour'], NITRILE_WORN, n.math('MULTIPLY', smudge, 0.6))
        p['rough'] = n.math('ADD', n.math('ADD', p['rough'], n.math('MULTIPLY', smudge, 0.10)), n.math('MULTIPLY', grip, 0.10))
        # Fine grain, on the finger ends pressed in deeper so that they do not slip
        grain = n.math('MULTIPLY', n.noise(2.4, 2), n.math('ADD', 0.35, grip))
        p['normal'] = n.bump(grain, 0.11, p['normal'])
    return make(name, NITRILE, NITRILE, rough=0.33, wear=0, edge=0, smudge=0.04, extra=nitrile)


# --- Christmas: knitted from thick wool, a snowflake on the back, a ribbed cuff of white wool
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


def christmas_details(v, n, w):
    P = places(v, n, w)
    x, y, z = v.T
    across = across_hand(x, y, z)
    height, column, row = stitches(across, z)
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
        height = np.where(mine, h, height)
        length = sum(P[f, k][2] for k in range(3))
        last = r - int(length * 0.42 / HIGH)
        dots = (c % 4 == 0) & (r % 4 == 2) & (last < -1)
        lines = (last == 0) | (last == 3) | ((last > 0) & (last < 3) & ((c + last) % 2 == 0))
        white = np.where(mine, dots | lines, white)
        green &= ~mine
    # The cuff: two stitches up, two down, white with one red stripe
    from_cuff = row - round(-9 / HIGH)
    cuff = ease(-11.5, -9.5, z)
    white = np.where(from_cuff >= 0, (from_cuff < 3) | (from_cuff > 4), white)
    rib = 0.5 + 0.5 * np.cos((across / WIDE - 0.5) * np.pi / 2)
    joint = groove(sum(P[f, 0][4] for f in FINGERS) - 0.5, 0.10)
    palm = ease(-0.12, 0.12, palm_side(v, n, P))
    fine = (0.62 - 0.12 * palm) * (height - 0.6) - 0.25 * joint + 0.5 * folds(v, P, w, 0.45, 0.2)
    fine += 0.5 * (noise3(v * 0.14, 7) - 0.5) + 0.5 * (rib - 0.5) * cuff - 0.5 * groove(z + 10.5, 0.9)
    low = 0.35 * (1 - palm) * (1 - cuff) + 0.9 * (noise3(v * 0.07, 3) - 0.5) * (1 - palm) + (0.4 + 0.9 * rib) * cuff
    return low, fine, {'white': white, 'green': green, 'yarn': height * (1 - 0.45 * (1 - rib) * cuff)}


RED, WOOL, PINE = (0.120, 0.0055, 0.0065), (0.225, 0.208, 0.174), (0.008, 0.040, 0.017)


def christmas_material(name):
    def wool(n, p):
        white, green, yarn = (attr(n, a) for a in ('white', 'green', 'yarn'))
        fibre = n.noise(1.9, 4)
        colour = n.colour(n.colour(p['colour'], WOOL, white), PINE, green)
        shade = n.math('MULTIPLY', n.math('SUBTRACT', 1.0, yarn), 0.62)
        p['colour'] = n.colour(colour, (0.013, 0.004, 0.004), n.math('ADD', shade, n.math('MULTIPLY', n.math('SUBTRACT', fibre, 0.5), 0.35), clamp=True))
        p['rough'] = n.math('ADD', 0.90, n.math('MULTIPLY', n.math('SUBTRACT', fibre, 0.5), 0.12))
        p['normal'] = n.bump(n.math('MULTIPLY', fibre, 0.45), 0.32, p['normal'])
    return make(name, RED, RED, rough=0.9, wear=0, edge=0, smudge=0.02, extra=wool)


SKINS = {
    'rubber': {'melt': 3, 'thick': 0.62, 'details': rubber_details, 'material': rubber_material, 'cage': (0.7, 1.6)},
    'christmas': {'melt': 7, 'thick': 1.05, 'details': christmas_details, 'material': christmas_material, 'cage': (0.9, 2.0)},
}
