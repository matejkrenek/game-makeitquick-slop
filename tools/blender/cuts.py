"""How gloves are cut and sewn: panels, seams, pads, holes. A cut gives (v, n, w) -> height over the surface in the simple shape, in the detailed one, and masks saying where things are.
What they are made of and which pattern they carry is in finishes.py for the skins, in arms.py for the first glove. Millimetres, axes as in arms.py.
Masks: palm, seam, guard (hard pads), strap, cuff, pad (in the palm), skin (holes), metal, stitch. A cut leaves out those it does not have.
Behind the wrist nothing may stand out by more than 2.5 mm, the sleeve lies there. The palm side of fingers stays thin, grips were fitted to it.
"""
import numpy as np

from hand import FINGERS, J, across_hand, around_finger, ease, folds, groove, noise3, palm_side, places, plate, rounded

KNOTS = np.array([J[f][0] for f in FINGERS[1:]])


def tactical(v, n, w):
    """The first glove: rubber over the knuckles, a strap at the wrist."""
    P = places(v, n, w)
    x, y, z = v.T
    finger = {f: P[f, 0][4] for f in FINGERS}
    fingers = np.clip(sum(finger.values()), 0, 1)
    low, fine = np.zeros(len(v)), np.zeros(len(v))
    rubber, seam, strap, pad = (np.zeros(len(v)) for _ in range(4))
    side = palm_side(v, n, P)            # another cloth there
    palm = ease(-0.12, 0.12, side)
    cuff = ease(-7, -4, z)
    # The seam between the two cloths, a pressed line with a stitch beside it
    line = groove(side, 0.10) * (1 - cuff)
    fine -= 0.55 * line
    low += 0.35 * groove(side, 0.45) * (1 - cuff) * (1 - line)
    seam = np.maximum(seam, line)
    # Rubber on the back of the fingers
    for f in FINGERS:
        for k in range(3):
            weight, t, length, phi, _ = P[f, k]
            radius = 9.0 if f != 'little' else 8.0
            across = np.radians(phi) * radius
            u = t / length
            if f == 'thumb' and k == 0 or k == 2:
                continue
            half = length * (0.27 if k == 0 else 0.29)
            mid = length * (0.60 if k == 0 and f != 'thumb' else 0.50)
            d = rounded(across, t - mid, 6.3 if f != 'little' else 5.3, half, 3.0)
            on = plate(d, 0.55) * ease(0.35, 0.65, weight + ease(0.2, 0.5, u) * 0.3)
            low += 1.55 * on
            rubber = np.maximum(rubber, on)
            fine -= 0.75 * on * groove(np.mod(t - mid + 1.9, 3.8) - 1.9, 0.5) * plate(np.abs(across) - 3.9, 0.5)
            fine -= 0.35 * groove(d - 1.0, 0.45) * ease(0.3, 0.6, weight)
    # Knuckle guard: one piece over four knuckles
    dorsal = ease(0.15, 0.45, n[:, 1])
    knots = KNOTS
    line_z = np.interp(x, knots[:, 0], knots[:, 2]) + 3.0
    d = rounded(x - 1.0, z - line_z, 42.5, 10.2, 6.0)
    on = plate(d, 0.7) * dorsal
    bumps = np.max([np.exp(-((x - k[0]) / 7.6) ** 4) for k in knots], axis=0)
    swell = np.sqrt(np.clip(1 - ((z - line_z) / 10.5) ** 2, 0, 1))
    low += on * (1.0 + 2.5 * bumps * swell)
    rubber = np.maximum(rubber, on)
    fine -= 0.8 * on * groove(z - line_z - 5.2, 0.55) * bumps
    fine -= 0.8 * on * groove(z - line_z + 4.8, 0.55) * bumps
    fine -= 0.4 * groove(d - 1.2, 0.5) * dorsal
    # A panel on the back of the hand
    d = rounded(x - 0.5 - (z + 55) * -0.04, z + 55, 27 - (z + 55) * 0.12, 24, 9)
    fine -= 0.45 * groove(d, 0.55) * dorsal * (1 - rubber)
    low += 0.55 * plate(d, 1.6) * dorsal * (1 - rubber)
    seam = np.maximum(seam, groove(d, 0.55) * dorsal * (1 - rubber))
    # Pads in the palm: under the fingers, on the heel, on the root of the thumb
    under = ease(0.25, 0.6, -n[:, 1]) * (1 - fingers)
    for cx, cz, half_w, half_h, r in ((2, -86, 36, 8.5, 6), (22, -34, 13, 24, 9), (-22, -36, 11, 17, 8)):
        d = rounded(x - cx, z - cz, half_w, half_h, r)
        low += 0.9 * plate(d, 2.0) * under
        fine -= 0.45 * groove(d, 0.55) * under
        pad = np.maximum(pad, plate(d, 0.8) * under)
        seam = np.maximum(seam, groove(d, 0.55) * under)
    # Cover of the finger ends
    for f in FINGERS:
        weight, t, length, phi, _ = P[f, 2]
        d = t - length * (0.30 + 0.16 * np.cos(np.radians(phi)))
        fine -= 0.45 * groove(d, 0.5) * ease(0.5, 0.9, weight)
        seam = np.maximum(seam, groove(d, 0.5) * ease(0.5, 0.9, weight))
        low += 0.25 * ease(-0.8, 0.8, d) * weight
    # Folds: deep ones inside the bent joints, fine ones on the back of them, slanted ones at the wrist and the root of the thumb
    for f in FINGERS:
        for k in (0, 1, 2):
            _, t, length, phi, share = P[f, k]
            inner = ease(75, 125, np.abs(phi))
            span = np.exp(-(t / (4.6 if k else 6.0)) ** 2) * share * (0.5 if k == 0 else 1)
            wave = np.sin(t * 2.1 + 0.9 * np.sin(np.radians(phi) * 1.5 + k) + len(f))
            fine += (0.42 * inner + 0.20 * (1 - inner)) * span * wave * (1 - 0.9 * rubber)
    soft = (1 - rubber) * (1 - 0.6 * pad) * (1 - cuff)
    wobble = 1.6 * noise3(v * 0.07, 5)
    fold = np.sin(z * 0.62 + 3.2 * noise3(v * 0.05, 2) * 3 + x * 0.10)
    fine += 0.34 * fold * ease(-26, -10, z) * (1 - cuff) * (1 - rubber)
    web = np.exp(-(((x + 33) / 15) ** 2 + ((z + 68) / 17) ** 2))
    fine += 0.40 * np.sin((x * 0.75 - z * 0.45) + 4 * wobble) * web * soft
    fine += 0.55 * (noise3(v * 0.16, 7) - 0.5) * soft + 0.28 * (noise3(v * 0.42, 9) - 0.5) * soft
    # Wrist: knitted band and a strap with a tab on its back
    band = ease(-7.5, -5.5, z)
    fine -= 0.7 * groove(z + 6.5, 0.7)
    seam = np.maximum(seam, groove(z + 6.5, 0.7))
    turn = np.degrees(np.arctan2(x, y))          # 0 = back of the hand
    ribs = np.sin(np.radians(turn) * 46)
    around = 25 * np.radians(turn)
    d = np.maximum(np.abs(z - 6.5) - 9.0, -100)
    on = plate(d, 0.5) * band
    low += 1.1 * on
    d2 = rounded(around - 6, z - 6.5, 21, 8.0, 3.5)
    tab = plate(d2, 0.45)
    low += 1.3 * tab
    fine -= 0.4 * groove(d2 + 2.0, 0.4)
    seam = np.maximum(seam, groove(d2 + 2.0, 0.4) * 0.9)
    strap = np.maximum(on * 0.6, tab)
    fine += 0.28 * ribs * band * (1 - on) * (1 - tab)
    fine += 0.35 * (noise3(v * 0.13, 11) - 0.5) * strap
    return low, fine, {'rubber': rubber, 'palm': palm * (1 - band) * (1 - rubber), 'seam': np.clip(seam, 0, 1) * (1 - rubber), 'strap': strap, 'cuff': band * (1 - strap), 'pad': pad}


