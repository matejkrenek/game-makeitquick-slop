"""Shapes of tops for tops.py: a garment is laid around the body, cut along its seams, falls on the body, and every piece is laid flat for the pictures.
FITS = how a kind of top is cut. garment(man, fit) gives a Garment: its fine net with folds, the pieces with their places in mm, and the simple net for the game."""
import numpy as np
import pyfqmr
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

from tops_body import MIRROR, ease, half, unit, within
from tops_cloth import border_of, edges_of, fall, flatten, normals_of, smoothed, split, used_only

# hem: how high the lowest edge is; ribs = mm of the band at the hem, the cuffs and the neck; long = how much longer than the body the cloth of the trunk and of the sleeves is, wide = the same around;
# thick = how near cloth comes to cloth and to the skin; soft = how easily it folds; loose = mm of air more around the trunk
FITS = {
    'jumper': dict(hem=945, over=True, ribs=(58, 62, 23), long=(0.965, 1.17), wide=(1.03, 1.04), pit=0.07, thick=7.0, soft=0.4, gravity=0.3, rub=0.5, loose=5, triangles=(4000, 1700), near=4200, seed=4),
    'slim': dict(hem=968, over=False, ribs=(0, 46, 22), long=(0.975, 1.13), wide=(1.03, 1.05), pit=0.08, thick=4.0, soft=1.6, gravity=0.25, rub=1.5, loose=0, triangles=(4000, 1700), near=4200, seed=9),
    'jersey': dict(hem=945, over=True, ribs=(30, 46, 20), long=(0.975, 1.12), wide=(1.05, 1.06), pit=0.08, thick=5.0, soft=1.0, gravity=0.3, rub=0.8, loose=6, triangles=(4000, 1700), near=4200, seed=6),
    'puffer': dict(hem=945, over=True, ribs=(48, 56, 26), long=(0.965, 1.09), wide=(1.02, 1.02), pit=0.05, thick=7.0, soft=0.4, gravity=0.3, rub=0.5, loose=5, triangles=(4900, 2100), near=4500, seed=3),
}
FITS.update({
    # calm = how much its cloth goes over hollows, keep = how firmly it keeps the shape it was cut in, cuffed = mm from the sleeve in to the cuff of a shirt, open = where the front goes apart and how far
    'suit': dict(hem=905, over=True, ribs=(0, 13, 20), long=(0.995, 1.07), wide=(1.0, 1.03), pit=0.05, thick=5.0, soft=0.25, gravity=0.3, rub=0.6, loose=3, calm=36, keep=0.006, cuffed=7.0, open=(1012, 36), triangles=(3100, 1500), near=4200, seed=12),
    'field': dict(hem=905, over=True, ribs=(0, 48, 20), long=(0.985, 1.12), wide=(1.02, 1.04), pit=0.07, thick=6.0, soft=0.5, gravity=0.3, rub=0.7, loose=8, calm=30, keep=0.0015, triangles=(3100, 1500), near=4200, seed=15),
})
SHEETS = ('front', 'back', 'sleeve', 'hem', 'cuff', 'collar')


class Garment:
    pass


