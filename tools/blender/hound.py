"""Makes the infected guard dog, models/zombie-hound.gltf.json with textures.
python tools/blender/hound.py [size of the texture, 2048]
Needs numpy, scipy, pillow, scikit-image, meshoptimizer, xatlas, and bpy for the occlusion.
The shape is a distance field built from slices through a dog: outlines come from the pictures in hound/ (side.webp, head.webp, harness.webp, made for this game), widths are written here. The same pictures are then laid on it from the side.

Its parts have the names of those of a person, so that crowd.js draws and wounds it as everybody else: arm, fore and hand are the front legs, thigh, shin and foot the back ones (the joint of the foot is the hock). The neck has no part of its own, it bends between chest and head.
It stands on straight legs, looks to -Z, metres. Attributes and `extras` as in zombies.py; `rest` = where the joint of each part is.
"""
import base64
import ctypes
import json
import os
import sys
import time

import bpy  # noqa: F401  mathutils needs it
import numpy as np
import xatlas
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from meshoptimizer._loader import lib
from PIL import Image
from scipy import ndimage
from skimage.measure import marching_cubes

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.normpath(os.path.join(HERE, '..', '..', 'models'))
SIZE = next((int(a) for a in sys.argv[1:] if a.isdigit()), 2048)
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
ease = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, k: a + (b - a) * (k[:, None] if np.ndim(k) and np.ndim(a) > np.ndim(k) else k)
load = lambda n: np.asarray(Image.open(os.path.join(HERE, 'hound', n + '.webp')).convert('RGB'), np.float32) / 255

# Places are written as in side.webp, where a pixel is a millimetre: u goes back, v goes down, x to the right side of the dog
FLOOR, MIDDLE = 985, 880
PARTS = ['pelvis', 'chest', 'head', *(f'{n}_{s}' for n in ('arm', 'fore', 'hand', 'thigh', 'shin', 'foot') for s in 'LR'), 'jaw']
JOINTS = {'pelvis': (0, 1190, 335), 'chest': (0, 985, 340), 'head': (0, 345, 200), 'jaw': (0, 275, 222), 'arm': (62, 600, 390), 'fore': (76, 632, 580), 'hand': (80, 625, 850), 'thigh': (62, 1225, 365), 'shin': (78, 1195, 575), 'foot': (84, 1412, 778)}
def joint(part):
    k, s = (part.split('_') + [''])[:2]
    x, u, v = JOINTS[k]
    return np.array([x * (-1 if s == 'L' else 1), u, v], float)
HEAD = lambda u, v: (78 + (u - 62) * 0.362, 185 + (v - 505) * 0.345)      # from head.webp to side.webp
FROM_HEAD = lambda u, v: (62 + (u - 78) / 0.362, 505 + (v - 185) / 0.345)
GEAR = lambda u, v: (470 + (u - 60) * 0.4, 254 + (v - 165) * 0.405)       # from harness.webp
FROM_GEAR = lambda u, v: (60 + (u - 470) / 0.4, 165 + (v - 254) / 0.405)


def table(rows):
    a = np.array(rows, float)
    return lambda x, i: np.interp(x, a[:, 0], a[:, i])


# --- Slices. across: u, top, bottom, half of the width. down: v, front, back, middle in x, half of the width
TRUNK = table([(462, 440, 470, 14), (475, 385, 520, 46), (500, 330, 548, 70), (540, 268, 562, 88), (600, 256, 576, 98), (660, 264, 584, 102), (720, 277, 586, 104), (780, 284, 584, 104), (840, 284, 564, 101), (900, 278, 536, 92), (960, 268, 500, 80), (1020, 263, 482, 72),
                    (1080, 263, 480, 72), (1140, 264, 478, 78), (1200, 279, 470, 80), (1250, 291, 455, 74), (1290, 305, 425, 60), (1318, 345, 395, 26)])
FORE = table([(330, 560, 690, 58, 26), (390, 520, 690, 66, 42), (440, 507, 686, 70, 48), (500, 520, 686, 74, 46), (560, 548, 682, 77, 40), (590, 562, 681, 78, 36), (620, 575, 672, 79, 32), (680, 585, 664, 79, 28), (740, 592, 657, 79, 25), (800, 596, 655, 80, 24), (850, 595, 660, 80, 26), (890, 583, 640, 82, 26),
              (920, 562, 628, 85, 30), (945, 535, 620, 87, 34), (970, 512, 612, 88, 35), (985, 515, 604, 88, 33)])
HIND = table([(300, 1150, 1290, 45, 32), (360, 1122, 1300, 56, 46), (420, 1116, 1318, 66, 48), (480, 1125, 1325, 74, 47), (540, 1140, 1326, 79, 42), (590, 1160, 1330, 81, 37), (620, 1178, 1339, 82, 34), (650, 1205, 1346, 83, 30), (680, 1235, 1363, 83, 27), (710, 1270, 1385, 84, 24), (740, 1302, 1413, 84, 22), (770, 1338, 1430, 84, 21),
              (800, 1371, 1432, 84, 20), (830, 1385, 1435, 84, 19), (860, 1394, 1436, 84, 19), (890, 1397, 1438, 85, 21), (920, 1396, 1441, 87, 27), (945, 1374, 1443, 88, 33), (968, 1354, 1443, 88, 34), (985, 1362, 1436, 88, 32)])
to_side = lambda rows: [(HEAD(u, 0)[0], HEAD(0, a)[1], HEAD(0, b)[1], w) for u, a, b, w in rows]
SKULL = table(to_side([(60, 500, 512, 5), (68, 480, 545, 17), (90, 468, 570, 23), (140, 455, 610, 26), (200, 435, 630, 30), (260, 415, 634, 33), (330, 395, 626, 36), (380, 372, 622, 40), (430, 345, 628, 46), (490, 305, 652, 56), (560, 265, 700, 65), (620, 248, 716, 69), (700, 236, 722, 70), (780, 232, 740, 67), (860, 250, 770, 62), (920, 330, 780, 48), (950, 430, 700, 20)]))
JAW = table(to_side([(194, 734, 744, 6), (215, 722, 765, 14), (260, 712, 793, 19), (330, 703, 780, 23), (400, 690, 766, 29), (480, 660, 750, 36), (560, 630, 735, 42), (640, 620, 700, 44), (680, 630, 670, 20)]))
NECK = [((345, 200), 78, 62), ((385, 226), 80, 62), ((460, 296), 90, 66), ((525, 352), 116, 74), ((600, 420), 150, 88)]   # middle, half of the height, half of the width


