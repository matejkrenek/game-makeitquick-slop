# Makes the photographed surfaces of the maps small: python tools/photo-surfaces.py <folder with the 2K JPG of Poly Haven>
# The folder has <id>.Diffuse.jpg, <id>.nor_gl.jpg and <id>.arm.jpg (arm = shade of corners, roughness, metal). Writes duel/maps/surfaces/<name>.webp (colours, bumps and at half the size roughness, one under another) and photos.js with the average colour of each.
# All together has to stay around 10 MB, an artifact holds 256 MB with the whole game. Needs numpy and Pillow
import io, os, sys
import numpy as np
from PIL import Image

# name: [id, metres of the picture, turned so that the fibres go along u, pixels]
PHOTOS = {
    'concrete': ['concrete_wall_007', 2.16, False, 1024], 'floor': ['concrete_floor_worn_001', 3, False, 1024], 'rough': ['rough_plasterbrick_05', 1.5, False, 1024],
    'plaster': ['painted_plaster_wall', 2, False, 1024], 'cobble': ['cobblestone_floor_08', 2, False, 1024],
    'sand': ['gravelly_sand', 2.48, False, 1024], 'grass': ['leafy_grass', 2, False, 1024], 'leaves': ['forest_leaves_02', 3, False, 1024],
    'mud': ['brown_mud_03', 1.3, False, 1024], 'asphalt': ['asphalt_02', 3, False, 1024], 'timber': ['rough_wood', 0.5, True, 1024],
    'planks': ['raw_plank_wall', 1.87, False, 1024], 'bark': ['pine_bark', 2, False, 1024], 'parquet': ['herringbone_parquet', 3.4, False, 1024], 'rosewood': ['rosewood_veneer1', 2.43, True, 1024], 'leather': ['leather_red_02', 0.6, False, 512],
}
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'duel', 'maps', 'surfaces')
source, total, lines = sys.argv[1], 0, []
light = lambda v: np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)

def read(id, kind, size, turned):
    file = os.path.join(source, f'{id}.{kind}.jpg')
    if not os.path.exists(file): return None
    a = np.asarray(Image.open(file).convert('RGB').resize((size, size), Image.LANCZOS), np.float32) / 255
    return np.rot90(a) if turned else a

def write(name, a, quality):
    global total
    b = io.BytesIO()
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(b, 'WEBP', quality=quality, method=6)
    open(os.path.join(here, name + '.webp'), 'wb').write(b.getvalue())
    total += len(b.getvalue())
    return len(b.getvalue()) // 1024

for name, (id, metres, turned, size) in PHOTOS.items():
    color, bumps, arm = read(id, 'Diffuse', size, turned), read(id, 'nor_gl', size, turned), read(id, 'arm', size // 2, turned)
    if turned: bumps = np.stack([1 - bumps[..., 1], bumps[..., 0], bumps[..., 2]], -1)   # what went to the right goes up now
    mean, sheet = None, np.full((size * 5 // 2, size, 3), 0.5, np.float32)
    if color is not None:
        shade = read(id, 'arm', size, turned)[..., :1]
        color = color * (0.45 + 0.55 * shade)
        mean = [round(float(v), 4) for v in light(color).mean((0, 1))]
        sheet[:size] = color
    sheet[size:2 * size], sheet[2 * size:, :size // 2] = bumps, arm[..., 1:2]
    kb = write(name, sheet, 80)
    lines.append(f"  {name}: {{ metres: {metres}, mean: {mean or 'null'} }}")
    print(name, kb, 'KB', mean, 'rough', round(float(arm[..., 1].mean()), 2))
open(os.path.join(here, 'photos.js'), 'w', encoding='utf-8', newline='\n').write('// Written by tools/photo-surfaces.py. metres = size of the picture, mean = its average colour as light\nexport const PHOTOS = {\n' + ',\n'.join(lines) + '\n};\n')
print(round(total / 1e6, 2), 'MB')