def around_body(man, fit):
    """The right half of the garment before it falls: points and faces, cut at its edges"""
    low, high = np.array([-25.0, fit['hem'] - 30, -260]), np.array([760.0, 1580, 220])
    step = 4.0
    x, y, z = np.meshgrid(*[np.arange(a, b, step) for a, b in zip(low, high)], indexing='ij')
    p = np.stack([x, y, z], -1)
    down = man.down(p)
    a = ease(185, 235, np.abs(x)) * ease(-20, 40, down)
    waist = 9 * within(y, 1075, 1180, 60) * ease(-0.2, 1, np.abs(z) / 100)
    cuff_ = fit['ribs'][1]
    trunk = 8 + fit['thick'] * 0.6 + fit['loose'] * ease(1420, 1250, y) + waist - 3 * ease(man.line - 60, man.line - 14, man.collar(p))
    if fit['over']:
        trunk = trunk + (25 - trunk) * ease(1125, 1035, y)
    else:
        trunk = trunk + (4.5 - trunk) * ease(man.belt + 62, man.belt + 26, y)
    arm = 8 + fit['thick'] * 0.7 + 3 * ease(200, 380, down) - (4.5 + fit['thick'] * 0.2) * ease(man.cuff - 80, man.cuff - 25, down)
    trunk += 3 * (1 - a) * ease(1380, 1440, y) * ease(120, 165, np.abs(x))                   # the shoulder of the cloth is rounder
    if 'cuffed' in fit:                      # a wide sleeve, and a cuff that comes out of it
        arm = 8 + fit['thick'] * 0.7 + 3 * ease(200, 380, down) - fit['cuffed'] * ease(man.cuff - cuff_ - 4, man.cuff - cuff_ + 3, down)
    skin = man.distance(p, 14)
    if 'calm' in fit:                        # stiff cloth goes over hollows of the chest and the back
        skin = skin * a + (1 - a) * np.minimum(skin, man.distance(p, fit['calm']))
    d = skin - trunk * (1 - a) - arm * a
    points, faces, _, _ = marching_cubes(d.astype(np.float32), 0.0, spacing=(step,) * 3)
    points = points + low
    simple = pyfqmr.Simplify()
    simple.setMesh(points, faces)
    simple.simplify_mesh(target_count=int(len(faces) * 0.55), aggressiveness=3, preserve_border=True, verbose=0)
    points, faces, _ = simple.getMesh()
    faces = faces.astype(int)
    for _ in range(8):                       # triangles get even, the surface stays
        n = normals_of(points, faces)
        q = smoothed(points, faces, 1, strong=0.6)
        points = q - n * ((q - points) * n).sum(1)[:, None]
    n = normals_of(points, faces)
    if (n * (points - man.neck * [0, 0, 1] - [0, 1200, 0]))[:, 2].mean() < 0:
        faces = faces[:, ::-1]
    def keep(g, near=0.35):
        nonlocal points, faces
        points, faces, _, _, side = split(points, faces, g(points), near=near)
        faces, _, points = used_only(faces[side > 0], points)
    keep(lambda p: p[:, 0])
    points[np.abs(points[:, 0]) < 1e-3, 0] = 0
    keep(lambda p: man.line - man.collar(p))
    keep(lambda p: np.where((p[:, 0] > 260) & (man.down(p) > 300), 50, p[:, 1] - fit['hem']))
    keep(lambda p: np.where(p[:, 0] > 260, man.cuff - man.down(p), 50))
    if 'open' in fit:                        # the front goes apart under the last button
        high, wide = fit['open']
        gap = lambda p: wide * (np.clip(high - p[:, 1], 0, None) / (high - fit['hem'])) ** 1.4
        keep(lambda p: np.where((p[:, 2] < 0) & (p[:, 1] < high) & (p[:, 0] < 200), p[:, 0] - gap(p), 50))
    pieces = connected_components(coo_matrix((np.ones(len(faces) * 2), (faces[:, [0, 1]].ravel(), faces[:, [1, 2]].ravel())), shape=(len(points),) * 2), directed=False)[1]
    faces, _, points = used_only(faces[pieces[faces[:, 0]] == np.bincount(pieces[faces[:, 0]]).argmax()], points)
    return points, faces


def armhole(man, p):
    """mm outside of the seam where the sleeve is sewn on"""
    return np.minimum((p - (man.S + [-3, 0, 0])) @ unit(np.array([1.0, -0.16, 0])), (p - man.pit) @ unit(np.array([0.94, 0.35, 0])))


side_seam = lambda man, p: p[:, 2] - np.interp(p[:, 1], [950, 1100, 1300, 1420, 1500], [2, 4, 2, 2, -4])


