# Composes and computes the ambient music of the game into sound/music/<song>-<stem>.ogg. No samples, everything is synthesis.
#   pip install numpy scipy, have ffmpeg, then: python tools/sound/music.py [song ...]
# A song is a loop: notes and echoes that run over its end continue at its beginning, so it has no seam. All stems of a song are equally long.
# sound/music.js says what is heard when. Loudness of every stem is set by LOUD, so a mix of 1 for all of them is balanced
import subprocess, sys, zlib
from functools import lru_cache
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

SR, OUT = 44100, Path(__file__).resolve().parents[2] / 'sound' / 'music'
LOUD = {'pad': -27, 'air': -37, 'keys': -28, 'low': -28, 'pulse': -30, 'edge': -34}   # LUFS of the stems
NAMES = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}
def midi(name): return NAMES[name[0]] + name.count('#') - name[1:].count('b') + 12 * (int(name[-1]) + 1)
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def notes(text): return [midi(n) for n in text.split()]
def secs(n): return np.arange(n) / SR
def filt(x, f, kind='low', order=2): return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x, axis=0)
def seed(*of): return np.random.default_rng(zlib.crc32(repr(of).encode()))
def swell(n, up, down):   # smooth rise and fall, seconds
    e = np.ones(n); a, b = min(n, int(up * SR)), min(n, int(down * SR))
    e[:a] *= .5 - .5 * np.cos(np.pi * np.arange(a) / a); e[n - b:] *= .5 + .5 * np.cos(np.pi * np.arange(b) / b)
    return e

# ---- Instruments: sound(midi, seconds) -> stereo wave ----
TABLE = 2 ** 19   # 12 s, repeats without a seam
@lru_cache(None)
def cloud(m, wide, ratios):   # every partial is a narrow band of noise, so a note breathes and never beats evenly. ratios = ((times the pitch, level), ...)
    rng, bins, out = seed(m, wide, len(ratios)), np.fft.rfftfreq(TABLE, 1 / SR), []
    spectrum = np.zeros(len(bins))
    for k, a in ratios:
        f = hz(m) * k
        if f > 15000 or a < 1e-4: continue
        w = f * (2 ** (wide / 1200) - 1) + .3; i, j = np.searchsorted(bins, [f - 4 * w, f + 4 * w])
        spectrum[i:j] += a / np.sqrt(w) * np.exp(-((bins[i:j] - f) / w) ** 2)
    for _ in range(2): out.append(np.fft.irfft(spectrum * np.exp(2j * np.pi * rng.random(len(bins)))))
    out = np.stack(out, 1)
    return out / np.sqrt(np.mean(out ** 2)) * .1
def held(m, sec, wide, ratios, up, down):
    n = int((sec + down) * SR); i = seed(m, sec).integers(TABLE)
    t = secs(n); breath = 1 + .22 * np.sin(2 * np.pi * t / seed(m).uniform(6, 13) + m)
    return cloud(m, wide, ratios)[(i + np.arange(n)) % TABLE] * (swell(n, up, down) * breath)[:, None]
def harmonics(m, steep, cut, odd=1): return tuple((k, k ** -steep * np.exp(-k * hz(m) / cut) * (1 if k % 2 else odd)) for k in range(1, 40))
def warm(m, sec): return held(m, sec, 22, harmonics(m, .9, 1500), 2.6, 3.4)
def dusk(m, sec): return held(m, sec, 34, harmonics(m, .8, 2100, .5), 2.2, 3.6)
def cold(m, sec): return held(m, sec, 12, harmonics(m, 1.05, 2800, .35), 3, 4)
def choir(m, sec):
    f = hz(m); shape = lambda x: np.exp(-((x - 560) / 200) ** 2) + .4 * np.exp(-((x - 1000) / 220) ** 2) + .1 * np.exp(-((x - 2500) / 500) ** 2) + .25 * np.exp(-x / 300)
    return held(m, sec, 30, tuple((k, k ** -.4 * shape(k * f)) for k in range(1, 30)), 1.8, 3)
def bowed(m, sec): return held(m, sec, 6, ((1, 1), (1.47, .22), (2.09, .34), (2.76, .18), (3.41, .1), (5.4, .05)), min(2.4, sec * .6), 4)
def needle(m, sec): return held(m, sec, 9, ((1, 1), (2, .35), (3, .12)), 3, 3)

