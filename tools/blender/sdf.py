"""Moulded shapes: distance fields on a grid turned into a mesh. Used where edges flow into each other, such as the polymer frame."""
import numpy as np
import shapely
from shapely.geometry import Polygon
from skimage.measure import marching_cubes


class Field:
    """Samples of space for x >= 0, the other half is mirrored."""
    def __init__(self, x, y, z, step):
        self.step = step
        self.low = np.array([-2 * step, y[0], z[0]], np.float32)
        axes = [np.arange(a, b + step, step, np.float32) for a, b in ((-2 * step, x), y, z)]
        self.shape = tuple(map(len, axes))
        self.x, self.y, self.z = np.meshgrid(*axes, indexing='ij', sparse=True)
        yy, zz = np.meshgrid(axes[1], axes[2], indexing='ij')
        self.plane = shapely.points(yy.ravel(), zz.ravel())

    def flat(self, polygon):
        """Distance to an outline in the side view, negative inside."""
        shapely.prepare(polygon)
        edge = shapely.distance(polygon.boundary, self.plane)
        inside = shapely.contains(polygon, self.plane)
        return np.where(inside, -edge, edge).astype(np.float32).reshape(1, *self.shape[1:])

    def slab(self, polygon, width, r):
        """The outline pulled to |x| <= width with edges rounded by r. Both may change over the side view."""
        a, b = self.flat(polygon) + r, self.x - width + r
        return np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - r

    def box(self, x, y, z, r=0.0):
        d = [np.abs(v - (a + b) / 2) - (b - a) / 2 + r for v, (a, b) in ((self.x, x), (self.y, y), (self.z, z))]
        out = np.sqrt(sum(np.maximum(v, 0) ** 2 for v in d))
        return out + np.minimum(np.maximum(np.maximum(d[0], d[1]), d[2]), 0) - r

    def mesh(self, d):
        d = np.broadcast_to(d, self.shape)
        whole = np.concatenate([d[:2:-1], d[2:]], axis=0)
        verts, faces, _, _ = marching_cubes(np.ascontiguousarray(whole), 0.0, spacing=(self.step,) * 3)
        verts[:, 0] -= (self.shape[0] - 3) * self.step
        verts[:, 1:] += self.low[1:]
        return verts, faces[:, ::-1]


def rounded(points, r):
    """An outline with convex and concave corners rounded by r."""
    return Polygon(points).buffer(-r, 32).buffer(2 * r, 32).buffer(-r, 32)


def blend(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k / 4


def without(a, b, k=0.0):
    if not k:
        return np.maximum(a, -b)
    return -blend(-a, b, k)


def ease(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
