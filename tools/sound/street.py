"""The sounds of rewards: moves of a combo, points for a kill, a new level and upgrades. Heavy and out of the street, in E minor like both themes.
There are five kits, `beat` (808, drums, dirty cowbell, scratch), `dark` (a growling 808, a hard kick, low blows, no bells and no noise), `brass` and `crystal` (that blow with notes above it that climb and glitter) and `steel` (doors, bolts, concrete). The game has one of them, another one is put there by running this:

    pip install numpy scipy        (and ffmpeg)
    python tools/sound/street.py beat|dark|steel|brass|crystal [folder for the downloaded package]

Writes sound/street.mp4 and sound/street.js. Which event plays what is in sound/cues.js. Recordings are from the same package as in takes.py, only CC0 ones.
"""
import io, json, subprocess, sys, tarfile, tempfile, urllib.request
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
ROOT, SR = Path(__file__).resolve().parents[2], 48000
CACHE = (Path(sys.argv[2]) if len(sys.argv) > 2 else Path(tempfile.gettempdir()) / 'makeitquick-sounds') / 'arms-0.16.10'   # the same folder as of takes.py
SRC = CACHE / 'package' / 'assets' / 'sfx'
rng = np.random.default_rng(7)
S16 = 60 / 128 / 4   # a sixteenth of the themes
E1, G1, A1, B1, D2, E2 = 28, 31, 33, 35, 38, 40

T = lambda d: np.arange(int(SR * d)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, f, kind, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def drive(x, k): return np.tanh(x * k) / np.tanh(k)
def end(x, a=.0008, b=.03):
    x = x.copy(); a, b = int(a * SR), min(int(b * SR), len(x)); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b) ** 2; return x
def unit(x): return x / max(abs(x).max(), 1e-9)
def pitch(x, st):
    r = 2 ** (st / 12); return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)
def mix(*parts):   # (sound, at s, volume)
    n = max(int(at * SR) + len(x) for x, at, _ in parts); out = np.zeros(n)
    for x, at, g in parts: i = int(at * SR); out[i:i + len(x)] += x * g
    return out
def room(x, wet=.18, size=.32, dark=2600):   # short dark slap of a concrete underpass
    k = T(size); ir = rng.normal(size=len(k)) * np.exp(-k / size * 6); ir[:int(.011 * SR)] = 0
    for d in (.017, .029, .043): ir[int(d * SR)] += 9
    ir = filt(filt(ir, dark, 'low'), 160, 'high'); ir /= np.sqrt((ir ** 2).sum())
    return np.concatenate([x, np.zeros(len(ir) - 1)]) + wet * fftconvolve(x, ir)