def two(x, wide=.0): return np.stack([x, x], 1) if not wide else np.stack([x, np.roll(x, int(wide * SR / 1000))], 1)
def struck(m, sec, partials, attack=.004):   # ((ratio, level, seconds to fall by 60 dB), ...)
    n = int(sec * SR); t = secs(n); x = np.zeros(n)
    for r, a, fall in partials:
        if hz(m) * r < 14000: x += a * np.sin(2 * np.pi * hz(m) * r * t + r) * np.exp(-6.9 * t / fall)
    return x * np.minimum(1, t / attack) * swell(n, 0.0001, .3)
@lru_cache(None)
def felt(m, sec=0):   # a piano with felt between hammers and strings
    f = hz(m); long = 9 * (220 / f) ** .45; ps = []
    for k in range(1, 13):
        a = k ** -1.3 * np.exp(-k * f / 1100); r = k * np.sqrt(1 + .0005 * k * k)
        ps += [(r, a, long / k ** .75), (r * 1.0007, a * .7, 1.3 * long / k ** .75)]
    x = struck(m, 7, ps, .007); knock = filt(seed('felt', m).normal(size=int(.09 * SR)), 380) * np.exp(-np.arange(int(.09 * SR)) / 900)
    x[:len(knock)] += knock * .35
    return two(x * .25, .4)
@lru_cache(None)
def tine(m, sec=0):   # an old electric piano, played softly
    n = 6 * SR; t = secs(n); f = hz(m); fall = 6 * (220 / f) ** .4
    x = np.sin(2 * np.pi * f * t + 1.1 * np.exp(-3 * t) * np.sin(2 * np.pi * f * t)) * np.exp(-6.9 * t / fall) + .06 * np.sin(2 * np.pi * f * 7 * t) * np.exp(-9 * t)
    x *= np.minimum(1, t / .006) * swell(n, .0001, .4); side = .3 * np.sin(2 * np.pi * 2.1 * t)
    return np.stack([x * (1 - side), x * (1 + side)], 1) * .3
@lru_cache(None)
def glass(m, sec=0): return two(struck(m, 8, ((1, 1, 7), (1.003, .6, 8), (2.76, .3, 3.2), (5.4, .13, 1.6), (8.93, .05, .8)), .012) * .22, .7)
@lru_cache(None)
def pluck(m, sec=0):
    f = hz(m); return two(struck(m, 3, tuple((k * d, .5 / k * np.exp(-k * f / 1900), 2.6 / k ** .9) for k in range(1, 16) for d in (.9985, 1.0015)), .006) * .25, .5)
def far(m, sec):   # a bell in another building
    return two(filt(struck(m, 7, ((.5, .5, 7), (1, 1, 6), (1.19, .5, 4), (1.5, .25, 3), (2, .4, 2.5), (2.66, .15, 1.5)), .02), 1500) * .3, 1.1)
def sub(m, sec):
    n = int((sec + 1.2) * SR); t = secs(n); f = hz(m); x = sum(a * (np.sin(2 * np.pi * (k * f - .11) * t) + np.sin(2 * np.pi * (k * f + .13) * t + k)) for k, a in ((1, .5), (2, .24), (3, .1), (4, .04)))
    return two(np.tanh(x * 1.2) * swell(n, min(1.6, sec * .4), 1.6) * .35)
def heart(m, sec=0): n = int(.5 * SR); t = secs(n); return two(np.sin(2 * np.pi * np.cumsum(48 + 46 * np.exp(-t * 38)) / SR) * np.exp(-t * 11) * np.minimum(1, t / .004) * .8 + filt(seed('h').normal(size=n), 260) * np.exp(-t * 45) * .5)
def tick(m, sec=0): n = int(.12 * SR); t = secs(n); return two(filt(seed('t', m).normal(size=n), [1900, 4600], 'band') * np.exp(-t * 60) * np.minimum(1, t / .002) * .5)
def brush(m, sec=0): n = int(.4 * SR); t = secs(n); return two(filt(seed('b', m).normal(size=n), [500, 2600], 'band') * swell(n, .16, .22) * .3)
def mute(m, sec=0): f = hz(m); return two(struck(m, .8, tuple((k, 1 / k * np.exp(-k * f / 420), .9 / k ** .6) for k in range(1, 12)), .005) * .5)
def clank(m, sec=0): return two(filt(struck(m, 4, ((1, 1, 1.6), (1.71, .7, 1.2), (2.43, .5, 1), (3.88, .4, .6), (5.13, .2, .4)), .003), 2600) * .3, .9)

