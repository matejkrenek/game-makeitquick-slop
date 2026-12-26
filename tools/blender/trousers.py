"""Makes the trousers of the fighter, models/trousers-cut-<cut>.gltf.json, and trousers-<skin>-colour.webp, a picture of colours for every skin. Normals and occlusion + roughness + metal are pictures of the cut, shared by all its skins.
python tools/blender/trousers.py <folder data of makehuman-data 1.1.1 from Ubuntu> <targets.npz of the package makehuman 1.3.2 from PyPI> [skins] [texture size]     no skin = all of them; `1024` a quick draft
`spots` makes only models/trousers-spots.webp, where the colours of a camouflage are, the same for every cut. It is made with all skins too.
Every model is one mesh `trousers` on the bones Hips, UpLeg and Leg, long ones on Foot too, of fighter.gltf.json, figure.wear('trousers', model) of the engine puts it on instead of the one of the fighter.
Cuts (width, folds, pockets, seams, belts) and paints are in trouser_skins.py. How they become a mesh:
1. sewn(): each leg is a net of rows (from the hem to the waist) and columns (from the inner seam around the front, the side and the back), both legs are joined in the middle above the crotch, as real trousers are sewn
2. fallen(): cloth of that net, longer than the leg, falls on the body by simulation, so the folds are real. About a minute for a cut, kept in the folder of temporary files until the cut changes
3. Every place in the pictures is a place on that net, so heights of seams, stitches and threads are asked there and nothing has to be rendered. Pockets, flaps, pads, loops and the belt are nets of their own that lie on the first one
Millimetres, right, up, back, as in fighter.py. The belt is at 1000 mm. The hem holds the shaft of the boot at 186 mm and nothing hangs lower; boots stay inside of the ellipse 48 x 57 mm there.
A cut with `mouth` is long: its hem is open and falls over the shoe, around the ellipse MOUTH, whose front is higher than its back.
"""
import base64
import hashlib
import json
import os
import sys
import tempfile
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree
from skimage.measure import find_contours

from save import MODELS
from trouser_skins import CUTS, SKINS, SLOTS, Cloth, ease, noise, spots

DATA, TARGETS = sys.argv[1:3]
SIZE = next((int(a) for a in sys.argv[3:] if a.isdigit()), 2048)
WANTED = [a for a in sys.argv[3:] if a in SKINS] or list(SKINS)
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)
unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9)

# --- The body of fighter.py
MM, BODY = 101.0, 13380
base, targets = np.load(os.path.join(DATA, '3dobjs', 'base.npz')), np.load(TARGETS)
v = base['coord'].astype(float)
for name, share in (('caucasian-male-young', 1), ('universal-male-young-averagemuscle-averageweight', 0.5), ('universal-male-young-maxmuscle-averageweight', 0.5)):
    p = 'targets/macrodetails/' + name
    v[targets[p + '.index']] += targets[p + '.vector'].astype(float) * 1e-3 * share
v = (v - [0, v[:BODY, 1].min(), 0]) * np.array([-1.0, 1.0, -1.0]) * MM
rig = json.load(open(os.path.join(DATA, 'rigs', 'default.mhskel')))
at = lambda bone: v[rig['joints'][rig['bones'][bone]['head']]].mean(0)
HIP, KNEE, ANKLE = at('upperleg01.R'), at('lowerleg01.R'), at('foot.R')
body, quads = v[:BODY], np.array([q for q in base['fvert'] if q.max() < BODY])
BONES = ['Hips', 'RightUpLeg', 'RightLeg', 'LeftUpLeg', 'LeftLeg']
weight = np.zeros((BODY, 5))
for name, list_ in json.load(open(os.path.join(DATA, 'rigs', 'default_weights.mhw')))['weights'].items():
    side = 0 if name.endswith('.R') else 2
    bone = 1 + side if name.startswith('upperleg') else 2 + side if name.startswith(('lowerleg', 'foot', 'toe')) else 0
    for i, w in list_:
        if i < BODY:
            weight[i, bone] += w
weight /= weight.sum(1, keepdims=True)
arms = (np.abs(body[:, 0]) > 230) & (body[:, 1] > 500)

STEP = 3.0
low, high = np.array([-300.0, 60, -230]), np.array([300.0, 1200, 190])
shape = np.ceil((high - low) / STEP).astype(int)
wall = np.zeros(shape, bool)
corners = body[quads[~arms[quads].any(1) & (body[quads][:, :, 1] > 30).any(1) & (body[quads][:, :, 1] < 1240).any(1)]]
steps = (np.maximum(np.linalg.norm(corners[:, 0] - corners[:, 2], axis=1), np.linalg.norm(corners[:, 1] - corners[:, 3], axis=1)) / STEP * 1.6).astype(int) + 2
for n in np.unique(steps):
    a, b, c, d = corners[steps == n].transpose(1, 0, 2)
    for i in np.linspace(0, 1, n):
        for j in np.linspace(0, 1, n):
            k = (((a * (1 - i) + b * i) * (1 - j) + (d * (1 - i) + c * i) * j - low) / STEP).astype(int)
            wall[tuple(k[((k >= 0) & (k < shape)).all(1)].T)] = True