memo = {}
def rec(name, d=9, st=0, k=0, hp=0, lp=0, lead=.002):   # a recording cut at its hit
    if name not in memo:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(SRC / f'{name}.ogg'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        memo[name] = np.frombuffer(raw, np.float32).astype(float)
    x = memo[name]; x = pitch(x[max(0, int(np.argmax(abs(x) > abs(x).max() * .3)) - int(lead * SR)):], st)[:int(d * SR)]
    if hp: x = filt(x, hp, 'high')
    if lp: x = filt(x, lp, 'low')
    x = unit(x); return end(drive(x, k) if k else x, b=min(.05, len(x) / SR / 3))

# ---- Instruments ----
def b808(m, d, k=3.2, slide=None, punch=1):   # distorted, so that small speakers play its overtones
    x = T(d); f = np.full(len(x), hz(m)); 
    if slide: at, to, len_ = slide; f = hz(m + (to - m) * np.clip((x - at) / len_, 0, 1))
    f = f + punch * (150 * np.exp(-x * 45) + 420 * np.exp(-x * 240)); s = np.sin(2 * np.pi * np.cumsum(f) / SR)
    s = drive(s + .12 * s ** 2, k) * np.exp(-x / d * 2.6); return end(filt(s, 3200, 'low'), b=.06)
def kick(k=4):
    x = T(.26); s = np.sin(2 * np.pi * np.cumsum(48 + 170 * np.exp(-x * 40) + 900 * np.exp(-x * 260)) / SR) * np.exp(-x * 12)
    return end(unit(drive(s + .3 * filt(rng.normal(size=len(x)), 2500, 'high') * np.exp(-x * 350), k)))
def clap(d=.16):
    x = T(.4); e = sum(np.where(x >= a, np.exp(-(x - a) * 190), 0) for a in (0, .010, .021)) + np.where(x >= .030, np.exp(-(x - .030) / d * 3.4), 0)
    n = filt(filt(rng.normal(size=len(x)), 750, 'high'), 6500, 'low'); return end(unit(drive(unit(n * e), 2.4)))
def snare():
    x = T(.3); s = np.sin(2 * np.pi * np.cumsum(180 + 160 * np.exp(-x * 60)) / SR) * np.exp(-x * 20)
    return end(unit(drive(s + .8 * filt(rng.normal(size=len(x)), 1300, 'high') * np.exp(-x * 17), 3)))
def cowbell(m, d=.3, k=3.5):   # the bell of phonk
    x = T(d); f = hz(m); s = np.sign(np.sin(2 * np.pi * f * x)) + .8 * np.sign(np.sin(2 * np.pi * f * 1.481 * x + 1))
    s = filt(s, [max(180, f * .8), min(9000, f * 6)], 'band') * (.65 * np.exp(-x * 45) + .35 * np.exp(-x / d * 3.6)); return end(filt(unit(drive(unit(s), k)), 7500, 'low'))
def stab(ms, d=.5, bright=2600):   # dirty brass
    x = T(d); s = sum(2 * ((np.cumsum(hz(m) * (1 + e) * (1 + .02 * np.exp(-x * 50))) / SR) % 1) - 1 for m in ms for e in (-.007, .001, .008)) / len(ms)
    s = filt(drive(s, 2.4), bright, 'low') * np.minimum(1, x / .006) * np.exp(-x / d * 3); return end(unit(drive(s, 1.8)), b=.08)
def suck(d, top=5000):   # air pulled in before a hit
    x = T(d); k = x / d; return end(unit(filt(filt(rng.normal(size=len(x)), 350, 'high'), top, 'low') * k ** 3.2), .001, .006)
def scratch(d=.2, times=2, m=E2 + 12):   # a record under a hand
    src = np.concatenate([stab([m, m + 7], .5, 5000), clap()]); x = T(d); ph = .5 - .5 * np.cos(2 * np.pi * times / 2 * x / d); pos = ph * .22 * SR + 300
    v = abs(np.gradient(pos)); return end(unit(filt(np.interp(pos, np.arange(len(src)), src) * np.minimum(1, v * 1.4), 350, 'high')), b=.01)
def stop(x, d):   # a tape that stops
    k = T(d) / d; return end(np.interp(np.cumsum((1 - k) ** 1.3), np.arange(len(x)), x, right=0), b=.05)
def rack(st=-3):   # a pump pulled and pushed
    return mix((rec('armas/pump_back_heavy_05', .2, st, 2.5), 0, .75), (rec('armas/pump_forward_heavy_03', .3, st - 1, 3), .125, 1), (rec('impactos/metal_blunt_heavy_close_02', .3, -2, 2), .128, .6))
def slam(st=0, d=.7):   # a steel door
    return mix((rec('impactos/metal_thin_close_14', d, -5 + st, 3), 0, 1), (rec('impactos/metal_blunt_heavy_close_02', .3, -4 + st, 3), 0, .9), (rec('impactos/clang_04', d, -7 + st, 2), .002, .45), (rec('impactos/wood_blunt_heavy_close_03', .3, -3, 2), 0, .8))
def sub(d=.7, a=95, b=36): x = T(d); return end(drive(np.sin(2 * np.pi * np.cumsum(b + (a - b) * np.exp(-x * 14)) / SR), 2.2) * np.exp(-x / d * 3.4), b=.08)
def rubble(st=-3): return rec('impactos/rubble_falling_close_02', .45, st, 1.5)
def chain(st=-4): return rec('impactos/metal_fall_close_07', .7, st, 2)

STEPS = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27]   # minor pentatonic
def beat_step(n):
    m, much = E2 + 24 + STEPS[n], n / 11
    p = [(kick(3 + 3 * much), 0, .55 + .45 * much), (cowbell(m, .26 + .12 * much, 3 + 3 * much), 0, .62), (b808(E1 + 12 + [0, 3, 5, 7][n % 4], .28 + .2 * much, 3 + 2 * much), 0, .25 + .45 * much)]
    if n >= 4: p.append((clap(.1), 0, .3 + .3 * much))
    return room(mix(*p), .12)
def steel_step(n):
    much = n / 11; hit = 'impactos/metal_blunt_medium_close_0%d' % (1 + n % 5)
    p = [(rec(hit, .25, -5 + 9 * much, 3), 0, .8), (rec('impactos/wood_blunt_heavy_close_0%d' % (1 + n % 5), .3, 0, 2 + 2 * much), 0, .5 + .5 * much), (rec('impactos/metal_ping_04', .28, -9 + 12 * much, 3), .001, .16 + .2 * much)]
    if n >= 4: p.append((rec('impactos/metal_thin_close_16', .2, -2, 4), 0, .3 + .5 * much))
    if n >= 8: p.append((sub(.4, 110, 45), 0, .55))
    return room(mix(*p), .16)