def cut(man, fit, points, faces):
    """The right half along its seams. Which sheet every face is on, as a number of SHEETS"""
    sheet = np.zeros(len(faces), int)
    points, faces, _, owner, side = split(points, faces, np.where(points[:, 0] > 120, armhole(man, points), -50), near=0.3)
    outer = side > 0
    e = faces[outer]
    pieces = connected_components(coo_matrix((np.ones(len(e) * 2), (e[:, [0, 1]].ravel(), e[:, [1, 2]].ravel())), shape=(len(points),) * 2), directed=False)[1]
    arm = np.zeros(len(faces), bool)
    arm[outer] = pieces[e[:, 0]] == pieces[np.argmax(np.where(points[:, 0] > 260, man.down(points), -1e9))]
    sheet = np.where(arm, 2, 0)
    def part(g, on, below, above, near=0.3):
        nonlocal points, faces, sheet
        points, faces, _, owner, side = split(points, faces, g(points), near=near, only=np.isin(sheet, on))
        sheet = sheet[owner]
        here = np.isin(sheet, on)
        sheet = np.where(here & (side < 0) & (below is not None), below if below is not None else 0, np.where(here & (side > 0) & (above is not None), above if above is not None else 0, sheet))
    hem, cuff, collar = fit['ribs']
    part(lambda p: man.cuff - cuff - man.down(p), [2], 4, None)
    if hem:
        part(lambda p: p[:, 1] - fit['hem'] - hem, [0], 3, None)
    line = points[np.unique(border_of(faces))]
    line = line[man.collar(line) > man.line - 3]
    line = np.concatenate([line, line * MIRROR])
    line = line[np.argsort(np.arctan2(line[:, 0], line[:, 2] - man.neck[2]))]
    line = np.concatenate([line + (np.roll(line, -1, 0) - line) * t for t in np.linspace(0, 1, 8, endpoint=False)])
    man.ring = cKDTree(line)
    part(lambda p: man.ring.query(p)[0] - collar, [0], 5, None)
    part(lambda p: side_seam(man, p), [0], None, 1)
    # Sleeves are open where they look to the body
    def open_(p):
        a = man.round(p)
        return np.where(np.abs(a) > 1.8, np.sin(a) * 60, 50)
    points, faces, _, owner, side = split(points, faces, open_(points), near=0.3, only=np.isin(sheet, (2, 4)))
    return points, faces, sheet[owner]


