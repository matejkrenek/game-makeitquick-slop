"""The sounds of the menu: light, short, felt more than heard. The family of the rewards (street.py), in E minor.
All of it is computed, no recordings. Needs numpy, scipy and ffmpeg.

    python tools/sound/menu.py

Writes sound/menu.mp4 and sound/menu.js, every sound in three versions. Which event plays what is in sound/cues.js, the version of the game is KIT in menu/sounds.js.
"""
import json, subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

RATE, ROOT = 48000, Path(__file__).resolve().parents[2]
E, G, A, B, D = 0, 3, 5, 7, 10   # steps over E5
hz = lambda n: 659.26 * 2 ** (n / 12)
T = lambda d: np.arange(int(RATE * d)) / RATE
db = lambda v: 10 ** (v / 20)
filt = lambda x, kind, f, o=2: sosfilt(butter(o, f, kind, fs=RATE, output='sos'), x)
rng = np.random.default_rng(7)
fall = lambda t, d: 10 ** (-3 * t / d) * np.minimum(1, t / .0004)   # 60 dB down after d


# What a finger feels in a good button: one and a half waves of a low tone, gone before it is heard as a bass
def pulse(f, d=.022):
    t = T(d); return np.sin(2 * np.pi * f * t * (1 + .5 * np.exp(-t / .003))) * fall(t, d)
def tick(lo, hi, d=.006): t = T(d + .004); return filt(rng.standard_normal(len(t)), 'band', [lo, hi]) * fall(t, d) * 1.2
def wood(f, d=.03): t = T(d); return (np.sin(2 * np.pi * f * t) + .45 * np.sin(2 * np.pi * f * 2.42 * t) * fall(t, d * .5)) * fall(t, d) / 1.3
def bell(f, d=.07):   # the cowbell of the rewards, clean and under a hand
    t = T(d); s = np.sign(np.sin(2 * np.pi * f * t)) + .7 * np.sign(np.sin(2 * np.pi * f * 1.481 * t + 1))
    return filt(filt(s, 'band', [f * .8, min(9000, f * 4)]), 'low', 5200) * (.6 * fall(t, d * .35) + .4 * fall(t, d)) / 1.3
def air(d, lo, hi, up=.6):   # a short breath of cloth, no hiss before or after it
    t = T(d); u = t / d; return filt(rng.standard_normal(len(t)), 'band', [lo, hi]) * np.where(u < up, (u / up) ** 2, ((1 - u) / (1 - up)) ** 2) * .5


# Three hands of the same menu. hit(note, weight 0 to 1) is one touch: the events are the same, only what is touched differs
def tap(n, w): return [(pulse(150 + 5 * n, .02 + .014 * w), .9), (tick(1800, 5200, .004), .5), (wood(hz(n) * .75, .014), .3)]
def rim(n, w): return [(wood(hz(n) * .75, .02 + .025 * w), .6), (tick(5500, 13000, .008 + .012 * w), .3), (pulse(210, .018), .3 + .25 * w)]
def cow(n, w): return [(bell(hz(n), .035 + .06 * w), .6), (pulse(180, .02), .35 + .2 * w), (tick(3000, 9000, .004), .15)]
STYLES = {'tap': tap, 'rim': rim, 'bell': cow}


# When the turning letter passes a part of its turn: cubic-bezier(.3,.6,.25,1), .42 s
def turn(part, long=.42, p=(.3, .6, .25, 1)):
    s = np.linspace(0, 1, 4001); c = lambda a, b: 3 * a * s * (1 - s) ** 2 + 3 * b * s ** 2 * (1 - s) + s ** 3
    return float(np.interp(part, c(p[1], p[3]), c(p[0], p[2])) * long)
TEETH, LAND = [turn(.33), turn(.7)], turn(.985)