def beat():
    for n in range(len(STEPS)): yield f'step-{n}', beat_step(n)
    yield 'flip', room(mix((cowbell(E2 + 38, .3, 5), 0, .5), (snare(), 0, .6)), .12)   # over the step of E
    yield 'warn', room(mix((cowbell(E2 + 13, .1, 6), 0, .6), (cowbell(E2 + 13, .14, 6), S16, .75), (kick(3), 0, .4), (kick(3), S16, .5)), .08)
    tail = mix((stab([E2, E2 + 7, E2 + 12], .9, 2200), 0, .7), (cowbell(E2 + 24, .8, 3), 0, .5), (b808(E1 + 12, .9), 0, .8))
    yield 'lost', room(stop(tail, .55), .12)
    yield 'void', room(mix((scratch(.17, 2), 0, .7), (stop(tail, .5), .17, 1), (snare(), .17, .7), (b808(E1 + 13, .6, 6, (0.05, E1 + 2, .4)), .17, .7)), .12)
    for n in (0, 3, -2): yield 'kill', room(mix((kick(5), 0, .9), (clap(.13), 0, .65), (b808(E1 + 12, .4, 4), 0, .6), (cowbell(E2 + 24 + n, .2), 0, .35)), .14)   # there are many of them, so three that take turns
    yield 'kill-big', room(mix((kick(6), 0, 1), (clap(.2), 0, .75), (b808(E1, 1.1, 5), 0, .9), (stab([E2 + 12, E2 + 19, E2 + 24, E2 + 27], .6, 3800), 0, .5), (cowbell(E2 + 24, .2, 5), S16, .5), (cowbell(E2 + 31, .35, 5), S16 * 2, .6), (kick(5), S16 * 2, .6)), .18)
    yield 'kill-head', room(mix((rec('impactos/metal_ping_01', .4, -3, 4), 0, .5), (cowbell(E2 + 36, .22, 5), 0, .45), (kick(6), 0, 1), (snare(), 0, .6), (b808(E1 + 12, .5, 4.5), 0, .7)), .16)
    yield 'kill-melee', room(mix((rec('impactos/fabric_hit_heavy_02', .3, -3, 4), 0, 1), (rec('impactos/wood_blunt_heavy_close_01', .3, 0, 4), 0, .8), (kick(7), .008, .9), (b808(E1 + 7, .6, 6, (.05, E1, .2)), .01, .85), (clap(.1), .004, .4)), .16)
    yield 'level', room(mix((scratch(S16 * 1.6, 2), 0, .55), (suck(S16 * 2), 0, .3),
        (kick(6), S16 * 2, 1), (clap(), S16 * 2, .6), (stab([E2 + 12, E2 + 19, E2 + 24], .22, 3200), S16 * 2, .5), (b808(E1 + 12, .2, 5), S16 * 2, .7),
        (cowbell(E2 + 31, .15, 5), S16 * 4, .5), (kick(4), S16 * 4, .5), (cowbell(E2 + 34, .15, 5), S16 * 5, .5),
        (kick(6), S16 * 6, 1), (snare(), S16 * 6, .75), (stab([E2 + 12, E2 + 15, E2 + 19, E2 + 24], .8, 3800), S16 * 6, .6), (b808(E1, 1.25, 5), S16 * 6, 1), (cowbell(E2 + 36, .45, 5), S16 * 6, .5)), .2)
    yield 'offer', room(mix(*[(x, i * .085, g) for i, g in enumerate((.6, .75, 1)) for x in (rec('impactos/wood_blunt_medium_close_0%d' % (i + 1), .2, -2, 3) * .8, cowbell(E2 + 24 + (0, 3, 7)[i], .16, 4) * .5, kick(3 + i) * .6)], (b808(E1 + 12, .4, 4), .17, .6)), .14)
    yield 'swap', room(mix((scratch(.24, 3), 0, .8), (kick(4), .24, .8), (clap(.1), .24, .55), (cowbell(E2 + 27, .16, 4), .24, .4)), .12)
    yield 'common', room(mix((rack(), 0, .55), (kick(5), .125, .9), (b808(E1 + 12, .45, 4), .125, .75), (cowbell(E2 + 24, .2, 4), .125, .4)), .14)
    yield 'rare', room(mix((rack(), 0, .55), (kick(5), .125, .95), (clap(.14), .125, .55), (b808(E1 + 12, .24, 5), .125, .8), (stab([E2 + 12, E2 + 19], .2, 3000), .125, .45),
        (kick(6), .125 + S16 * 2, 1), (snare(), .125 + S16 * 2, .6), (b808(E1 + 3, .8, 5), .125 + S16 * 2, .95), (stab([E2 + 15, E2 + 19, E2 + 22, E2 + 27], .55, 3600), .125 + S16 * 2, .55), (cowbell(E2 + 34, .3, 5), .125 + S16 * 2, .45)), .18)
    a = .42
    yield 'epic', room(mix((rack(-5), 0, .6), (suck(a - .12), .12, .5), (scratch(.16, 2), a - .17, .4),
        (rec('explosoes-fogo/explosion_flashbang_01', 1.4, -3, 2, lp=5000), a, .55), (kick(8), a, 1), (snare(), a, .7), (b808(E1, 1.9, 6, (S16 * 6, E1 + 12, .16)), a, 1.1), (stab([E2, E2 + 12, E2 + 15, E2 + 19, E2 + 24], 1.3, 4200), a, .65),
        *[(cowbell(E2 + 24 + n, .2, 6), a + S16 * k, .5) for k, n in ((2, 12), (3, 10), (4, 7), (6, 12), (7, 15), (8, 19))], (kick(6), a + S16 * 3, .7), (kick(6), a + S16 * 6, .9), (clap(), a + S16 * 4, .6), (snare(), a + S16 * 8, .6)), .22)

