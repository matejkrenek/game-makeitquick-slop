# python3 tools/mall/sheets.py <folder>   puts posters.png, signs.png and goods.png made by draw.mjs into the game as duel/maps/surfaces/mall-<sheet>.webp. Needs Pillow
# python3 tools/mall/sheets.py <folder> icons   cuts pictures of upgrades and achievements of the game into icon-<name>.png there, for art.html
import os, re, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'duel', 'maps', 'surfaces')
if 'icons' in sys.argv:
    ui = os.path.join(os.path.dirname(__file__), '..', '..', 'ui', 'pictures')
    for name in ('upgrades', 'achievements'):
        code, sheet = open(os.path.join(ui, name + '.js')).read(), Image.open(os.path.join(ui, name + '.webp')).convert('RGBA'); size = int(re.search(r'SIZE = (\d+)', code)[1])
        for icon, x, y in re.findall(r"'([\w-]+)': \[(\d+), (\d+)\]", code): x, y = int(x), int(y); sheet.crop((x, y, x + size, y + size)).save(os.path.join(sys.argv[1], f'icon-{icon}.png'))
    sys.exit()
for name, quality in [('posters', 86), ('signs', 88), ('goods', 86)]:
    sheet = Image.open(os.path.join(sys.argv[1], name + '.png')).convert('RGBA'); file = os.path.join(OUT, f'mall-{name}.webp')
    if name == 'posters': sheet = sheet.convert('RGB')
    sheet.save(file, quality=quality, method=6); print(name, sheet.size, os.path.getsize(file) // 1024, 'kB')