# name: (loudness in dB, [ways to play it: [(at, note, weight, volume dB)], breath (from, long, lo, hi, dB) or None])
# The word: a touch, two teeth one hardly hears, and the letter sits down
flip = lambda a, b: [(0, a, .2, 0), (TEETH[0], b, 0, -13), (TEETH[1], b, 0, -11), (LAND, b, .1, -5)]
SOUNDS = {
    'hover': (-37, [flip(E, B), flip(G, B), flip(A, D), flip(E, A)], None),
    'card': (-36, [[(0, n, .3, 0), (.12, n - 5, .3, -5)] for n in (E, G, A)], (.01, .11, 500, 2200, -24)),
    'touch': (-40, [[(0, n, 0, 0)] for n in (E, G, A)], None),
    'press': (-32, [[(0, n - 12, .5, 0), (.07, n, .1, -10)] for n in (E, G)], None),
    'play': (-28, [[(0, E - 12, 1, 0), (.075, B - 12, .5, -5), (.15, E, 1, -1)]], None),
    'back': (-34, [[(0, B - 12, .3, -3), (.06, E - 12, .4, 0)]], None),
    'open': (-34, [[(0, E - 12, .3, -3), (.06, B - 12, .4, 0)]], (0, .07, 700, 3000, -24)),
    'close': (-35, [[(0, A - 12, .3, -3), (.055, E - 12, .3, 0)]], None),
    'on': (-34, [[(0, E, .2, -4), (.045, B, .4, 0)]], None),
    'off': (-35, [[(0, B, .2, -4), (.045, E, .3, 0)]], None),
    'tab': (-36, [[(0, n, .4, 0)] for n in (G, A)], None),
    'step': (-41, [[(0, n, 0, 0)] for n in (E, E, E)], None),
    'key': (-38, [[(0, n, .1, 0)] for n in (E, G, A)], None),
    'deny': (-34, [[(0, E - 17, .3, 0), (.085, E - 18, .3, 0)]], None),
    'search': (-39, [[(0, E, .3, 0), (.25, B, 0, -11)]], None),
    'found': (-29, [[(0, E, .6, -4), (.09, B, .6, -2), (.18, E + 12, 1, 0)]], None),
    'equip': (-32, [[(0, E - 12, .3, -4), (.05, G - 12, .8, 0)]], (0, .05, 900, 4000, -22)),
    'paint': (-36, [[(.09, A, .4, 0)]], (0, .1, 1500, 6000, -15)),
    'buy': (-30, [[(0, B, .5, -3), (.07, E + 12, .7, 0), (.14, E - 12, .6, -4)]], None),
    'unlock': (-29, [[(0, E, .5, -5), (.09, G, .6, -4), (.18, B, .7, -2), (.3, E + 12, 1, 0)]], None),
}

# Mean loudness of the loudest 50 ms, without the bass that small speakers do not play
loud = lambda x: 20 * np.log10(np.sqrt(np.convolve(filt(x, 'high', 120) ** 2, np.ones(2400) / 2400).max()))
table, line, now = {s: {} for s in STYLES}, [], 0
for style, hit in STYLES.items():
    for name, (want, ways, breath) in SOUNDS.items():
        for way in ways:
            parts = [(at, y * v * db(vol)) for at, n, w, vol in way for y, v in hit(n, w)]
            if breath: parts.append((breath[0], air(breath[1], *breath[2:4]) * db(breath[4] + 12)))
            x = np.zeros(max(int((at + .002) * RATE) + len(y) for at, y in parts) + 96)
            for at, y in parts: k = int((at + .002) * RATE); x[k:k + len(y)] += y
            x = filt(x, 'high', 90); x *= db(want - loud(x)); x[-96:] *= np.linspace(1, 0, 96)
            table[style].setdefault(name, []).append([round(now / RATE, 5), round((now + len(x)) / RATE, 5)]); line += [x, np.zeros(480)]; now += len(x) + 480
pcm = (np.concatenate(line) * 32767).round().astype('<i2').tobytes()
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'flac', '-strict', '-2', '-compression_level', '12', '-movflags', '+faststart', ROOT / 'sound/menu.mp4'], input=pcm, check=True)
rows = lambda kit: ',\n'.join(f"    {n}: {json.dumps(v)}" for n, v in table[kit].items())
(ROOT / 'sound/menu.js').write_text('// Sounds of the menu, made by tools/sound/menu.py, do not edit. Where each of them begins and ends in menu.mp4, seconds, in three versions\nexport const menu = {\n' + ',\n'.join(f'  {k}: {{\n{rows(k)}\n  }}' for k in STYLES) + '\n};\n')
