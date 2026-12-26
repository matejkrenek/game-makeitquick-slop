"""Makes the pictures of clothes smaller: at most 1280 wide and saved again, because the artifact holds 256 MB. Pictures that are small enough stay as they are, so it can run again.
python3 tools/ui/smaller.py hat mask     (needs pillow), then tools/ui/drafts.py"""
import glob
import os
import sys

from PIL import Image

MODELS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models')
SIZE, QUALITY = 1280, {'colour': 80, 'normal': 74, 'packed': 74}
before = after = 0
for kind in sys.argv[1:]:
    for file in sorted(glob.glob(os.path.join(MODELS, kind + '-*.webp'))):
        image, what = Image.open(file).convert('RGB'), file[:-5].rsplit('-', 1)[1]
        if image.size[0] <= SIZE or what not in QUALITY:
            continue
        before += os.path.getsize(file)
        image.resize((SIZE, SIZE), Image.LANCZOS).save(file, 'WEBP', quality=QUALITY[what], method=6)
        after += os.path.getsize(file)
print(before // 1024, 'kB ->', after // 1024, 'kB')
