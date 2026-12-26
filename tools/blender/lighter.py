"""Makes the pictures of gloves smaller after baking, because an artifact may have only 256 MB. What is seen first, the colour, stays the largest, and nobody sees half of the pixels in occlusion and roughness.
arms.py does it by itself. By hand for gloves that are there: python3 tools/blender/lighter.py [skins]     needs pillow. What is small already stays as it is"""
import glob
import os
import sys

from PIL import Image

MODELS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models'))
OLD, PARTY = {'packed': 1024, 'normal': 1536}, {'packed': 1024, 'normal': 1536, 'colour': 1536}       # the largest size, PARTY for those with large patterns or none
LOUD = 'assassin', 'showtime', 'jackpot', 'disco', 'xray', 'toon', 'paws', 'dishes', 'googly'


def lighter(skin=None):
    """skin = None for the glove of arm.gltf.json"""
    saved = 0
    for what, size in (PARTY if skin in LOUD else OLD).items():
        file = os.path.join(MODELS, f'arm-{skin}-glove_{what}.webp' if skin else f'arm-glove_{what}.webp')
        image = Image.open(file)
        if image.width <= size:
            continue
        before = os.path.getsize(file)
        # The alpha of a colour is what the surface is made of and not how much is seen, so every channel is made smaller on its own
        small = Image.merge(image.mode, [c.resize((size, size), Image.LANCZOS) for c in image.split()])
        small.save(file, 'WEBP', quality=88, method=6, exact=True)
        saved += before - os.path.getsize(file)
    return saved


if __name__ == '__main__':
    every = sorted(os.path.basename(f)[4:-10] for f in glob.glob(os.path.join(MODELS, 'arm-*.gltf.json')))
    for skin in sys.argv[1:] or [None, *every]:
        print(skin or 'tactical', lighter(skin) // 1024, 'kB less')