def lens(a, b, x, y, z, power=2.0):
    """About how far a point is from a slice: (y - middle) / half of the height and (x - middle) / half of the width."""
    r = (np.abs(x) ** power + np.abs(y) ** power) ** (1 / power)
    return (r - 1) * z


soft = lambda a, b, k: np.minimum(a, b) - np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)


def ends(x, a, b):
    return np.maximum(np.maximum(a - x, x - b), 0)


def across(t, x, u, v, power=2.2):
    a, b, w = (t(u, i) for i in (1, 2, 3))
    h = np.maximum((b - a) / 2, 1)
    lo, hi = SPAN[t]
    return np.hypot(np.maximum(lens(0, 0, x / w, (v - (a + b) / 2) / h, np.minimum(h, w), power), 0), ends(u, lo, hi)) + np.minimum(lens(0, 0, x / w, (v - (a + b) / 2) / h, np.minimum(h, w), power), 0)


def down(t, x, u, v):
    a, b, m, w = (t(v, i) for i in (1, 2, 3, 4))
    h = (b - a) / 2
    d = lens(0, 0, (x - m) / w, (u - (a + b) / 2) / h, np.minimum(h, w), 2.2)
    lo, hi = SPAN[t]
    return np.hypot(np.maximum(d, 0), ends(v, lo, hi)) + np.minimum(d, 0)


SPAN = {TRUNK: (462, 1318), FORE: (340, 980), HIND: (310, 980), SKULL: (HEAD(60, 0)[0], HEAD(950, 0)[0]), JAW: (HEAD(194, 0)[0], HEAD(680, 0)[0])}


def neck(x, u, v):
    best = None
    for (a, ha, wa), (b, hb, wb) in zip(NECK, NECK[1:]):
        a, b = np.array(a, float), np.array(b, float)
        d = b - a
        k = np.clip(((u - a[0]) * d[0] + (v - a[1]) * d[1]) / (d @ d), 0, 1)
        h, w = ha + (hb - ha) * k, wa + (wb - wa) * k
        off = np.sqrt((u - a[0] - d[0] * k) ** 2 + (v - a[1] - d[1] * k) ** 2)
        f = (np.sqrt((off / h) ** 2 + (x / w) ** 2) - 1) * w
        best = f if best is None else soft(best, f, 12)
    return best


def ball(x, u, v, at, r):
    """r = one number, or one for each axis"""
    r = np.broadcast_to(np.array(r, float), 3)
    return (np.sqrt(((x - at[0]) / r[0]) ** 2 + ((u - at[1]) / r[1]) ** 2 + ((v - at[2]) / r[2]) ** 2) - 1) * r.min()


def cone(x, u, v, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    k = np.clip(((x - a[0]) * d[0] + (u - a[1]) * d[1] + (v - a[2]) * d[2]) / (d @ d), 0, 1)
    return np.sqrt((x - a[0] - d[0] * k) ** 2 + (u - a[1] - d[1] * k) ** 2 + (v - a[2] - d[2] * k) ** 2) - (ra + (rb - ra) * k)


def flat(points, u, v):
    """Distance to an outline seen from the side, negative inside"""
    p = np.array(points, float)
    d, inside = np.full(np.broadcast(u, v).shape, 1e9), np.zeros(np.broadcast(u, v).shape, bool)
    for a, b in zip(p, np.roll(p, -1, 0)):
        e = b - a
        k = np.clip(((u - a[0]) * e[0] + (v - a[1]) * e[1]) / (e @ e), 0, 1)
        d = np.minimum(d, np.hypot(u - a[0] - e[0] * k, v - a[1] - e[1] * k))
        inside ^= ((a[1] > v) != (b[1] > v)) & (u < (b[0] - a[0]) * (v - a[1]) / np.where(b[1] == a[1], 1e-9, b[1] - a[1]) + a[0])
    return np.where(inside, -d, d)


EAR = [HEAD(*p) for p in [(742, 262), (752, 150), (782, 26), (812, 46), (846, 130), (888, 215), (912, 310), (885, 385), (835, 400), (770, 330)]]
EYE = (*HEAD(511, 384), 43.5, 12.5)       # u, v, x, radius


def ear(x, u, v):
    k = np.clip((HEAD(0, 380)[1] - v) / 125, 0, 1)                 # up
    s = (u - HEAD(800, 0)[0]) / 26                       # to the back: the shell opens to the side and forward
    mid = 47 + 16 * k + 9 * s - 7 * s * s * (1 - 0.5 * k)
    f = flat(EAR, u[0], v[0])[None]
    d = np.abs(x - mid) * 0.9 - (4.2 - 2.0 * k)
    return np.maximum(f, d) * 0.8


def trunk(x, u, v):
    d = soft(across(TRUNK, x, u, v), neck(x, u, v), 45)
    d = soft(d, ball(x, u, v, (0, 1270, 345), (52, 56, 62)), 40)     # the rump is round
    d = soft(d, cone(x, u, v, (0, 1290, 292), (0, 1362, 276), 15, 9), 16)     # what is left of the tail
    return d


def legs(x, u, v):
    """The front and the back leg of the right side"""
    f, h = down(FORE, x, u, v), down(HIND, x, u, v)
    for t, front, sign in ((f, 520, 1), (h, 1362, 1)):
        for n, o in enumerate((-25, -8.5, 8.5, 25)):
            a = ball(x, u, v, (88 + o, front + 9 + abs(o) * 0.5, 966), (10, 23, 17))
            if front < 900:
                f = soft(f, a, 5)
            else:
                h = soft(h, a, 5)
    f = soft(f, ball(x, u, v, (80, 655, 868), (9, 9, 12)), 8)
    return f, h


def skull(x, u, v):
    a, b = SKULL(u, 1), SKULL(u, 2)
    up = np.clip((b - v) / np.maximum(b - a, 1), 0, 1)
    narrow = 1 - 0.30 * ease(HEAD(470, 0)[0], HEAD(330, 0)[0], u) * up          # the bridge of the nose
    d = across(SKULL, x / narrow, u, v, 2.4)
    d = soft(d, ball(x, u, v, (39, *HEAD(500, 342)), (13, 26, 9)), 14)   # brow
    d = soft(d, ball(x, u, v, (50, *HEAD(650, 560)), (24, 48, 38)), 20)       # cheek
    d = -soft(-d, ball(x, u, v, (EYE[2] + 14, EYE[0], EYE[1]), (15, 16, 11)), 5)      # the socket
    d = -soft(-d, ball(x, u, v, (13, *HEAD(98, 528)), (5, 8, 4)), 6)     # nostril
    return soft(d, ear(x, u, v), 9)


def jaw(x, u, v):
    return across(JAW, x, u, v, 2.3)


# --- The harness lies on the body where harness.webp has something
def mask_of(im):
    bg = np.median(np.concatenate([im[:8].reshape(-1, 3), im[-8:].reshape(-1, 3)]), 0)
    m = (np.abs(im - bg).max(2) > 0.075)
    m = ndimage.binary_closing(ndimage.binary_opening(m, iterations=2), iterations=6)
    l, n = ndimage.label(m)
    return l == 1 + np.argmax(ndimage.sum(m, l, range(1, n + 1)))


def grid(lo, hi, step):
    axes = [np.arange(a, b + step, step, np.float32) for a, b in zip(lo, hi)]
    return axes, np.meshgrid(*axes, indexing='ij', sparse=True)


def surface(d, lo, step):
    p, f, _, _ = marching_cubes(np.ascontiguousarray(np.broadcast_to(d, d.shape)).astype(np.float32), 0.0, spacing=(step,) * 3)
    return p + lo, f


def smoothed(p, f, times=6):
    """Without the steps of the grid, and without getting smaller"""
    from scipy.sparse import coo_matrix
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    a = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(p), len(p))).tocsr()
    a.data[:] = 1
    deg = np.asarray(a.sum(1)).ravel()[:, None]
    for _ in range(times):
        for k in (0.5, -0.53):
            p = p + k * (a @ p / deg - p)
    return p