def steel():
    for n in range(len(STEPS)): yield f'step-{n}', steel_step(n)
    yield 'flip', room(mix((rec('armas/bolt_push_heavy_01', .25, -4, 3), 0, .7), (rec('impactos/metal_thin_close_17', .2, -4, 3), .005, .6)), .16)
    yield 'warn', room(mix((rec('armas/mag_seat_heavy_01', .12, -5, 4), 0, .7), (rec('armas/mag_seat_heavy_01', .16, -5, 4), .12, .9), (rec('impactos/metal_blunt_heavy_close_03', .1, 0, 3), .12, .6)), .1)
    yield 'lost', room(mix((stop(slam(3, 1.0), .5), 0, .8), (chain(-7), .12, .4)), .16)
    yield 'void', room(mix((slam(-3), 0, 1), (rec('impactos/crack_close_06', .4, -6, 3), .01, .5), (chain(-6), .14, .6), (sub(.6, 80, 30), 0, .8)), .18)
    yield 'kill', room(mix((rec('impactos/wood_blunt_heavy_close_02', .3, 0, 5), 0, 1), (rec('impactos/metal_blunt_medium_close_01', .3, -6, 4), 0, .7), (rec('impactos/masonry_blunt_close_06', .2, -4, 3), 0, .5), (sub(.35), 0, .6)), .16)
    yield 'kill-big', room(mix((slam(0), 0, 1), (sub(1.0, 110, 34), 0, 1), (rec('impactos/masonry_blunt_close_01', .4, -4, 5), 0, .7), (rubble(), .07, .5), (rec('armas/bolt_push_heavy_01', .3, -5, 3), .22, .6), (rec('impactos/metal_blunt_heavy_close_02', .3, 0, 4), .225, .7)), .2)
    yield 'kill-head', room(mix((rec('impactos/metal_ping_01', .4, -5, 5), 0, .7), (rec('impactos/crack_close_04', .2, -3, 3), 0, .6), (rec('impactos/wood_blunt_heavy_close_02', .3, 0, 5), 0, 1), (sub(.45), 0, .7)), .16)
    yield 'kill-melee', room(mix((rec('impactos/fabric_hit_heavy_02', .4, -4, 5), 0, 1), (rec('impactos/wood_blunt_heavy_close_03', .3, -2, 6), 0, 1), (rec('impactos/crack_close_02', .24, -7, 4), .012, .5), (sub(.6, 120, 34), 0, .9)), .16)
    a = .26
    yield 'level', room(mix((rec('itens-portas/metal_latch_02', .3, -6, 3), 0, .5), (suck(a, 2600), 0, .35), (slam(-2, 1.0), a, 1), (sub(1.3, 120, 33), a, 1.1), (rec('impactos/masonry_blunt_close_02', .5, -5, 5), a, .7), (rubble(-5), a + .1, .45),
        (rack(-5), a + .36, .8), (slam(-7, 1.0), a + .49, .9), (sub(.9, 90, 30), a + .49, .8)), .24)
    yield 'offer', room(mix(*[(x, i * .1, g) for i, g in enumerate((.6, .75, 1)) for x in (rec('armas/mag_seat_heavy_01', .14, -4 - i, 3) * .7, rec('impactos/metal_blunt_heavy_close_0%d' % (i + 1), .2, -i, 4) * .9)], (sub(.3), .2, .6)), .16)
    yield 'swap', room(mix((rec('impactos/metal_fall_close_08', .3, -5, 2), 0, .5), (rack(-2), .06, .9)), .14)
    yield 'common', room(mix((rack(-4), 0, .9), (rec('impactos/metal_blunt_heavy_close_02', .3, -3, 5), .128, .9), (sub(.4), .128, .6)), .16)
    yield 'rare', room(mix((rack(-5), 0, .8), (slam(-1), .3, 1), (sub(.8, 110, 34), .3, .9), (chain(-5), .42, .35)), .2)
    a = .5
    yield 'epic', room(mix((rack(-6), 0, .8), (chain(-8), .14, .4), (suck(a - .12, 3000), .12, .45), (rec('explosoes-fogo/explosion_big_04', 2.2, -2, 3, lp=6000), a, .8), (slam(-4, 1.2), a, 1), (sub(1.9, 130, 29), a, 1.2),
        (rec('impactos/masonry_blunt_close_01', .5, -6, 6), a, .7), (rubble(-6), a + .14, .6), (rec('impactos/rubble_falling_close_01', .9, -5, 1.5), a + .3, .4), (slam(-9, 1.0), a + .55, .7)), .26)

