"""Serious gloves, for agents and soldiers, and a few that are nothing but a pattern. `dress` is the only new shape here, everything else is another picture of colours over a glove that is there, see `over` in skins.py.
Camouflage has the colours of the hats and clothes of the fighter, so that they go together.
"""
import numpy as np

from cuts import KNOTS, sewn
from finishes import blend, leather, over, random_of
from hand import across_hand, ease, groove, noise3, plate
from party import Hand


# --- Dress gloves: thin and smooth, three raised lines on the back, a hem and a button
def dress(v, n, w):
    h = Hand(v, n, w)
    x, z = h.x, h.z
    fine, seam, stitch = sewn(v, n, h.P, h.side, ease(8, 11, z), 0.3)
    for a, b in zip(KNOTS, KNOTS[1:]):
        m = (a + b) / 2
        line = groove(x - m[0] * np.interp(z, (m[2], -30), (1, 0.66)), 0.75) * h.dorsal * (1 - h.fingers) * ease(m[2] + 6, m[2] + 12, z) * ease(-34, -40, z)
        fine += 0.75 * line
    # The hem: turned over and sewn
    hem = ease(5.0, 5.6, z)
    fine += 0.45 * hem - 0.3 * groove(z - 5.2, 0.35)
    around = across_hand(x, h.y, z)
    row = groove(z - 7.2, 0.24) * ease(0.1, 0.4, np.sin(around * 2.1) + 0.5)
    fine += 0.12 * row
    stitch = np.maximum(stitch, row)
    # A small button on the back of the wrist
    d = np.hypot(x - 1.5, z + 3.5)
    button = plate(d - 3.6, 0.3) * h.dorsal
    fine += button * (0.8 + 0.25 * groove(d - 3.0, 0.5)) - 0.25 * button * np.maximum(groove(np.hypot(x - 0.6, z + 3.5), 0.35), groove(np.hypot(x - 2.4, z + 3.5), 0.35))
    fine += 0.2 * (noise3(v * 0.10, 7) - 0.5)
    return h.none, fine, {'palm': h.palm, 'seam': seam * (1 - button), 'stitch': stitch * (1 - button), 'metal': button}


def smooth(s, m, colour, thread, button, rough=0.44, palm=None):
    paint = np.tile(np.asarray(colour, float), (len(s.v), 1)) if np.ndim(colour) == 1 else colour
    if palm is not None:
        paint = over(paint, palm, m['palm'])
    paint = over(over(paint, thread, m['stitch']), button, m['metal'])
    return {'paint': paint, 'rough': rough + 0.08 * m['palm'] - 0.12 * m['metal'], 'grain': 0.75 * (1 - m['metal']), 'metal': np.zeros(len(s.v)), 'kind': np.full(len(s.v), 0.26)}


def kid(s, m):
    """Thin black leather, nothing on it."""
    return smooth(s, m, (0.0105, 0.0105, 0.0120), (0.020, 0.020, 0.022), (0.030, 0.030, 0.033))


def gala(s, m):
    """White, for a ball or for a parade. A button of mother of pearl."""
    look = smooth(s, m, (0.262, 0.258, 0.244), (0.205, 0.200, 0.185), (0.300, 0.290, 0.275))
    return {**look, 'grain': 0.12 * look['grain'], 'kind': np.full(len(s.v), 0.70)}


# --- Agent: the driving gloves in black, with silver
def agent(s, m):
    look, _ = leather(s, m, (0.0110, 0.0115, 0.0135), (0.0085, 0.0088, 0.0100), (0.0075, 0.0078, 0.0090), (0.050, 0.052, 0.058))
    return {**look, 'paint': over(look['paint'], (0.40, 0.41, 0.43), m['metal'])}


# --- Army: the armoured first glove
def armoured(s, m, back, palm, strap, guard):
    paint = over(back, palm, m['palm'])
    paint = over(over(paint, strap, np.maximum(m['strap'], m['cuff'])), guard, m['guard'])
    woven = (1 - m['guard']) * (1 - m['palm'])
    return {'paint': paint, 'rough': 0.90 - 0.18 * m['palm'] - 0.30 * m['guard'], 'weave': woven * (1 - m['strap']) * (1 - m['cuff']), 'linen': woven * m['strap'], 'grain': 0.75 * m['palm']}


def blots(s, seed, long=1.7):
    """Smooth spots, longer across the hand, 0 to 1."""
    p = s.v * (1.0, 1.0, long)
    p = p + 5 * np.stack([noise3(s.v * 0.16, seed + k) - 0.5 for k in (50, 51, 52)], 1)
    return 0.72 * noise3(p * 0.085, seed) + 0.28 * noise3(p * 0.21, seed + 9)