def sewn(v, n, P, side, cuff, deep=0.5):
    """The seam where the back meets the palm, with a row of stitches beside it: heights and masks."""
    line = groove(side, 0.10) * (1 - cuff)
    t = v[:, 2].copy()
    for f in FINGERS:
        t = np.where(P[f, 0][4] > 0.5, around_finger(P, f)[1], t)
    stitch = groove(side + 0.42, 0.10) * (1 - cuff) * ease(0.15, 0.4, np.sin(t * 2.2) + 0.55)
    return 0.3 * stitch - deep * line, line, stitch


def sport(v, n, w):
    """Smooth and tight: soft pads flow over the knuckles and fingers, lines run from them to the wrist, the palm has small holes."""
    P = places(v, n, w)
    x, y, z = v.T
    fingers = np.clip(sum(P[f, 0][4] for f in FINGERS), 0, 1)
    side = palm_side(v, n, P)
    palm, cuff, dorsal = ease(-0.12, 0.12, side), ease(-7, -4, z), ease(0.15, 0.45, n[:, 1])
    fine, seam, stitch = sewn(v, n, P, side, cuff)
    low, guard = np.zeros(len(v)), np.zeros(len(v))
    # A flat shield over every knuckle, narrower to the wrist
    for k, knot in enumerate(KNOTS):
        t = z - knot[2] - 4
        d = rounded((x - knot[0]) * (1 + 0.032 * np.clip(t + 8, 0, 20)), t + 0.35 * np.abs(x - knot[0]), 8.0, 9.5, 2.5)
        on = plate(d, 0.7) * dorsal
        low += on * (0.6 + 0.9 * np.clip(-d / 6, 0, 1) ** 0.7)
        fine -= 0.4 * groove(d - 1.1, 0.5) * dorsal + 0.45 * on * groove(t + 0.35 * np.abs(x - knot[0]) - 2.5, 0.5)
        guard = np.maximum(guard, on)
    # Two pads along every finger, cut in a slant
    for f in FINGERS:
        for k in (0, 1):
            weight, t, length, phi, _ = P[f, k]
            across = np.radians(phi) * (9.0 if f != 'little' else 8.0)
            if f == 'thumb' and k == 0:
                continue
            slant = t - length * (0.62 if k == 0 else 0.5) + np.abs(across) * 0.55
            d = rounded(across, slant, 5.6 if f != 'little' else 4.8, length * (0.24 if k == 0 else 0.32), 2.6)
            on = plate(d, 0.6) * ease(0.35, 0.65, weight)
            low += on * (0.5 + 0.7 * np.clip(-d / 5, 0, 1) ** 0.7)
            fine -= 0.35 * groove(d - 1.0, 0.45) * ease(0.3, 0.6, weight)
            guard = np.maximum(guard, on)
    # Pressed lines between the drops
    for a, b in zip(KNOTS, KNOTS[1:]):
        m = (a + b) / 2
        line = groove(x - m[0] * np.interp(z, (m[2], -12), (1, 0.45)), 0.5) * dorsal * (1 - fingers) * (1 - guard) * ease(-10, -16, z)
        fine -= 0.45 * line
        seam = np.maximum(seam, line * 0.8)
    # Small holes in the palm and between the pads of the fingers
    u, r = across_hand(x, y, z) / 3.4, z / 3.0
    u = u + 0.5 * (np.floor(r) % 2)
    hole = np.exp(-(((u % 1 - 0.5) * 3.4) ** 2 + ((r % 1 - 0.5) * 3.0) ** 2) / 0.32) * ease(0.6, 1.2, side) * (1 - fingers) * (1 - cuff) * ease(-88, -80, z)
    fine -= 0.55 * hole
    fine += folds(v, P, w, 0.40, 0.12) * (1 - guard) + 0.30 * np.sin(z * 0.55 + 7 * noise3(v * 0.05, 2)) * ease(-24, -10, z) * (1 - cuff)
    fine += 0.4 * (noise3(v * 0.12, 7) - 0.5) * (1 - guard) * (1 - cuff)
    # An elastic band
    fine -= 0.6 * groove(z + 6, 0.7)
    fine += 0.30 * np.sin(across_hand(x, y, z) * 2.4) * cuff
    low += 0.7 * cuff
    return low, fine, {'palm': palm * (1 - cuff), 'seam': np.maximum(seam, hole), 'guard': guard, 'cuff': cuff, 'stitch': stitch * (1 - guard)}