def normals(p, f):
    n = np.zeros_like(p)
    c = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
    for i in range(3):
        np.add.at(n, f[:, i], c)
    return unit(n)


def simpler(index, p, count, error=0.02, target=None):
    index = np.ascontiguousarray(index, np.uint32).ravel()
    p = np.ascontiguousarray(p, np.float32)
    out = np.zeros(len(index), np.uint32)
    got = ctypes.c_float(0)
    lib.meshopt_simplify.restype = ctypes.c_size_t
    lib.meshopt_simplify.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_size_t, ctypes.c_void_p, ctypes.c_size_t, ctypes.c_size_t, ctypes.c_size_t, ctypes.c_float, ctypes.c_uint, ctypes.c_void_p]
    n = lib.meshopt_simplify(out.ctypes.data, index.ctypes.data, len(index), p.ctypes.data, len(p), 12, count * 3, error, 0, ctypes.addressof(got))
    return out[:n].reshape(-1, 3)


def sloppy(index, p, count):
    """The same without keeping holes and seams, for shadows and far away"""
    index, p = np.ascontiguousarray(index, np.uint32).ravel(), np.ascontiguousarray(p, np.float32)
    out, size, a = np.zeros(len(index), np.uint32), ctypes.c_size_t, lambda x: ctypes.c_void_p(x.ctypes.data)
    lib.meshopt_simplifySloppy.restype, lib.meshopt_simplifySloppy.argtypes = size, None
    return out[:lib.meshopt_simplifySloppy(a(out), a(index), size(len(index)), a(p), size(len(p)), size(12), size(count * 3), ctypes.c_float(0.2), None)].reshape(-1, 3)


def compact(p, f):
    used, f = np.unique(f, return_inverse=True)
    return p[used], f.reshape(-1, 3), used


FUR, GEARED, IVORY, EYES, CLAW, METAL = range(6)
pieces = []


def add(name, kind, p, f, part=None):
    p, f = np.asarray(p, float), np.asarray(f)
    if np.sum(np.cross(p[f[:, 1]], p[f[:, 2]]) * p[f[:, 0]]) < 0:   # triangles look out
        f = f[:, ::-1]
    pieces.append({'name': name, 'kind': kind, 'p': p, 'f': f, 'part': part})
    say(name, len(f), 'triangles')


def mirrored(p, f):
    return np.concatenate([p, p * [-1, 1, 1]]), np.concatenate([f, f[:, ::-1] + len(p)])


