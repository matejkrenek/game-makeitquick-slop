# python sheet.py <folder with pictures> [name] [size]   puts them into ui/pictures/<name>.webp, and into <name>.js where each one is. name is upgrades or achievements
import sys
from pathlib import Path
from PIL import Image
src, out, name, S, N = Path(sys.argv[1]), Path(__file__).parents[3] / 'ui/pictures', (sys.argv[2:3] or ['upgrades'])[0], int((sys.argv[3:4] or [224])[0]), 8
files = {p.stem: p for p in sorted([*src.glob('*.png'), *src.glob('*.webp')])}
im = Image.new('RGBA', (S * N, -(-len(files) // N) * S))
for i, p in enumerate(files.values()): im.paste(Image.open(p).convert('RGBA').resize((S, S), Image.LANCZOS), (i % N * S, i // N * S))
im.save(out / f'{name}.webp', quality=86, method=6)
(out / f'{name}.js').write_text('// Made by tools/blender/upgrades/sheet.py: where each picture is in %s.webp, all of them are SIZE x SIZE\nexport const SIZE = %d;\nexport const CELLS = {\n%s\n};\n' % (name, S, ',\n'.join(f"  '{k}': [{i % N * S}, {i // N * S}]" for i, k in enumerate(files))))