def garment(man, fit, frames=150, say=print):
    points, faces = around_body(man, fit)
    points, faces, sheet = cut(man, fit, points, faces)
    faces, _, points = used_only(faces, points)
    hem, cuff, collar = fit['ribs']
    say('half', len(points), len(faces), np.bincount(sheet))
    # --- How long the cloth is: more than the body, and in which direction
    e, of = edges_of(faces)
    on = np.zeros((len(points), 6), bool)
    for k in range(3):
        on[faces[:, k], sheet] = True
    middle, way = points[e].mean(1), points[e[:, 1]] - points[e[:, 0]]
    arm = (on[e[:, 0]] & on[e[:, 1]])[:, [2, 4]].any(1)
    down = man.down(middle)
    axis = np.where(arm[:, None], man.along(middle), [0, 1.0, 0])
    lengthwise = np.abs((way * axis).sum(1)); across = np.sqrt(np.maximum((way ** 2).sum(1) - lengthwise ** 2, 0))
    # A sleeve is sewn straight, the elbow only bends it
    from_, _ = man.arm(points)
    far, turned, deep = np.linalg.norm(points - from_, axis=1), man.round(points), man.down(points)
    at = np.arange(0, man.cuff + 1, 10.0)
    wide_ = np.array([far[(np.abs(deep - x) < 14) & on[:, [2, 4]].any(1)].mean() for x in at])
    wide_ = np.convolve(np.pad(wide_, 4, mode='edge'), np.ones(9) / 9, 'valid')
    k = ease(70, 150, down) * arm
    turn = np.abs(np.angle(np.exp(1j * (turned[e[:, 1]] - turned[e[:, 0]]))))
    lengthwise = lengthwise * (1 - k) + np.abs(deep[e[:, 1]] - deep[e[:, 0]]) * k
    across = across * (1 - k) + turn * np.interp(down, at, wide_) * k
    more = np.where(arm, 1 + (fit['long'][1] - 1) * ease(20, 120, down) * (1 + 0.5 * ease(300, 420, down)) * ease(man.cuff - cuff + 4, man.cuff - cuff - 12, down), 1 + (fit['long'][0] - 1) * ease(1440, 1380, middle[:, 1]) * ease(fit['hem'] + hem - 6, fit['hem'] + hem + 12, middle[:, 1]))
    wide = np.where(arm, 1 + (fit['wide'][1] - 1) * ease(man.cuff - cuff, man.cuff - cuff - 30, down), 1 + (fit['wide'][0] - 1) * ease(1450, 1380, middle[:, 1]) * ease(fit['hem'] + hem, fit['hem'] + hem + 30, middle[:, 1]))
    # More of it under the arm, so that the arm can be raised
    more = more * (1 + fit['pit'] * ease(150, 40, np.linalg.norm(middle - man.pit, axis=1)))
    rest = np.hypot(lengthwise * more, across * wide)
    # --- Both halves
    n = len(points)
    centre = points[:, 0] == 0
    other = np.arange(n); other[~centre] = np.arange((~centre).sum()) + n
    whole = np.r_[points, points[~centre] * MIRROR]
    both = np.r_[faces, other[faces][:, ::-1]]
    e2, _ = edges_of(both)
    key = lambda a: a[:, 0].astype(np.int64) * len(whole) + a[:, 1]
    book = {}
    for list_ in (e, np.sort(other[e], 1)):
        book.update(zip(key(list_).tolist(), rest.tolist()))
    long = np.array([book[k] for k in key(e2).tolist()])
    off = np.full(len(whole), fit['thick'] * 0.8)
    q = half(whole)
    d14 = man.distance(whole, 14)
    if fit['over']:                          # the belt and pockets are under it
        off = np.maximum(off, (24.0 + 5 * ease(75, 45, np.abs(whole[:, 0])) * (whole[:, 2] < 0)) * ease(1066, 1040, whole[:, 1]) * (whole[:, 0] ** 2 < 230 ** 2) * (d14 < 60))       # and its buckle
    ends = (q[:, 0] > 260) & (man.down(whole) > man.cuff - cuff - 2)
    top = fit['hem'] + hem - 14 if hem else man.belt + 32                     # held by the ribs or by the belt
    hold = np.maximum.reduce([ease(collar + 14, collar, man.ring.query(whole)[0]), 0.9 * ends * ease(man.cuff - cuff, man.cuff - cuff + 14, man.down(whole)), 0.35 * ease(1450, 1500, whole[:, 1]) * (np.abs(whole[:, 0]) < 130),
                              (0.9 if fit['over'] else 1.0) * ease(top + 14, top, whole[:, 1]) * (q[:, 0] < 260)])
    if fit['over'] and not hem:              # a jacket hangs from the shoulders and keeps its shape
        hold = np.maximum.reduce([ease(collar + 14, collar, man.ring.query(whole)[0]), 0.9 * ends * ease(man.cuff - cuff, man.cuff - cuff + 14, man.down(whole)), fit['keep'] * ease(230, 190, q[:, 0]), 4 * fit['keep'] * ease(fit['hem'] + 40, fit['hem'], whole[:, 1]) * (q[:, 0] < 260)])
    fallen = fall(whole, both, long, man.melted(6), man.low, 3.0, off, hold, frames=frames, bend=fit['soft'], gravity=9810 * fit['gravity'], rub=fit['rub'], thick=fit['thick'], near=fit['thick'] * 2.6, noise=(fit['seed'], 0.8))
    say('fell')
    # Sleeves are the same on both sides, one is the mirror of the other and they share their pictures
    on_arm = on[:, 2] | on[:, 4]
    tree = cKDTree(points[on[:, 2] & on[:, :2].any(1)])
    near = np.where(on_arm, 1, ease(90, 15, tree.query(points)[0]))
    left = other[~centre]
    right = np.nonzero(~centre)[0]
    fallen[left] += (fallen[right] * MIRROR - fallen[left]) * near[right, None]
    edge = np.zeros(len(whole)); edge[np.unique(border_of(both))] = 1
    fallen = smoothed(fallen, both, 3, edge)
    # --- Every piece laid flat. mm: across from its middle, and up from its lowest edge; on a sleeve around from its outer side and down from the shoulder; on bands along and across
    g = Garment()
    g.other, g.half = other, n
    g.man, g.fit, g.home, g.points, g.faces = man, fit, whole, fallen, both
    g.sheet = np.r_[sheet, sheet]
    g.side = np.r_[np.ones(len(faces), int), -np.ones(len(faces), int)]
    g.weights = smoothed(man.weights(whole, np.r_[on_arm, on_arm[~centre]].astype(float)), both, 6)
    g.pieces = {}
    e2, of2 = edges_of(both)
    lengths = long[of2]
    for k, name in enumerate(SHEETS):
        here = (g.sheet == k) & ((g.side > 0) | (k not in (2, 4)))
        if not here.any():
            continue
        f, l = both[here], lengths[here]
        if k in (2, 4):                      # the open seam has two edges in the flat piece
            a = man.round(whole)
            seam = np.abs(np.abs(a) - np.pi) < 0.03
            inner = a[f].copy(); inner[seam[f]] = 0
            low = inner.sum(1) < 0
            f = np.where(seam[f] & low[:, None], f + len(whole), f)
        flat, used = used_only(f)[:2]
        where = whole[used % len(whole)]
        turn = man.round(where) if k in (2, 4) else np.arctan2(where[:, 0], -(where[:, 2] - man.neck[2] + 5 if k == 5 else where[:, 2] - 5))
        if k in (2, 4):
            seam = np.abs(np.abs(turn) - np.pi) < 0.03
            turn = np.where(seam, np.where(used >= len(whole), -np.pi, np.pi), turn)
        if k in (0, 1):
            start = np.stack([where[:, 0] * (1 if k == 0 else -1), where[:, 1]], 1)
        elif k == 2:
            start = np.stack([turn * 62, -man.down(where)], 1)
        if k in (0, 1, 2):
            uv = flatten(flat, l, start, 80)
            up = np.linalg.lstsq(np.c_[start, np.ones(len(start))], uv, rcond=None)[0][:2]
            t = np.arctan2(up[1, 0], up[1, 1])
            uv = uv @ np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]])
            uv -= [np.median(uv[np.abs(start[:, 0]) < 8, 0]), uv[:, 1].min()] if k < 2 else [np.median(uv[np.abs(start[:, 0]) < 8, 0]), uv[:, 1].max()]
            if k == 2:
                uv *= [1, -1]
        else:                                # bands: a turn around and how far they are from their edge
            high = {3: where[:, 1] - fit['hem'], 4: man.cuff - man.down(where), 5: collar - man.ring.query(where)[0]}[k]
            if k in (3, 5):                  # closed behind
                cut_ = np.abs(where[:, 0]) < 1e-6
                behind = cut_ & (where[:, 2] > 0 if k == 3 else where[:, 2] > man.neck[2])
                t = turn[flat]; t[behind[flat]] = np.where(np.where(behind[flat], 0, t).sum(1)[:, None] > 0, np.pi, -np.pi).repeat(3, 1)[behind[flat]]
                both_, back = np.unique(np.c_[flat.ravel(), np.sign(t.ravel()) * behind[flat].ravel()], axis=0, return_inverse=True)
                flat, used, high = back.reshape(-1, 3), used[both_[:, 0].astype(int)], high[both_[:, 0].astype(int)]
                turn = np.empty(len(both_)); turn[flat.ravel()] = t.ravel()
            mean = {3: 1130.0, 4: 236.0, 5: 470.0}[k]
            order = np.linspace(-np.pi, np.pi, 181)
            r = np.array([np.linalg.norm((whole[used % len(whole)] - whole[used % len(whole)].mean(0))[np.abs(np.angle(np.exp(1j * (turn - a)))) < 0.2], axis=1).mean() for a in order])
            way_ = np.concatenate([[0], np.cumsum((r[1:] + r[:-1]) / 2)]); way_ = (way_ / way_[-1] - 0.5) * mean
            uv = np.stack([np.interp(turn, order, way_), high], 1)
        uv = uv * [-1, 1]                    # as it is seen from outside
        g.pieces[name] = dict(faces=flat, used=used % len(whole), uv=uv, own=here)
        say(name, uv.min(0).round(), uv.max(0).round(), len(flat))
    return g