def build():
    lo, hi, step = np.array([-150, 60, 0], float), np.array([150, 1460, 995], float), 4.0
    _, (x, u, v) = grid(lo, hi, step)
    t = trunk(x, u, v)
    f, h = legs(np.abs(x), u, v)
    head = skull(np.abs(x), u, v)
    # The mouth is cut out of the head
    whole = soft(soft(soft(t, head, 26), f, 26), h, 30)
    p, tri = surface(whole, lo, step)
    p = smoothed(p, tri)
    say('body', len(tri))
    q, g, _ = compact(p, simpler(tri, p, 7600))
    add('body', FUR, q, g)
    lo, hi, step = np.array([-60, 110, 215], float), np.array([60, 310, 300], float), 2.0
    _, (x, u, v) = grid(lo, hi, step)
    p, tri = surface(jaw(x, u, v), lo, step)
    p = smoothed(p, tri, 3)
    q, g, _ = compact(p, simpler(tri, p, 500))
    add('jaw', FUR, q, g, 'jaw')
    # Tongue
    _, (x, u, v) = grid(np.array([-30, 120, 235.]), np.array([30, 270, 275.]), 2.0)
    a, b = HEAD(265, 706), HEAD(520, 640)
    p, tri = surface(cone(x * 0.55, u, v, (0, *a), (0, *b), 5, 9), np.array([-30, 120, 235.]), 2.0)
    q, g, _ = compact(p, simpler(tri, p, 120))
    add('tongue', FUR, q, g, 'jaw')
    # Teeth: [place of the root, of the tip, radius, part]
    def spike(root, tip, r, n=5):
        root, tip = np.array(root, float), np.array(tip, float)
        w = unit(tip - root)
        a = unit(np.cross(w, [0.3, 1, 0.2])); b = np.cross(w, a)
        ring = lambda c, r: [c + r * (np.cos(i * 2 * np.pi / n) * a + np.sin(i * 2 * np.pi / n) * b) for i in range(n)]
        p = np.array(ring(root, r) + ring(root + (tip - root) * 0.55, r * 0.72) + [tip])
        f = [(i, (i + 1) % n, n + i) for i in range(n)] + [((i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)]
        return p, np.array(f)
    for part, rows in (('head', [(17, (228, 622), (258, 676), 5), (6, (170, 612), (172, 645), 3.4), (12, (190, 615), (196, 645), 3.6), (24, (300, 622), (303, 645), 3.6), (27, (345, 616), (348, 642), 4.4), (31, (385, 612), (388, 640), 5)]),
                       ('jaw', [(14, (244, 720), (226, 664), 5), (4, (206, 735), (202, 708), 3), (9, (214, 733), (212, 706), 3), (19, (300, 712), (298, 690), 3.4), (22, (348, 704), (346, 672), 4.6), (26, (392, 692), (391, 656), 5.4), (31, (438, 676), (438, 640), 5.4)])):
        for x, a, b, r in rows:
            p, f = spike((x, *HEAD(*a)), (x + (1.5 if part == 'head' else 1), *HEAD(*b)), r)
            add('tooth', IVORY, *mirrored(p, f), part)
    for foot, front in (('hand', 505), ('foot', 1347)):
        for o in (-25, -8.5, 8.5, 25):
            p, f = spike((88 + o, front + 10 + abs(o) * 0.5, 966), (88 + o, front - 10 + abs(o) * 0.5, 980), 5)
            add('claw', CLAW, *mirrored(p, f), foot)
    # Eyes
    n, m = 10, 7
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    ring = [[0, 0, 1]] + [[np.sin(j * np.pi / m) * np.cos(i), np.sin(j * np.pi / m) * np.sin(i), np.cos(j * np.pi / m)] for j in range(1, m) for i in a] + [[0, 0, -1]]
    f = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [t for j in range(m - 2) for i in range(n) for t in ((1 + j * n + i, 1 + (j + 1) * n + i, 1 + j * n + (i + 1) % n), (1 + j * n + (i + 1) % n, 1 + (j + 1) * n + i, 1 + (j + 1) * n + (i + 1) % n))] + [(1 + (m - 2) * n + i, 1 + (m - 1) * n, 1 + (m - 2) * n + (i + 1) % n) for i in range(n)]
    p = np.array(ring)[:, [2, 0, 1]] * EYE[3] + [EYE[2], EYE[0], EYE[1]]
    f = np.array(f)
    if np.sum(np.cross(p[f[0, 1]] - p[f[0, 0]], p[f[0, 2]] - p[f[0, 0]]) * (p[f[0, 0]] - [EYE[2], EYE[0], EYE[1]])) < 0:
        f = f[:, ::-1]
    add('eyes', EYES, *mirrored(p, f), 'head')
    # The harness
    m = mask_of(load('harness'))
    away = ndimage.gaussian_filter(ndimage.distance_transform_edt(~m) - ndimage.distance_transform_edt(m), 3) * 0.4
    lo, hi, step = np.array([-150, 455, 215], float), np.array([150, 1080, 625], float), 4.0
    _, (x, u, v) = grid(lo, hi, step)
    f, h = legs(np.abs(x), u, v)
    b = soft(trunk(x, u, v), f, 26)
    gu, gv = FROM_GEAR(u[0], v[0])
    o = ndimage.map_coordinates(away, [np.broadcast_to(gv, b.shape[1:]), np.broadcast_to(gu, b.shape[1:])], order=1, mode='constant', cval=60)
    handle = flat([GEAR(*q) for q in [(690, 175), (1050, 175), (1060, 60), (700, 30)]], u[0], v[0])
    shell = np.maximum(np.maximum(b - 10, -(b + 4)), np.maximum(o, -handle)[None] * 0.8)
    p, tri = surface(shell, lo, step)
    p = smoothed(p, tri, 4)
    q, g, _ = compact(p, simpler(tri, p, 2300))
    add('harness', GEARED, q, g)
    # Its handle, two rings
    from itertools import pairwise
    def tube(points, r, n=6, closed=False):
        points = [np.array(q, float) for q in points]
        ps, fs = [], []
        k = len(points)
        for i, c in enumerate(points):
            w = unit((points[(i + 1) % k] if closed or i < k - 1 else c) - (points[i - 1] if closed or i else c))
            a = unit(np.cross(w, [1, 0, 0.01])); d = np.cross(w, a)
            ps += [c + r * (np.cos(j * 2 * np.pi / n) * a + np.sin(j * 2 * np.pi / n) * d) for j in range(n)]
        for i, j in (pairwise([*range(k), 0]) if closed else pairwise(range(k))):
            fs += [t for s in range(n) for t in ((i * n + s, i * n + (s + 1) % n, j * n + s), (i * n + (s + 1) % n, j * n + (s + 1) % n, j * n + s))]
        f, p = np.array(fs), np.array(ps)
        c = np.repeat(np.array(points), n, 0)
        t = f[:4]
        if np.sum(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]) * (p[t[:, 0]] - c[t[:, 0]])) < 0:
            f = f[:, ::-1]
        return p, f
    add('handle', GEARED, *tube([(0, *GEAR(*q)) for q in [(700, 175), (715, 115), (760, 82), (880, 66), (1000, 86), (1035, 125), (1060, 180)]], 7.5))
    circle = lambda c, r, tilt: [(c[0] + r * np.sin(a) * tilt[0], c[1] + r * np.sin(a) * tilt[1], c[2] + r * np.cos(a)) for a in np.linspace(0, 2 * np.pi, 9, endpoint=False)]
    add('ring', METAL, *tube(circle((0, 1052, 262), 17, (1, 0)), 2.6, 5, True))
    # The muzzle it tore off hangs from its neck: straps in a cage of leather
    c, bars = np.array([0, 452, 520.]), []
    top = np.array([0, 470, 470.])
    ring = lambda k, r: [(r * np.cos(a), 458 - 26 * k + r * 0.8 * np.sin(a), 512 + 78 * k) for a in np.linspace(0, 2 * np.pi, 10, endpoint=False)]
    for k, r in ((0, 40), (0.5, 35), (1, 24)):
        bars.append(tube(ring(k, r), 4.2, 5, True))
    for n in range(5):   # one of the ribs is broken
        a = n * 2 * np.pi / 6 + 0.4
        bars.append(tube([(r * np.cos(a), 458 - 26 * k + r * 0.8 * np.sin(a), 512 + 78 * k) for k, r in ((0, 40), (0.5, 35), (1, 24), (1.12, 6))], 3.6, 4))
    for s in (-1, 1):
        bars.append(tube([(s * 40, 458, 512), (s * 62, 478, 440), (s * 74, 520, 350), (s * 52, 575, 262), (0, 590, 240)], 5, 4))
    for p, f in bars:
        add('muzzle', GEARED, p, f, 'chest')


