"""Makes the tops of the fighter: jumpers, a hoodie and a shirt, models/top-<cut>.gltf.json with their pictures, and a picture of colours for every skin.
python tools/blender/tops.py <folder data of makehuman-data 1.1.1 from Ubuntu> <targets.npz of the package makehuman 1.3.2 from PyPI> [cuts or skins] [texture size]     nothing = all of them, about a minute and a half each cut; `1024` a draft
Needs Python 3.11 with numpy, scipy, scikit-image, pillow, numba and pyfqmr, no Blender.
A garment is made as a real one: tops_shape.py lays it around the body, cuts it along its seams, lets it fall into folds and lays every piece flat, so threads run along the cloth. tops_skins.py draws the threads and seams of a cut and the colours of a skin, in mm on the flat pieces.
Every model has two meshes with the same pictures: `shirt` for the man seen from outside (figure.wear of the engine), and `sleeve`, its right sleeve for first person (arms.wear). Both sleeves are mirrors of one piece.
Pictures: <cut>-normal, <cut>-packed (shade of folds and threads, roughness, metal), <cut>-spots (where the colours of a camouflage are, see dye.js), top-<skin>-colour.
"""
import base64
import hashlib
import json
import os
import pickle
import sys
import tempfile
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import pyfqmr
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

from tops_body import MIRROR, Man, ease, unit
from tops_cloth import border_of, drawn, edges_of, normals_of, smoothed
from tops_shape import FITS, garment
from tops_tailor import CUTS, SKINS
from tops_skins import Flat, spots

MODELS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models'))
start = time.time()
say = lambda *a: print(f'[{time.time() - start:5.1f} s]', *a, flush=True)
SLEEVE = 1.4                                 # how much finer sleeves are drawn, they are right before the eyes
ROUGH = 0.75                                 # a hood is only seen from afar
GAP = 8                                      # points between pieces of a picture


class Page:
    """Where every piece lies in the pictures"""
    def __init__(self, g, size):
        self.size = size
        box = {k: (p['uv'].min(0), p['uv'].max(0)) for k, p in g.pieces.items()}
        w, h = ({k: b[1][i] - b[0][i] for k, b in box.items()} for i in (0, 1))
        hem = h.get('hem', 0)
        self.patches = sorted(getattr(g, 'patches', ()), key=lambda n: -h[n])
        k = min((size - 3 * GAP) / (w['sleeve'] * SLEEVE + max(w['front'], w['back'])), (size - 5 * GAP) / (h['front'] + h['back'] + hem), (size - 6 * GAP) / ((h['sleeve'] + h['cuff'] + h['collar']) * SLEEVE + hem + h.get('hood', 0) * ROUGH))
        while not self._lay(w, h, box, k, hem):
            k *= 0.98
        self.k = k
        say('one point is', round(1 / k, 2), 'mm, on sleeves', round(1 / k / SLEEVE, 2), 'on patches', round(1 / k / self.fine, 2) if self.patches else '')

    def _lay(self, w, h, box, k, hem):
        size, x, self.place = self.size, w['sleeve'] * SLEEVE * k + 2 * GAP, {}
        def put(name, x, y, k):
            low, high = box[name]
            self.place[name] = dict(k=k, x=x, y=y, w=int(np.ceil(w[name] * k)) + 1, h=int(np.ceil(h[name] * k)) + 1, left=low[0], low=low[1], high=high[1], sleeve=name == 'sleeve')
            return y + h[name] * k + GAP
        y = put('back', x, put('front', x, GAP, k), k)
        z = put('collar', GAP, put('cuff', GAP, put('sleeve', GAP, GAP, k * SLEEVE), k * SLEEVE), k * SLEEVE)
        if 'hood' in box:
            put('hood', GAP, z, k * ROUGH)
        end = size - GAP
        if hem:
            end = put('hem', GAP, size - GAP - hem * k, k) - hem * k - 2 * GAP
        # What is sewn on lies in rows under the sleeve, as large as it can be
        for self.fine in (1.25, 1.1, 1.0, 0.9, 0.8) if self.patches else ():
            q, left, top, row = k * self.fine, GAP, z, 0
            for name in self.patches:
                if left + w[name] * q + GAP > x:
                    left, top, row = GAP, top + row + GAP, 0
                put(name, left, top, q)
                left, row = left + w[name] * q + GAP, max(row, h[name] * q)
                if left > x:
                    row = size
            if top + row <= end:
                return True
        return not self.patches

    def points(self, name, uv):
        """Places in the picture, in points"""
        p = self.place[name]
        return np.stack([p['x'] + (uv[:, 0] - p['left']) * p['k'], p['y'] + ((uv[:, 1] - p['low']) if p['sleeve'] else (p['high'] - uv[:, 1])) * p['k']], 1)

    def flat(self, name, finer_=1):
        """The mm of every point of the piece"""
        p = self.place[name]
        m = GAP // 2
        x = (np.arange((p['w'] + 2 * m) * finer_) + 0.5) / finer_ - 0.5 - m + np.floor(p['x']) - p['x']
        y = (np.arange((p['h'] + 2 * m) * finer_) + 0.5) / finer_ - 0.5 - m + np.floor(p['y']) - p['y']
        s, t = np.meshgrid(x / p['k'] + p['left'], y / p['k'], indexing='xy')
        return s.astype(np.float32), (t + p['low'] if p['sleeve'] else p['high'] - t).astype(np.float32), (int(p['x']) - m, int(p['y']) - m)


