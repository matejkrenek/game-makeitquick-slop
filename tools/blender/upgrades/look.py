# python look.py <folder with pictures> <file.png>   every picture large, as on a card and as in the corner of the screen, on dark
import sys
from pathlib import Path
from PIL import Image
files = sorted(Path(sys.argv[1]).glob('*.png')); W, H, N = 400, 260, 4
im = Image.new('RGB', (W * min(N, len(files)), -(-len(files) // N) * H), '#20241f')
for i, f in enumerate(files):
    x, y, p = i % N * W, i // N * H, Image.open(f).convert('RGBA')
    for size, dx, dy in ((250, 5, 5), (87, 265, 10), (33, 265, 120), (17, 265, 175)):
        q = p.resize((size, size), Image.LANCZOS); im.paste(q, (x + dx, y + dy), q)
im.save(sys.argv[2])
