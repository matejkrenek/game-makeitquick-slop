"""The hood of tops.py that lies on the back: a sack from the neckline over the shoulders and between the shoulder blades, which falls on the garment as cloth does."""
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree

from tops_body import MIRROR, STEP, ease, unit
from tops_cloth import edges_of, fall, smoothed

AROUND, ALONG = 121, 44                      # points along the neckline from the front to the front, and from under the sack over its edge to its inside
THICK = 6.0


def _dressed(g):
    """How far a place is from the garment, as a field like that of the body"""
    man = g.man
    field = man.melted(6)
    a = np.maximum(((np.array([-270, 1230, -260]) - man.low) / STEP).astype(int), 0)
    b = np.minimum(((np.array([270, 1620, 230]) - man.low) / STEP).astype(int), field.shape)
    box = tuple(slice(i, j) for i, j in zip(a, b))
    p = np.stack(np.meshgrid(*[np.arange(i, j) for i, j in zip(a, b)], indexing='ij'), -1) * STEP + man.low + STEP / 2
    _, i = cKDTree(g.points).query(p.reshape(-1, 3), workers=-1)
    solid = field[box] < man.distance(g.points, 6)[i].reshape(p.shape[:3])
    out = field.copy()
    out[box] = ndimage.gaussian_filter((ndimage.distance_transform_edt(~solid) - ndimage.distance_transform_edt(solid)).astype(np.float32) * STEP, 1.0)
    return out


