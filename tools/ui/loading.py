# The pictures of the loading page: the hospital corridor and the logo, whose U is apart so that it can go over. Small ones are written right into index.html, as the variables --hall, --name and --u, and big ones that take their place a moment later are menu/pictures/loading/*.webp. Never published.
#   python3 tools/ui/loading.py <folder> [--look=<folder>]      needs Pillow. --look only leaves the pictures in a folder
# <folder> has corridor.png (16 : 9, by corridor.mjs), rest.png and u.png (the logo in two pictures of the same size, clear around it). Every kB here is a kB before the first picture, so keep index.html under 70 kB
import base64, io, re, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HALL, NAME, HALL_Q, NAME_Q = (1280, 720), 1000, 30, 72
BIG_HALL, BIG_NAME, BIG_HALL_Q, BIG_NAME_Q = (3840, 2160), 2560, 74, 86
folder, look = Path(sys.argv[1]), next((a[7:] for a in sys.argv[2:] if a.startswith('--look=')), None)
page = Path(__file__).resolve().parents[2] / 'index.html'

def webp(picture, quality):
    out = io.BytesIO()
    picture.save(out, 'webp', quality=quality, alpha_quality=70, method=6)
    return out.getvalue()

# Colder and darker than in the game, dark at the edges, so that the logo stands out
def hall(size):
    m = Image.open(folder / 'corridor.png').convert('RGB').resize(size, Image.LANCZOS)
    m = Image.blend(m, m.convert('L').convert('RGB'), 0.28)
    m = ImageChops.multiply(m, Image.new('RGB', size, (178, 184, 160)))
    w, h = HALL   # the edge is so soft that the small one is enough
    edge = Image.new('L', (w // 4, h // 4), 70)
    ImageDraw.Draw(edge).ellipse((-w // 40, -h // 30, w // 4 + w // 40, h // 4 + h // 30), fill=255)
    edge = edge.filter(ImageFilter.GaussianBlur(34)).resize(size, Image.BICUBIC)
    return ImageChops.multiply(m, Image.merge('RGB', [edge] * 3))

rest, u = (Image.open(folder / f).convert('RGBA') for f in ('rest.png', 'u.png'))
a, b = rest.getbbox(), u.getbbox()
box = (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))
W, H = box[2] - box[0], box[3] - box[1]
def wide(m, name):   # the picture as large as it is when the whole logo is `name` wide
    return m.resize((round(m.width * name / W), round(m.height * name / W)), Image.LANCZOS)
def pictures(size, name, hall_q, name_q):
    return {'hall': webp(hall(size), hall_q), 'name': webp(wide(rest.crop(box), name), name_q), 'u': webp(wide(u.crop(b), name), name_q)}
made, big = pictures(HALL, NAME, HALL_Q, NAME_Q), pictures(BIG_HALL, BIG_NAME, BIG_HALL_Q, BIG_NAME_Q)
for name, data in [*made.items(), *((f'big {name}', data) for name, data in big.items())]:
    print(name, round(len(data) / 1024, 1), 'kB')
print(f'logo {W}/{H}, U: left {(b[0] - box[0]) / W:.2%} top {(b[1] - box[1]) / H:.2%} width {(b[2] - b[0]) / W:.2%} height {(b[3] - b[1]) / H:.2%}')
if look:
    for name, data in made.items():
        (Path(look) / f'{name}.webp').write_bytes(data)
else:
    for name, data in big.items():
        (page.parent / 'menu/pictures/loading' / f'{name}.webp').write_bytes(data)
    text = page.read_text('utf8')
    for name, data in made.items():
        text = re.sub(rf'--{name}:url\([^)]*\)', lambda _: f'--{name}:url(data:image/webp;base64,{base64.b64encode(data).decode()})', text)
    page.write_text(text, 'utf8')
    print('index.html', round(page.stat().st_size / 1024, 1), 'kB')