def driver(v, n, w):
    """Thin leather for driving: holes over the knuckles, an opening on the back under a strap with a snap, raised lines, stitches outside."""
    P = places(v, n, w)
    x, y, z = v.T
    fingers = np.clip(sum(P[f, 0][4] for f in FINGERS), 0, 1)
    side = palm_side(v, n, P)
    palm, dorsal = ease(-0.12, 0.12, side), ease(0.15, 0.45, n[:, 1])
    fine, seam, stitch = sewn(v, n, P, side, ease(-3, 0, z), 0.35)
    low, bare = np.zeros(len(v)), np.zeros(len(v))
    holes = [np.hypot((x - k[0]) / 1.0, (z - k[2] - 2.5) / 1.12) - 5.6 for k in KNOTS] + [rounded(x + 1, z + 30, 13.5, 11.5, 10)]
    for d in holes:
        on = plate(d, 0.35) * dorsal
        bare = np.maximum(bare, on)
        low -= 0.7 * plate(d, 0.8) * dorsal
        fine += 0.35 * groove(d - 1.0, 0.7) * dorsal
        fine -= 0.35 * groove(d - 2.3, 0.3) * dorsal
        seam = np.maximum(seam, 0.7 * groove(d - 2.3, 0.3) * dorsal)
    # Three raised lines, as such gloves have had for a hundred years
    for a, b in zip(KNOTS, KNOTS[1:]):
        m = (a + b) / 2
        line = groove(x - m[0] * np.interp(z, (m[2], -40), (1, 0.75)), 0.8) * dorsal * (1 - fingers) * ease(m[2] + 6, m[2] + 11, z) * ease(-46, -51, z)
        fine += 0.7 * line
    # Holes for air on the fingers
    for f in FINGERS:
        weight, t, length, phi, _ = P[f, 1 if f == 'thumb' else 0]
        u, r = np.radians(phi) * 9 / 3.0, (t - length * 0.62) / 3.0
        near = (np.abs(u) < 1.5) & (np.abs(r) < 2.5)
        hole = np.exp(-(((u + 0.5) % 1 - 0.5) ** 2 + ((r + 0.5) % 1 - 0.5) ** 2) * 9 / 0.35) * near * ease(0.4, 0.7, weight)
        fine -= 0.5 * hole
        seam = np.maximum(seam, hole)
    fine += folds(v, P, w, 0.45, 0.22) * (1 - bare)
    web = np.exp(-(((x + 32) / 15) ** 2 + ((z + 66) / 18) ** 2))
    fine += 0.35 * np.sin((x * 0.7 - z * 0.42) + 6 * noise3(v * 0.06, 5)) * web * (1 - fingers) + 0.35 * (noise3(v * 0.10, 7) - 0.5) * (1 - bare)
    # The strap and its snap
    d = rounded(x - 1, z + 8.5, 25, 6.0, 4)
    strap = plate(d, 0.4) * ease(-0.1, 0.2, n[:, 1])
    low += 1.25 * strap
    around = groove(d + 1.4, 0.28) * strap
    stitch = np.maximum(stitch * (1 - strap) * (1 - bare), around * ease(0.1, 0.4, np.sin((x + z) * 2.0) + 0.5))
    fine += 0.18 * around
    snap = np.hypot(x - 13, z + 8.5)
    metal = plate(snap - 3.9, 0.3) * strap
    fine += 0.75 * metal * np.sqrt(np.clip(1.15 - (snap / 4.2) ** 2, 0, 1)) - 0.35 * groove(snap - 2.5, 0.35) * metal
    return low, fine, {'palm': palm * (1 - strap), 'seam': seam * (1 - metal), 'skin': bare * (1 - strap), 'strap': strap, 'metal': metal, 'stitch': stitch}