# --- How it bends
def weights(p, o):
    """Share of each part in each point"""
    n = len(p)
    g = np.zeros((n, 16))
    at = {k: i for i, k in enumerate(PARTS)}
    if o['part']:
        k = o['part']
        if k in at:
            g[:, at[k]] = 1
        else:
            g[p[:, 0] < 0, at[k + '_L']] = 1; g[p[:, 0] >= 0, at[k + '_R']] = 1
        return g
    x, u, v = p.T
    a = np.abs(x)
    # Along the trunk: pelvis, chest, and the neck between chest and head
    hind = ease(930, 1090, u)
    d = np.array([345 - 560, 200 - 385.])
    k = ((u - 560) * d[0] + (v - 385) * d[1]) / (d @ d)
    up = ease(-0.02, 1.02, k) * (u < 640)
    base = np.zeros((n, 16))
    base[:, at['pelvis']] = hind; base[:, at['chest']] = (1 - hind) * (1 - up); base[:, at['head']] = (1 - hind) * up
    f, h = legs(a[:, None, None], u[:, None, None], v[:, None, None])
    if o['kind'] == GEARED:
        base[:, 2] *= 0; base = unit(base) if False else base / base.sum(1, keepdims=True)
        return base
    t = trunk(a[:, None, None], u[:, None, None], v[:, None, None]).ravel()
    for limb, field, names, share in (('f', f.ravel(), ('arm', 'fore', 'hand'), ease(400, 560, v)), ('h', h.ravel(), ('thigh', 'shin', 'foot'), ease(350, 510, v))):
        inside = ease(16, -10, field - t) if False else ease(-6, 26, t - field)
        k = share * np.maximum(inside, ease(600, 640, v)) * (np.abs(u - (610 if limb == 'f' else 1250)) < 240)
        if limb == 'f':
            two = ease(545, 620, v + (u - 630) * 0.3); three = ease(828, 875, v)
        else:
            knee, hock = joint('shin')[1:], joint('foot')[1:]
            two = ease(-34, 40, (v - knee[1]) * 0.75 + (u - knee[0]) * 0.30); three = ease(-30, 26, (v - hock[1]) * 0.93 - (u - hock[0]) * 0.36)
        own = np.stack([(1 - two), two * (1 - three), two * three], 1)
        base *= (1 - k)[:, None]
        for i, name in enumerate(names):
            for s, side in (('L', x < 0), ('R', x >= 0)):
                base[:, at[f'{name}_{s}']] += k * own[:, i] * side
    return base


# --- Pictures
def noise(p, size, octaves=4, seed=0):
    out, amp, total = np.zeros(len(p), np.float32), 1.0, 0
    rnd = np.random.default_rng(seed)
    for o in range(octaves):
        t = rnd.random((32, 32, 32), np.float32)
        out += amp * ndimage.map_coordinates(t, (p / (size / 2 ** o)).T + rnd.random(3)[:, None] * 32, order=1, mode='grid-wrap')
        total += amp; amp *= 0.5
    out /= total
    return np.clip((out - 0.5) * 1.9 + 0.5, 0, 1)


def raster(uv, f):
    """For each texel the triangle and its shares"""
    tri = np.full((SIZE, SIZE), -1, np.int32)
    bar = np.zeros((SIZE, SIZE, 3), np.float32)
    t = uv[f] * SIZE
    for i, (a, b, c) in enumerate(t):
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, SIZE), min(y1, SIZE)
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9 or x1 <= x0 or y1 <= y0:
            continue
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        k1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d
        k2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d
        k = np.stack([1 - k1 - k2, k1, k2], -1)
        ok = k.min(-1) > -0.02
        tri[y0:y1, x0:x1][ok] = i; bar[y0:y1, x0:x1][ok] = k[ok]
    return tri, bar


def look(im, u, v):
    return np.stack([ndimage.map_coordinates(im[..., i], [np.clip(v, 0, im.shape[0] - 1), np.clip(u, 0, im.shape[1] - 1)], order=1, mode='nearest') for i in range(3)], 1)


def inward(im, m, deep):
    """The picture with everything near its edge and outside filled by what is further in"""
    core = ndimage.binary_erosion(m, iterations=deep)
    near = ndimage.distance_transform_edt(~core, return_distances=False, return_indices=True)
    return im[tuple(near)]