# ---- The dark kit: a growling 808, a hard kick and low blows. No bells and no tune above them, no claps, hats or scratches of noise ----
def punch(k=7, d=.3):   # a kick like a fist: its edge is a falling tone and real wood, not hiss
    x = T(d); s = np.sin(2 * np.pi * np.cumsum(46 + 210 * np.exp(-x * 32) + 1500 * np.exp(-x * 190)) / SR) * np.exp(-x * 9)
    return end(unit(drive(s, k) + mix((np.zeros(len(x)), 0, 1), (rec('impactos/wood_blunt_heavy_close_02', .2, 3, 6), 0, .5))[:len(x)]))
def knock(st=0): return unit(mix((rec('impactos/wood_blunt_medium_close_02', .16, -3 + st, 5), 0, 1), (rec('impactos/metal_blunt_medium_close_03', .1, -7 + st, 4), 0, .5)))   # dry, in place of a snare
def growl(m, d, k=5, slide=None, open_=2600):   # an 808 with teeth: the clean sub below, saws that close above it
    x = T(d); note = np.full(len(x), float(m))
    if slide: at, to, long = slide; note = m + (to - m) * np.clip((x - at) / long, 0, 1)
    f = hz(note) * (1 + 1.6 * np.exp(-x * 60)); ph = np.cumsum(f) / SR; low = np.sin(2 * np.pi * ph)
    saws = sum(2 * ((ph * (1 + e) + a) % 1) - 1 for e, a in ((-.006, 0), (0, .3), (.007, .6))) / 3
    a, b = filt(saws, open_, 'low'), filt(saws, 420, 'low'); close = np.exp(-x / d * 5); teeth = drive(a * close + b * (1 - close), k)
    return end(drive(low * 1.1 + .55 * filt(teeth, 140, 'high'), 2.4) * np.exp(-x / d * 2.4), b=.07)
def braam(d=1.2, m=E1 + 12, k=4):   # low brass of a whole street
    x = T(d); s = sum(g * (2 * ((np.cumsum(hz(m + n) * (1 + e) * (1 - .012 * np.exp(-x * 14))) / SR + a) % 1) - 1) for n, g in ((0, 1), (7, .6), (12, .7), (15, .3)) for e, a in ((-.006, 0), (.001, .4), (.008, .7)))
    k2 = np.exp(-x / d * 4); s = unit(s); s = drive(filt(s, 2400, 'low') * k2 + filt(s, 600, 'low') * (1 - k2), k); return end(unit(s) * np.minimum(1, x / .008) * np.exp(-x / d * 2.6), b=.1)
def fall(x, d, by=-12):   # its pitch falls
    k = T(d) / d; return end(np.interp(np.cumsum(2 ** (by * k ** 1.4 / 12)), np.arange(len(x)), x, right=0) * (1 - k) ** .6, b=.05)
def dark_step(n):
    much = n / 11; p = [(punch(5 + 5 * much, .22 + .08 * much), 0, .75 + .25 * much), (growl(E1 + 12 + STEPS[n] * 20 / 27, .26 + .22 * much, 4 + 5 * much, None, 1800 + 2600 * much), 0, .6 + .2 * much)]
    if n >= 3: p.append((knock(n / 4), 0, .3 + .3 * much))
    if n >= 7: p.append((sub(.5, 100, 41), 0, .5))
    return room(mix(*p), .1)
