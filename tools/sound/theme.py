# Makes sound/theme/<phase>.mp3, the main theme of the game cut into phases that follow each other in time: python tools/sound/theme.py [phase ...]   (needs numpy, scipy and ffmpeg)
# It is the music of the teaser: 128 beats a minute, in E. Everything is computed here, nothing is recorded, so it belongs to the game.
# A phase is a loop: what sounds over its end goes on at its beginning. LEAD seconds of the loop are repeated before and after it, so that the silence an mp3 adds never gets in.
# How long each phase is stands in sound/theme.js too, the test compares them. How loud each is only here (LOUD)
import re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

OUT = Path(__file__).resolve().parents[2] / 'sound' / 'theme'
SR, B, LEAD, RATE = 48000, 60 / 128, 0.25, '128k'
ROOT = [28, 28, 28, 31, 28, 28, 33, 26]   # one for each bar: E E E G E E A D
rng = np.random.default_rng(4)

# --- instruments
def t(d): return np.arange(int(SR * d)) / SR
def filt(x, f, kind, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def drive(x, k): return np.tanh(x * k) / np.tanh(k)
def note(m): return 440 * 2 ** ((m - 69) / 12)
def saw(f, x, det=0): return 2 * (np.cumsum(np.broadcast_to(f * (1 + det), x.shape)) / SR % 1) - 1
def rev(x): return x[::-1]
def kick(hard=1):
    x = t(.42); f = 46 + 190 * np.exp(-x * 38) + 500 * np.exp(-x * 220)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 7.5) + .35 * filt(rng.normal(size=len(x)), 2500, 'high') * np.exp(-x * 300)
    return drive(s, 1 + 3.2 * hard) * np.minimum(1, (.42 - x) / .05)
def snare():
    x = t(.35); s = (np.sin(2 * np.pi * 185 * x) + .6 * np.sin(2 * np.pi * 278 * x)) * np.exp(-x * 24)
    return drive(s * .7 + filt(filt(rng.normal(size=len(x)), 900, 'high'), 9500, 'low') * np.exp(-x * 15) * .8, 2.2)
def hat(d): x = t(.25); return filt(rng.normal(size=len(x)), 8200, 'high', 4) * np.exp(-x / d)
def metal(f):   # a struck piece of steel, like a slide
    x = t(.5); s = sum(np.sin(2 * np.pi * f * r * x + rng.random() * 6) * np.exp(-x * (14 + 9 * i)) for i, r in enumerate([1, 1.47, 2.09, 2.56, 3.31, 4.2]))
    return drive(s * .5 + filt(rng.normal(size=len(x)), 3000, 'high') * np.exp(-x * 160), 1.8)
def sweep(x, edge, res=.75):   # a low pass whose edge moves
    out, lo, ba, q, g = np.empty_like(x), 0., 0., 1.1 - res, 2 * np.sin(np.pi * np.minimum(edge, 7800) / SR)
    for i in range(len(x)):
        lo += g[i] * ba; ba += g[i] * (x[i] - lo - q * ba); out[i] = lo
    return out
memo = {}
def bass(m, d, bright, growl=1.0):
    key = (m, d, bright, growl)
    if key not in memo:
        x = t(d * B); f = note(m); s = sum(saw(f, x, e) for e in (-.006, 0, .007)) / 3 + .5 * np.sign(np.sin(np.pi * f * x))
        s = drive(sweep(s, 130 + bright * np.exp(-x * 9) + bright * .25) * 1.3, 2 + 2 * growl)
        memo[key] = s * np.minimum(1, x / .003) * np.minimum(1, (d * B - x) / .012)
    return memo[key]
def pad(ms, beats, lo, hi):
    x = t(beats * B); s = sum(saw(note(m), x, e) * np.sin(2 * np.pi * (.11 + .03 * i) * x + i) ** 2 for i, (m, e) in enumerate((m, e) for m in ms for e in (-.004, .003)))
    k = x / x[-1]; return (filt(s, lo, 'low') * (1 - k) + filt(s, hi, 'low') * k) / len(ms)
def bed(ms, beats, lo, hi):   # a pad that comes and goes, two beats longer so that beds overlap
    s = pad(ms, beats + 2, lo, hi); n = int(2 * B * SR); s[:n] *= np.linspace(0, 1, n); s[-n:] *= np.linspace(1, 0, n); return s
def riser(beats, p=2):
    x = t(beats * B); k = x / x[-1]; n = filt(filt(rng.normal(size=len(x)), 700, 'high'), 4500, 'low')
    return n * k ** p * .42 + (saw(110 * 2 ** (2 * k), x) + saw(110.9 * 2 ** (2 * k), x)) * k ** p * .16