def camouflage(s, ground, *spots):
    paint = np.tile(np.asarray(ground, float), (len(s.v), 1))
    for k, (colour, share) in enumerate(spots):
        b = blots(s, 71 + 13 * k)
        edge = np.quantile(b, 1 - share)
        paint = over(paint, colour, ease(edge - 0.012, edge + 0.012, b))
    return paint


def woodland(s, m):
    back = camouflage(s, (0.090, 0.079, 0.047), ((0.038, 0.050, 0.025), 0.42), ((0.038, 0.026, 0.017), 0.30), ((0.009, 0.009, 0.008), 0.16))
    return armoured(s, m, back, (0.020, 0.021, 0.014), (0.036, 0.038, 0.024), (0.013, 0.014, 0.012))


def field_camo(s, m):
    back = camouflage(s, (0.150, 0.115, 0.066), ((0.068, 0.068, 0.033), 0.40), ((0.046, 0.026, 0.013), 0.24), ((0.235, 0.190, 0.120), 0.13))
    return armoured(s, m, back, (0.062, 0.042, 0.022), (0.115, 0.078, 0.040), (0.034, 0.030, 0.021))


def desert(s, m):
    back = camouflage(s, (0.215, 0.158, 0.093), ((0.135, 0.088, 0.046), 0.36), ((0.270, 0.215, 0.140), 0.24), ((0.067, 0.039, 0.019), 0.10))
    return armoured(s, m, back, (0.105, 0.070, 0.038), (0.165, 0.118, 0.066), (0.095, 0.066, 0.037))


def winter(s, m):
    back = camouflage(s, (0.235, 0.238, 0.240), ((0.130, 0.137, 0.145), 0.34), ((0.052, 0.057, 0.063), 0.15), ((0.268, 0.270, 0.270), 0.18))
    return armoured(s, m, back, (0.034, 0.036, 0.040), (0.150, 0.155, 0.162), (0.060, 0.064, 0.070))


def covert(s, m):
    back = np.tile((0.0150, 0.0160, 0.0180), (len(s.v), 1))
    return armoured(s, m, back, (0.0100, 0.0102, 0.0110), (0.0110, 0.0115, 0.0125), (0.0085, 0.0086, 0.0090))


# --- Patterns on the dress glove
def hotdog(s, m):
    """Five sausages in a bun, with mustard."""
    finger = s.finger > 0
    roast = noise3(s.v * 0.12, 3)
    sausage = blend(roast, (0.115, 0.022, 0.008), (0.185, 0.045, 0.014))
    # Cuts from the grill
    cut = ease(0.9, 0.4, np.abs((s.along + 0.45 * s.across) % 13 - 6.5)) * (np.abs(s.across) < 9)
    sausage = over(sausage, (0.040, 0.010, 0.005), 0.75 * cut)
    zigzag = np.abs(((s.along / 11) % 1) - 0.5) * 4 - 1
    mustard = ease(2.2, 1.7, np.abs(s.across - 4.2 * zigzag) * 0.78) * finger * (s.along > 9)
    bun = blend(ease(-105, -10, s.z) * 0.6 + 0.4 * noise3(s.v * 0.05, 8), (0.300, 0.175, 0.062), (0.210, 0.088, 0.022))
    bun = over(bun, (0.330, 0.250, 0.135), m['palm'])
    # Sesame
    a, b = s.across / 7.5, s.z / 7.5
    i, j = np.round(a), np.round(b)
    one = (i * 57 + j * 131 + 40000).astype(int)
    d = np.hypot((a - i - 0.5 * (random_of(one, 1) - 0.5)) * 7.5 / 1.0, (b - j - 0.5 * (random_of(one, 2) - 0.5)) * 7.5 / 1.6)
    bun = over(bun, (0.330, 0.270, 0.170), ease(1.25, 0.95, d) * (random_of(one, 3) > 0.35) * (1 - m['palm']))
    # Leaves of salad between the two
    leaf = 5.0 + 2.6 * np.sin(s.across * 1.1) + 1.4 * np.sin(s.across * 2.7 + 1)
    paint = np.where(finger[:, None], sausage, bun)
    paint = over(paint, (0.300, 0.190, 0.004), mustard)
    paint = over(paint, blend(noise3(s.v * 0.4, 5), (0.050, 0.160, 0.012), (0.125, 0.260, 0.030)), finger & (s.along < leaf))
    look = smooth(s, m, paint, (0.09, 0.05, 0.02), (0.330, 0.190, 0.004))
    return {**look, 'rough': 0.62 - 0.26 * finger - 0.1 * mustard, 'grain': 0.15 * look['grain'], 'kind': np.where(finger, 0.22, 0.75)}