def dark():
    for n in range(len(STEPS)): yield f'step-{n}', dark_step(n)
    yield 'flip', room(mix((punch(9), 0, .9), (knock(2), 0, .7), (growl(E1 + 19, .3, 8), 0, .6)), .12)
    yield 'warn', room(mix((punch(5, .12), 0, .7), (knock(-2), 0, .6), (punch(5, .16), S16, .9), (knock(-2), S16, .8)), .08)
    tail = mix((braam(1.3), 0, .7), (growl(E1 + 12, 1.3, 5), 0, .8))
    yield 'lost', room(fall(tail, .55), .1)
    yield 'void', room(mix((punch(9), 0, 1), (knock(-5), 0, .8), (fall(tail, .75, -24), .02, 1), (sub(.7, 70, 28), .02, .7)), .14)
    for n in (0, 3, -2): yield 'kill', room(mix((punch(9), 0, 1), (knock(n / 2), 0, .6), (growl(E1 + 12 + n, .42, 6), 0, .75)), .12)
    yield 'kill-big', room(mix((punch(12, .34), 0, 1), (knock(-3), 0, .7), (rec('impactos/metal_thin_close_14', .5, -6, 4), 0, .4), (growl(E1, 1.3, 9), 0, 1), (braam(1.0), 0, .75), (punch(9), S16 * 3, .8), (growl(E1 + 12, .5, 7, (.04, E1, .16)), S16 * 3, .6)), .18)
    yield 'kill-head', room(mix((punch(12), 0, 1), (rec('impactos/crack_close_04', .12, -5, 4), 0, .45), (knock(4), 0, .7), (growl(E1 + 12, .55, 9), 0, .9)), .14)
    yield 'kill-melee', room(mix((punch(12, .34), 0, 1), (rec('impactos/fabric_hit_heavy_02', .3, -4, 6, lp=2500), 0, .9), (rec('impactos/wood_blunt_heavy_close_01', .3, -2, 7), 0, .8), (growl(E1 + 10, .65, 7, (.03, E1, .2)), .01, .9)), .14)
    yield 'level', room(mix((punch(8), 0, .8), (knock(-2), 0, .5), (growl(E1 + 12, .2, 6), 0, .6), (punch(8), S16 * 1.5, .85), (knock(0), S16 * 1.5, .5), (growl(E1 + 15, .2, 7), S16 * 1.5, .65),
        (punch(14, .4), S16 * 4, 1.1), (knock(-4), S16 * 4, .8), (rec('impactos/metal_thin_close_14', .7, -7, 4), S16 * 4, .4), (growl(E1, 1.6, 9), S16 * 4, 1.1), (braam(1.5), S16 * 4, .95), (sub(1.4, 120, 34), S16 * 4, .6)), .2)
    yield 'offer', room(mix(*[(x, i * .1, g) for i, g in enumerate((.6, .78, 1)) for x in (punch(5 + 2 * i, .16) * .9, knock(i * 2 - 2) * .7)], (growl(E1 + 12, .45, 6), .2, .8)), .12)
    yield 'swap', room(mix((fall(growl(E1 + 24, .4, 7), .2, -14), 0, .7), (punch(8), .2, 1), (knock(1), .2, .7), (growl(E1 + 15, .28, 6), .2, .6)), .12)
    yield 'common', room(mix((rack(-5), 0, .4), (punch(9), .125, 1), (knock(-1), .125, .5), (growl(E1 + 12, .5, 6), .125, .85)), .12)
    a = .125
    yield 'rare', room(mix((rack(-5), 0, .45), (punch(9), a, .9), (growl(E1 + 12, .2, 7), a, .75), (punch(12, .34), a + S16 * 2, 1), (knock(-3), a + S16 * 2, .7), (growl(E1 + 3, 1.0, 9, (.3, E1, .15)), a + S16 * 2, 1), (braam(.9, E1 + 15), a + S16 * 2, .7)), .18)
    a = .36
    yield 'epic', room(mix((rack(-7), 0, .5), (fall(braam(.6)[::-1], a - .02, 5), .02, .45), (punch(16, .45), a, 1.2), (knock(-6), a, .8), (rec('explosoes-fogo/explosion_big_04', 1.8, -3, 3, lp=1800), a, .5), (growl(E1, 2.1, 10, (S16 * 7, E1 - 4, .3)), a, 1.15), (braam(1.9), a, 1), (sub(1.9, 130, 30), a, .7),
        *[(x, a + S16 * k, g) for k, n, g in ((3, 0, .7), (6, 3, .8), (9, -2, .9)) for x in (punch(10), growl(E1 + 12 + n, .3, 8) * .7, knock(n) * .5)]), .22)

# ---- Two kits that shine: the blow of the dark one, short and lower, and above it notes that climb, each reward further. `brass` = shell cases that are in tune, `crystal` = glass ----
# The notes are of E minor with its ninth and seventh, so a run is bright and still belongs to the music
RUN = [0, 3, 7, 10, 12, 15, 19, 22, 24, 26, 27, 31]
VOICES = {   # partial: (times the note, loudness, how fast it dies); two of each beat slowly against each other, that is what glitters
    'brass': ([(1, 1, 3.2), (2.0, .42, 4.5), (2.756, .5, 6), (5.404, .26, 10), (8.933, .1, 18)], .0016, .0006),
    'crystal': ([(1, 1, 2.4), (2.0, .55, 3), (3.0, .22, 4), (4.16, .2, 6), (6.27, .1, 9)], .0024, .003),
}
def chime(voice, m, d=.8):
    partials, apart, rise = VOICES[voice]; x = T(d); f = hz(m); s = np.zeros(len(x))
    for r, g, k in partials:
        if f * r < 15000: s += g * np.exp(-x / d * k) * (np.sin(2 * np.pi * f * r * x) + .7 * np.sin(2 * np.pi * f * r * (1 + apart) * x + 1))
    s = unit(s)
    if voice == 'brass': s = mix((s, 0, 1), (rec('armas/speedloader_light_0%d' % (1 + int(m) % 3), .06, 2, hp=2500), 0, .3))   # a real case under the note
    return end(s * np.minimum(1, np.arange(len(s)) / SR / rise), .0003, .08)
