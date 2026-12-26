"""What is sewn onto a top of tops.py as a thing of its own thickness: lapels, collars, ties, pockets, plates. A patch is a net of rows and columns laid over cloth that has already fallen.
cloth = Cloth(g)                       the trunk of the garment: cloth.on(p) = the nearest places on it and where outside is, cloth.front(s, t) = a place of the flat front piece in space, cloth.ring(turn) = the neckline
add(g, 'flap', points, ...)            points[row, column], seen from outside with rows going up and columns to the right. Every patch is a piece of the pictures with its name; `copies` share its picture, `mirror` puts another one on the other side
tops.py takes them from g.patches. Their nets go into the game as they are, so keep them simple."""
import numpy as np
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator
from scipy.spatial import cKDTree

from tops_body import MIRROR, ease, unit
from tops_cloth import normals_of, smoothed


class Cloth:
    def __init__(self, g, calm=6):
        self.g, self.man = g, g.man
        faces = g.faces[np.isin(g.sheet, (0, 1, 3, 5))]
        points = smoothed(g.points, g.faces, calm)
        used = np.unique(faces)
        self.points, self.normals, self.weights = points[used], unit(smoothed(normals_of(points, g.faces), g.faces, 3))[used], g.weights[used]
        self.tree = cKDTree(self.points)
        self.charts = {k: self._chart(g.pieces[k], points) for k in ('front', 'back')}
        line = np.asarray(g.man.ring.data)
        a = np.arctan2(line[:, 0], -(line[:, 2] - g.man.neck[2])); order = np.argsort(a)
        self._ring = a[order], line[order]

    @staticmethod
    def _chart(piece, points):
        uv, p = piece['uv'], points[piece['used']]
        return LinearNDInterpolator(uv, p), NearestNDInterpolator(uv, p)

    def flat(self, name, s, t):
        """Places in space of a flat piece, mm as `at` has them"""
        one, other = self.charts[name]
        q = np.stack(np.broadcast_arrays(s, t), -1).astype(float)
        p = one(q)
        return np.where(np.isnan(p), other(q), p)

    def front(self, s, t):
        return self.flat('front', s, t)

    def neck(self, name='front'):
        """How high the flat piece reaches in its middle"""
        uv = self.g.pieces[name]['uv']
        return uv[np.abs(uv[:, 0]) < 6, 1].max()

    def ring(self, turn):
        """The neckline, 0 in front and half a turn behind, to the right of the man"""
        a, line = self._ring
        return np.stack([np.interp(turn, a, line[:, k], period=2 * np.pi) for k in range(3)], -1)

    def on(self, p, near=8):
        """The place on the cloth next to p, and the way out of it"""
        d, i = self.tree.query(p, k=near)
        w = 1 / (d + 3) ** 2; w = (w / w.sum(-1, keepdims=True))[..., None]
        middle, n = (self.points[i] * w).sum(-2), unit((self.normals[i] * w).sum(-2))
        return p - n * ((p - middle) * n).sum(-1, keepdims=True), n

    def off(self, p, far):
        """p laid on the cloth, `far` mm over it"""
        q, n = self.on(p)
        return q + n * np.asarray(far)[..., None]

    def clear(self, p, far):
        """p, but nowhere nearer than `far` to the cloth"""
        q, n = self.on(p)
        d = ((p - q) * n).sum(-1)
        return p + n * np.maximum(far - d, 0)[..., None]

    def walk(self, p, way, long, far=0.0, steps=10):
        """From p along the cloth in the direction `way`, `long` mm"""
        p = p.copy()
        for _ in range(steps):
            q, n = self.on(p)
            way = unit(way - n * (way * n).sum(-1, keepdims=True))
            p = q + way * (np.asarray(long) / steps)[..., None]
        return self.off(p, np.broadcast_to(far, p.shape[:-1]))

    def moved_by(self, p, near=6):
        d, i = self.tree.query(p, k=near)
        w = 1 / (d + 5) ** 2
        return (self.weights[i] * w[..., None]).sum(-2) / w.sum(-1)[..., None]


def add(g, name, points, copies=(), mirror=False, stiff=6, uv=None):
    """points = rows x columns x 3. copies = more nets of the same size with the same picture. stiff = of how many points of the cloth it takes its bones, more = it bends less"""
    rows, columns = points.shape[:2]
    i = np.arange(rows * columns).reshape(rows, columns)
    a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    odd = (np.add(*np.unravel_index(a, (rows, columns))) % 2)[:, None]
    faces = np.concatenate([np.where(odd, np.c_[a, b, c], np.c_[a, b, d]), np.where(odd, np.c_[a, c, d], np.c_[b, c, d])])
    if uv is None:                           # how far along the net, in mm
        across = np.concatenate([np.zeros((rows, 1)), np.cumsum(np.linalg.norm(np.diff(points, axis=1), axis=2), 1)], 1)
        along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=2).mean(1))])
        uv = np.stack([across - across[:, -1:] / 2, np.repeat(along[:, None], columns, 1)], -1)
    cloth, nets = g.cloth, []
    for net in (points, *copies):
        p = net.reshape(-1, 3)
        w = cloth.moved_by(p, stiff)
        if stiff > 40:
            w = np.broadcast_to(w.mean(0), w.shape).copy() * 0.6 + w * 0.4
        nets.append((p, normals_of(p, faces), w, False))
        if mirror:
            nets.append((p * MIRROR, nets[-1][1] * MIRROR, None, True))
    if not hasattr(g, 'patches'):
        g.patches = {}
    g.patches[name] = dict(uv=uv.reshape(-1, 2), faces=faces, nets=nets)
    first, old = len(g.points), len(g.faces)
    g.points = np.concatenate([g.points, nets[0][0]]); g.home = np.concatenate([g.home, nets[0][0]]); g.weights = np.concatenate([g.weights, nets[0][2]])
    g.pieces[name] = dict(faces=faces, used=np.arange(rows * columns) + first, uv=uv.reshape(-1, 2), own=np.zeros(0, bool))
    g.faces = np.concatenate([g.faces, faces + first])
    g.sheet, g.side = np.r_[g.sheet, np.full(len(faces), 7)], np.r_[g.side, np.zeros(len(faces), int)]


def block(cloth, places, far, lift=None, sunk=-2.0, edge=2.0):
    """A thing with walls on cloth. places = rows x columns x 3 of its upper side, far = mm over the cloth. Its edge goes round and down to the cloth"""
    far = np.broadcast_to(np.asarray(far, float), places.shape[:2])
    q, n = cloth.on(places)
    top = q + n * far[..., None] if lift is None else places + n * far[..., None]
    pad = np.pad(top, ((1, 1), (1, 1), (0, 0)), mode='edge')
    foot, m = cloth.on(pad)
    out = foot + m * sunk
    out[1:-1, 1:-1] = top
    return out


def round_corners(w, h, r, rows, columns):
    """Places of a rectangle of half sizes w, h with cut corners, from its lower left one"""
    x, y = np.meshgrid(np.linspace(-1, 1, columns), np.linspace(-1, 1, rows))
    narrow = np.interp(h - np.abs(y) * h, [0, r], [r * 0.7, 0])
    return x * (w - narrow), y * h