def paint(o, p, n, ao):
    """Colour (as seen on a screen), roughness and height of each point"""
    x, u, v = p.T
    c = np.zeros((len(p), 3), np.float32); rough = np.full(len(p), 0.8, np.float32); h = np.zeros(len(p), np.float32)
    k = o
    body, geared, ivory, eyes, claw, metal = (k == i for i in range(6))
    grain = noise(p * [1, 0.35, 1], 5, 3, 1)
    # What is seen from the side comes from the picture. Where the surface looks up, down or forward the place in it moves inwards, so that nothing is stretched
    bend = np.abs(n[:, 0])
    shift = (1 - bend) ** 2
    iu = u - n[:, 1] * shift * 30 + (noise(p, 26, 3, 5) - 0.5) * 26 * shift + n[:, 1] * 0
    iv = v - n[:, 2] * shift * 34 + (np.abs(x) - 30) * np.sign(-n[:, 2]) * -0.45 * shift + (noise(p, 26, 3, 6) - 0.5) * 26 * shift
    a = look(SIDE, iu, iv)
    hu, hv = FROM_HEAD(iu, iv)
    b = look(FACE, hu, hv)
    nape = ease(420, 365, u + (v - 230) * 0.4 + (noise(p, 40, 3, 9) - 0.5) * 30)
    b = b * [0.97, 0.97, 0.98]
    skin = mix(a, b, nape)
    # Inner sides of the legs are paler and dirtier, both sides differ
    inner = ease(0.1, -0.5, n[:, 0] * np.sign(x)) * ease(560, 640, v)
    skin = mix(skin, skin * [0.86, 0.80, 0.78], inner)
    side = np.where(x > 0, 1.0, 0.0) * ease(12, 40, np.abs(x))
    patch = ease(0.56, 0.70, noise(p, 120, 5, 11)) * side
    fur = np.float32([0.105, 0.095, 0.090]) * (0.6 + 0.9 * grain)[:, None]
    skin = mix(skin, fur, patch * ease(0.24, 0.42, skin.mean(1)) * 0.85 * (nape < 0.5))
    skin = skin * (0.88 + 0.24 * noise(p, 9, 3, 2))[:, None]
    # Mouth: dark inside, wet and red. Seen from below or above between both jaws
    ju, jv = FROM_HEAD(u, v)
    lips = np.interp(ju, [60, 140, 200, 260, 330, 380, 430, 490], [545, 606, 626, 630, 621, 616, 622, 645])
    jawed = np.interp(ju, [194, 215, 260, 330, 400, 480, 560], [738, 728, 718, 710, 700, 668, 640])
    mouth = (ju < 520) & (((n[:, 2] > 0.55) & (jv > lips - 6)) & (jv < 660) | (n[:, 2] < -0.35) & (jv > 660 - 50 * (ju > 440)) & (jv < jawed + 14) & (ju > 194)) & (np.abs(x) < np.where(ju < 260, 26, 40))
    gum = np.float32([0.20, 0.075, 0.075]) * (0.6 + 0.8 * noise(p, 7, 3, 21))[:, None]
    skin = np.where(mouth[:, None], gum, skin)
    tongue = o == 10
    c[body] = skin[body]
    rough[body] = np.where(mouth, 0.35, 0.72 - 0.10 * ease(0.2, 0.5, skin.mean(1)))[body]
    lum = skin.mean(1)
    h += np.where(body, (grain - 0.5) * 1.2, 0)
    # Harness
    gu, gv = FROM_GEAR(u, v)
    ggu = gu - n[:, 1] * shift * 70; ggv = gv - n[:, 2] * shift * 70 + (noise(p, 30, 2, 31) - 0.5) * 20 * shift
    cloth = look(HARNESS, ggu, ggv)
    web = 0.5 + 0.5 * np.sin(u * 2.2) * np.sin((v + np.abs(x)) * 2.2)
    plain = np.float32([0.115, 0.108, 0.100]) * (0.6 + 0.5 * web + 0.5 * noise(p, 14, 4, 32))[:, None]
    cloth = mix(cloth, plain, np.clip(shift * 0.8 + (gv < 110) + (gu < 40) * 1.0, 0, 1))
    leather = np.float32([0.16, 0.10, 0.065]) * (0.5 + 0.9 * noise(p, 12, 4, 33))[:, None]
    hang = geared & (u < 600) & (OWNER == 1)
    cloth = np.where(hang[:, None], leather, cloth)
    c[geared] = cloth[geared]; rough[geared] = 0.86; h += np.where(geared, (web - 0.5) * 0.9, 0)
    rough[hang] = 0.6
    yellow = np.float32([0.62, 0.53, 0.33]) * (0.65 + 0.6 * noise(p, 6, 3, 40))[:, None]
    c[ivory] = yellow[ivory]; rough[ivory] = 0.32
    c[claw] = (np.float32([0.10, 0.09, 0.085]) * (0.7 + 0.6 * grain)[:, None])[claw]; rough[claw] = 0.4
    c[metal] = np.float32([0.33, 0.31, 0.28]) * 0.9; rough[metal] = 0.4
    # A clouded eye: milky, darker around, veins
    d = np.hypot(u - EYE[0] + 1.5, v - EYE[1]) / EYE[3]
    milk = mix(np.float32([[0.78, 0.80, 0.76]]).repeat(len(p), 0), np.float32([0.55, 0.60, 0.58]), ease(0.35, 0.5, d) * ease(0.7, 0.55, d))
    milk = mix(milk, np.float32([0.45, 0.22, 0.18]), ease(0.62, 0.98, d + 0.2 * noise(p, 4, 3, 41)))
    c[eyes] = milk[eyes]; rough[eyes] = 0.16
    # Blood: around the mouth, down the throat and chest, on the front paws, in drops
    smear = noise(p * [1, 1, 0.5], 24, 5, 50)
    muzzle = ease(1.15, 0.35, np.hypot((ju - 230) / 230, (jv - 690) / 150)) * ~eyes
    throat = ease(1.0, 0.2, np.hypot((u - 470) / 120, (v - 440) / 170)) * ease(75, 20, np.abs(x)) * ease(0.2, -0.4, n[:, 1])
    paws = ease(880, 965, v) * (u < 700) * 0.8
    dried = ease(0.52, 0.75, np.maximum(np.maximum(muzzle * 0.95, throat * 0.8), paws * 0.75) * 0.75 + 0.45 * smear - 0.02)
    dried *= np.where(ivory, 0.45, np.where(eyes, 0, 1))
    red = np.float32([0.16, 0.030, 0.022]) * (0.5 + 0.9 * noise(p, 12, 4, 51))[:, None]
    c = mix(c, c * [0.42, 0.20, 0.17] + red * 0.75, dried * 0.9)
    rough = rough + (0.42 - rough) * dried * 0.7
    grime = ease(0.45, 0.8, noise(p, 60, 5, 52) + 0.25 * ease(700, 985, v))
    c = mix(c, c * [0.66, 0.60, 0.52], grime * 0.6 * ~eyes)
    socket = ease(2.6, 1.0, np.hypot(np.hypot(u - EYE[0], v - EYE[1]), (np.abs(x) - EYE[2]) * 0.7) / EYE[3]) * ~eyes     # raw and sunken around the eyes
    c = mix(c, np.float32([[0.17, 0.055, 0.045]]), socket * 0.75)
    c = c * (0.62 + 0.38 * ao)[:, None]
    c = np.where((eyes | ivory)[:, None], c, c * 1.35)        # the pictures were taken in the dark
    return np.clip(c, 0, 1), np.clip(rough, 0.08, 1), h, lum