class Song:
    def __init__(s, id, bpm, bars, hall=5.5):   # hall = seconds the echo of the room lasts
        s.id, s.bpm, s.bars, s.beat, s.hall = id, bpm, bars, 60 / bpm, hall
        s.n = round(bars * 4 * s.beat * SR); s.dry, s.wet, s.rng = {}, {}, seed(id)
    def put(s, stem, beat, wave, vol=1, pan=0, wet=.5):   # beat from the start of the song
        i = round(beat * s.beat * SR) % s.n; wave = wave * [vol * np.cos((pan + 1) * np.pi / 4) * 1.41, vol * np.sin((pan + 1) * np.pi / 4) * 1.41]
        for into, k in ((s.dry, 1 - wet * .6), (s.wet, wet)):
            out, j, w = into.setdefault(stem, np.zeros((s.n, 2))), i, wave
            while len(w): part = w[:s.n - j]; out[j:j + len(part)] += part * k; w = w[len(part):]; j = 0
    def chords(s, stem, sound, text, vol=1, wet=.55):   # 'bars: notes | ...'
        at = 0
        for item in text.split('|'):
            long, tones = item.split(':'); long = float(long) * 4; tones = notes(tones)
            for i, m in enumerate(tones): s.put(stem, at + i * .13, sound(m, long * s.beat), vol / len(tones) ** .5 * (1 if i else 1.15), (i / max(1, len(tones) - 1) - .5) * .7, wet)
            at += long
        assert abs(at - s.bars * 4) < 1e-6, f'{s.id} {stem}: {at / 4} bars of {s.bars}'
    def tune(s, stem, sound, text, vol=1, wet=.6, echo=0, keep=.4, times=3, late=.03):   # 'bar.beat:note+note!strength ...', echo in beats
        for item in text.split():
            place, tones = item.split(':'); bar, beat = place.split('.', 1); tones, _, force = tones.partition('!'); force = float(force or 1)
            at = int(bar) * 4 + float(beat) + s.rng.uniform(0, late)
            for i, m in enumerate(tones.split('+')):
                pan = s.rng.uniform(-.45, .45)
                for e in range(times if echo else 1): s.put(stem, at + i * .02 + e * echo, sound(midi(m), 3), vol * force * keep ** e, pan * (-1) ** e, min(.95, wet + .12 * e))
    def beat_(s, sound, pattern, vol=1, bars=None, wet=.3, pan=0, note=60):   # sixteenths, x full, 1 to 9 weaker. note: a number or one for every bar
        for b in bars or range(s.bars):
            for i in range(16):
                ch = pattern[(b * 16 + i) % len(pattern)]
                if ch != '.': s.put('pulse', b * 4 + i / 4 + s.rng.normal(0, .008), sound(note if isinstance(note, int) else note[b % len(note)], .3), vol * (1 if ch == 'x' else int(ch) / 10) * s.rng.uniform(.85, 1), pan if pan == 0 else pan * (-1) ** i, wet)
    def wind(s, low, high, vol=1, waves=(3, 5), depth=.6, slope=.5):   # noise between two pitches that comes and goes, whole waves in a song
        f = np.fft.rfftfreq(s.n, 1 / SR); shape = np.where(f > 5, np.maximum(f, 5) ** -slope, 0) / (1 + (f / high) ** 4) * (f / low) ** 2 / (1 + (f / low) ** 2); t = np.arange(s.n) / s.n; out = []
        for c in range(2):
            x = np.fft.irfft(shape * np.exp(2j * np.pi * s.rng.random(len(f))), s.n); x /= np.sqrt(np.mean(x ** 2))
            g = np.prod([1 - depth / 2 + depth / 2 * np.sin(2 * np.pi * (w * t + s.rng.random() * .15 + i * .3)) for i, w in enumerate(waves)], 0); out.append(x * g)
        s.dry['air'] = s.dry.get('air', 0) + np.stack(out, 1) * .1 * vol
    def hum(s, f, vol=1):   # mains and machines, a whole number of waves in the song
        t = np.arange(s.n) / s.n; s.dry['air'] = s.dry.get('air', 0) + two(sum(a * np.sin(2 * np.pi * round(f * k * s.n / SR) * t) for k, a in ((1, 1), (2, .5), (3, .35), (5, .12)))) * .03 * vol
    def room(s, x):   # low tones ring longer than high ones
        n = int(s.hall * 1.3 * SR); t = secs(n); rng = seed('room'); tail = np.zeros((n, 2))
        for band, kind, k, level in ((350, 'low', 1.15, 1), ([350, 2200], 'band', 1, .8), ([2200, 7000], 'band', .45, .45)): tail += filt(rng.normal(size=(n, 2)), band, kind) * np.exp(-6.9 * t / (s.hall * k))[:, None] * level
        tail *= np.minimum(1, t / .05)[:, None]; tail /= np.sqrt(np.sum(tail ** 2, 0))
        whole = np.zeros((s.n, 2)); d = int(.028 * SR); whole[d:d + n] = tail[:s.n - d]
        return np.fft.irfft(np.fft.rfft(x, axis=0) * np.fft.rfft(whole, axis=0), s.n, axis=0)
    def save(s):
        OUT.mkdir(parents=True, exist_ok=True)
        for stem in {**s.dry, **s.wet}:
            x = s.dry.get(stem, 0) + (s.room(s.wet[stem]) if stem in s.wet else 0)
            f = np.fft.rfftfreq(s.n, 1 / SR); x = np.fft.irfft(np.fft.rfft(x, axis=0) * ((f / 32) ** 2 / (1 + (f / 32) ** 2))[:, None], s.n, axis=0)
            x *= 10 ** ((LOUD[stem] - loudness(x)) / 20); peak = np.abs(x).max()
            print(f'{s.id}-{stem}: {s.n / SR:.2f} s, peak {20 * np.log10(peak):.1f} dB', flush=True)
            assert peak < .7, 'too loud a peak'
            path = OUT / f'{s.id}-{stem}.ogg'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libvorbis', '-q:a', '5' if stem == 'low' else '2.5', '-map_metadata', '-1', '-fflags', '+bitexact', path], input=x.astype('<f4').tobytes(), check=True)
