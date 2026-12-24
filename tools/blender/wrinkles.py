"""Folds of a glove, found by physics: the material is longer than the hand under it, so it buckles where it has nowhere to go. Millimetres, axes as in arms.py.

`length` says how much too long it is: along the fingers at their joints, more on the inside, along the arm at the wrist, across the root of the thumb. What holds it down decides how wide the folds are:
thin rubber makes many small ones, thick leather a few large ones. The answer is only a small move of every point, so the hand, its skeleton and grips stay as they were.
"""
import numpy as np

from hand import FINGERS, ease, frame, noise3, palm_side, places, unit


def too_long(v, n, w):
    """For every point: the way along which there is too much of it, how deep folds may be there and how much of it there is, both 1 = the most."""
    P = places(v, n, w)
    x, y, z = v.T
    way, much = np.tile((0.0, 0.0, 1.0), (len(v), 1)), np.zeros(len(v))
    fingers = np.clip(sum(P[f, 0][4] for f in FINGERS), 0, 1)
    for f in FINGERS:
        for k in range(3):
            weight, t, length, phi, share = P[f, k]
            along = frame(f, k)[2]
            way += weight[:, None] * (along - (0, 0, 1))
            inner = ease(70, 130, np.abs(phi))
            wide = 6.5 if k else 8.0
            much = np.maximum(much, np.exp(-(t / wide) ** 2) * share * (0.55 + 0.45 * inner if k else 0.45))
        much = np.maximum(much, 0.07 * P[f, 0][4])
    wrist = np.exp(-((z + 9) / 13) ** 2)
    much = np.maximum(much, 0.85 * wrist)
    # Between the thumb and the index finger it is pulled together when the thumb closes
    web = np.exp(-(((x + 31) / 14) ** 2 + ((z + 62) / 20) ** 2)) * (1 - fingers)
    pull = unit(np.array((0.72, 0.1, -0.5)))
    way = way * (1 - web[:, None]) + pull * web[:, None]
    much = np.maximum(much, 0.75 * web)
    palm = ease(0.1, 0.6, palm_side(v, n, P)) * (1 - fingers)
    much = np.maximum(much, 0.32 * palm)
    much = np.maximum(much, 0.05)
    way = unit(way - n * (way * n).sum(1)[:, None])
    # Where a finger holds things it stays thin, grips were fitted to it
    thin = 1 - 0.6 * fingers * ease(0.0, 0.8, palm_side(v, n, P))
    return way, thin, much * (0.55 + 0.9 * noise3(v * 0.09, 31))


def wrinkle(v, n, w, faces, much=0.35, wide=7.0, deepest=2.0, rounds=500, seed=1, bend=0.05):
    """The same points with folds. faces = quads, much = how much longer it is, wide = mm from one fold to the next, deepest = mm, bend = how stiff it is."""
    way, thin, share = too_long(v, n, w)
    deepest = deepest * thin
    q = np.asarray(faces)
    e = np.unique(np.sort(np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]], q[:, [0, 2]], q[:, [1, 3]]]), 1), axis=0)
    a, b = e.T
    d = v[b] - v[a]
    long = np.linalg.norm(d, axis=1)
    along = ((d / long[:, None]) * unit(way[a] + way[b] + 1e-9)).sum(1)
    rest = long * (1 + much * (share[a] + share[b]) / 2 * along ** 2)
    count = np.bincount(np.r_[a, b], minlength=len(v)).astype(float)
    size = np.median(long)
    c = np.clip((size / long) ** 2, 0.2, 2.5)        # as if all lines of the mesh were equally long

    def near(p):
        """How far every point is from the middle of its neighbours."""
        out = np.stack([np.bincount(a, by, len(v)) - np.bincount(b, by, len(v)) for by in ((p[b] - p[a]) * c[:, None]).T], 1)
        return out / count[:, None]

    # An elastic sheet on a soft bed buckles into waves of 2 pi (bend / bed) ^ 1/4
    bed = bend * (np.pi * size / wide) ** 4        # half of it, because near() counts only a quarter of the curvature
    move = n * ((noise3(v * 0.5, seed) + noise3(v * 1.1, seed + 1) - 0.8) * 0.5)[:, None]
    speed = np.zeros_like(v)
    for i in range(rounds):
        grown = min(1, i / (rounds * 0.5))
        d = v[b] + move[b] - v[a] - move[a]
        now = np.linalg.norm(d, axis=1)
        pull = d * (c * (now - long - (rest - long) * grown) / now)[:, None]
        force = np.stack([np.bincount(a, pull[:, k], len(v)) - np.bincount(b, pull[:, k], len(v)) for k in range(3)], 1) / count[:, None]
        force -= bend * near(near(move))
        out = (move * n).sum(1)
        side = move - n * out[:, None]
        # It cannot go into the hand and holds on it a little
        force -= n * (bed * out + 0.8 * np.minimum(out, 0) + 0.5 * np.maximum(out - deepest, 0))[:, None] + 0.03 * side
        speed = speed * 0.92 + force * 0.35
        move = move + speed * 0.6
    out = (move * n).sum(1)
    return v + move + n * (np.clip(out, -0.2, deepest * 1.2) - out)[:, None]