def near_on(points, faces, q):
    """For points q near a net: which face, and shares of its corners"""
    middle = cKDTree(points[faces].mean(1))
    _, which = middle.query(q, k=12)
    a, b, c = points[faces[which]].transpose(2, 0, 1, 3)
    p = q[:, None]
    ab, ac, ap = b - a, c - a, p - a
    d00, d01, d11, d20, d21 = (ab * ab).sum(-1), (ab * ac).sum(-1), (ac * ac).sum(-1), (ap * ab).sum(-1), (ap * ac).sum(-1)
    den = d00 * d11 - d01 ** 2 + 1e-9
    v, w = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
    s = np.clip(np.stack([1 - v - w, v, w], -1), 0, None); s /= s.sum(-1, keepdims=True)
    far = np.linalg.norm((np.stack([a, b, c], -2) * s[..., None]).sum(-2) - p, axis=-1)
    best = far.argmin(1), 
    i = np.arange(len(q))
    return which[i, best[0]], s[i, best[0]]


# --- The net for the game
def kept(g, spacing):
    """Points on seams that stay, the same for both pieces that meet there: for every point of the garment the one it goes to"""
    n, home = g.half, g.home
    faces, sheet = g.faces[g.side > 0], g.sheet[g.side > 0]
    e, of = edges_of(faces)
    low, high = np.full(len(e), 99), np.full(len(e), -1)
    for k in range(3):
        np.minimum.at(low, of[:, k], sheet); np.maximum.at(high, of[:, k], sheet)
    count = np.bincount(of.ravel(), minlength=len(e))
    centre = home[:n, 0] == 0
    turn = np.abs(np.abs(g.man.round(home[:n])) - np.pi) < 0.03
    on = (low != high) | (count == 1) & ~centre[e].all(1) | np.isin(low, (2, 4)) & turn[e].all(1)
    # The band behind is open in the middle of the back
    on |= centre[e].all(1) & np.isin(low, (3, 5)) & (home[e].mean(1)[:, 2] > 0)
    e = e[on]
    near = {}
    for a, b in e.tolist():
        near.setdefault(a, []).append(b); near.setdefault(b, []).append(a)
    fixed = {a for a, l in near.items() if len(l) != 2 or centre[a]}
    to, seen = np.arange(n), set()
    def walk(first, then):
        chain = [first, then]
        while chain[-1] not in fixed and chain[-1] != first:
            a, b = near[chain[-1]]
            chain.append(b if a == chain[-2] else a)
        return chain
    def thin(chain):
        seen.update(zip(chain, chain[1:])); seen.update(zip(chain[1:], chain))
        far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(g.points[chain], axis=0), axis=1))])
        parts = max(1, int(round(far[-1] / spacing)))
        stay = sorted({int(np.abs(far - far[-1] * i / parts).argmin()) for i in range(parts + 1)} | {0, len(chain) - 1})
        for i, a in enumerate(chain):
            to[a] = chain[min(stay, key=lambda j: abs(far[j] - far[i]))]
    for a in fixed:
        for b in near[a]:
            if (a, b) not in seen:
                thin(walk(a, b))
    for a in near:                           # rings without a corner
        for b in near[a]:
            if (a, b) not in seen:
                fixed.add(a); thin(walk(a, b))
    out = np.arange(len(home))
    out[:n] = to
    out[g.other] = np.where(centre, out[g.other], g.other[to])
    out[np.nonzero(centre)[0]] = to[centre]
    return out