# He goes on over the box above and below, so each height is filled by itself
wall = ndimage.binary_dilation(wall)
inside = np.stack([ndimage.binary_erosion(ndimage.binary_fill_holes(wall[:, i])) for i in range(shape[1])], 1)
field = (ndimage.distance_transform_edt(~inside) - ndimage.distance_transform_edt(inside)).astype(np.float32) * STEP
melted = {}


def distance(p, melt):
    """mm from the skin, whose hollows are filled the more the larger `melt` is"""
    if melt not in melted:
        melted[melt] = ndimage.gaussian_filter(field, melt / STEP, mode='nearest')
    return ndimage.map_coordinates(melted[melt], np.moveaxis((np.asarray(p) - low) / STEP - 0.5, -1, 0), order=1, mode='nearest')


def outwards(p, melt):
    return unit(np.stack([distance(p + np.eye(3)[i] * 4, melt) - distance(p - np.eye(3)[i] * 4, melt) for i in range(3)], -1))


# --- The net of a leg
HEM, TOP = 186, 1021
BOOT = np.array([ANKLE[0] - 1, ANKLE[2] + 8])                    # the middle of the shaft of the boot from above
MOUTH = np.array([201.0, -21, 50, 82])                        # the largest boot at 90 mm: its middle and halves
TILT = 0.13                                  # how much higher the hem of long ones is in front than behind
FALL = ('mouth', 'floor', 'hem', 'held', 'longer', 'behind', 'wider', 'stiff', 'shear', 'steps', 'drag')
ALONG, AROUND = 5.5, 112                     # mm between rows, columns
MIDDLE = np.array([[92, *MOUTH[:2]], [186, *BOOT], [250, 190, -7], [320, 181, -4], [400, 174, -5], [480, 161, -14], [560, 142, -29], [640, 129, -37], [760, 113, -42]])


