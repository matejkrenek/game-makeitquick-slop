# python sheet.py <folder with pictures> [parts]   puts them into ui/pictures/upgrades.webp, and into upgrades.js where each one is. parts = pictures of loadout.py, into parts.webp and parts.js. The folder has to hold all of them
import sys
from pathlib import Path
from PIL import Image
S, N = 224, 8
name = sys.argv[2] if len(sys.argv) > 2 else 'upgrades'
src, out = Path(sys.argv[1]), Path(__file__).parents[3] / 'ui/pictures'
ids = sorted(p.stem for p in src.glob('*.png'))
im = Image.new('RGBA', (S * N, -(-len(ids) // N) * S))
for i, k in enumerate(ids): im.paste(Image.open(src / f'{k}.png').convert('RGBA').resize((S, S), Image.LANCZOS), (i % N * S, i // N * S))
im.save(out / f'{name}.webp', quality=86, method=6)
(out / f'{name}.js').write_text('// Made by tools/blender/upgrades/sheet.py: where each picture is in %s.webp, all of them are SIZE x SIZE\nexport const SIZE = %d;\nexport const CELLS = {\n%s\n};\n' % (name, S, ',\n'.join(f"  '{k}': [{i % N * S}, {i // N * S}]" for i, k in enumerate(ids))))