def run(voice, notes, step, d=.7, base=76, grow=.6):   # one after another, each a little louder than the one before
    return mix(*[(chime(voice, base + n, d), i * step, grow + (1 - grow) * i / max(1, len(notes) - 1)) for i, n in enumerate(notes)])
def bloom(voice, notes, d=1.6, base=76, sparks=14):   # the last chord opens and glitter falls out of it
    r = np.random.default_rng(3); parts = [(chime(voice, base + n, d), i * .012, .5) for i, n in enumerate(notes)]
    for i in range(sparks): t = .1 + (d - .5) * (i / sparks) ** 1.15; parts.append((chime(voice, base + 12 + r.choice([0, 3, 7, 10, 12, 14, 15]), .35), t + r.uniform(0, .03), .26 * (1 - i / sparks) + .05))
    return mix(*parts)
def air(x, wet=.3, size=1.1):   # a long bright echo for the notes only
    k = T(size); ir = np.random.default_rng(5).normal(size=len(k)) * np.exp(-k / size * 5.5) * np.minimum(1, k / .02); ir = filt(filt(ir, 900, 'high'), 9000, 'low'); ir /= np.sqrt((ir ** 2).sum())
    return np.concatenate([x, np.zeros(len(ir) - 1)]) + wet * fftconvolve(x, ir)
def shine(blow, notes, low=.62, at=0, high=.62, wet=.28):   # pressed together a bass would shake the notes, so each is finished by itself
    parts = [(unit(air(unit(notes), wet)), at, high)]
    if blow is not None: parts.append((unit(filt(filt(unit(blow), 32, 'high'), 1400, 'low')), 0, low))
    return mix(*parts)
def shining(voice):
    ring_ = lambda notes, step=.05, d=.6, base=76, grow=.6: run(voice, notes, step, d, base, grow)
    for n in range(len(STEPS)):   # the ladder: later steps are two notes, then three
        top = STEPS[n]; notes = [top] if n < 4 else [top - 5 if n % 2 else top - 7, top] if n < 8 else [top - 12, top - 5, top]
        yield f'step-{n}', shine(mix((punch(5, .18), 0, 1), (growl(E1 + 12, .2 + .015 * n, 4), 0, .4)), ring_(notes, .042, .5 + .03 * n), .42 + .02 * n)
    yield 'flip', shine(punch(6, .16), ring_([12, 19, 24], .035, .6), .3)
    for id, x in dark():   # what is lost does not shine
        if id in ('warn', 'lost', 'void'): yield id, master(x, 2.6, 1.2)
    for up in (0, 3, -2): yield 'kill', shine(mix((punch(8, .24), 0, 1), (growl(E1 + 12, .3, 5), 0, .5)), ring_([12 + up, 19 + up], .055, .5), .72, .01, .5)
    yield 'kill-big', shine(mix((punch(12, .34), 0, 1), (growl(E1, 1.1, 8), 0, .9), (sub(1.0), 0, .4)), mix((ring_([0, 7, 12, 15, 19, 24], .05, .6), 0, .9), (bloom(voice, [12, 19, 24, 31], 1.3, 76, 10), .3, 1)), .78, .02)
    yield 'kill-head', shine(mix((punch(10), 0, 1), (growl(E1 + 12, .45, 7), 0, .7)), ring_([24, 31], .06, .8, 76, .8), .7, .008, .66)
    yield 'kill-melee', shine(mix((punch(12, .34), 0, 1), (rec('impactos/fabric_hit_heavy_02', .3, -4, 6, lp=2500), 0, .9), (growl(E1 + 10, .6, 7, (.03, E1, .2)), .01, .9)), ring_([12, 15, 19], .05, .55), .85, .05, .5)
    yield 'level', shine(mix((punch(9), 0, .8), (growl(E1 + 12, .2, 5), 0, .5), (punch(14, .4), S16 * 4, 1.1), (growl(E1, 1.5, 7), S16 * 4, .9), (sub(1.4, 120, 34), S16 * 4, .6)),
        mix((ring_(RUN[:9], S16 / 2, .6, 76, .45), 0, .9), (bloom(voice, [12, 19, 24, 27, 31], 2.0, 76, 20), S16 * 4 + .015, 1.1)), .72, 0, .7, .36)
    yield 'offer', shine(mix((punch(5, .14), 0, .5), (punch(5, .14), .09, .65), (punch(8, .2), .18, 1), (growl(E1 + 12, .4, 5), .18, .5)), mix((chime(voice, 83, .5), 0, .6), (chime(voice, 88, .5), .09, .8), (ring_([19, 24], .03, .8), .18, 1)), .55)
    yield 'swap', shine(mix((punch(7, .2), .2, 1), (growl(E1 + 15, .25, 5), .2, .5)), mix((ring_([22, 19, 15, 12], .045, .3), 0, .6), (ring_([19, 26], .04, .6), .2, 1)), .5)
    yield 'common', shine(mix((rack(-5), 0, .3), (punch(8), .125, 1), (growl(E1 + 12, .45, 5), .125, .6)), ring_([7, 12, 19], .055, .8), .66, .12)
    yield 'rare', shine(mix((rack(-5), 0, .3), (punch(8), .125, .8), (punch(12, .34), .125 + S16 * 2, 1), (growl(E1, 1.0, 7), .125 + S16 * 2, .85)), mix((ring_([0, 7, 12, 15, 19], S16 / 2, .6), 0, .8), (bloom(voice, [12, 19, 22, 26], 1.4, 76, 10), S16 * 2 + .01, 1)), .7, .12)
    a = S16 * 6
    yield 'epic', shine(mix((rack(-7), 0, .35), (fall(braam(.6)[::-1], a - .02, 5), .02, .4), (punch(16, .45), a, 1.2), (growl(E1, 2.0, 8), a, .95), (sub(1.9, 130, 30), a, .7), (punch(10), a + S16 * 4, .7), (punch(12), a + S16 * 8, .8)),
        mix((ring_(RUN, S16 / 2, .6, 76, .35), 0, .85), (bloom(voice, [12, 19, 24, 26, 31], 1.6, 76, 12), a + .012, 1), (ring_([12, 19, 24, 27, 31], S16 / 2, .7), a + S16 * 4, .6), (bloom(voice, [15, 22, 27, 34], 1.9, 76, 22), a + S16 * 8, 1.05)), .74, 0, .72, .4)