def impact(big=1):
    x = t(3.2); f = 34 + 60 * np.exp(-x * 9); n = rng.normal(size=len(x))
    return drive(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 1.5) + 1.5 * filt(n, 700, 'low') * np.exp(-x * 3.4) + .25 * filt(rng.normal(size=len(x)), 3000, 'high') * np.exp(-x * 6), 1.6) * big
def stab(ms, d, bright):
    x = t(d * B); s = sum(saw(note(m), x, e) for m in ms for e in (-.009, 0, .01))
    return filt(drive(s / len(ms) * .8, 2), bright, 'low') * np.exp(-x * 3.2) * np.minimum(1, x / .004)
K, KS, S, HH, OH = kick(), kick(.3), snare(), hat(.022), hat(.09)

# --- a phase: four tracks in a circle
class Phase:
    def __init__(self, bars, once=False):
        self.beats, self.once, self.n = bars * 4, once, round(bars * 4 * B * SR)
        self.drums, self.low, self.syn, self.fx = (np.zeros((2, self.n)) for _ in range(4)); self.kicks = []
    def add(self, bus, x, beat, g=1, pan=0):
        at = round(beat * B * SR)
        if self.once: x = x[:max(0, self.n - at)]
        x = x[:self.n]; i = (at + np.arange(len(x))) % self.n
        bus[0, i] += x * g * min(1, 1 - pan); bus[1, i] += x * g * min(1, 1 + pan)
    def hole(self, a, b, *buses):   # nothing plays there, so that what comes after it hits
        i, j, f = int(a * B * SR), int(b * B * SR), int(.012 * SR); g = np.zeros(j - i); g[:f] = np.linspace(1, 0, f)
        for x in buses: x[:, i:j] *= g
    def groove(self, b0, b1, full, bright):
        for b in np.arange(b0, b1, .25):
            q = round((b % 4) * 4); m = ROOT[int(b // 4) % 8] + 12
            steps = {0: 0, 3: 0, 4: 12, 6: 0, 7: 0, 10: 3, 11: 0, 12: 12, 14: 0, 15: -2} if full else {0: 0, 3: 0, 6: 0, 8: 0, 11: 3, 14: 0}
            if q in steps: self.add(self.low, bass(m + steps[q], .23 if q % 4 else .3, bright, 1. if full else .5), b, .5)
    def half(self, b0, b1, bright=900):   # a hard half of the beat, steps that stay
        self.groove(b0, b1, False, bright); self.kicks += range(b0, b1)
        for b in range(b0, b1):
            self.add(self.drums, K, b, .85)
            if b % 2: self.add(self.drums, S, b, .42)
            for h in (.25, .5, .75): self.add(self.drums, OH if h == .5 else HH, b + h, .13 if h == .5 else .09, .25)
            self.add(self.fx, metal([700, 1100, 850, 1400][b % 4]), b, .06, .5 * (-1) ** b)
    def siren(self, b0, b1, bright, loud, turn=0):   # two notes over the bass, what the theme is known by
        for bar in range(b0 // 4, b1 // 4):
            r = ROOT[bar % 8] + 36
            for o, m in ((0, 0), (.75, 0), (1.5, 3), (2.25, 0), (3, 7 if (bar + turn) % 2 else 5), (3.5, 3)): self.add(self.syn, stab([r + m, r + m + 7, r + m + 12], .6, bright), bar * 4 + o, loud, .25 * (-1) ** int(o * 4))
    def drop(self, b0, b1, full):
        self.groove(b0, b1, True, 2200 if full else 1700); self.siren(b0, b1, 5200 if full else 3600, .21 if full else .16); self.kicks += range(b0, b1)
        for b in range(b0, b1):
            self.add(self.drums, K, b)
            if b % 2: self.add(self.drums, S, b, .62)
            for h in (.25, .5, .75): self.add(self.drums, OH if h == .5 else HH, b + h, .2 if h == .5 else .12, .3)
            if full and b % 4 == 3: self.add(self.drums, K, b + .5, .6); self.add(self.drums, K, b + .75, .6)
            if b % 4 == 2: self.add(self.drums, K, b + .75, .7)
        if full:
            for bar in range(b0 // 4, b1 // 4):
                for k in range(16): self.add(self.syn, stab([ROOT[bar % 8] + 48 + [0, 7, 12, 15, 12, 7, 3, 7][k % 8]], .24, 6500), bar * 4 + k * .25, .09, .6 * (-1) ** k)
    def fill(self, b, beats=2, g=.2):
        for h in np.arange(0, beats, .25): self.add(self.drums, S, b + h, g + .13 * h)
    def heart(self, beats, g=.55, after=.375):
        for b in beats: self.add(self.drums, KS, b, g); self.add(self.drums, KS, b + after, g * .58)
    def mix(self):
        n, duck = self.n, np.ones(self.n)   # the kick makes room for the others
        for b in self.kicks:
            i = (int(b * B * SR) + np.arange(int(.24 * SR))) % n; duck[i] = np.minimum(duck[i], .25 + .75 * np.linspace(0, 1, len(i)) ** 1.3)
        low, syn = self.low * duck, self.syn * (.35 + .65 * duck)
        twice = lambda f, x: np.stack([f(np.tile(c, 1 if self.once else 2))[-n:] for c in x])   # the second time round a filter is where it will be
        x = t(1.6); room = np.stack([filt(np.random.default_rng(7 + c).normal(size=len(x)), 5200, 'low') * np.exp(-x * 4.2) for c in (0, 1)]); room /= np.sqrt((room ** 2).sum(1, keepdims=True))
        dry = syn * .5 + self.fx * .5 + twice(lambda c: filt(c, 300, 'high'), self.drums) * .12; size = n + len(x) if self.once else n
        wet = np.fft.irfft(np.fft.rfft(dry, size) * np.fft.rfft(room, size), size)[:, :n]
        def tone(c): c = filt(c, 30, 'high'); return c - .5 * filt(c, 85, 'low', 1) + 1.5 * filt(c, 600, 'high', 1) + filt(c, 3000, 'high', 1)
        return np.tanh(twice(tone, self.drums * .85 + low * .95 + syn * 1.5 + self.fx * .85 + wet * .45) * .6)

# --- the phases
STEEL = ((4.5, 900, -.4), (7, 1300, .4), (8.5, 900, .3), (11, 1500, -.3), (12.5, 1000, .4), (13, 1200, -.4), (13.5, 1500, .2), (13.75, 1500, -.2))
def end(p, b):   # the name of the game
    p.add(p.fx, impact(), b, 1.15); p.add(p.drums, K, b); p.add(p.syn, stab([40, 47, 52, 59], 7, 4200), b, .5); p.add(p.low, bass(40, 2, 1800), b, .6)
    p.add(p.fx, metal(700), b + 1, .2, -.3); p.add(p.fx, metal(1050), b + 1.5, .25, .3)
    s = pad([40, 47, 52], 7, 1500, 200); f = int(2 * B * SR); s[-f:] *= np.linspace(1, 0, f); p.add(p.syn, s, b + .5, .2)
def menu():   # the whole theme as in the teaser, from its end it goes to its beginning
    p = Phase(32)
    p.add(p.fx, impact(), 1, .75); p.heart((2, 4, 6, 8, 10, 12, 14)); p.add(p.syn, pad([28, 40, 47], 14, 160, 900), 2, .32)
    for b, f, side in STEEL: p.add(p.fx, metal(f), b, .1, side)
    for i in range(32): p.add(p.drums, HH, 6 + i * .25, .02 + .0035 * i, .3 * (-1) ** i)
    p.add(p.fx, riser(6, 2.6), 9, .5); p.add(p.fx, impact(), 15.5, .9)
    p.half(16, 32); p.fill(30, 2, .1); p.add(p.fx, riser(4), 28, .55)
    p.add(p.fx, impact(), 32, .95); p.drop(32, 64, False); p.fill(46); p.add(p.fx, impact(.8), 48, .6)
    p.add(p.syn, pad([40, 47, 52, 55], 16, 300, 3800), 64, .36); p.add(p.fx, impact(.8), 64, .7)
    for b in (64, 66.5, 68, 70.5, 72, 73, 74, 74.5, 75): p.add(p.drums, KS, b, .75)
    for b in (66, 70, 74): p.add(p.drums, S, b, .4)
    for b in np.arange(64, 76, .25): p.add(p.drums, HH, b, .05 + .05 * (b * 4 % 4 == 2), .4 * (-1) ** int(b * 4))
    for i, b in enumerate(np.arange(64, 80, .5)): p.add(p.low, bass(ROOT[int(b // 4) % 8] + 12, .4, 300 + 60 * i), b, .3)
    for b in (*np.arange(76, 78, .5), *np.arange(78, 79, .25), *np.arange(79, 79.75, .125)): p.add(p.drums, S, b, .3 + .04 * (b - 76))
    p.add(p.fx, riser(7.5, 2.2), 72, .6)
    p.add(p.fx, impact(), 80, .95); p.drop(80, 112, True); p.fill(94); p.fill(110); p.add(p.fx, impact(.8), 96, .6); p.add(p.fx, riser(4), 108, .4)
    p.add(p.fx, impact(), 112, .85); p.add(p.syn, pad([40, 46, 52], 7.5, 2600, 420), 112, .34); p.heart((112, 113.5, 115, 116.5, 117.5, 118.25, 118.75, 119.1), .75, .2)
    p.add(p.fx, rev(impact())[-int(3 * B * SR):], 116.5, .6)
    p.hole(14.6, 15.5, p.drums, p.syn, p.low); p.hole(31.5, 32, p.drums, p.syn, p.low); p.hole(79.5, 80, p.drums, p.syn, p.low, p.fx); p.hole(119.6, 120, p.drums, p.syn, p.low, p.fx)
    end(p, 120); p.kicks.append(120); return p
def calm():   # nobody is near: a heart, steel and a drone that opens and closes
    p = Phase(16); p.heart(range(0, 64, 2), .5)
    for b, ms, lo, hi in ((0, [28, 40, 47], 160, 700), (16, [28, 40, 47], 700, 260), (32, [28, 40, 47, 52], 260, 900), (48, [26, 38, 45], 900, 160)): p.add(p.syn, bed(ms, 16, lo, hi), b, .32)
    for bar in (0, 16, 32, 48):
        for b, f, side in STEEL[:5] if bar % 32 else STEEL: p.add(p.fx, metal(f), bar + b, .07, side)
    for i in range(128): p.add(p.drums, HH, 32 + i * .25, .02 + .02 * (i % 4 == 2), .3 * (-1) ** i)
    p.siren(32, 48, 700, .1); return p
def tense():   # something goes on: the hard half of the beat, the siren only from afar
    p = Phase(16); p.half(0, 32); p.half(32, 64, 1300); p.siren(32, 64, 900, .1, 1); p.fill(30, 2, .06); p.fill(62, 2, .08); p.hole(31.5, 32, p.drums, p.low); return p
def fight():
    p = Phase(16); p.drop(0, 64, False); p.fill(14); p.fill(30, 1.5); p.fill(46); p.fill(62, 1.5); p.add(p.fx, impact(.8), 32, .5); p.hole(31.5, 32, p.drums, p.syn, p.low); return p
def fury():   # the worst: everything at once
    p = Phase(16); p.drop(0, 64, True); p.fill(14); p.fill(30, 1.5); p.fill(46); p.fill(62, 1.5); p.add(p.fx, impact(.8), 16, .5); p.add(p.fx, impact(), 32, .7); p.add(p.fx, riser(4), 28, .4); p.hole(31.5, 32, p.drums, p.syn, p.low, p.fx); return p
def breath():   # between two rounds or waves: only a heart and air
    p = Phase(4); p.heart((0, 1.5, 3, 4.5, 6, 7.5, 8, 9.5, 11, 12.5, 14, 15.25), .7, .2); p.add(p.syn, bed([40, 46, 52], 8, 1500, 420), 0, .34); p.add(p.syn, bed([40, 47, 52], 8, 420, 1500), 8, .34); return p
def hit():   # over the change when it begins
    p = Phase(2, True); p.add(p.fx, impact(), 0, .95); p.add(p.fx, metal(700), 0, .12); return p
def won(): p = Phase(3, True); end(p, 0); return p
def lost():   # the same fall without the light in it
    p = Phase(3, True); p.add(p.fx, impact(), 0, 1.1); s = pad([28, 34, 40, 46], 11.5, 1600, 110); s *= np.linspace(1, 0, len(s)); p.add(p.syn, s, 0, .4); p.heart((2, 4, 6.5, 9.5), .6, .3); p.add(p.fx, metal(520), 1, .14, .3); return p
PHASES = {f.__name__: f for f in (menu, calm, breath, tense, fight, fury, hit, won, lost)}
LOUD = {'menu': -16, 'calm': -25, 'breath': -23, 'tense': -20, 'fight': -17.5, 'fury': -16, 'hit': -19, 'won': -17, 'lost': -19}   # LUFS

def make(id):
    p = PHASES[id](); x = p.mix(); lead = int(LEAD * SR)
    if p.once: f = int(.4 * SR); x[:, -f:] *= np.linspace(1, 0, f); x = np.pad(x, ((0, 0), (lead, lead)))
    else: x = np.concatenate([x[:, -lead:], x, x[:, :lead]], 1)
    with tempfile.TemporaryDirectory() as d:
        raw = Path(d) / 'raw.wav'; wavfile.write(raw, SR, x.T.astype(np.float32))
        said = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', raw, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
        gain = LOUD[id] - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1]); top = 20 * np.log10(abs(x).max()) + gain
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:level=false:latency=1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', RATE, '-map_metadata', '-1', '-fflags', '+bitexact', OUT / f'{id}.mp3'], check=True)
    print(f'{id}: {p.beats // 4} bars, {gain:+.1f} dB, highest {top:.1f} dB', flush=True)

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for id in sys.argv[1:] or PHASES: make(id)
