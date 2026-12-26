# The pictures of the loading page: the hospital corridor and the logo, whose U is apart so that it can go over. They are written right into index.html, as the variables --hall, --name and --u. Never published.
#   python3 tools/ui/loading.py <folder> [--look=<folder>]      needs Pillow. --look only leaves the pictures in a folder
# <folder> has corridor.png (16 : 9), rest.png and u.png (the logo in two pictures of the same size, clear around it). Every kB here is a kB before the first picture, so keep index.html under 70 kB
import base64, io, re, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HALL, NAME, HALL_Q, NAME_Q = (1280, 720), 1000, 42, 72
folder, look = Path(sys.argv[1]), next((a[7:] for a in sys.argv[2:] if a.startswith('--look=')), None)
page = Path(__file__).resolve().parents[2] / 'index.html'

def webp(picture, quality):
    out = io.BytesIO()
    picture.save(out, 'webp', quality=quality, alpha_quality=70, method=6)
    return out.getvalue()

# Colder and darker than in the game, dark at the edges, so that the logo stands out
def hall():
    m = Image.open(folder / 'corridor.png').convert('RGB').resize(HALL, Image.LANCZOS)
    m = Image.blend(m, m.convert('L').convert('RGB'), 0.28)
    m = ImageChops.multiply(m, Image.new('RGB', HALL, (178, 184, 160)))
    w, h = HALL
    edge = Image.new('L', (w // 4, h // 4), 70)
    ImageDraw.Draw(edge).ellipse((-w // 40, -h // 30, w // 4 + w // 40, h // 4 + h // 30), fill=255)
    edge = edge.filter(ImageFilter.GaussianBlur(34)).resize(HALL)
    return ImageChops.multiply(m, Image.merge('RGB', [edge] * 3))

rest, u = (Image.open(folder / f).convert('RGBA') for f in ('rest.png', 'u.png'))
a, b = rest.getbbox(), u.getbbox()
box = (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))
W, H, k = box[2] - box[0], box[3] - box[1], NAME / (box[2] - box[0])
small = lambda m: m.resize((round(m.width * k), round(m.height * k)), Image.LANCZOS)
made = {'hall': webp(hall(), HALL_Q), 'name': webp(small(rest.crop(box)), NAME_Q), 'u': webp(small(u.crop(b)), NAME_Q)}
for name, data in made.items():
    print(name, round(len(data) / 1024, 1), 'kB')
print(f'logo {W}/{H}, U: left {(b[0] - box[0]) / W:.2%} top {(b[1] - box[1]) / H:.2%} width {(b[2] - b[0]) / W:.2%} height {(b[3] - b[1]) / H:.2%}')
if look:
    for name, data in made.items():
        (Path(look) / f'{name}.webp').write_bytes(data)
else:
    text = page.read_text('utf8')
    for name, data in made.items():
        text = re.sub(rf'--{name}:url\([^)]*\)', lambda _: f'--{name}:url(data:image/webp;base64,{base64.b64encode(data).decode()})', text)
    page.write_text(text, 'utf8')
    print('index.html', round(page.stat().st_size / 1024, 1), 'kB')