def hood(g):
    man = g.man
    field = _dressed(g)
    away = lambda p: ndimage.map_coordinates(field, np.moveaxis((p - man.low) / STEP - 0.5, -1, 0), order=1, mode='nearest')
    centre = man.neck * [0, 0, 1]
    # The seam on the neckline: a point for every angle, 0 in front
    line = np.asarray(man.ring.data)
    angle = np.arctan2(line[:, 0], -(line[:, 2] - centre[2]))
    turn = 0.035 + (2 * np.pi - 0.07) * np.linspace(0, 1, AROUND)          # it is open in front
    order = np.argsort(angle)
    seam = np.stack([np.interp((turn + np.pi) % (2 * np.pi) - np.pi, angle[order], line[order, k], period=2 * np.pi) for k in range(3)], 1)
    seam = ndimage.gaussian_filter1d(seam, 1.5, axis=0, mode='nearest')
    out = np.stack([np.sin(turn), 0 * turn, -np.cos(turn)], 1)
    back = np.abs(turn - np.pi)                                              # 0 behind, half a turn in front
    b = np.exp(-(back / 0.90) ** 2.5)
    deep, bulge, high = 14 + 160 * b, 13 + 36 * b, 21 + 12 * ease(2.6, 1.6, back) - 10 * ease(1.1, 0.2, back)
    lean = 9 + 40 * b
    rows, most = [], np.linalg.norm((seam - centre)[:, [0, 2]], axis=1) + 30 + 200 * b
    def on(y, far):
        """The place on the garment `far` from it, this high, in the direction of every angle"""
        r = np.full(AROUND, 20.0)
        for _ in range(60):
            p = centre + out * r[:, None] + [0, 1, 0] * y[:, None]
            r = np.clip(r + 0.6 * (far - away(p)), 15, most)
        return centre + out * r[:, None] + [0, 1, 0] * y[:, None]
    base = seam[:, 1]
    top = seam + out * lean[:, None] + [0, 1, 0] * high[:, None]
    for t in np.linspace(0, 1, 7):                                          # the bottom of the sack, round
        a = -np.pi / 2 + t * np.pi / 2
        rows.append(on(base - deep + bulge * 0.55 * (1 + np.sin(a)), 7 + bulge * np.cos(a) * (t > 0)))
    low = rows[-1]
    for t in np.linspace(0, 1, 23)[1:]:                                     # up to its edge
        p = on(low[:, 1] + (top[:, 1] - low[:, 1]) * t, 7 + bulge * (1 - 0.35 * t))
        k = ease(0.55, 1, t)
        rows.append(p * (1 - k) + (low + (top - low) * t) * k)
    for t in np.linspace(0, 1, 5)[1:]:                                      # the edge turns in
        rows.append(top + (seam + [0, 1, 0] * (high * 0.75)[:, None] + out * (lean * 0.35)[:, None] - top) * t + np.array([0, 3, 0]) * np.sin(np.pi * t))
    inner = rows[-1]
    end = seam + out * (3 + 9 * b)[:, None] - [0, 1, 0] * (4 + 26 * b)[:, None]
    left = ALONG - len(rows)
    for t in np.linspace(0, 1, left + 1)[1:]:                               # and down inside
        rows.append(inner + (end - inner) * t)
    p = np.stack(rows, 1).reshape(-1, 3)
    i = np.arange(AROUND * ALONG).reshape(AROUND, ALONG)
    a, b_, c, d = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()
    odd = (np.add(*np.unravel_index(a, (AROUND, ALONG))) % 2)[:, None]
    faces = np.concatenate([np.where(odd, np.c_[a, b_, c], np.c_[a, b_, d]), np.where(odd, np.c_[a, c, d], np.c_[b_, c, d])])
    n = np.cross(p[faces[:, 1]] - p[faces[:, 0]], p[faces[:, 2]] - p[faces[:, 0]])
    outer = (faces % ALONG).max(1) < 20
    if ((p[faces].mean(1) - centre - [0, 1400, 0]) * n)[outer].sum() < 0:
        faces = faces[:, ::-1]
    # More cloth than room for it
    e, _ = edges_of(faces)
    row, column = e % ALONG, e // ALONG
    part = np.where(row[:, 0] == row[:, 1], 1.12, 1.0) * np.where(column[:, 0] == column[:, 1], 1 + 0.12 * b[column[:, 0]], 1.0)
    rest = np.linalg.norm(p[e[:, 0]] - p[e[:, 1]], axis=1) * part
    row, column = np.arange(len(p)) % ALONG, np.arange(len(p)) // ALONG
    hold = np.maximum.reduce([(row == 0) * 0.5, (row >= ALONG - 2) * 1.0, ease(5, 1, np.minimum(column, AROUND - 1 - column)) * 0.9, 0.10 * np.exp(-((row - 29) / 3.0) ** 2)])
    fallen = fall(p, faces, rest, field, man.low, STEP, np.full(len(p), THICK), hold, frames=90, bend=0.8, gravity=9810 * 0.3, rub=0.6, thick=THICK, near=THICK * 2.6, noise=(5, 1.2))
    fallen = smoothed(fallen, faces, 2, np.isin(column, (0, AROUND - 1)).astype(float))
    # Flat: along the neckline, and along the cloth from the bottom of the sack
    grid = fallen.reshape(AROUND, ALONG, 3)
    up = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(grid, axis=1), axis=2)[AROUND // 2 - 20:AROUND // 2 + 21].mean(0))])
    wide = np.linalg.norm(np.diff(grid, axis=0), axis=2)[:, 4:30].mean(1)
    along = np.concatenate([[0], np.cumsum(wide)])
    uv = np.stack([np.repeat(along - along[-1] / 2, ALONG), np.tile(up, AROUND)], 1)
    flip = faces[outer][0]
    q = uv[flip]
    if np.cross(q[1] - q[0], q[2] - q[0]) < 0:
        uv[:, 0] *= -1
    g.edge = up[29]                                                          # where it turns in, mm
    near = cKDTree(g.home).query(np.where((np.arange(len(p)) % ALONG)[:, None] > 28, seam.repeat(ALONG, 0), fallen))[1]
    first = len(g.points)
    g.points = np.concatenate([g.points, fallen]); g.home = np.concatenate([g.home, p])
    g.weights = np.concatenate([g.weights, smoothed(g.weights[near], faces, 8)])
    g.pieces['hood'] = dict(faces=faces, used=np.arange(len(p)) + first, uv=uv, own=np.r_[np.zeros(len(g.faces), bool), np.ones(len(faces), bool)])
    for piece in g.pieces.values():
        piece['own'] = np.r_[piece['own'], np.zeros(len(g.faces) + len(faces) - len(piece['own']), bool)]
    g.faces = np.concatenate([g.faces, faces + first])
    g.sheet, g.side = np.r_[g.sheet, np.full(len(faces), 6)], np.r_[g.side, np.zeros(len(faces), int)]