def loudness(x):   # by ITU-R BS.1770, without gates
    f = np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1); shelf = (1 + 1.585 * (f / 1500) ** 2) / (1 + (f / 1500) ** 2); cut = (f / 38) ** 2 / (1 + (f / 38) ** 2)
    y = np.fft.irfft(np.fft.rfft(x, axis=0) * (shelf * cut)[:, None], len(x), axis=0); return -.691 + 10 * np.log10(np.sum(np.mean(y ** 2, 0)))

# ---- Songs ----
def table():   # the main menu: a piano in an empty house
    s = Song('table', 60, 16, 6.5)
    s.chords('pad', warm, '2: d3 a3 e4 f4 | 2: bb2 a3 d4 f4 | 2: a2 g3 c4 f4 | 2: c3 g3 d4 e4 | 2: g2 bb3 d4 a4 | 2: bb2 a3 c4 f4 | 2: d3 a3 c4 e4 | 2: a2 g3 d4 e4')
    s.tune('keys', felt, '0.0:d4+a4!.8 0.2.5:e5!.6 1.1:c5!.5 2.0:f4+d5!.7 3.0.5:a4!.5 4.0:c5!.7 4.3:g4!.5 5.2:f4!.5 6.0:e4+g4!.6 6.2:d5!.6 8.0:bb4!.7 8.1.5:a4!.5 9.0:d4!.5 10.0:f4+c5!.7 11.1:a4!.5 11.3:g4!.4 12.0:e5!.7 12.2:a4!.5 14.0:d4+g4!.6 15.0:e4!.5', echo=1.5, keep=.25, times=2)
    s.chords('low', sub, '4: d2 | 2: a1 | 2: c2 | 2: g1 | 2: bb1 | 2: d2 | 2: a1')
    s.wind(300, 3800, 1, (2, 3), .4, .8); s.hum(50, .5); return s
