"""Makes models/drafts.webp and duel/drafts.js: a small copy of every picture of the clothes and of the weapons in one sheet, seen in the loadout until the real ones are there, see duel/closet.js.
Run it after a change of a mask, hat, top, trousers, boots or a weapon, npm test says when one is missing: python3 tools/ui/drafts.py (needs pillow)"""
import glob
import os

from PIL import Image

HOME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SIZE, WIDE = 256, 14
KINDS = 'mask', 'hat', 'top', 'trousers', 'boots', 'glock-19', 'cz-p10c', 'walther-pdp', 'pump-shotgun', 'desert-eagle', 'ak-47', 'colt-1911', 'ssg10', 'svd', 'r8-revolver', 'mac-10', 'm249', 'saiga-12', 'mp5', 'm4', 'm79'
files = sorted(f for kind in KINDS for what in ('colour', 'normal', 'packed') for f in glob.glob(os.path.join(HOME, 'models', f'{kind}-*{what}.webp')))
sheet, cells = Image.new('RGB', (WIDE * SIZE, -(-len(files) // WIDE) * SIZE)), []
for i, file in enumerate(files):
    at = i % WIDE * SIZE, i // WIDE * SIZE
    sheet.paste(Image.open(file).convert('RGB').resize((SIZE, SIZE), Image.BOX), at)
    cells.append(f"    '{os.path.basename(file)[:-5]}': [{at[0]}, {at[1]}]")
out = os.path.join(HOME, 'models', 'drafts.webp')
sheet.save(out, 'WEBP', quality=28, method=6)
with open(os.path.join(HOME, 'duel', 'drafts.js'), 'w') as f:
    f.write("// Made by tools/ui/drafts.py: where the small copy of each picture of the clothes and weapons is in models/drafts.webp\nexport const DRAFTS = {\n  url: new URL('../models/drafts.webp', import.meta.url), size: %d,\n  cells: {\n%s\n  }\n};\n" % (SIZE, ',\n'.join(cells)))
print(len(files), 'pictures,', sheet.size, os.path.getsize(out) // 1024, 'kB')
