"""Cloth for tops.py: a net cut and flattened like a sewing pattern, and its fall on the body. Everything is numbers, no Blender."""
import numpy as np
from numba import njit
from scipy import sparse
from scipy.sparse.linalg import splu

unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9)


def edges_of(faces):
    """Every edge once, and for each face the numbers of its edges (0-1, 1-2, 2-0)."""
    pairs = np.sort(faces[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1)
    e, back = np.unique(pairs, axis=0, return_inverse=True)
    return e, back.reshape(-1, 3)


def border_of(faces):
    e, of = edges_of(faces)
    return e[np.bincount(of.ravel(), minlength=len(e)) == 1]


def smoothed(values, faces, rounds, hold=None, strong=0.5):
    e, _ = edges_of(faces)
    n = len(values)
    near = sparse.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr()
    near = sparse.diags(1 / np.maximum(np.asarray(near.sum(1)).ravel(), 1)) @ near
    k = strong if hold is None else strong * (1 - hold)
    if values.ndim > 1 and hold is not None:
        k = k[:, None]
    for _ in range(rounds):
        values = values + (near @ values - values) * k
    return values


def normals_of(points, faces):
    a, b, c = points[faces].transpose(1, 0, 2)
    flat, out = np.cross(b - a, c - a), np.zeros_like(points)
    for i in range(3):
        np.add.at(out, faces[:, i], flat)
    return unit(out)


def split(points, faces, g, at=None, near=0.28, only=None):
    """New edges along g = 0. `at` = more values for every point, as columns; only = faces that may be cut. Returns points, faces, at, which old face each one was, and its side: -1 or 1"""
    points, g = points.copy(), g.copy().astype(float)
    at = np.zeros((len(points), 0)) if at is None else at.copy()
    can = np.ones(len(faces), bool) if only is None else only
    g[np.abs(g) < 1e-6] = 0
    e, _ = edges_of(faces[can])
    cross = e[g[e[:, 0]] * g[e[:, 1]] < 0]
    t = np.abs(g[cross[:, 0]]) / (np.abs(g[cross[:, 0]]) + np.abs(g[cross[:, 1]]))
    # A point that is almost on the line moves there
    order = np.argsort(np.minimum(t, 1 - t))
    moved, goal = set(), points.copy()
    for i in order:
        k = min(t[i], 1 - t[i])
        if k > near:
            break
        a, b = cross[i] if t[i] < 0.5 else cross[i][::-1]
        if a in moved or b in moved:
            continue
        moved.add(a)
        goal[a] = points[a] + (points[b] - points[a]) * k
        g[a] = 0
    points = goal
    new, more, values, count = {}, [], [], len(points)
    def middle(a, b):
        nonlocal count
        key = (min(a, b), max(a, b))
        if key not in new:
            k = abs(g[a]) / (abs(g[a]) + abs(g[b]))
            more.append(points[a] + (points[b] - points[a]) * k); values.append(at[a] + (at[b] - at[a]) * k)
            new[key] = count; count += 1
        return new[key]
    s = np.sign(g)[faces]
    crossed = can & (s.min(1) < 0) & (s.max(1) > 0)
    out, owner = [faces[~crossed]], [np.nonzero(~crossed)[0]]
    extra, whose = [], []
    for f in np.nonzero(crossed)[0]:
        a, b, c = faces[f]
        for _ in range(3):
            if g[a] == 0 and g[b] * g[c] < 0 or g[b] * g[c] > 0:
                break
            a, b, c = b, c, a
        if g[a] == 0:
            m = middle(b, c); extra += [(a, b, m), (a, m, c)]; whose += [f, f]
        else:
            m, n = middle(a, b), middle(c, a)
            extra += [(a, m, n), (m, b, c), (m, c, n)]; whose += [f] * 3
    if extra:
        out.append(np.array(extra)); owner.append(np.array(whose))
    faces, owner = np.concatenate(out), np.concatenate(owner)
    if more:
        points, at, g = np.r_[points, more], np.r_[at, np.array(values).reshape(len(more), -1)], np.r_[g, np.zeros(len(more))]
    side = np.where(g[faces][np.arange(len(faces)), np.abs(g[faces]).argmax(1)] < 0, -1, 1)
    return points, faces, at, owner, side


def used_only(faces, *columns):
    used = np.unique(faces)
    new = np.full(used.max() + 1, -1); new[used] = np.arange(len(used))
    return new[faces], used, *[c[used] for c in columns]


def flatten(faces, long, start, rounds=60):
    """A piece of cloth laid flat, as rigid as possible. long = lengths of the edges 0-1, 1-2, 2-0 of every face, start = a first guess with the same orientation"""
    a, b, c = long.T
    x = (a ** 2 + c ** 2 - b ** 2) / (2 * a)
    flat = np.stack([np.zeros((len(a), 2)), np.stack([a, np.zeros(len(a))], 1), np.stack([x, np.sqrt(np.maximum(c ** 2 - x ** 2, 1e-3))], 1)], 1)
    area = a * flat[:, 2, 1]
    cot = np.stack([((flat[:, (i + 1) % 3] - flat[:, (i + 2) % 3]) * (flat[:, i] - flat[:, (i + 2) % 3])).sum(1) / area for i in range(3)], 1)      # the corner across the edge i, i + 1
    cot = np.maximum(cot, 0.02)
    n = len(start)
    i, j, w = faces.ravel(), np.roll(faces, -1, 1).ravel(), cot.ravel()
    L = sparse.coo_matrix((np.r_[w, w, -w, -w], (np.r_[i, j, i, j], np.r_[i, j, j, i])), shape=(n, n)).tocsc() + sparse.identity(n, format='csc') * 1e-7
    solve = splu(L)
    d = flat - np.roll(flat, -1, 1)
    uv = start.copy()
    if np.median(np.cross(uv[faces[:, 1]] - uv[faces[:, 0]], uv[faces[:, 2]] - uv[faces[:, 0]])) < 0:
        d = d * [1, -1]
    for _ in range(rounds):
        now = uv[faces] - uv[np.roll(faces, -1, 1)]
        u, _, v = np.linalg.svd(np.einsum('fe,fei,fej->fij', cot, now, d))
        turn = u @ v
        flip = np.linalg.det(turn) < 0
        u[flip, :, 1] *= -1
        turn = u @ v
        want = np.einsum('fij,fej->fei', turn, d) * cot[..., None]
        right = np.zeros((n, 2))
        np.add.at(right, i, want.reshape(-1, 2)); np.add.at(right, j, -want.reshape(-1, 2))
        uv = solve.solve(right)
    return uv


# --- The fall
@njit(cache=True, fastmath=True)
def _field(field, low, step, x, y, z):
    a, b, c = (x - low[0]) / step - 0.5, (y - low[1]) / step - 0.5, (z - low[2]) / step - 0.5
    i, j, k = int(a), int(b), int(c)
    i, j, k = min(max(i, 0), field.shape[0] - 2), min(max(j, 0), field.shape[1] - 2), min(max(k, 0), field.shape[2] - 2)
    a, b, c = a - i, b - j, c - k
    f = field
    p, q = f[i, j, k] * (1 - c) + f[i, j, k + 1] * c, f[i, j + 1, k] * (1 - c) + f[i, j + 1, k + 1] * c
    r, s = f[i + 1, j, k] * (1 - c) + f[i + 1, j, k + 1] * c, f[i + 1, j + 1, k] * (1 - c) + f[i + 1, j + 1, k + 1] * c
    v = (p * (1 - b) + q * b) * (1 - a) + (r * (1 - b) + s * b) * a
    gx = (r * (1 - b) + s * b) - (p * (1 - b) + q * b)
    gy = (q - p) * (1 - a) + (s - r) * a
    p, q = f[i, j, k + 1] - f[i, j, k], f[i, j + 1, k + 1] - f[i, j + 1, k]
    r, s = f[i + 1, j, k + 1] - f[i + 1, j, k], f[i + 1, j + 1, k + 1] - f[i + 1, j + 1, k]
    gz = (p * (1 - b) + q * b) * (1 - a) + (r * (1 - b) + s * b) * a
    long = (gx * gx + gy * gy + gz * gz) ** 0.5 + 1e-9
    return v, gx / long, gy / long, gz / long


@njit(cache=True, fastmath=True)
def _fall(p, pairs, rest, soft, field, low, step, off, hold, home, frames, sub, gravity, rub, thick, near, damp):
    n, h = len(p), 1 / 60 / sub
    v, old, size = np.zeros_like(p), p.copy(), thick * 1.5
    table = 1 << 17
    head, after = np.empty(table, np.int64), np.empty(n, np.int64)
    for frame in range(frames):
        for s in range(sub):
            for i in range(n):
                for k in range(3):
                    old[i, k] = p[i, k]
                v[i, 1] -= gravity * h
                for k in range(3):
                    p[i, k] += v[i, k] * h
            for e in range(len(pairs)):
                a, b = pairs[e, 0], pairs[e, 1]
                x, y, z = p[a, 0] - p[b, 0], p[a, 1] - p[b, 1], p[a, 2] - p[b, 2]
                l = (x * x + y * y + z * z) ** 0.5 + 1e-9
                w = (l - rest[e]) / l / (2 + soft[e] / (h * h))
                p[a, 0] -= x * w; p[a, 1] -= y * w; p[a, 2] -= z * w
                p[b, 0] += x * w; p[b, 1] += y * w; p[b, 2] += z * w
            # Cloth does not go through cloth
            if s % 3 == 0:
                head[:] = -1
                for i in range(n):
                    c = (int(np.floor(p[i, 0] / size)) * 73856093 ^ int(np.floor(p[i, 1] / size)) * 19349663 ^ int(np.floor(p[i, 2] / size)) * 83492791) & (table - 1)
                    after[i] = head[c]; head[c] = i
                for i in range(n):
                    cx, cy, cz = int(np.floor(p[i, 0] / size)), int(np.floor(p[i, 1] / size)), int(np.floor(p[i, 2] / size))
                    for dx in range(-1, 2):
                        for dy in range(-1, 2):
                            for dz in range(-1, 2):
                                j = head[((cx + dx) * 73856093 ^ (cy + dy) * 19349663 ^ (cz + dz) * 83492791) & (table - 1)]
                                while j >= 0:
                                    if j < i:
                                        x, y, z = p[i, 0] - p[j, 0], p[i, 1] - p[j, 1], p[i, 2] - p[j, 2]
                                        d = x * x + y * y + z * z
                                        if d < thick * thick:
                                            hx, hy, hz = home[i, 0] - home[j, 0], home[i, 1] - home[j, 1], home[i, 2] - home[j, 2]
                                            if hx * hx + hy * hy + hz * hz > near * near:
                                                d = d ** 0.5 + 1e-9
                                                w = (thick - d) / d * 0.5
                                                p[i, 0] += x * w; p[i, 1] += y * w; p[i, 2] += z * w
                                                p[j, 0] -= x * w; p[j, 1] -= y * w; p[j, 2] -= z * w
                                    j = after[j]
            for i in range(n):
                if hold[i] > 0:
                    for k in range(3):
                        p[i, k] += (home[i, k] - p[i, k]) * hold[i]
                d, x, y, z = _field(field, low, step, p[i, 0], p[i, 1], p[i, 2])
                if d < off[i]:
                    m = off[i] - d
                    p[i, 0] += x * m; p[i, 1] += y * m; p[i, 2] += z * m
                    # It rubs on what is under it
                    a, b, c = p[i, 0] - old[i, 0], p[i, 1] - old[i, 1], p[i, 2] - old[i, 2]
                    q = a * x + b * y + c * z
                    a, b, c = a - q * x, b - q * y, c - q * z
                    l = (a * a + b * b + c * c) ** 0.5 + 1e-9
                    w = min(1.0, rub * m / l)
                    p[i, 0] -= a * w; p[i, 1] -= b * w; p[i, 2] -= c * w
                for k in range(3):
                    v[i, k] = (p[i, k] - old[i, k]) / h * damp
    return p


def fall(points, faces, rest, field, low, step, off, hold, frames=130, sub=12, gravity=9810.0, bend=1.0, stretch=0.0, rub=0.5, thick=6.0, near=16.0, noise=(None, 0.0), damp=0.997):
    """points = where the cloth begins, rest = lengths of its edges (edges_of), off = mm from the body it cannot go under, hold = how firmly a point stays where it began, bend = how soft folds are"""
    e, of = edges_of(faces)
    # Folds: points across an edge want to stay as far from each other as when the cloth is flat
    long = rest[of]
    first = {}
    pairs, far = [], []
    for f in range(len(faces)):
        for k in range(3):
            i = of[f, k]
            if i not in first:
                first[i] = f, k
                continue
            g, m = first[i]
            def top(f, k):
                a, b, c = long[f, k], long[f, (k + 1) % 3], long[f, (k + 2) % 3]
                x = (a * a + c * c - b * b) / (2 * a)
                return x if faces[f, k] < faces[f, (k + 1) % 3] else a - x, max(c * c - x * x, 1) ** 0.5
            (x, y), (u, w) = top(f, k), top(g, m)
            pairs.append((faces[f, (k + 2) % 3], faces[g, (m + 2) % 3])); far.append(((x - u) ** 2 + (y + w) ** 2) ** 0.5)
    pairs, rest_ = np.r_[e, pairs], np.r_[rest, far]
    soft = np.r_[np.full(len(e), stretch), np.full(len(far), bend)] * 1e-6
    order = np.random.default_rng(1).permutation(len(pairs))
    p = points.copy()
    if noise[0] is not None:
        p += np.random.default_rng(noise[0]).normal(size=p.shape) * noise[1]
    return _fall(p, pairs[order].astype(np.int64), rest_[order], soft[order], field.astype(np.float32), low, float(step), off.astype(float), hold.astype(float), points.copy(), frames, sub, gravity, rub, thick, near, damp)


# --- Pictures
@njit(cache=True)
def drawn(uv, width, height, over):
    """For every point of a picture that belongs to a triangle: which one and the shares of its corners. uv = places of corners in points of the picture"""
    owner, shares = np.full((height, width), -1, np.int32), np.zeros((height, width, 3), np.float32)
    for f in range(len(uv)):
        ax, ay, bx, by, cx, cy = uv[f, 0, 0], uv[f, 0, 1], uv[f, 1, 0], uv[f, 1, 1], uv[f, 2, 0], uv[f, 2, 1]
        whole = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(whole) < 1e-9:
            continue
        for y in range(max(0, int(min(ay, by, cy) - over)), min(height, int(max(ay, by, cy) + over) + 2)):
            for x in range(max(0, int(min(ax, bx, cx) - over)), min(width, int(max(ax, bx, cx) + over) + 2)):
                b = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / whole
                c = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / whole
                a = 1 - b - c
                m = min(a, b, c)
                if m >= -1e-4 or owner[y, x] < 0 and m > -0.15:
                    owner[y, x] = f; shares[y, x, 0] = a; shares[y, x, 1] = b; shares[y, x, 2] = c
    return owner, shares