def lanes():   # the range: warm light, nobody there
    s = Song('lanes', 56, 16, 5)
    s.chords('pad', dusk, '2: f2 c3 a3 b3 e4 | 2: e2 b2 g3 d4 | 2: a2 e3 c4 b3 | 2: f2 c3 g3 a3 e4 | 2: d3 a3 c4 e4 | 2: e2 b2 g3 d4 | 2: c3 g3 b3 d4 | 2: g2 d3 a3 c4 e4')
    s.tune('keys', tine, '0.0:a3+e4!.6 0.3:b4!.6 1.2:g4!.4 2.1:d4!.5 2.3.5:b3!.4 4.0:c4+e4!.6 4.2.5:b4!.5 5.1:a4!.4 6.2:g4!.5 7.0:e4!.5 8.0:f4+c5!.6 8.3:a4!.4 10.0:d4+g4!.5 10.2:b4!.5 12.0:b3+d4!.6 12.2.5:g4!.5 13.2:e5!.5 14.1:d5!.5 14.3:a4!.4 15.2:c4!.4', echo=.75, keep=.35)
    s.chords('low', sub, '2: f1 | 2: e1 | 2: a1 | 2: f1 | 2: d2 | 2: e1 | 2: c2 | 2: g1')
    s.wind(120, 1400, 1, (3, 4), .35, .9); s.hum(60, .8); return s
def concrete():   # arena: a bare hall, metal far away
    s = Song('concrete', 72, 24, 8)
    s.chords('pad', cold, '4: c#3 g#3 d#4 e4 | 4: c#3 a3 c#4 e4 | 4: c#3 f#3 g#3 a3 e4 | 4: b2 f#3 g#3 d#4 | 4: a2 e3 b3 c#4 | 4: g#2 d#3 b3 c#4')
    s.tune('keys', bowed, '1.0:g#4!.8 3.2:e4!.6 5.0:c#5!.8 8.0:a4!.7 10.2:f#4!.6 12.0:d#5!.7 14.2:b4!.6 17.0:c#5!.7 20.0:d#4!.7 22.0:g#4!.7', wet=.75)
    s.tune('keys', far, '0.2:c#4!.5 7.1:e4!.4 11.3:c#4!.4 15.1:d#4!.4 19.2:e4!.4 23.0:g#3!.4', vol=.5, wet=.9)
    s.chords('low', sub, '4: c#2 | 4: a1 | 4: f#1 | 4: b1 | 4: a1 | 4: g#1')
    s.beat_(heart, 'x..5............x...............', .8); s.beat_(mute, '....3.....4.....', .5, note=[37, 37, 37, 40], wet=.5); s.beat_(tick, '..2...3...2...4.', .5, wet=.6, pan=.5); s.beat_(clank, '.' * 40 + '5' + '.' * 87, .5, wet=.9, note=57)
    s.chords('edge', needle, '4: g#5 a5 | 4: e5 g#5 | 4: a5 c#6 | 4: f#5 g#5 | 4: b5 c#6 | 4: d#5 g#5', wet=.8)
    s.wind(180, 2200, 1, (2, 5), .7, .7); s.tune('air', clank, '3.1:c#4!.5 9.3:g#3!.4 16.2:d#4!.5 21.1:c#4!.3', vol=.35, wet=.97); return s
def sodium():   # arena: orange lamps, a soft machine
    s = Song('sodium', 84, 24, 4.5)
    s.chords('pad', dusk, '4: e3 b3 d4 f#4 | 4: a2 e3 c#4 f#4 | 4: c3 g3 b3 e4 | 4: b2 f#3 a3 d4 | 4: g2 d3 b3 f#4 | 4: a2 e3 b3 c#4')
    runs = ['e4 b4 f#4 d5', 'a4 e4 c#5 f#4', 'g4 b4 e4 b4', 'f#4 d5 a4 b4', 'b4 f#4 d5 a4', 'c#5 e4 b4 a4']
    for c, run in enumerate(runs):
        for b in range(4):
            tones = run.split()
            for i, at in enumerate((0, 1.5, 2.25, 3.5)):
                if (b + i) % 4 != 3: s.tune('keys', pluck, f'{c * 4 + b}.{at}:{tones[(i + b) % 4]}!{.75 - .12 * i}', echo=.75, keep=.45, times=4, wet=.5)
    s.chords('low', sub, '4: e1 | 4: a1 | 4: c2 | 4: b1 | 4: g1 | 4: a1')
    bass = [m for m in (40, 45, 48, 47, 43, 45) for _ in range(4)]
    s.beat_(heart, 'x.........4.....', .7); s.beat_(mute, 'x..4..5...4...3.', .55, note=bass, wet=.35); s.beat_(tick, '....4..2....5...', .4, wet=.5, pan=.4); s.beat_(brush, '............3...', .5, wet=.6)
    s.chords('edge', needle, '4: b5 | 4: a5 b5 | 4: g5 b5 | 4: a5 | 4: f#5 a5 | 4: e5 b5', wet=.8)
    s.wind(700, 5200, .8, (3, 4), .5, .8); s.hum(100, .5); return s