def band_of(centres, slope, t, half):
    """The topmost of bands lying over each other like tiles: which one, how far from its middle, and height. Every next one covers the edge of the one before."""
    top, off, high = np.zeros(len(t)), np.zeros(len(t)), np.zeros(len(t))
    for k, c in enumerate(centres):
        d = t + slope(k) - c
        on = np.abs(d) < half
        edge = ease(half + 0.25, half - 0.25, np.abs(d))
        high = high * (1 - 0.65 * edge) + 0.62 * edge
        top, off = np.where(on, k + 1, top), np.where(on, d, off)
    return top, off, high


def wraps(v, n, w):
    """Strips of cloth wound around the wrist, the hand and every finger, as boxers do it."""
    P = places(v, n, w)
    x, y, z = v.T
    fingers = np.clip(sum(P[f, 0][4] for f in FINGERS), 0, 1)
    tilt = np.random.default_rng(4)
    # Around the hand: from the wrist to the knuckles, each strip a little askew, the last two cross on the back
    centres = [2, -8, -19, -30, -42, -54, -66, -78, -88, -24, -58]
    turns = [*tilt.uniform(-0.16, 0.16, 9), 0.62, -0.55]
    lean = tilt.uniform(-0.25, 0.25, 11)
    top, off, high = band_of(centres, lambda k: turns[k] * x + lean[k] * y, z, 9.0)
    ids, across = top, across_hand(x, y, z)
    for i, f in enumerate(FINGERS):
        phi, way = around_finger(P, f)
        mine = P[f, 0][4] > 0.5
        length = sum(P[f, k][2] for k in range(3))
        rows = np.arange(-2, length + 14, 7.2)
        skew = np.random.default_rng(i).uniform(1.2, 3.2, len(rows))
        t2, o2, h2 = band_of(rows, lambda k: skew[k] * np.sin(np.radians(phi) + i), way, 5.0)
        top, off, high = np.where(mine, t2, top), np.where(mine, o2, off), np.where(mine, h2 * 0.75, high)
        ids = np.where(mine, 100 * (i + 1) + t2, ids)
        across = np.where(mine, np.radians(phi) * 9, across)
    half = np.where(fingers > 0.5, 5.0, 9.0)
    edge = ease(1.1, 0.2, half - np.abs(off))
    # The cloth is pulled: folds along the strip, and loose ends of threads
    pull = np.sin(off * 1.7 + 5 * noise3(v * 0.09, 3) + ids) * ease(0.35, 0.7, noise3(v * 0.08, 12))
    fine = high - 0.35 + 0.16 * pull + 0.12 * edge * np.sin(across * 3.1 + ids) + 0.45 * folds(v, P, w, 0.4, 0.15)
    fine += 0.35 * (noise3(v * 0.13, 7) - 0.5)
    return 0.2 + 0 * z, fine, {'palm': ease(-0.12, 0.12, palm_side(v, n, P)), 'seam': edge, 'strip': ids, 'across': across, 'off': off, 'pull': pull}