def loop(cut, y):
    """The leg at one height: the front first, points of the right half. Closed below the crotch, above it from the middle of the front to the middle of the back"""
    x, z = np.meshgrid(np.arange(0, 290, 3.0), np.arange(-225, 185, 3.0), indexing='ij')
    cx, cz = (np.interp(y, MIDDLE[:, 0], MIDDLE[:, i]) for i in (1, 2))
    wide, deep = (np.interp(y, cut.width[:, 0], cut.width[:, i]) for i in (1, 2))
    tube = (np.hypot((x - cx) / wide, (z - cz) / deep) - 1) * (wide + deep) / 2
    up = ease(690, 800, y)
    d = distance(np.stack([x, np.full_like(x, y), z], -1), 14) - np.interp(y, *cut.away)
    c = max(find_contours(tube * (1 - up) + np.minimum(d, tube + 60 * up) * up, 0), key=len) * 3.0 + [0, -225]
    closed = np.linalg.norm(c[0] - c[-1]) < 0.1
    if closed:
        c = c[:-1]
        turn = np.arctan2(c[:, 1] - cz, c[:, 0] - cx)
        c = np.roll(c, -int(np.argmax(np.abs(turn))), 0)
        c = np.concatenate([c, c[:1]])
    if c[len(c) // 4, 1] > c[-len(c) // 4, 1]:
        c = c[::-1]
    # Even steps from the start to the side seam and from there to the end
    far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    side = far[np.argmax(c[:, 0] - 0.3 * np.abs(c[:, 1] - cz + 4))]
    k = np.linspace(0, 2, AROUND + 1)
    way = np.where(k < 1, k * side, side + (k - 1) * (far[-1] - side))
    return np.stack([np.interp(way, far, c[:, i]) for i in (0, 1)], 1), closed


def sewn(cut):
    """The right leg as [row, column] -> point, the number of the first row over the crotch, and for each place: mm around from the side seam (front +), mm up as the cloth is measured"""
    rows, heights = [], []
    turn = np.linspace(-np.pi, np.pi, AROUND + 1)
    cx, cz, wide, deep = MOUTH + [0, 0, 3, 3] if cut.mouth else (*BOOT, 51, 60)
    for y, more in cut.hem:                  # around the boot
        rows.append(np.stack([cx + np.cos(turn) * (wide + more), np.full(AROUND + 1, float(y)), cz + np.sin(turn) * (deep + more)], 1))
    first, crotch = cut.hem[-1][0] + ALONG, None
    for y in np.linspace(first, TOP, int((TOP - first) / ALONG) + 1):
        c, closed = loop(cut, y)
        if not closed and crotch is None:
            crotch = len(rows)
        rows.append(np.stack([c[:, 0], np.full(len(c), y), c[:, 1]], 1))
    net = np.stack(rows)
    n = len(cut.hem)
    # Even over the rows, both parts by themselves
    below, over = ndimage.gaussian_filter1d(net[:crotch], 2.0, axis=0, mode='nearest'), ndimage.gaussian_filter1d(net[crotch:], 1.5, axis=0, mode='nearest')
    keep = ease(n - 1, n + 10, np.arange(crotch))[:, None, None]
    # and over the crotch too, where there is no fork
    far = ease(5, 24, np.minimum(np.arange(AROUND + 1), AROUND - np.arange(AROUND + 1)))[None, :, None] * ease(16, 10, np.abs(np.arange(len(net)) - crotch))[:, None, None]
    whole = ndimage.gaussian_filter1d(net, 4.0, axis=0, mode='nearest')
    net = np.concatenate([net[:crotch] * (1 - keep) + below * keep, over])
    net = net * (1 - far) + whole * far
    net[:, :, 1] = np.array([row[0, 1] for row in rows])[:, None]
    net[:n, :, 1] = np.array([y for y, _ in cut.hem])[:, None]
    net[crotch:, [0, -1], 0] = 0
    net[crotch - 1, [0, -1]] = [0, net[crotch, 0, 1] - ALONG, (net[crotch, 0, 2] + net[crotch, -1, 2]) / 2]
    around = np.concatenate([np.zeros((len(net), 1)), np.cumsum(np.linalg.norm(np.diff(net, axis=1), axis=2), 1)], 1)
    around = around[:, AROUND // 2][:, None] - around
    up = net[:, :, 1].mean(1)
    up[:n] = up[n - 1] - np.cumsum(np.r_[0, np.linalg.norm(np.diff(net[:n, 0], axis=0), axis=1)[::-1]])[::-1]
    return net, crotch, ndimage.gaussian_filter(around, (4, 0)), up


def joined(shape_, crotch):
    """Numbers of the points of both legs [side, row, column], the same where they are sewn together"""
    rows, columns = shape_
    number = np.arange(2 * rows * columns).reshape(2, rows, columns)
    number[:, :crotch, -1] = number[:, :crotch, 0]
    number[1, crotch - 1:, 0], number[1, crotch - 1:, -1] = number[0, crotch - 1:, 0], number[0, crotch - 1:, -1]
    return number


def faces_of(number):
    """Quads that look outside"""
    out = []
    for side in (0, 1):
        a, b, c, d = number[side, :-1, :-1], number[side, :-1, 1:], number[side, 1:, 1:], number[side, 1:, :-1]
        out.append(np.stack([a, d, c, b] if side else [a, b, c, d], -1).reshape(-1, 4))
    return np.concatenate(out)


def add(name, points, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(np.asarray(points, float).tolist(), [], np.asarray(faces).tolist())
    mesh.shade_smooth()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    return o


def fallen(cut):
    """Both legs [side, row, column] -> point after the cloth fell. Threads keep their length, bends cost a little, the body and the boots push it out"""
    net, crotch, around, up = sewn(cut)
    known = [repr((k, np.asarray(x).tolist())) for k in FALL for x in [getattr(cut, k)]] + [repr(net.sum())]
    kept = os.path.join(tempfile.gettempdir(), 'trousers-' + hashlib.sha1(''.join(known).encode()).hexdigest()[:12] + '.npy')
    if os.path.exists(kept):
        return np.load(kept), crotch, around, up
    rows, columns = net.shape[:2]
    number = joined((rows, columns), crotch)
    used, back = np.unique(number, return_inverse=True)
    back = back.reshape(number.shape)
    first = np.stack([net, net * [-1, 1, 1]]).reshape(-1, 3)[used]
    y, row = first[:, 1], np.broadcast_to(np.arange(rows)[None, :, None], number.shape).reshape(-1)[used]
    # The cloth is longer and wider than the net it starts from
    centre = np.stack([np.sign(first[:, 0]) * np.interp(y, MIDDLE[:, 0], MIDDLE[:, 1]) * ease(860, 800, y), np.interp(y, MIDDLE[:, 0], MIDDLE[:, 2])], 1)
    level = np.arange(cut.floor - 20, TOP + 20.0)
    cloth = first.copy()
    cloth[:, 1] = np.interp(y, level, np.cumsum(np.interp(level, *cut.longer)))
    behind = ease(-20, 60, first[:, 2] - centre[:, 1])            # and it is bent behind the knee
    cloth[:, 1] += (np.interp(level, *cut.behind).cumsum()[np.clip(y - level[0], 0, len(level) - 1).astype(int)]) * behind
    cloth[:, [0, 2]] = centre + (first[:, [0, 2]] - centre) * np.interp(y, *cut.wider)[:, None]
    # Threads in groups that share no point: along, around, both ways across, and those over two steps that keep it from sharp bends
    groups = []
    for (dr, dc), stiff in (((1, 0), 1.0), ((0, 1), 1.0), ((1, 1), cut.shear), ((1, -1), cut.shear), ((2, 0), cut.stiff), ((0, 2), cut.stiff)):
        for side in (0, 1):
            r, c = np.meshgrid(np.arange(rows - dr), np.arange(columns - 1), indexing='ij')
            to = c + dc
            fine = (to >= 0) & (to < columns) | (r < crotch - 2)      # over the inner seam, where the leg is closed
            r, c, to = r[fine], c[fine], to[fine] % (columns - 1) if dc else to[fine]
            to = np.where(r < crotch - 2, to, c + dc)
            a, b = back[side, r, c], back[side, r + dr, to]
            step = max(dr, abs(dc))
            colour = ((r // dr) % 2 if dr else (c // step) % 2)
            for k in (0, 1):
                on = (colour == k) & (a != b)
                pair = np.stack([a[on], b[on]], 1)
                _, once = np.unique(np.sort(pair, 1), axis=0, return_index=True)
                pair = pair[once]
                while len(pair):             # what still shares a point goes into the next group
                    _, i1 = np.unique(pair[:, 0], return_index=True)
                    take = pair[i1]
                    _, i2 = np.unique(take[:, 1], return_index=True)
                    take = take[i2]
                    take = take[~np.isin(take[:, 0], take[:, 1])] if np.isin(take[:, 0], take[:, 1]).mean() < 0.6 else take[:1]
                    groups.append((take[:, 0], take[:, 1], np.linalg.norm(cloth[take[:, 0]] - cloth[take[:, 1]], axis=1).astype(np.float32), stiff))
                    size = len(first)
                    pair = pair[~np.isin(pair[:, 0] * size + pair[:, 1], take[:, 0] * size + take[:, 1])]
    # Where nothing may be: the body and the boots
    x, h, z = np.meshgrid(*[low[i] + (np.arange(shape[i]) + 0.5) * STEP for i in range(3)], indexing='ij')
    if cut.mouth:                            # a boot gets longer to its foot
        cx, cz, wide, deep = (np.interp(h, [92, 150, 186], [m, m * 0.25 + b * 0.75, b]) for m, b in zip(MOUTH, (*BOOT, 48, 57)))
    else:
        cx, cz, wide, deep = *BOOT, 48, 57
    shaft = np.maximum((np.hypot((np.abs(x) - cx) / wide, (z - cz) / deep) - 1) * 50, h - 226)
    solid = np.minimum(ndimage.gaussian_filter(field, 5 / STEP, mode='nearest'), shaft).astype(np.float32)
    slope = [g.astype(np.float32) for g in np.gradient(ndimage.gaussian_filter(solid, 1), STEP)]
    held = ((row <= cut.held) | (y > TOP - 26)).astype(np.float32)
    free = (1 - held)[:, None]
    loose = ease(len(cut.hem), len(cut.hem) + 6, row) * ease(985, 940, y)
    q = (first + np.stack([noise(first + 400 * i, 110, 2) for i in range(3)], 1) * [6, 0, 6] * loose[:, None]).astype(np.float32)
    drag = (np.array([0.35, 1, 0.35]) * cut.drag * (1 + 0.6 * noise(first + 900, 130))[:, None] * free).astype(np.float32)
    speed, dt = np.zeros_like(q), np.float32(1 / 400)
    for turn in range(cut.steps):
        speed[:, 1] -= 9810 * dt * 0.3
        speed *= 0.97
        new = q + np.clip(speed * dt * free, -1.5, 1.5)
        new += (first - new) * drag              # it holds on the leg by friction, so folds stay where there is more cloth
        for a, b, long_, stiff in groups:
            d = new[b] - new[a]
            far = np.sqrt((d * d).sum(1)) + 1e-6
            wa, wb = free[a, 0], free[b, 0]
            d *= (stiff * (far - long_) / far / np.maximum(wa + wb, 1e-6))[:, None]
            new[a] += d * wa[:, None]
            new[b] -= d * wb[:, None]
        place = ((new - low) / STEP - 0.5).T
        deep = 2.5 - ndimage.map_coordinates(solid, place, order=1, mode='nearest')
        on = np.nonzero((deep > 0) & (held < 1))[0]
        if len(on):
            n = unit(np.stack([ndimage.map_coordinates(g, place[:, on], order=1, mode='nearest') for g in slope], 1))
            new[on] += n * deep[on, None]
            moved = new[on] - q[on]
            new[on] -= 0.5 * (moved - n * (moved * n).sum(1)[:, None])
        new[:, 1] = np.maximum(new[:, 1], cut.floor)
        speed, q = (new - q) / dt, new
    if cut.mouth:
        q[:, 1] -= TILT * (q[:, 2] - MOUTH[1]) * ease(230, cut.floor, q[:, 1])
    result = q[back].astype(float)
    say(cut.name, 'fell', len(q), 'points in', len(groups), 'groups, still', np.linalg.norm(speed, axis=1).mean().round(1), 'mm/s')
    np.save(kept, result)
    return result, crotch, around, up


# --- Pictures and the mesh of the game
class Sheet:
    """A cloth that can be asked for a point and its outside by mm around `a` and mm up `l`: grids [row, column] of points, of `a`, and `l` of the rows. Columns may go over the ends, `beside` = what is there."""
    FINE = 3

    def __init__(self, points, a, l, beside=None):
        self.a, self.l = a, l
        self.pad = 0 if beside is None else beside[0].shape[1]
        grid = points if beside is None else np.concatenate([beside[0], points, beside[1]], 1)
        size = [(n - 1) * self.FINE + 1 for n in grid.shape[:2]]
        place = np.stack(np.meshgrid(*[np.arange(n) / self.FINE for n in size], indexing='ij'))
        self.p = np.stack([ndimage.map_coordinates(grid[..., i], place, order=3, mode='nearest') for i in range(3)], -1)
        self.settle()

    def settle(self):
        self.n = unit(np.cross(np.gradient(self.p, axis=0), np.gradient(self.p, axis=1)))
        if (self.n * (self.p - self.p.mean((0, 1)))).sum(-1).mean() < 0:
            self.n = -self.n
        self.soft = unit(self.blur(self.n, 6))
        # How deep in a fold a place is, mm: narrow ones and wide ones
        self.deep = [((self.blur(self.p, mm) - self.p) * self.n).sum(-1) for mm in (5, 16)]

    def blur(self, x, mm):
        return ndimage.gaussian_filter(x, (mm / ALONG * self.FINE, mm / ALONG * self.FINE, 0)[:x.ndim], mode='nearest')

    def place(self, a, l):
        """Row and column of the fine grid"""
        row = np.interp(l, self.l, np.arange(len(self.l)))
        if not hasattr(self, 'inverse'):     # column by a, on an even grid of a for every row
            self.steps = np.linspace(self.a.min(), self.a.max(), 800)
            self.inverse = np.stack([np.interp(self.steps, r[::-1], np.arange(len(r))[::-1]) if r[0] > r[-1] else np.interp(self.steps, r, np.arange(len(r))) for r in self.a])
        column = ndimage.map_coordinates(self.inverse, [row, (a - self.steps[0]) / (self.steps[1] - self.steps[0])], order=1, mode='nearest')
        return np.stack([row * self.FINE, (column + self.pad) * self.FINE])

    def ask(self, place, what=None):
        g = self.p if what is None else what
        if g.ndim == 2:
            return ndimage.map_coordinates(g, place, order=1, mode='nearest')
        return np.stack([ndimage.map_coordinates(g[..., i], place, order=1, mode='nearest') for i in range(g.shape[-1])], -1)

    def end(self, l, first=True):
        """`a` at an end of the row"""
        return np.interp(l, self.l, self.a[:, 0 if first else -1])


class Shape:
    """A cut as a mesh with everything its paints need, made once for all skins of that cut."""
    def __init__(self, cut):
        self.cut = cut
        net, crotch, around, up = fallen(cut)
        start_net = sewn(cut)[0]
        self.crotch = up[crotch]
        self.legs = {}
        mirror = np.array([-1, 1, 1])
        for i, side in enumerate((1, -1)):
            def beside(g, other):
                left, right = g[:, -5:-1].copy(), g[:, 1:5].copy()                # closed below the crotch,
                left[crotch - 1:], right[crotch - 1:] = other[crotch - 1:, 4:0:-1], other[crotch - 1:, -2:-6:-1]     # and with the other leg over it
                return left, right
            leg = Sheet(net[i], around, up, beside(net[i], net[1 - i]))
            leg.start = np.concatenate([start_net[:, -5:-1], start_net, start_net[:, 1:5]], 1) * (mirror if side < 0 else 1)
            self.legs[side] = leg
        self.weights = self.weighed(start_net, crotch)
        # Where the belt lies: around the waist from the middle of the front to the right
        rings, heights = [], np.arange(940, 1040.1, ALONG)
        turn = np.linspace(-np.pi, np.pi, 161)
        for y in heights:
            x, z = np.meshgrid(np.arange(-240, 241, 3.0), np.arange(-225, 185, 3.0), indexing='ij')
            c = max(find_contours(distance(np.stack([x, np.full_like(x, y), z], -1), 14) - 8.5, 0), key=len) * 3.0 + [-240, -225]
            t = np.arctan2(c[:, 0], -(c[:, 1] + 30))
            o = np.argsort(t)
            rings.append(np.stack([np.interp(turn, t[o], c[o, 0], period=2 * np.pi), np.full(161, y), np.interp(turn, t[o], c[o, 1], period=2 * np.pi)], 1))
        ring = ndimage.gaussian_filter(np.stack(rings), (1, 2, 0), mode=('nearest', 'wrap', 'nearest'))
        arc = np.cumsum(np.r_[0, np.linalg.norm(np.diff(ring.mean(0), axis=0), axis=1)])
        self.round = arc[-1]
        self.waist = Sheet(ring, np.broadcast_to(arc - arc[80], ring.shape[:2]), heights, (ring[:, -5:-1], ring[:, 1:5]))
        self.patches = cut.patches(self)
        for side, leg in self.legs.items():  # a pocket holds the cloth under it flat
            l = np.interp(np.arange(leg.p.shape[0]) / leg.FINE, np.arange(len(up)), up)[:, None]
            a = ndimage.zoom(np.pad(around, ((0, 0), (4, 4)), mode='reflect', reflect_type='odd'), 1, order=1)
            a = ndimage.map_coordinates(a, np.meshgrid(np.arange(leg.p.shape[0]) / leg.FINE, np.arange(leg.p.shape[1]) / leg.FINE, indexing='ij'), order=1)
            flat = np.zeros(a.shape)
            for patch in self.patches:
                if patch.on is leg and patch.flat:
                    flat = np.maximum(flat, ease(14, -4, patch.outside(a, np.broadcast_to(l, a.shape))))
            leg.p = leg.p + (leg.blur(leg.p, 26) - leg.p) * ndimage.gaussian_filter(flat, 3)[..., None] * 0.9
            leg.settle()
        self.vertices, self.normals, self.uv, self.shares, self.triangles = [], [], [], [], []
        self.count = 0
        self.cells = []
        for side in (1, -1):
            self.leg(side)
        for patch in self.patches:
            self.lay(patch)
        self.vertices, self.normals, self.uv, self.shares, self.triangles = (np.concatenate(x) for x in (self.vertices, self.normals, self.uv, self.shares, self.triangles))
        say(cut.name, len(self.triangles), 'triangles')

    def weighed(self, net, crotch):
        """Who moves each place of the right leg: shares of Hips, UpLeg and Leg of this side, and the UpLeg of the other"""
        near = np.nonzero(~arms & (body[:, 1] < 1150))[0]
        d, i = cKDTree(body[near]).query(net.reshape(-1, 3), k=14)
        share = 1 / (d + 6) ** 2
        w = (weight[near][i] * share[..., None]).sum(1) / share.sum(1)[:, None]
        w = w.reshape(*net.shape[:2], 5)
        level = net[:, :, 1:2]
        this = np.where(level < net[crotch, 0, 1], 1, 0)          # a leg goes only with its own bones
        w[..., 1:2] += w[..., 3:4] * this; w[..., 2:3] += w[..., 4:5] * this
        w[..., 3:] *= 1 - this
        for _ in range(2):
            w = ndimage.gaussian_filter(w, (4, 3, 0), mode='nearest')
        both = (w[crotch:, [0, -1]] + w[crotch:, [0, -1]][..., [0, 3, 4, 1, 2]]) / 2
        near_ = np.exp(-(np.minimum(np.arange(AROUND + 1), AROUND - np.arange(AROUND + 1)) / 4.0) ** 2)[None, :, None]
        half_ = (np.arange(AROUND + 1) > AROUND // 2).astype(int)
        w[crotch:] = w[crotch:] * (1 - near_) + both[:, half_] * near_
        up_ = ease(930, 975, level)
        w = w * (1 - up_) + np.array([1.0, 0, 0, 0, 0]) * up_
        shin = ease(300, 240, level)                               # the shaft of the boot moves only with the shin
        w = w * (1 - shin) + np.array([0, 0, 1.0, 0, 0]) * shin
        return np.concatenate([w[:, -5:-1], w, w[:, 1:5]], 1)

    def mesh(self, slot, points, normals, weights, flip, keep=None):
        """A grid of points as a part of the mesh, over its slot in the pictures. The first row is the upper one"""
        rows, columns = points.shape[:2]
        x, y, w, h = SLOTS[slot]
        u, t = np.meshgrid(np.arange(columns), np.arange(rows))
        su, st = self.spread
        uv = np.stack([(x + 0.5 + su[u] * (w - 1)) / 2048, (y + 0.5 + st[t] * (h - 1)) / 2048], -1)
        number = np.arange(rows * columns).reshape(rows, columns) + self.count
        a, b, c, d = number[:-1, :-1], number[:-1, 1:], number[1:, 1:], number[1:, :-1]
        # The shorter way across a quad bends less over folds
        p = points.reshape(-1, 3)
        one = np.linalg.norm(p[a - self.count] - p[c - self.count], axis=-1) < np.linalg.norm(p[b - self.count] - p[d - self.count], axis=-1)
        t1 = np.where(one[..., None], np.stack([a, b, c], -1), np.stack([a, b, d], -1))
        t2 = np.where(one[..., None], np.stack([a, c, d], -1), np.stack([b, c, d], -1))
        if keep is not None:
            t1, t2 = t1[keep], t2[keep]
        tri = np.concatenate([t1.reshape(-1, 3), t2.reshape(-1, 3)])
        self.triangles.append(tri[:, ::-1] if flip else tri)
        self.vertices.append(p); self.normals.append(normals.reshape(-1, 3)); self.uv.append(uv.reshape(-1, 2)); self.shares.append(weights.reshape(-1, 5))
        self.count += rows * columns

    def picture(self, slot, make_, low_points, low_normals, flip):
        """Everything about the places of a slot: make_(u, t) = Points for shares of the slot"""
        x, y, w, h = [round(k * SIZE / 2048) for k in SLOTS[slot]]
        u, t = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h))
        at_ = make_(u.ravel(), t.ravel())
        su, st = self.spread
        place = [np.interp(t.ravel(), st, np.arange(len(st))), np.interp(u.ravel(), su, np.arange(len(su)))]
        low_ = lambda g: np.stack([ndimage.map_coordinates(g[..., i], place, order=1, mode='nearest') for i in range(3)], -1).reshape(h, w, 3)
        flat, points = unit(low_(low_normals)), low_(low_points)
        self.cells.append((slot, (x, y, w, h), at_, flat, points))

    def leg(self, side):
        leg, slot = self.legs[side], 'leg R' if side > 0 else 'leg L'
        bottom, top = leg.l[0], leg.l[-1]
        levels = np.r_[np.linspace(top, 330, 40), self.cut.low_rows, np.linspace(min(self.cut.low_rows[-1], 215), bottom, 8)[1 if self.cut.low_rows[-1] <= 215 else 0:]]
        self.spread = np.linspace(0, 1, 33), (top - levels) / (top - bottom)

        def points(u, t, **more):
            l = top - t * (top - bottom)
            place = np.stack([np.interp(l, leg.l, np.arange(len(leg.l))) * leg.FINE, (u * AROUND + 4) * leg.FINE])
            a = ndimage.map_coordinates(leg.a, [place[0] / leg.FINE, u * AROUND], order=1, mode='nearest')
            return Cloth(self, leg, slot, side, a, l, place, **more)
        u, t = np.meshgrid(*self.spread)
        q = points(u.ravel(), t.ravel())
        p = (q.p + q.n * self.cut.large(q)[:, None]).reshape(*u.shape, 3)
        # Quads that lie under a pocket are never seen
        hidden = np.zeros(u.shape, bool)
        for patch in self.patches:
            if patch.on is leg and patch.flat:
                hidden |= (patch.outside(q.a, q.l) < -16).reshape(u.shape)
        n = q.soft.reshape(*u.shape, 3)
        self.mesh(slot, p, n, self.shares_of(q, side).reshape(*u.shape, 5), side < 0, ~(hidden[:-1, :-1] & hidden[1:, :-1] & hidden[:-1, 1:] & hidden[1:, 1:]))
        self.picture(slot, points, p, n, side < 0)

    def shares_of(self, q, side):
        w = np.stack([ndimage.map_coordinates(self.weights[..., i], q.place / Sheet.FINE, order=1, mode='nearest') for i in range(5)], -1)
        return w if side > 0 else w[:, [0, 3, 4, 1, 2]]

    def lay(self, patch):
        self.spread = tuple((k + 1) / 2 for k in patch.nodes())

        def points(u, t):
            s, r = u * 2 - 1, 1 - t * 2
            a, l, high = patch.where(s, r)
            place = patch.on.place(a, l)
            q = Cloth(self, patch.on, patch.slot, patch.side, a, l, place, patch=patch, s=s, r=r)
            q.p = q.p + q.n * high[:, None]
            return q
        u, t = np.meshgrid(*self.spread)
        q = points(u.ravel(), t.ravel())
        p = q.p.reshape(*u.shape, 3)
        # Outside of the shape itself, half of what is under it
        n = np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0))
        n = unit(n)
        n *= np.sign((n * q.n.reshape(n.shape)).sum(-1).mean())
        n = unit(n + q.n.reshape(n.shape) * 0.8)
        w = np.tile([1.0, 0, 0, 0, 0], (u.size, 1)) if patch.on is self.waist else self.shares_of(q, patch.side)
        mid = tuple(k // 2 for k in u.shape)
        cross = np.cross(p[mid[0], mid[1]] - p[mid[0], mid[1] - 1], p[mid[0], mid[1] - 1] - p[mid[0] - 1, mid[1] - 1])
        flip = bool(cross @ n[mid] < 0)
        if patch.slot in self.done_slots():   # the same pictures once more, for all loops of the belt
            self.mesh(patch.slot, p, n, w.reshape(*u.shape, 5), flip)
            return
        self.mesh(patch.slot, p, n, w.reshape(*u.shape, 5), flip)
        self.picture(patch.slot, points, p, n, flip)

    def done_slots(self):
        return {c[0] for c in self.cells}

    def bake_cut(self):
        """Normals and occlusion + roughness + metal"""
        normal, packed = np.full((SIZE, SIZE, 3), (128, 128, 255), np.uint8), np.full((SIZE, SIZE, 3), (255, 230, 0), np.uint8)
        self.known = {}
        for slot, (x, y, w, h), q, flat, points in self.cells:
            made = self.cut.made(q)
            fine = (q.p + q.n * made.height[:, None]).reshape(h, w, 3)
            right, down = np.gradient(fine, axis=1), np.gradient(fine, axis=0)
            n = unit(np.cross(right, down))
            n = np.where((n * flat).sum(-1, keepdims=True) < 0, -n, n)
            across, along = np.gradient(points, axis=1), np.gradient(points, axis=0)
            across = unit(across - flat * (across * flat).sum(-1, keepdims=True))
            upward = np.cross(flat, across)
            upward *= -np.sign((upward * along).sum(-1, keepdims=True))
            local = unit(np.stack([(n * across).sum(-1), (n * upward).sum(-1), np.maximum((n * flat).sum(-1), 0.2)], -1))
            normal[y:y + h, x:x + w] = np.round((local * 0.5 + 0.5) * 255)
            shade = np.clip(q.shade * made.shade, 0.12, 1)
            packed[y:y + h, x:x + w] = np.round(np.clip(np.stack([shade, made.rough, made.metal], -1), 0, 1) * 255).reshape(h, w, 3)
            self.known[slot] = made
        name = 'cut-' + self.cut.name
        self.pictures = {'normal': press('normal', name, self.bleed(normal), 74), 'packed': press('packed', name, np.asarray(Image.fromarray(self.bleed(packed)).resize((SIZE // 2,) * 2, Image.BOX)), 80)}
        write(name, self, self.pictures)     # skins of the cut share it, each has only its colours

    def bleed(self, sheet):
        """Colours go on over the edges of the slots"""
        if not hasattr(self, 'near'):
            empty = np.ones((SIZE, SIZE), bool)
            for _, (x, y, w, h), *_ in self.cells:
                empty[y:y + h, x:x + w] = False
            self.near = tuple(ndimage.distance_transform_edt(empty, return_distances=False, return_indices=True))
        return sheet[self.near]

    def bake(self, name, skin):
        sheet = np.zeros((SIZE, SIZE, 3), np.uint8)
        for slot, (x, y, w, h), q, _, _ in self.cells:
            c = np.clip(skin.paint(q, self.known[slot]), 0, 1)
            c = np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
            sheet[y:y + h, x:x + w] = np.round(c * 255).reshape(h, w, 3)
        press('colour', name, self.bleed(sheet), 77)


def press(what, name, sheet, quality):
    file = f'trousers-{name}-{what}.webp' if name else f'trousers-{what}.webp'
    Image.fromarray(sheet).save(os.path.join(MODELS, file), 'WEBP', quality=quality, method=6)
    say(file, os.path.getsize(os.path.join(MODELS, file)) // 1024, 'kB')
    return file


def write(name, s, pictures):
    """The same kind of file as save.py makes, without the exporter: one skinned mesh and its bones."""
    w = s.shares.copy()
    names, count = BONES, len(BONES)
    if s.cut.mouth:                          # the hem over a shoe goes partly with the foot
        foot = 0.5 * ease(190, 95, s.vertices[:, 1])[:, None]
        w = np.concatenate([w * (1 - foot), w[:, [2, 4]] * foot], 1)
        names, count = BONES + ['RightFoot', 'LeftFoot'], count + 2
    if not s.cut.mouth:
        w[np.arange(len(w)), w.argmin(1)] = 0    # four bones at most
    w[w < 0.01] = 0
    order_ = np.argsort(-w, 1)[:, :4]
    w = np.take_along_axis(w, order_, 1); w /= w.sum(1, keepdims=True)
    order_ = np.where(w > 0, order_, 0)
    mirror = np.array([-1, 1, 1])
    places = np.stack([(HIP * [0, 1, 1]), HIP, KNEE, HIP * mirror, KNEE * mirror, ANKLE, ANKLE * mirror])[:count] / 1000
    back = np.tile(np.eye(4), (count, 1, 1)); back[:, 3, :3] = -places                    # matrices are written by columns
    data, views, accessors = b'', [], []
    for values, kind, type_, target in ((s.vertices / 1000, np.float32, 'VEC3', 34962), (s.normals, np.float32, 'VEC3', 34962), (s.uv, np.float32, 'VEC2', 34962), (order_, np.uint8, 'VEC4', 34962), (w, np.float32, 'VEC4', 34962), (s.triangles.reshape(-1), np.uint16, 'SCALAR', 34963), (back.reshape(count, 16), np.float32, 'MAT4', None)):
        values = np.asarray(values, kind)
        views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': values.nbytes, **({'target': target} if target else {})})
        accessors.append({'bufferView': len(views) - 1, 'componentType': {np.float32: 5126, np.uint8: 5121, np.uint16: 5123}[kind], 'count': len(values), 'type': type_, **({'min': values.min(0).tolist(), 'max': values.max(0).tolist()} if len(views) == 1 else {})})
        data += values.tobytes() + b'\0' * (-values.nbytes % 4)
    order = list(pictures)
    above = [None, 0, 1, 0, 3, 2, 4][:count]                       # the bone each one hangs on
    bones = [{'name': n, **({'children': kids} if (kids := [k for k in range(count) if above[k] == i]) else {}), 'translation': (places[i] - (places[above[i]] if i else 0)).tolist()} for i, n in enumerate(names)]
    gltf = {
        'asset': {'version': '2.0', 'generator': 'tools/blender/trousers.py'}, 'scene': 0, 'scenes': [{'nodes': [count + 1]}], 'extensionsUsed': ['EXT_texture_webp'],
        'nodes': bones + [{'name': 'trousers', 'mesh': 0, 'skin': 0}, {'name': 'trousers-' + name, 'children': [0, count]}],
        'skins': [{'joints': list(range(count)), 'inverseBindMatrices': 6, 'skeleton': 0}],
        'meshes': [{'name': 'trousers', 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'JOINTS_0': 3, 'WEIGHTS_0': 4}, 'indices': 5, 'material': 0}]}],
        'materials': [{'name': 'trousers', 'doubleSided': True, 'normalTexture': {'index': order.index('normal')}, 'occlusionTexture': {'index': order.index('packed')},
                       'pbrMetallicRoughness': {'metallicRoughnessTexture': {'index': order.index('packed')}}}],
        'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(len(order))], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
        'images': [{'mimeType': 'image/webp', 'name': what, 'uri': pictures[what]} for what in order],
        'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(data), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(data).decode()}],
    }
    with open(os.path.join(MODELS, f'trousers-{name}.gltf.json'), 'w') as f:
        json.dump(gltf, f, separators=(',', ':'))


if __name__ == '__main__':
    for cut in dict.fromkeys(SKINS[k].cut for k in WANTED):
        made = Shape(cut)
        made.bake_cut()
        for k in WANTED:
            if SKINS[k].cut is cut:
                made.bake(k, SKINS[k])
        if cut is SKINS['cargo'].cut:        # the places of the pictures are the same for every cut
            sheet = np.zeros((SIZE, SIZE, 3), np.uint8)
            for slot, (x, y, w, h), q, _, _ in made.cells:
                sheet[y:y + h, x:x + w] = np.round(spots(q) * 255).reshape(h, w, 3)
            half = np.asarray(Image.fromarray(made.bleed(sheet)).resize((SIZE // 2,) * 2, Image.BOX))
            press('spots', '', half, 85)
    say('saved')