def simple(g, name, to, count):
    """A piece with fewer triangles: points, faces, uv in mm, weights, normals"""
    piece = g.pieces[name]
    faces, used, uv = piece['faces'], piece['used'], piece['uv']
    points = g.points[used]
    # Two edges of one seam lie at the same place, a hair apart they are told from each other
    apart = points + np.stack([np.zeros(len(uv)), np.zeros(len(uv)), np.sign(uv[:, 0]) * 0.02 * (np.abs(uv[:, 0]) > 5)], 1)
    where = {}
    for i, u in enumerate(used):
        where.setdefault(int(u), []).append(i)
    goal = np.arange(len(used))
    for i, u in enumerate(used):
        if to[u] != u:
            goal[i] = min(where[int(to[u])], key=lambda j: np.abs(uv[j] - uv[i]).sum())
    f = goal[faces]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
    p = apart
    for harder in (3, 5, 7, 9, 11):
        if len(f) < count * 1.1:
            break
        s = pyfqmr.Simplify()
        s.setMesh(p, f)
        s.simplify_mesh(target_count=count, aggressiveness=harder, preserve_border=True, verbose=0)
        p, f, _ = s.getMesh()
    f = f.astype(int)
    which, share = near_on(apart, faces, p)
    mix = lambda a: (a[faces[which]] * share[..., None]).sum(1)
    far, i = cKDTree(apart).query(p)
    exact = far < 0.004
    out = [np.where(exact[:, None], a[i], mix(a)) for a in (points, uv, g.weights[used], g.normals[used])]
    return dict(points=out[0], uv=out[1], weights=out[2], normals=unit(out[3]), faces=f)


def rim(part, name, thick, deep, free=None):
    """The edge of a band turns inside, so that the cloth has a thickness. It takes the ribs in a mirror. free = which points are on the edge, for a piece that is no band"""
    p, uv, n, f = part['points'], part['uv'], part['normals'], part['faces']
    e, _ = edges_of(f)
    pairs = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    count = {}
    for a, b in pairs.tolist():
        count[min(a, b), max(a, b)] = count.get((min(a, b), max(a, b)), 0) + 1
    high = uv[:, 1].max() if name == 'collar' else uv[:, 1].min()
    at_end = lambda a, b: free[a] and free[b] if free is not None else abs(uv[a, 1] - high) < 2 and abs(uv[b, 1] - high) < 2
    edge = np.array([(a, b) for a, b in pairs.tolist() if count[min(a, b), max(a, b)] == 1 and at_end(a, b)])
    ends = np.unique(edge)
    new = np.full(len(p), -1)
    # Away from the edge along the cloth
    ring = np.zeros_like(p)
    for a, b in edge:
        way = unit(p[b] - p[a]); ring[a] += way; ring[b] += way
    into = unit(np.cross(n[ends], unit(ring[ends])))
    points, uvs, normals, weights, faces, previous, total = [p], [uv], [n], [part['weights']], [f], np.arange(len(p)), len(p)
    sign = -1 if name == 'collar' else 1
    for down, along, look in ((thick * 0.5, -thick * 0.25, 0.0), (thick, thick * 0.35, -1.0), (thick, deep, -1.0)):
        points.append(p[ends] - n[ends] * down + into * along)
        uvs.append(np.stack([uv[ends, 0], uv[ends, 1] + sign * max(along + thick * 0.5, 0.5)], 1))
        normals.append(unit(n[ends] * look - into * (1 - abs(look)))); weights.append(part['weights'][ends])
        new = np.full(len(p), -1); new[ends] = np.arange(len(ends)) + total; total += len(ends)
        a, b = edge.T
        faces.append(np.concatenate([np.stack([previous[b], previous[a], new[a]], 1), np.stack([previous[b], new[a], new[b]], 1)]))
        previous = np.where(new >= 0, new, previous)
    return dict(points=np.concatenate(points), uv=np.concatenate(uvs), normals=np.concatenate(normals), weights=np.concatenate(weights), faces=np.concatenate(faces), outer=len(f))