def melon(s, m):
    """The rind on the back, red with seeds inside."""
    turn = s.across + 13 * (noise3(s.v * 0.10, 4) - 0.5) + 6 * (noise3(s.v * 0.30, 14) - 0.5) + 2.5 * (noise3(s.v * 0.75, 24) - 0.5)
    wide = np.where(s.finger > 0, 9 * np.pi / 2, 18.0)
    stripe = np.abs((turn / wide) % 1 - 0.5) * 2
    rind = over(np.tile((0.070, 0.185, 0.040), (len(s.v), 1)), (0.012, 0.048, 0.014), ease(0.42, 0.55, stripe))
    rind = rind * (0.85 + 0.3 * noise3(s.v * 0.35, 6))[:, None]
    flesh = blend(noise3(s.v * 0.11, 9), (0.330, 0.022, 0.026), (0.400, 0.048, 0.044))
    a, b = s.across / 9.0, s.along / 11.0
    b = b + 0.5 * (np.floor(a) % 2)
    x, y = (a % 1 - 0.5) * 9.0, (b % 1 - 0.5) * 11.0
    seed = ease(0.15, -0.15, np.hypot(x / 1.15, y / 2.0 + 0.12 * np.abs(x)) - 0.95)
    flesh = over(flesh, (0.010, 0.006, 0.005), seed)
    paint = over(rind, flesh, m['palm'])
    edge = m['palm'] * (1 - m['palm']) * 4
    paint = over(paint, (0.265, 0.280, 0.190), np.maximum(edge, m['stitch']))
    look = smooth(s, m, paint, (0.265, 0.280, 0.190), (0.012, 0.048, 0.014))
    return {**look, 'grain': 0.3 * look['grain'], 'rough': 0.42 + 0.12 * m['palm']}


def cow(s, m):
    """White with black patches, pink in the palm."""
    b = blots(s, 33, 0.9)
    edge = np.quantile(b, 0.60)
    ragged = 0.010 * (noise3(s.v * 1.3, 2) - 0.5)
    paint = over(np.tile((0.262, 0.255, 0.238), (len(s.v), 1)), (0.012, 0.011, 0.011), ease(edge - 0.006, edge + 0.006, b + ragged))
    look = smooth(s, m, paint, (0.12, 0.10, 0.09), (0.42, 0.30, 0.10), palm=(0.300, 0.120, 0.105))
    return {**look, 'grain': 0.35 * look['grain'], 'rough': 0.86 - 0.28 * m['palm'], 'kind': 0.95 - 0.6 * m['palm']}


def zombie(s, m):
    """A hand of the undead: grey green skin, veins, stitched wounds, dirty finger ends."""
    skin_ = blend(noise3(s.v * 0.07, 12), (0.070, 0.105, 0.052), (0.125, 0.150, 0.080))
    skin_ = over(skin_, (0.080, 0.045, 0.070), 0.65 * ease(0.60, 0.80, noise3(s.v * 0.10, 18)))
    # Veins are where two smooth fields are equal
    p = s.v + 6 * np.stack([noise3(s.v * 0.11, k) - 0.5 for k in (41, 42, 43)], 1)
    vein = groove(noise3(p * (0.10, 0.10, 0.035), 44) - 0.5, 0.012)
    skin_ = over(skin_, (0.030, 0.045, 0.060), 0.6 * vein * (1 - 0.6 * m['palm']))
    ends = ease(0.0, 14.0, s.along - np.where(s.finger == 1, 52, np.where(s.finger == 5, 40, 58))) * (s.finger > 0)
    skin_ = over(skin_, (0.022, 0.020, 0.015), 0.85 * ends)
    wound, thread = np.zeros(len(s.v)), np.zeros(len(s.v))
    def sew(t, off, length):
        nonlocal wound, thread
        on = (np.abs(t) < length / 2) * 1.0
        wound = np.maximum(wound, groove(off, 1.3) * on)
        k = (t / 5.0) % 1 - 0.5
        thread = np.maximum(thread, ease(0.55, 0.25, np.abs(k) * 5.0) * ease(4.4, 3.9, np.abs(off)) * on)
    back = s.n[:, 1] > 0.1
    turn = np.radians(32)
    a, b = s.x - 1, s.z + 58
    sew(np.where(back & (s.finger == 0), a * np.cos(turn) + b * np.sin(turn), 999), b * np.cos(turn) - a * np.sin(turn) + 1.5 * np.sin(a * 0.16), 54)
    for f, at in ((2, 24), (4, 30), (1, 34)):                      # and around three of the fingers
        sew(np.where(s.finger == f, s.across, 999), s.along - at, 60)
    paint = over(skin_, (0.105, 0.012, 0.012), wound)
    paint = over(paint, (0.010, 0.009, 0.009), thread)
    look = smooth(s, m, paint, (0.030, 0.034, 0.022), (0.150, 0.130, 0.090))
    return {**look, 'grain': 0.5 * look['grain'], 'rough': 0.60 - 0.22 * wound, 'kind': np.full(len(s.v), 0.55)}