def occlusion(p, n, f):
    tree = BVHTree.FromPolygons([tuple(q) for q in p], f.tolist())
    k = np.arange(24) + 0.5
    z = 1 - k / 24
    ways = np.stack([np.sqrt(1 - z * z) * np.cos(k * 2.39996), np.sqrt(1 - z * z) * np.sin(k * 2.39996), z], 1)
    out = np.ones(len(p))
    for i, (q, m) in enumerate(zip(p, n)):
        a = unit(np.cross(m, [0, 1, 0] if abs(m[1]) < 0.9 else [1, 0, 0]))
        d = ways @ np.stack([a, np.cross(m, a), m])
        at = Vector(q + m * 1.5)
        out[i] = sum(tree.ray_cast(at, Vector(w), 170)[0] is None for w in d) / 24
    return out


build()
SIDE, FACE, HARNESS = load('side'), load('head'), load('harness')
masks = {}
for name, im in (('side', SIDE), ('head', FACE)):
    m = mask_of(im)
    masks[name] = ndimage.binary_fill_holes(m)
SIDE = inward(SIDE, masks['side'], 6)
m = masks['head'].copy()
eu, ev = np.meshgrid(np.arange(FACE.shape[1]) - 511, np.arange(FACE.shape[0]) - 384)
m &= np.hypot(eu / 52, ev / 40) > 1         # the eye in the picture: the model has its own
FACE = inward(FACE, m & ~((FACE.min(2) > 0.38) & (np.ptp(FACE, axis=2) < 0.03)), 5)
HARNESS = inward(HARNESS, mask_of(HARNESS), 4)