def undertow():   # arena: under water, voices
    s = Song('undertow', 66, 20, 7.5)
    s.chords('pad', warm, '4: g2 d3 bb3 d4 a4 | 4: g2 eb3 ab3 c4 g4 | 4: g2 eb3 bb3 d4 f4 | 4: c3 g3 bb3 eb4 | 4: ab2 eb3 c4 g4')
    s.tune('keys', choir, '1.0:d5!.7 3.0:c5!.6 5.0:eb5!.7 7.2:d5!.5 9.0:bb4!.7 11.0:f4!.6 13.0:g4!.7 14.2:bb4!.6 17.0:c5!.7 19.0:ab4!.5', wet=.8)
    s.tune('keys', glass, '2.1:g5!.5 6.3:eb5!.5 10.2:d5!.5 15.1:bb4!.5 18.2:g5!.4', vol=.35, wet=.8, echo=1.5)
    s.chords('low', sub, '2: g1 | 2: g1 | 2: ab1 | 2: ab1 | 2: eb2 | 2: eb2 | 2: c2 | 2: c2 | 2: ab1 | 2: ab1')
    s.beat_(heart, 'x..6....................' + '........', .9); s.beat_(mute, '........3...2...', .5, note=[31, 31, 31, 31, 32, 32, 32, 32, 39, 39, 39, 39, 36, 36, 36, 36, 32, 32, 32, 32], wet=.6); s.beat_(brush, '....4.......5...', .8, wet=.7)
    s.chords('edge', needle, '4: a5 bb5 | 4: g5 ab5 | 4: f5 bb5 | 4: eb5 g5 | 4: c6 g5', wet=.85)
    s.wind(90, 700, 1.2, (5, 7), .9, .6); s.wind(900, 3000, .35, (4, 9), .9, .8); return s
def pane():   # arena: thin ice, glass bells
    s = Song('pane', 78, 24, 6)
    s.chords('pad', cold, '4: b2 f#3 c#4 d4 | 4: g2 d3 b3 f#4 | 4: d3 a3 e4 f#4 | 4: e3 b3 d4 g4 | 4: g2 d3 a3 b3 | 4: f#2 c#3 a3 e4')
    s.tune('keys', glass, '0.0:f#5!.7 0.1.5:c#5!.5 1.2:b4!.5 3.0:d5!.5 4.0:b5!.6 5.1:f#5!.5 6.2.5:d5!.5 8.0:a5!.6 8.2:e5!.5 10.1:f#5!.5 11.3:a4!.4 12.0:g5!.6 13.1.5:d5!.5 14.2:b4!.5 16.0:a5!.6 17.2:b4!.5 18.3:d5!.4 20.0:c#5!.6 20.2.5:e5!.5 22.0:a4!.5 23.1:c#5!.4', echo=1.5, keep=.4, wet=.65)
    s.chords('low', sub, '4: b1 | 4: g1 | 4: d2 | 4: e1 | 4: g1 | 4: f#1')
    bass = [m for m in (47, 43, 50, 52, 43, 42) for _ in range(4)]
    s.beat_(heart, 'x.....4.........', .7); s.beat_(tick, '3.2.4.2.3.2.4.3.', .35, wet=.45, pan=.6); s.beat_(mute, '..4.....5..3....', .45, note=bass, wet=.5)
    s.chords('edge', needle, '4: c#6 d6 | 4: b5 f#5 | 4: e5 a5 | 4: g5 b5 | 4: a5 b5 | 4: e5 c#6', wet=.8)
    s.wind(1500, 7000, .8, (3, 7), .8, .7); return s
SONGS = [table, lanes, concrete, sodium, undertow, pane]
def make(i): SONGS[i]().save()
if __name__ == '__main__':
    pick = [i for i, f in enumerate(SONGS) if not sys.argv[1:] or f.__name__ in sys.argv[1:]]
    with Pool(min(3, len(pick))) as pool: pool.map(make, pick, chunksize=1)
