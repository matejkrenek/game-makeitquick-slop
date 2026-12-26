"""The sounds of rewards: moves of a combo, points for a kill, a new level and upgrades. Heavy and out of the street, in E minor like both themes.
There are three kits, `beat` (808, drums, dirty cowbell, scratch), `clean` (the same tunes, round and without noise) and `steel` (doors, bolts, concrete). The game has one of them, another one is put there by running this:

    pip install numpy scipy        (and ffmpeg)
    python tools/sound/street.py beat|clean|steel [folder for the downloaded package]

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

# ---- The clean kit: the same tunes on a round 808, a soft kick, a snap of fingers and a muted bell. Nothing in it is noise or distorted ----
def round808(m, d, slide=None): return b808(m, d, 2.1, slide, .55) * .8
def soft(d=.2):   # a kick without a click
    x = T(d); return end(np.sin(2 * np.pi * np.cumsum(50 + 95 * np.exp(-x * 34)) / SR) * np.exp(-x * 15), .002)
def snap():   # two short woody tones, as fingers or the rim of a drum
    x = T(.09); return end(unit(np.sin(2 * np.pi * 1720 * x) * np.exp(-x * 95) + .7 * np.sin(2 * np.pi * 1130 * x + 1) * np.exp(-x * 70) + .5 * np.sin(2 * np.pi * 420 * x) * np.exp(-x * 60)) * 1.9, .001)
def bell(m, d=.35):   # a cowbell under a hand: its two tones, round
    x = T(d); f = hz(m); s = sum(g * np.sin(2 * np.pi * f * r * x) * np.exp(-x / d * k) for r, g, k in ((1, 1, 4), (1.481, .6, 5), (2, .4, 7), (2.96, .3, 10), (4.2, .14, 16))); return end(unit(s) * 1.6, .002)
def keys(ms, d=.7):   # a dark chord
    x = T(d); s = sum(np.sin(2 * np.pi * hz(m) * (1 + e) * x) + .35 * np.sin(4 * np.pi * hz(m) * (1 + e) * x) * np.exp(-x * 5) + .15 * np.sin(6 * np.pi * hz(m) * x) * np.exp(-x * 9) for m in ms for e in (-.002, .002)); return end(unit(s) * 1.5 * np.exp(-x / d * 3), .006, .1)
def bend(x, d, by=-5):   # its pitch falls
    k = T(d) / d; return end(np.interp(np.cumsum(2 ** (by * k ** 1.5 / 12)), np.arange(len(x)), x, right=0) * (1 - k) ** .7, b=.05)
def clean_step(n):
    much = n / 11; p = [(soft(), 0, .5 + .35 * much), (bell(E2 + 24 + STEPS[n], .28 + .14 * much), 0, .5), (round808(E1 + 12 + [0, 3, 5, 7][n % 4], .3 + .2 * much), 0, .25 + .4 * much)]
    if n >= 4: p.append((snap(), 0, .16 + .16 * much))
    return room(mix(*p), .08)
def clean():
    for n in range(len(STEPS)): yield f'step-{n}', clean_step(n)
    yield 'flip', room(mix((bell(E2 + 38, .35), 0, .6), (snap(), 0, .4)), .1)
    yield 'warn', room(mix((bell(E2 + 12, .12), 0, .6), (bell(E2 + 12, .16), S16, .75), (soft(.12), 0, .4), (soft(.12), S16, .5)), .06)
    tail = mix((keys([E2 + 12, E2 + 19], 1.2), 0, .6), (round808(E1 + 12, 1.2), 0, .8))
    yield 'lost', room(bend(tail, .5), .08)
    yield 'void', room(mix((snap(), 0, .45), (bend(tail, .55, -12), .06, .9), (soft(), .06, .7)), .08)
    for n in (0, 3, -2): yield 'kill', room(mix((soft(.24), 0, 1), (snap(), 0, .4), (round808(E1 + 12, .4), 0, .6), (bell(E2 + 24 + n, .22), 0, .28)), .1)
    yield 'kill-big', room(mix((soft(.26), 0, 1), (snap(), 0, .45), (round808(E1, 1.2), 0, .95), (keys([E2 + 12, E2 + 19, E2 + 24, E2 + 27], .7), 0, .4), (bell(E2 + 24, .2), S16, .4), (bell(E2 + 31, .4), S16 * 2, .5), (soft(), S16 * 2, .5)), .14)
    yield 'kill-head', room(mix((bell(E2 + 36, .4), 0, .5), (soft(.24), 0, 1), (snap(), 0, .55), (round808(E1 + 12, .5), 0, .65)), .12)
    yield 'kill-melee', room(mix((soft(.28), 0, 1), (rec('impactos/fabric_hit_heavy_02', .25, -3, lp=1800), 0, .5), (round808(E1 + 7, .6, (.05, E1, .2)), .01, .9), (snap(), 0, .25)), .1)
    yield 'level', room(mix((bell(E2 + 19, .14), 0, .3), (bell(E2 + 22, .14), S16, .38), (soft(.24), S16 * 2, .9), (snap(), S16 * 2, .4), (round808(E1 + 12, .22), S16 * 2, .7), (bell(E2 + 24, .2), S16 * 2, .45),
        (bell(E2 + 31, .18), S16 * 4, .45), (soft(), S16 * 4, .4), (bell(E2 + 34, .18), S16 * 5, .45),
        (soft(.26), S16 * 6, 1), (snap(), S16 * 6, .5), (keys([E2 + 12, E2 + 15, E2 + 19, E2 + 24], 1.0), S16 * 6, .5), (round808(E1, 1.35), S16 * 6, 1), (bell(E2 + 36, .6), S16 * 6, .45)), .16)
    yield 'offer', room(mix(*[(x, i * .085, g) for i, g in enumerate((.6, .75, 1)) for x in (snap() * .4, bell(E2 + 24 + (0, 3, 7)[i], .2) * .5, soft(.14) * .5)], (round808(E1 + 12, .4), .17, .5)), .1)
    yield 'swap', room(mix((bell(E2 + 27, .12), 0, .4), (bell(E2 + 24, .12), .07, .4), (snap(), .14, .5), (soft(), .14, .8), (bell(E2 + 31, .2), .14, .45)), .1)
    yield 'common', room(mix((snap(), 0, .4), (soft(.24), S16, .9), (round808(E1 + 12, .45), S16, .75), (bell(E2 + 24, .25), S16, .4)), .1)
    yield 'rare', room(mix((snap(), 0, .4), (soft(.24), S16, .9), (round808(E1 + 12, .24), S16, .8), (bell(E2 + 27, .18), S16, .4), (soft(.26), S16 * 3, 1), (snap(), S16 * 3, .45), (round808(E1 + 3, .9), S16 * 3, .95), (keys([E2 + 15, E2 + 19, E2 + 22, E2 + 27], .7), S16 * 3, .45), (bell(E2 + 34, .35), S16 * 3, .45)), .14)
    a = S16 * 3
    yield 'epic', room(mix((snap(), 0, .4), (bell(E2 + 19, .14), S16, .35), (bell(E2 + 22, .14), S16 * 2, .42), (soft(.28), a, 1), (snap(), a, .5), (round808(E1, 2.0, (S16 * 6, E1 + 12, .16)), a, 1.1), (keys([E2 + 12, E2 + 15, E2 + 19, E2 + 24], 1.7), a, .5),
        *[(bell(E2 + 24 + n, .26), a + S16 * k, .42) for k, n in ((2, 12), (3, 10), (4, 7), (6, 12), (7, 15), (8, 19))], (soft(), a + S16 * 3, .6), (soft(), a + S16 * 6, .8), (snap(), a + S16 * 4, .45), (snap(), a + S16 * 8, .45)), .16)

def master(x, k=2, edge=1.1):   # all of them equally dense, nothing under 32 Hz that only eats room
    x = unit(filt(x, 32, 'high')); x = x - .4 * filt(x, 75, 'low', 1) + edge * filt(x, 1500, 'high', 1) + .35 * filt(x, [180, 700], 'band', 1)   # small speakers: less of what they do not play, more edge
    x = drive(unit(x), k) * .89; e = np.sqrt(np.convolve(x * x, np.ones(480) / 480, 'same')); last = np.nonzero(e > e.max() * .003)[0][-1]
    return end(x[:last], b=.05)
def main():
    kit = {'beat': beat, 'steel': steel, 'clean': clean}[sys.argv[1]]
    if not SRC.exists():
        with urllib.request.urlopen('https://registry.npmjs.org/@adatechnology/game-audio/-/game-audio-0.16.10.tgz') as r, tarfile.open(fileobj=io.BytesIO(r.read())) as t: t.extractall(CACHE, filter='data')
    spans, parts, at = {}, [], 0
    for id, x in kit():
        x = master(x, *((1.2, 1.4) if kit is clean else (5,) if kit is steel and id.startswith(('step', 'warn', 'lost', 'void')) else ()));   # knocks of steel are only peaks, pressed they are as loud as the drums
        spans.setdefault(id, []).append([round(at / SR, 5), round((at + len(x)) / SR, 5)]); parts += [x, np.zeros(SR // 100)]; at += len(x) + SR // 100
    pcm = (np.concatenate(parts) * 32767).round().astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'flac', '-compression_level', '12', '-f', 'mp4', '-movflags', '+faststart', str(ROOT / 'sound' / 'street.mp4')], input=pcm, check=True)
    (ROOT / 'sound' / 'street.js').write_text(f"// The kit `{sys.argv[1]}` of the sounds of rewards, made by tools/sound/street.py, do not edit. NOTES = half tones of the steps of a combo, street = where each sound begins and ends in street.mp4, seconds\nexport const NOTES = {STEPS};\nexport const street = {{\n"
        + ',\n'.join(f"  '{id}': {json.dumps(s)}" for id, s in spans.items()) + '\n};\n')
if __name__ == '__main__': main()