# --- All in one, its own texture for every point
p = np.concatenate([o['p'] for o in pieces]); sizes = [len(o['p']) for o in pieces]
f = np.concatenate([o['f'] + s for o, s in zip(pieces, np.cumsum([0, *sizes[:-1]]))]).astype(np.uint32)
kind = np.repeat([o['kind'] for o in pieces], sizes); owner = np.repeat([1 if o['name'] == 'muzzle' else 0 for o in pieces], sizes)
g = np.concatenate([weights(o['p'], o) for o in pieces])
n = np.concatenate([normals(o['p'], o['f']) for o in pieces])
# What the harness hides is not there
tongue = np.repeat([o['name'] == 'tongue' for o in pieces], sizes)
ao = occlusion(p, n, f)
say('occlusion')
atlas = xatlas.Atlas()
atlas.add_mesh(p.astype(np.float32), f, n.astype(np.float32))
chart = xatlas.ChartOptions(); chart.max_cost = 4.0
pack = xatlas.PackOptions(); pack.resolution = SIZE; pack.padding = max(2, SIZE // 512); pack.bilinear = True
atlas.generate(chart, pack)
where, f, uv = atlas[0]
f = f.astype(np.int64)
say('atlas', atlas.width, atlas.height, atlas.chart_count, round(atlas.utilization, 2))
uv = uv * [atlas.width / max(atlas.width, atlas.height), atlas.height / max(atlas.width, atlas.height)]
p, n, g, kind, owner, ao, tongue = (a[where] for a in (p, n, g, kind, owner, ao, tongue))
tri, bar = raster(uv, f)
ok = tri >= 0
t, b = f[tri[ok]], bar[ok]
at = lambda a: np.einsum('ij,ijk->ik', b, a[t]) if a.ndim > 1 else np.einsum('ij,ij->i', b, a[t])
P, NN, AO = at(p), unit(at(n)), at(ao)
KIND, OWNER = kind[t[:, 0]], owner[t[:, 0]]
colour, rough, h, lum = paint(KIND, P, NN, AO)
TONGUE = tongue[t[:, 0]]
colour[TONGUE] = (np.float32([0.30, 0.12, 0.115]) * (0.6 + 0.7 * noise(P, 9, 3, 60))[:, None])[TONGUE]; rough[TONGUE] = 0.3
say('painted')
near = ndimage.distance_transform_edt(~ok, return_distances=False, return_indices=True)
def fill(a):
    out = np.zeros((SIZE, SIZE, *a.shape[1:]), np.float32); out[ok] = a
    return out[tuple(near)]
col = fill(colour)
# Relief: what the pictures show as light and dark, only the fine part of it, and the grain
light = fill(np.where(KIND <= 1, lum if False else colour.mean(1), 0.2))
even = light - ndimage.gaussian_filter(light, SIZE / 170)
even = even / (ndimage.gaussian_filter(np.abs(even), SIZE / 100) + 0.02)
fine = ndimage.gaussian_filter(even, SIZE / 2048 * 0.8)
broad = ndimage.gaussian_filter(light, SIZE / 340) - ndimage.gaussian_filter(light, SIZE / 60)
label = fill(np.where(KIND <= 1, 1.0, 0.1))
height = (fine * 0.34 + broad * 16 + fill(h) * 0.35) * label * SIZE / 2048
dx, dy = np.gradient(height, axis=1), np.gradient(height, axis=0)
dx, dy = np.tanh(dx), np.tanh(dy)
bump = unit(np.stack([-dx, dy, np.ones_like(dx)], -1)) * 0.5 + 0.5
images = [np.clip(col, 0, 1), bump, np.stack([fill(AO), fill(rough), np.zeros_like(dx)], -1)]
# The left side of the pictures is that of glTF: v goes down

# --- Out
flip = np.array([1, 1, 1])
world = np.stack([p[:, 0], FLOOR - p[:, 2], p[:, 1] - MIDDLE], 1) / 1000
wn = np.stack([n[:, 0], -n[:, 2], n[:, 1]], 1)
# Two axes changed places and one its sign: triangles keep their side when that is a turn
if np.sum(np.cross(world[f[:, 1]] - world[f[:, 0]], world[f[:, 2]] - world[f[:, 0]]) * wn[f[:, 0]]) < 0:
    f = f[:, ::-1]
order = np.argsort(-g, 1)[:, :4]
w = np.take_along_axis(g, order, 1); w = w / w.sum(1, keepdims=True)
q = np.floor(w * 255 + 0.5).astype(int); q[:, 0] += 255 - q.sum(1)
order = np.where(q > 0, order, 0)
main = np.where(g.argmax(1) == 15, 2, g.argmax(1))[f]
main = np.where(main[:, 0] == main[:, 1], main[:, 0], main[:, 2])
by = np.argsort(main, kind='stable'); f, main = f[by], main[by]
softs = {PARTS[i]: [int(np.searchsorted(main, i) * 3), int((main == i).sum() * 3)] for i in range(15)}
# A coarse shape on the same points: those on one place count as one
_, first, same = np.unique(np.round(world, 5), axis=0, return_index=True, return_inverse=True)
low = sloppy(first[same.ravel()][f], world, 1500)
data, views, accessors = b'', [], []
def put(a, kind_, type_, normalized=False, target=34962, **more):
    global data
    raw = a.tobytes()
    views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': len(raw), 'target': target})
    accessors.append({'bufferView': len(views) - 1, 'componentType': kind_, 'count': len(a), 'type': type_, **({'normalized': True} if normalized else {}), **more})
    data += raw + bytes(-len(raw) % 4)
    return len(accessors) - 1
W = world.astype(np.float32)
mark = np.stack([np.where(kind == FUR, 90, 0), np.where(kind == EYES, 255, 0), np.zeros(len(p)), np.full(len(p), 255)], 1).astype(np.uint8)
attributes = {'POSITION': put(W, 5126, 'VEC3', min=W.min(0).tolist(), max=W.max(0).tolist()), 'NORMAL': put(np.round(wn, 4).astype(np.float32), 5126, 'VEC3'), 'TEXCOORD_0': put(np.round(uv * 65535).clip(0, 65535).astype(np.uint16), 5123, 'VEC2', True),
              'JOINTS_0': put(order.astype(np.uint8), 5121, 'VEC4'), 'WEIGHTS_0': put(q.astype(np.uint8), 5121, 'VEC4', True), '_MARK': put(mark, 5121, 'VEC4', True)}
index = put(f.ravel().astype(np.uint16), 5123, 'SCALAR', target=34963)
name, files = 'zombie-hound', []
for what, image, size, quality in (('colour', images[0], SIZE, 78), ('normal', images[1], SIZE // 2, 80), ('packed', images[2], SIZE // 4, 74)):
    im = Image.fromarray((image * 255 + 0.5).astype(np.uint8))
    if size != SIZE:
        im = im.resize((size, size), Image.BOX)
    file = f'{name}_{what}.webp'
    im.save(os.path.join(MODELS, file), quality=quality, method=6)
    files.append(file)
metres = lambda q: [round(float(a), 4) for a in (q[0] / 1000, (FLOOR - q[2]) / 1000, (q[1] - MIDDLE) / 1000)]
eyes = [metres((s * EYE[2], EYE[0], EYE[1])) for s in (-1, 1)]
gltf = {'asset': {'version': '2.0', 'generator': 'hound.py'}, 'extensionsUsed': ['KHR_mesh_quantization', 'EXT_texture_webp'], 'extensionsRequired': ['KHR_mesh_quantization', 'EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': name, 'mesh': 0}],
        'meshes': [{'name': name, 'primitives': [{'attributes': attributes, 'indices': index, 'material': 0}], 'extras': {'jaw': metres(joint('jaw')), 'eyes': eyes, 'soft': softs, 'rest': {k: metres(joint(k)) for k in PARTS[:15]}, 'lod': base64.b64encode(low.astype('<u2').tobytes()).decode()}}],
        'materials': [{'name': name, 'doubleSided': False, 'normalTexture': {'index': 1}, 'occlusionTexture': {'index': 2}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 2}, 'metallicFactor': 0}}],
        'textures': [{'extensions': {'EXT_texture_webp': {'source': i}}, 'sampler': 0} for i in range(3)], 'images': [{'mimeType': 'image/webp', 'uri': a} for a in files], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
        'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(data), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(data).decode()}]}
with open(os.path.join(MODELS, name + '.gltf.json'), 'w') as out:
    json.dump(gltf, out, separators=(',', ':'))
say(name, len(f), 'triangles', len(p), 'points', len(low), 'coarse', softs, [round(os.path.getsize(os.path.join(MODELS, a)) / 1024) for a in (name + '.gltf.json', *files)], 'KB')
