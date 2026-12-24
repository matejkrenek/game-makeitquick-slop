"""The hand under every glove: the base of MakeHuman, its fingers, and tools that say where on it a point is. Millimetres, axes as in arms.py."""
import json
import os

import numpy as np

base = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hand_base.json')))
FINGERS = ['thumb', 'index', 'middle', 'ring', 'little']
J = {f: np.array(j) * 1000 for f, j in base['joints'].items()}
unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)


def ease(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# Every finger has its own directions, the back of the thumb looks aside
BACK = {'thumb': (-0.80, 0.52, 0.10), 'index': (-0.10, 1, 0), 'middle': (0, 1, 0), 'ring': (0.06, 1, 0), 'little': (0.12, 1, 0)}


def frame(finger, k):
    """Axis along the bone, its back and its right side."""
    a, b = J[finger][k], J[finger][k + 1]
    along = unit(b - a)
    back = np.array(BACK[finger], float)
    back = unit(back - along * (back @ along))
    return a, b, along, back, np.cross(along, back)


def places(v, n, w):
    """For every point: how far along its finger, on which side of it."""
    out = {}
    for f in FINGERS:
        share = w[f + '1'] + w[f + '2'] + w[f + '3']
        for k in range(3):
            a, b, along, back, right = frame(f, k)
            d = v - a
            t = d @ along
            r = d - along * t[:, None]
            out[f, k] = (w[f + str(k + 1)], t, np.linalg.norm(b - a), np.degrees(np.arctan2(r @ right, r @ back)), share)
    return out


def noise3(p, seed=0):
    """Smooth noise from sines, 0 to 1."""
    g = np.random.default_rng(seed)
    out = 0
    for _ in range(9):
        out = out + np.sin(p @ g.normal(size=3) + g.uniform(0, 7))
    return 0.5 + out / 11


def plate(d, edge=0.7):
    """1 inside, 0 outside, d = distance from the outline, negative inside."""
    return ease(edge, -edge, d)


def rounded(x, y, w, h, r):
    qx, qy = np.abs(x) - w + r, np.abs(y) - h + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


def groove(d, width):
    return np.exp(-(d / width) ** 2)


def palm_side(v, n, P):
    """Below 0 on the back, above 0 on the palm side. On fingers by the angle, on the hand by where the surface looks."""
    x, y, z = v.T
    finger = {f: P[f, 0][4] for f in FINGERS}
    fingers = np.clip(sum(finger.values()), 0, 1)
    angle = np.zeros(len(v))
    for f in FINGERS:
        total = np.maximum(finger[f], 1e-6)
        a = sum(P[f, k][0] * np.abs(P[f, k][3]) for k in range(3)) / total
        angle += finger[f] * a
    side = (angle - 92) / 9 * fingers + (-n[:, 1] * 3.2 - 0.3) * (1 - fingers)
    thumb_root = ease(-22, -34, x) * ease(-15, -30, z) * ease(-75, -60, z) * (1 - fingers)
    return side * (1 - thumb_root) + thumb_root * (-(n @ np.array([-0.55, 0.8, 0.1])) * 3.2 + 0.2)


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


def across_hand(x, y, z):
    """Way around the hand in mm from the middle of its back, as threads go: the same number of stitches in every row."""
    wide, high = np.interp(z, (-105, -80, -30, 0), (43, 43, 33, 27)), np.interp(z, (-105, -30, 0), (13, 17, 18))
    psi = np.arctan2((x - 1) / wide, (y + np.interp(z, (-105, 0), (9, 1))) / high)
    s = np.linspace(-np.pi, np.pi, 721)
    step = np.hypot(np.cos(s) * 38, np.sin(s) * 15)
    way = np.cumsum(step) * (s[1] - s[0])
    return np.interp(psi, s, way - way[360])