def once(name, key, make):
    """What takes long and seldom changes is kept in the folder of temporary files. key = the code and numbers it is made from"""
    here = os.path.dirname(os.path.abspath(__file__))
    key = hashlib.sha1(repr(key).encode() + b''.join(open(os.path.join(here, f), 'rb').read().split(b'SHEETS = ')[-1] for f in ('tops_shape.py', 'tops_cloth.py', 'tops_body.py'))).hexdigest()[:16]
    file = os.path.join(tempfile.gettempdir(), f'tops-{name}-{key}.pickle')
    if not os.path.exists(file):
        made = make()
        with open(file + str(os.getpid()), 'wb') as f:
            pickle.dump(made, f)
        os.replace(file + str(os.getpid()), file)
        return made
    with open(file, 'rb') as f:
        return pickle.load(f)


def fallen(man, fit):
    def make():
        g = garment(man, fit, say=say)
        del g.man
        return g, man.ring
    g, man.ring = once('cloth', sorted(fit.items()), make)
    g.man = man
    return g


class Shape:
    """A cut: its nets, and what every point of the pictures knows about the cloth"""
    def __init__(self, man, cut, size):
        self.cut, self.fit, fit = cut, FITS[cut.fit], FITS[cut.fit]
        self.g = g = fallen(man, fit)
        say(cut.name, 'fell')
        if cut.swell:                        # pockets and patches that are thicker than a picture can show
            cut.swell(g)
        g.normals = normals_of(smoothed(g.points, g.faces, 1), g.faces)
        self.page = Page(g, size)
        to, fine = kept(g, 15.0), kept(g, 10.0)
        areas = {k: self._area(g, k) for k in g.pieces}
        patches = getattr(g, 'patches', {})
        trunk = sum(a for k, a in areas.items() if k not in ('sleeve', 'cuff', 'hood', *patches))
        low = {k: simple(g, k, to, int(fit['triangles'][0] * a / trunk) if k not in ('sleeve', 'cuff') else int(fit['triangles'][1] * a / (areas['sleeve'] + areas['cuff']))) for k, a in areas.items() if k not in patches}
        if 'hood' in low:
            low['hood'] = simple(g, 'hood', to, 1300)
        thick = fit['thick'] * 0.75
        low['collar'] = simple(g, 'collar', to, 420)              # it bends much, long triangles would show what is turned inside
        self.low = {k: rim(p, k, thick, 7 if k == 'collar' else 14) if k in ('hem', 'cuff', 'collar') else dict(p, outer=len(p['faces'])) for k, p in low.items()}
        if fit['ribs'][0] == 0 and fit['over']:                 # the edge of a jacket goes around and up again
            ends = np.unique(border_of(g.faces[np.isin(g.sheet, range(6))]))
            ends = cKDTree(g.points[ends[(g.home[ends, 1] < man.line - 80) & (np.abs(g.home[ends, 0]) < 260)]])
            for k in ('front', 'back'):
                self.low[k] = rim(low[k], k, 3.0, 14, ends.query(low[k]['points'])[0] < 0.6)
        for k, p in patches.items():
            points, normals, weights, _ = p['nets'][0]
            self.low[k] = dict(points=points, uv=p['uv'], normals=normals, weights=weights, faces=p['faces'], outer=len(p['faces']))
        near = {k: simple(g, k, fine, int(fit['near'] * areas[k] / (areas['sleeve'] + areas['cuff']))) for k in ('sleeve', 'cuff')}
        self.near = {'sleeve': dict(near['sleeve'], outer=0), 'cuff': rim(near['cuff'], 'cuff', thick, 30)}
        say('triangles', {k: len(p['faces']) for k, p in self.low.items()}, 'first person', {k: len(p['faces']) for k, p in self.near.items()})
        self.sheets = {}
        for name in g.pieces:
            self.sheets[name] = self._ask(name)
        say('asked')

    @staticmethod
    def _area(g, name):
        a, b, c = g.pieces[name]['uv'][g.pieces[name]['faces']].transpose(1, 0, 2)
        return np.abs(np.cross(b - a, c - a)).sum() / 2

    def _ask(self, name):
        g, page, size = self.g, self.page, self.page.size
        piece, low = g.pieces[name], self.low[name]
        s, t, (x0, y0) = page.flat(name)
        h, w = s.shape
        # The fine net, with folds
        points = g.points
        if not hasattr(self, 'fine'):
            sheets = [(p['faces'], np.c_[p['uv'], p['used']]) for p in g.pieces.values()]
            self.fine = {}
            valley = smoothed(points, g.faces, 40)
            deep = ((points - valley) * g.normals).sum(1)           # how far under the cloth around, mm
            for k, (f, c) in zip(g.pieces, sheets):
                own = c[:, 2].astype(int)
                self.fine[k] = f, c[:, :2], points[own], g.normals[own], deep[own]
        f, uv, p, n, deep = self.fine[name]
        owner, share = drawn(page.points(name, uv)[f] - [x0, y0], w, h, 3)
        mask = owner >= 0
        o, q = f[owner[mask]], share[mask][:, :, None]
        mix = lambda a: (a[o] * q).sum(1)
        high, deep, where = unit(mix(n)), mix(deep[:, None])[:, 0], mix(p)
        # It is darker beside things that are sewn on
        close = np.ones(len(o))
        for k, other in getattr(g, 'patches', {}).items():
            if k != name and name not in ('sleeve', 'cuff'):
                tree = cKDTree(np.concatenate([np.r_[a, a[other['faces']].mean(1), a[other['faces'][:, [0, 1]]].mean(1), a[other['faces'][:, [1, 2]]].mean(1), a[other['faces'][:, [2, 0]]].mean(1)] for a, *_ in other['nets']]))
                close = np.minimum(close, 0.45 + 0.55 * ease(2, 20, tree.query(where, distance_upper_bound=30, workers=-1)[0].clip(0, 30)))
        # The simple net
        f = low['faces'][:low['outer']]
        owner, share = drawn(page.points(name, low['uv'])[f] - [x0, y0], w, h, 5)
        near = ndimage.distance_transform_edt(owner < 0, return_distances=False, return_indices=True)
        owner, share = owner[tuple(near)][mask], share[tuple(near)][mask]
        corner = f[owner]
        flat = unit((low['normals'][corner] * share[:, :, None]).sum(1))
        c, q = page.points(name, low['uv'])[corner], low['points'][corner]
        e1, e2, u1, u2 = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0], c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]
        whole = (u1[:, 0] * u2[:, 1] - u2[:, 0] * u1[:, 1])[:, None] + 1e-12
        right, down = (e1 * u2[:, 1:] - e2 * u1[:, 1:]) / whole, (e2 * u1[:, :1] - e1 * u2[:, :1]) / whole
        right = unit(right - flat * (right * flat).sum(1)[:, None])
        up = np.cross(flat, right) * -np.sign((np.cross(flat, right) * down).sum(1))[:, None]
        # The same axes on the fine net, where threads lie
        r2 = unit(right - high * (right * high).sum(1)[:, None]); u2_ = np.cross(high, r2) * np.sign((np.cross(high, r2) * up).sum(1))[:, None]
        return dict(mask=mask, at=(x0, y0), high=high, deep=deep, close=close, axes=(right, up, flat), own=(r2, u2_))

    def lay(self, name, picture, values):
        s = self.sheets[name]
        x0, y0 = s['at']
        ys, xs = np.nonzero(s['mask'])
        ok = (ys + y0 >= 0) & (ys + y0 < picture.shape[0]) & (xs + x0 >= 0) & (xs + x0 < picture.shape[1])
        picture[ys[ok] + y0, xs[ok] + x0] = values[ok]
        self.filled[ys[ok] + y0, xs[ok] + x0] = True

    def press(self, file, picture, quality):
        """Colours go on over the edges of pieces"""
        near = ndimage.distance_transform_edt(~self.filled, return_distances=False, return_indices=True)
        Image.fromarray(picture[tuple(near)]).save(os.path.join(MODELS, file), 'WEBP', quality=quality, method=5)
        say(file, os.path.getsize(os.path.join(MODELS, file)) // 1024, 'kB')
        return file

    def weave(self):
        """Normals, shade and roughness"""
        size = self.page.size
        normal, packed, marks = (np.zeros((size, size, 3), np.uint8) for _ in range(3))
        self.filled = np.zeros((size, size), bool)
        self.heights = {}
        for name, sheet in self.sheets.items():
            s, t, _ = self.page.flat(name, 2)
            at = Flat(name, s, t, self.g)
            h, rough, metal = self.cut.height(at)
            self.heights[name] = h, at
            step = 0.5 / self.page.place[name]['k']
            gy, gx = np.gradient(ndimage.gaussian_filter(h, 0.55), step)
            half_ = lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2).mean((1, 3))
            m = sheet['mask']
            n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
            n = np.stack([half_(n[..., i]) for i in range(3)], -1)[m]
            (r2, u2), (right, up, flat) = sheet['own'], sheet['axes']
            n = unit(r2 * n[:, :1] + u2 * n[:, 1:2] + sheet['high'] * n[:, 2:])
            local = unit(np.stack([(n * right).sum(1), (n * up).sum(1), np.maximum((n * flat).sum(1), 0.12)], 1))
            self.lay(name, normal, np.round((local * 0.5 + 0.5) * 255).astype(np.uint8))
            low = ndimage.gaussian_filter(h, 2.2 / step)
            deep = np.clip(1 + 0.42 * np.clip((h - low) / 0.9, -1, 0.25), 0, 1)                      # between threads
            fold = np.clip(1 + 0.075 * np.minimum(sheet['deep'], 0), 0.42, 1) * sheet['close']
            sheet['fold'] = fold
            values = np.stack([half_(deep)[m] * fold, half_(np.broadcast_to(rough, h.shape))[m], half_(np.broadcast_to(metal, h.shape))[m]], 1)
            self.lay(name, packed, np.round(np.clip(values, 0, 1) * 255).astype(np.uint8))
            if self.cut.dyed:
                self.lay(name, marks, np.round(np.clip(np.stack([half_(a)[m] for a in spots(at, self.cut)], 1), 0, 1) * 255).astype(np.uint8))
        name = 'top-' + self.cut.name
        self.pictures = {'normal': self.press(name + '-normal.webp', normal, 74), 'packed': self.press(name + '-packed.webp', packed, 72)}
        if self.cut.dyed:
            self.press(name + '-spots.webp', marks, 60)

    def paint(self, skin):
        picture = np.zeros((self.page.size,) * 2 + (3,), np.uint8)
        for name, sheet in self.sheets.items():
            h, at = self.heights[name]
            c = np.clip(skin.paint(at, h), 0, 1)
            c = c.reshape(c.shape[0] // 2, 2, c.shape[1] // 2, 2, 3).mean((1, 3))[sheet['mask']]
            c = c * (0.55 + 0.45 * sheet['fold'])[:, None]
            c = np.where(c < 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
            self.lay(name, picture, np.round(np.clip(c, 0, 1) * 255).astype(np.uint8))
        return self.press(f'top-{skin.name}-colour.webp', picture, skin.quality)

    # --- The file
    def mesh(self, bones, first):
        parts = []
        man = self.g.man
        patches = {} if first else getattr(self.g, 'patches', {})
        right, left = ([man.bones.index(s + b) for b in ('Shoulder', 'Arm', 'ForeArm', 'ForeArmRoll')] for s in ('Right', 'Left'))
        other = np.arange(len(man.bones)); other[right], other[left] = left, right
        for name, p in patches.items():
            uv, w = (self.page.points(name, p['uv']) + 0.5) / self.page.size, None
            for points, normals, own, turned in p['nets']:
                w = w[:, other] if turned else own
                parts.append((points, normals, uv, w, p['faces'][:, ::-1] if turned else p['faces']))
        for name, p in (self.near if first else self.low).items():
            if name in patches:
                continue
            uv = (self.page.points(name, p['uv']) + 0.5) / self.page.size
            w = p['weights']
            if first:                        # the shoulder goes with the upper arm
                k = [man.bones.index('Right' + b) for b in ('Arm', 'ForeArm', 'ForeArmRoll')]
                w = np.c_[1 - w[:, k[1:]].sum(1), w[:, k[1:]]]
            parts.append((p['points'], p['normals'], uv, w, p['faces']))
            if name in ('sleeve', 'cuff') and not first:
                parts.append((p['points'] * MIRROR, p['normals'] * MIRROR, uv, w[:, other], p['faces'][:, ::-1]))
        if first:                            # the sleeve goes on a little behind the eyes
            p, n, uv, w, f = parts[0]            # the sleeve
            pairs = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
            book = {}
            for a, b in pairs.tolist():
                book[min(a, b), max(a, b)] = book.get((min(a, b), max(a, b)), 0) + 1
            down = man.down(p)
            edge = np.array([(a, b) for a, b in pairs.tolist() if book[min(a, b), max(a, b)] == 1 and max(down[a], down[b]) < 160 and np.abs(np.abs(man.round(p[[a, b]])) - np.pi).max() > 0.02])
            ends = np.unique(edge); new = np.full(len(p), -1); new[ends] = np.arange(len(ends)) + len(p)
            far = p[ends] - man.upper * (90 + down[ends])[:, None]
            a, b = edge.T
            parts[0] = np.r_[p, far], np.r_[n, n[ends]], np.r_[uv, uv[ends]], np.r_[w, w[ends]], np.r_[f, np.stack([b, a, new[a]], 1), np.stack([b, new[a], new[b]], 1)]
        for extra in (self.cut.extra(self, first) if self.cut.extra else ()):
            parts.append(extra)
        out, total = [], 0
        for p, n, uv, w, f in parts:
            out.append((p, n, uv, w, f + total)); total += len(p)
        p, n, uv, w, f = (np.concatenate(a) for a in zip(*out))
        w = np.where(w < 0.02, 0, w)
        order = np.argsort(-w, 1)[:, :4]
        w4 = np.take_along_axis(w, order, 1)
        if w4.shape[1] < 4:
            order, w4 = np.c_[order, np.zeros((len(p), 4 - w4.shape[1]), int)], np.c_[w4, np.zeros((len(p), 4 - w4.shape[1]))]
        return p / 1000, n, uv, order * (w4 > 0), w4 / w4.sum(1, keepdims=True), f


def write(name, meshes, pictures, bones):
    """The same kind of file as save.py makes: skinned meshes `shirt` and `sleeve`, each with its bones"""
    data, views, accessors, nodes, skins, out = bytearray(), [], [], [], [], []
    def put(values, kind, type_, target=None):
        values = np.asarray(values, kind)
        views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': values.nbytes, **({'target': target} if target else {})})
        accessors.append({'bufferView': len(views) - 1, 'componentType': {np.float32: 5126, np.uint8: 5121, np.uint16: 5123}[kind], 'count': len(values), 'type': type_})
        data.extend(values.tobytes() + b'\0' * (-values.nbytes % 4))
        return len(accessors) - 1
    top = []
    for mesh, (p, n, uv, j, w, f) in meshes.items():
        list_ = bones[mesh]                  # (name, parent, matrix)
        first = len(nodes)
        names = [b[0] for b in list_]
        for b, parent, m in list_:
            local = np.linalg.inv(list_[names.index(parent)][2]) @ m if parent else m
            nodes.append({'name': b, 'matrix': local.T.ravel().tolist()})
        for i, (b, parent, _) in enumerate(list_):
            if parent:
                nodes[first + names.index(parent)].setdefault('children', []).append(first + i)
            else:
                top.append(first + i)
        assert len(p) < 65536
        a = {'POSITION': put(p, np.float32, 'VEC3', 34962), 'NORMAL': put(n, np.float32, 'VEC3', 34962), 'TEXCOORD_0': put(uv, np.float32, 'VEC2', 34962), 'JOINTS_0': put(j, np.uint8, 'VEC4', 34962), 'WEIGHTS_0': put(w, np.float32, 'VEC4', 34962)}
        accessors[a['POSITION']].update(min=np.float32(p).min(0).tolist(), max=np.float32(p).max(0).tolist())
        index = put(f.reshape(-1), np.uint16, 'SCALAR', 34963)
        skins.append({'joints': list(range(first, first + len(list_))), 'inverseBindMatrices': put(np.stack([np.linalg.inv(m).T.ravel() for _, _, m in list_]), np.float32, 'MAT4')})
        out.append({'name': mesh, 'primitives': [{'attributes': a, 'indices': index, 'material': 0}]})
        top.append(len(nodes))
        nodes.append({'name': mesh, 'mesh': len(out) - 1, 'skin': len(skins) - 1})
        say(mesh, len(f), 'triangles', len(p), 'points')
    nodes.append({'name': name, 'children': top})
    order = list(pictures)
    gltf = {
        'asset': {'version': '2.0', 'generator': 'tools/blender/tops.py'}, 'scene': 0, 'scenes': [{'nodes': [len(nodes) - 1]}], 'extensionsUsed': ['EXT_texture_webp'], 'nodes': nodes, 'skins': skins, 'meshes': out,
        'materials': [{'name': 'top', 'doubleSided': True, 'normalTexture': {'index': order.index('normal')}, 'occlusionTexture': {'index': order.index('packed')},
                       'pbrMetallicRoughness': {'baseColorTexture': {'index': order.index('colour')}, 'metallicRoughnessTexture': {'index': order.index('packed')}}}],
        'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(3)], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
        'images': [{'mimeType': 'image/webp', 'name': what, 'uri': pictures[what]} for what in order],
        'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(data), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(bytes(data)).decode()}],
    }
    with open(os.path.join(MODELS, name + '.gltf.json'), 'w') as f:
        json.dump(gltf, f, separators=(',', ':'))


def skeleton(man):
    """Bones of the fighter as they stand in models/fighter.gltf.json"""
    with open(os.path.join(MODELS, 'fighter.gltf.json')) as f:
        gltf = json.load(f)
    world, parent = {}, {c: i for i, n in enumerate(gltf['nodes']) for c in n.get('children', [])}
    def matrix(i):
        if i not in world:
            n = gltf['nodes'][i]
            x, y, z, w = n.get('rotation', [0, 0, 0, 1])
            m = np.eye(4)
            m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * n.get('scale', [1, 1, 1])
            m[:3, 3] = n.get('translation', [0, 0, 0])
            world[i] = (matrix(parent[i]) if i in parent else np.eye(4)) @ m
        return world[i]
    at = {n['name']: matrix(i) for i, n in enumerate(gltf['nodes'])}
    up = {'Hips': None, 'Spine': 'Hips', 'Spine1': 'Spine', 'Spine2': 'Spine1', 'Neck': 'Spine2'}
    for s in ('Right', 'Left'):
        up.update({s + 'Shoulder': 'Spine2', s + 'Arm': s + 'Shoulder', s + 'ForeArm': s + 'Arm', s + 'ForeArmRoll': s + 'ForeArm'})
    return {'shirt': [(b, up[b], at[b]) for b in man.bones], 'sleeve': [('upper', None, at['RightArm']), ('fore', 'upper', at['RightForeArm']), ('twist', 'fore', at['RightForeArmRoll'])]}


if __name__ == '__main__':
    data, targets = sys.argv[1:3]
    size = next((int(a) for a in sys.argv[3:] if a.isdigit()), 2048)
    named = [a for a in sys.argv[3:] if not a.isdigit()]
    cuts = [c for c in CUTS if not named or c in named or any(SKINS[k].cut.name == c for k in named if k in SKINS)]
    man = once('body', (os.path.getsize(targets), os.path.abspath(data)), lambda: Man(data, targets))
    say('body')
    bones = skeleton(man)
    for c in cuts:
        shape = Shape(man, CUTS[c], size)
        shape.weave()
        mine = [s for s in SKINS.values() if s.cut.name == c]
        files = {s.name: shape.paint(s) for s in mine if not named or c in named or s.name in named}
        write('top-' + c, {'shirt': shape.mesh(bones, False), 'sleeve': shape.mesh(bones, True)}, {**shape.pictures, 'colour': f'top-{mine[0].name}-colour.webp'}, bones)
    say('saved')
