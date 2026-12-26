"""Other gloves on the same hand and skeleton: how each one is shaped, what lies on its surface and what it is made of. Millimetres, axes as in arms.py.

A skin of SKINS is made by `arms.py <name>` as models/arm-<name>.gltf.json. It holds only the glove, the sleeve stays from arm.gltf.json. One skin:
  melt     how much the nails melt away, 7 = no trace of them
  thick    how thick it is, 1 = the glove of arms.py
  details  (v, n, w) -> height over the surface in the simple shape, in the detailed one, and masks for the material
  material (name) -> material of the detailed shape
  over     a skin that is there already: this one is only another picture of colours on its shape, the cut has to be the same
  cage     how far rays of the baking start and look, the more the details stand out
All of them end under the sleeve, so no edge is seen: behind the wrist nothing may stand out by more than 2.5 mm.
The palm side of fingers must stay as thin as in arms.py, grips were fitted to it.
"""
import numpy as np

from classy import agent, covert, cow, desert, dress, field_camo, gala, hotdog, kid, melon, winter, woodland, zombie
from cuts import driver, sport, tactical, wraps
from finishes import cognac, cloth, field, glacier, lava, night, regal, skin, street, tartan, toxic, viper, wave
from hand import FINGERS, across_hand, around_finger, ease, groove, noise3, palm_side, places
from party import bones, cartoon, disco, dishes, googly, household, jackpot, mirrors, monster, paw, showtime, tabby, toon, xray
from surface import attr, make


# --- Rubber: a thin black nitrile glove, as cooks wear. It is stretched over the hand, so its shape shows and small folds run where it pulls
def rubber_details(v, n, w):
    P = places(v, n, w)
    x, y, z = v.T
    tips = np.zeros(len(v))
    for f in FINGERS:
        tips = np.maximum(tips, P[f, 2][0] * ease(0.35, 0.8, P[f, 2][1] / P[f, 2][2]))
    palm = ease(0.1, 0.5, palm_side(v, n, P)) * ease(-8, -16, z)
    # Here and there it does not touch the hand
    fine = 0.30 * (noise3(v * 0.13, 21) - 0.5)
    return np.zeros(len(v)), fine, {'grip': tips * ease(0.05, 0.35, palm_side(v, n, P)), 'palm': palm}


# Not quite black, otherwise its folds are lost in the dark
NITRILE, NITRILE_WORN = (0.0075, 0.0078, 0.0085), (0.013, 0.013, 0.0135)


def rubber_material(name):
    def nitrile(n, p):
        grip, palm = (attr(n, a) for a in ('grip', 'palm'))
        smudge = n.ramp(n.noise(0.09, 6), 0.45, 0.75)
        p['colour'] = n.colour(p['colour'], NITRILE_WORN, n.math('MULTIPLY', smudge, 0.6))
        p['rough'] = n.math('ADD', n.math('ADD', p['rough'], n.math('MULTIPLY', smudge, 0.10)), n.math('MULTIPLY', grip, 0.10))
        # Fine grain, on the finger ends pressed in deeper so that they do not slip
        pressed = n.ramp(n.node('ShaderNodeTexVoronoi', 'Distance', Vector=n.at, Scale=1.1), 0.25, 0.55, 1.0, 0.0)
        grain = n.math('ADD', n.math('MULTIPLY', n.noise(1.7, 3), 0.045), n.math('MULTIPLY', pressed, n.math('MULTIPLY', grip, 0.10)))
        p['normal'] = n.bump(grain, 1.0, p['normal'])
        # Powder and dust stay in the folds
        p['colour'] = n.colour(p['colour'], (0.030, 0.029, 0.027), n.math('MULTIPLY', attr(n, 'hollow'), 0.5))
        p['kind'] = 0.0
    return make(name, NITRILE, NITRILE, rough=0.56, wear=0, edge=0, smudge=0.04, extra=nitrile)


# --- Christmas: knitted from thick wool, a snowflake on the back, a ribbed cuff of white wool
WIDE, HIGH = 2.7, 2.5                # one stitch


def star(i, j):
    """The Norwegian star with eight petals, 21 x 21 stitches, and a dot in each of its corners."""
    p, q = np.maximum(np.abs(i), np.abs(j)), np.minimum(np.abs(i), np.abs(j))
    return (q >= 1) & (q <= 5) & (q < p) & (p <= q + 5) | (q >= 8) & (p <= 9)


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
    fine = (1.15 - 0.35 * palm) * (height - 0.6) - 0.25 * joint
    fine += 0.5 * (noise3(v * 0.14, 7) - 0.5) + 0.5 * (rib - 0.5) * cuff - 0.5 * groove(z + 10.5, 0.9)
    low = 0.35 * (1 - palm) * (1 - cuff) + 0.9 * (noise3(v * 0.07, 3) - 0.5) * (1 - palm) + (0.4 + 0.9 * rib) * cuff
    return low, fine, {'white': white, 'green': green, 'yarn': height * (1 - 0.45 * (1 - rib) * cuff), 'across': across, 'along': z, 'stiff': 0.5 * cuff}