def brass(): return shining('brass')
def crystal(): return shining('crystal')

def master(x, k=2, edge=1.1):   # all of them equally dense, nothing under 32 Hz that only eats room
    x = unit(filt(x, 32, 'high')); x = x - .4 * filt(x, 75, 'low', 1) + edge * filt(x, 1500, 'high', 1) + .35 * filt(x, [180, 700], 'band', 1)   # small speakers: less of what they do not play, more edge
    x = drive(unit(x), k) * .89; e = np.sqrt(np.convolve(x * x, np.ones(480) / 480, 'same')); last = np.nonzero(e > e.max() * .003)[0][-1]
    return end(x[:last], b=.05)
def finish(kit, id, x):   # how loud and how rough a sound of a kit is
    if kit in (brass, crystal): x = drive(unit(x), .6) * .89; e = np.sqrt(np.convolve(x * x, np.ones(480) / 480, 'same')); return end(x[:np.nonzero(e > e.max() * .003)[0][-1]], .0003, .08) * (.6 if id in ('warn', 'lost', 'void') else 1)
    if kit is dark: return master(x, 2.6, 1.2)
    return master(x, 5 if kit is steel and id.startswith(('step', 'warn', 'lost', 'void')) else 2)   # knocks of steel are only peaks, pressed they are as loud as the drums
def main():
    kit = {'beat': beat, 'steel': steel, 'dark': dark, 'brass': brass, 'crystal': crystal}[sys.argv[1]]
    if not SRC.exists():
        with urllib.request.urlopen('https://registry.npmjs.org/@adatechnology/game-audio/-/game-audio-0.16.10.tgz') as r, tarfile.open(fileobj=io.BytesIO(r.read())) as t: t.extractall(CACHE, filter='data')
    spans, parts, at = {}, [], 0
    for id, x in kit():
        x = finish(kit, id, x)
        spans.setdefault(id, []).append([round(at / SR, 5), round((at + len(x)) / SR, 5)]); parts += [x, np.zeros(SR // 100)]; at += len(x) + SR // 100
    pcm = (np.concatenate(parts) * 32767).round().astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'flac', '-compression_level', '12', '-f', 'mp4', '-movflags', '+faststart', str(ROOT / 'sound' / 'street.mp4')], input=pcm, check=True)
    (ROOT / 'sound' / 'street.js').write_text(f"// The kit `{sys.argv[1]}` of the sounds of rewards, made by tools/sound/street.py, do not edit. NOTES = half tones of the steps of a combo, street = where each sound begins and ends in street.mp4, seconds\nexport const NOTES = {STEPS};\nexport const street = {{\n"
        + ',\n'.join(f"  '{id}': {json.dumps(s)}" for id, s in spans.items()) + '\n};\n')
if __name__ == '__main__': main()