RED, WOOL, PINE = (0.120, 0.0055, 0.0065), (0.225, 0.208, 0.174), (0.008, 0.040, 0.017)


def christmas_material(name):
    def wool(n, p):
        white, green, yarn = (attr(n, a) for a in ('white', 'green', 'yarn'))
        fibre = n.noise(1.9, 4)
        # Yarn is twisted from thinner threads
        twist = n.math('ABSOLUTE', n.math('SINE', n.math('ADD', n.math('MULTIPLY', attr(n, 'along'), 4.2), n.math('MULTIPLY', n.math('ABSOLUTE', attr(n, 'across')), 2.6))))
        colour = n.colour(n.colour(p['colour'], WOOL, white), PINE, green)
        shade = n.math('MULTIPLY', n.math('SUBTRACT', 1.0, yarn), 1.15)
        p['colour'] = n.colour(colour, (0.013, 0.004, 0.004), n.math('ADD', shade, n.math('MULTIPLY', n.math('SUBTRACT', fibre, 0.5), 0.35), clamp=True))
        p['colour'] = n.colour(p['colour'], (0.013, 0.004, 0.004), n.math('MULTIPLY', attr(n, 'hollow'), 0.45))
        p['rough'] = n.math('ADD', 0.90, n.math('MULTIPLY', n.math('SUBTRACT', fibre, 0.5), 0.12))
        p['normal'] = n.bump(n.math('ADD', n.math('MULTIPLY', fibre, 0.16), n.math('MULTIPLY', twist, 0.16)), 1.0, p['normal'])
        p['kind'] = 1.0
    return make(name, RED, RED, rough=0.9, wear=0, edge=0, smudge=0.02, extra=wool)


# The others are put together from a cut in cuts.py and a finish in finishes.py.
# folds = what wrinkles.py needs: how much too long the material is, mm between folds, mm of the deepest one, stiffness. Leather makes few large ones, thin rubber many small ones
KNITTED, LEATHER, THIN, BOUND, WOOL_ = (0.35, 7, 1.7, 0.02), (0.38, 11, 2.0, 0.06), (0.52, 6, 1.3, 0.01), (0.16, 6, 0.8, 0.02), (0.30, 12, 1.8, 0.06)
SPORT, DRIVER, WRAPS, ARMOUR = (sport, 1.0, (1.4, 3.2), KNITTED), (driver, 0.8, (1.2, 3.0), LEATHER), (wraps, 0.9, (1.4, 3.2), BOUND), (tactical, 1.0, (1.2, 3.0), KNITTED)
SKINS = {
    'rubber': {'melt': 3, 'thick': 0.62, 'details': rubber_details, 'material': rubber_material, 'cage': (0.9, 2.2), 'folds': THIN},
    'christmas': {'melt': 7, 'thick': 1.05, 'details': christmas_details, 'material': christmas_material, 'cage': (1.2, 3.0), 'folds': WOOL_},
    **{name: {'melt': 7, 'thick': thick, 'details': skin(cut, finish), 'material': cloth, 'cage': cage, 'folds': folds} for name, (cut, thick, cage, folds), finish in (
        ('tactical', ARMOUR, field),             # the one arm.gltf.json comes with
        ('night', SPORT, night), ('glacier', SPORT, glacier), ('lava', SPORT, lava),
        ('viper', DRIVER, viper), ('cognac', DRIVER, cognac), ('tartan', DRIVER, tartan),
        ('street', WRAPS, street), ('wave', WRAPS, wave),
        ('toxic', ARMOUR, toxic), ('regal', ARMOUR, regal),
        # Loud and funny ones, party.py
        ('showtime', SPORT, showtime), ('jackpot', ARMOUR, jackpot), ('disco', (mirrors, 1.0, (1.2, 3.0), KNITTED), disco), ('xray', (bones, 1.0, (1.2, 3.0), KNITTED), xray),
        ('toon', (cartoon, 1.0, (1.4, 3.4), (0.16, 13, 1.6, 0.08)), toon), ('paws', (paw, 1.0, (1.4, 3.2), BOUND), tabby),
        ('dishes', (household, 0.8, (1.6, 4.0), THIN), dishes), ('googly', (monster, 1.0, (1.2, 3.0), KNITTED), googly))}
}
# Only other colours, so they take little room in the game
DRESS = (dress, 0.72, (1.2, 3.0), LEATHER)
SKINS['assassin'] = {'melt': 7, 'thick': DRESS[1], 'details': skin(dress, kid), 'material': cloth, 'cage': DRESS[2], 'folds': DRESS[3]}
for over_, (cut, thick, cage, folds), finishes in (
        ('cognac', DRIVER, {'agent': agent}),
        ('tactical', ARMOUR, {'woodland': woodland, 'field': field_camo, 'desert': desert, 'winter': winter, 'covert': covert}),
        ('assassin', DRESS, {'gala': gala, 'hotdog': hotdog, 'melon': melon, 'cow': cow, 'zombie': zombie})):
    for name, finish in finishes.items():
        SKINS[name] = {'over': over_, 'melt': 7, 'thick': thick, 'details': skin(cut, finish), 'material': cloth, 'cage': cage, 'folds': folds}
