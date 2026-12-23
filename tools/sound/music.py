# Cuts the rap songs of the game into loops of layers, sound/music/<song>-<stem>.ogg: melody, drums (with the bass) and voice.
#   pip install numpy scipy, have ffmpeg, then: python tools/sound/music.py [song ...]   (it downloads the songs by itself)
# Every song was released with vocals and as an instrumental. The instrumental is filtered until it matches the one under the vocals, what is left is the rapper.
# All three layers at 1 give the song as it was released. sound/music.js says what is heard when, credits are in sound/music.js and README.md
import subprocess, sys, tempfile, urllib.request
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from scipy.ndimage import median_filter
from scipy.signal import istft, stft

SR, OUT, CACHE = 44100, Path(__file__).resolve().parents[2] / 'sound' / 'music', Path(tempfile.gettempdir()) / 'makeitquick-music'
LOUD = -19   # LUFS of a whole song
LATE = 1675  # samples by which most of the versions with vocals start later, by another encoder
# song: (track with vocals, instrumental track, samples the first one is late, bpm, first bar, bars). Songs start at a bar line, sections change every 4 bars
SONGS = {
    'holizna': ('h-o-l-i-z-n-a', 'h-o-l-i-z-n-a-instrumental', LATE, 90, 4, 48),
    'phases': ('phases', 'phases-instrumental', LATE, 95, 4, 48),
    'ptsd': ('ptsd-2', 'ptsd-instrumental-2', LATE, 72, 4, 44),
    'flatline': ('flat-lining', 'flat-lining-instrumental', 0, 87, 4, 48),
    'seeme': ('when-you-see-me-now', 'when-you-see-me-now-inst', 0, 90, 4, 48),
    'curtain': ('peaking-through-the-curtain', 'peaking-through-the-curtain-inst', LATE, 82.5, 4, 48),
    'pastries': ('pastries-behind-the-glass', 'pastries-behind-the-glass-instrumental', LATE, 86, 4, 48),
    'goodkids': ('good-kids', 'good-kids-inst', 0, 119, 8, 64)
}

def track(name):
    path = CACHE / f'{name}.mp3'
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        ask = urllib.request.Request(f'https://freemusicarchive.org/track/{name}/stream/', headers={'User-Agent': 'Mozilla/5.0'})
        path.write_bytes(urllib.request.urlopen(ask, timeout=120).read())
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)
def there(x, n): return stft(x, SR, nperseg=n, noverlap=n * 3 // 4)[2]
def back(x, n, length): return istft(x, SR, nperseg=n, noverlap=n * 3 // 4)[1][:length].astype(np.float32)
def under(full, beat):   # the instrumental as it sounds under the vocals: one filter for the whole song, moments with a loud voice count less
    out = np.zeros_like(full)
    for c in range(2):
        a, b = there(full[:, c], 16384), there(beat[:, c], 16384); w = np.ones(a.shape)
        for _ in range(4):
            h = ((w * a * np.conj(b)).sum(1) / ((w * abs(b) ** 2).sum(1) + 1e-9))[:, None]
            w = 1 / (abs(a - h * b) / (abs(h * b) + 1e-9) + .05)
        out[:, c] = back(h * b, 16384, len(full))
    return out
def melody(x):   # what holds its pitch is melody, what is short is drums, and everything under 130 Hz is with the drums
    a = [there(x[:, c], 4096) for c in range(2)]; loud = (abs(a[0]) + abs(a[1])).astype(np.float32)
    long, short = median_filter(loud, (1, 21)), median_filter(loud, (21, 1))
    keep = long ** 2 / (long ** 2 + short ** 2 + 1e-12) * np.clip((np.arange(len(loud)) * SR / 4096 - 110) / 40, 0, 1)[:, None]
    return np.stack([back(s * keep, 4096, len(x)) for s in a], 1)
def loop(x, start, n):   # the end flows into what was played before the start
    f = int(.02 * SR); out = x[start:start + n].copy(); k = np.linspace(0, 1, f, dtype=np.float32)[:, None]
    out[-f:] = out[-f:] * (1 - k) + x[start - f:start] * k
    return out
def loudness(x):   # by ITU-R BS.1770, without gates
    f = np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1); shelf = (1 + 1.585 * (f / 1500) ** 2) / (1 + (f / 1500) ** 2); cut = (f / 38) ** 2 / (1 + (f / 38) ** 2)
    y = np.fft.irfft(np.fft.rfft(x, axis=0) * (shelf * cut)[:, None], len(x), axis=0); return -.691 + 10 * np.log10(np.sum(np.mean(y ** 2, 0)))
def make(id):
    name, other, late, bpm, first, bars = SONGS[id]
    full, beat = track(name)[late:], track(other); n = min(len(full), len(beat)); full = full[:n]; beat = under(full, beat[:n])
    bar = 240 / bpm * SR; start = round(first * bar - .012 * SR); size = round(bars * bar)   # a bit before the bar line, not to cut into the kick
    tune = melody(beat); stems = {'melody': tune, 'drums': beat - tune, 'voice': full - beat}
    level = 10 ** ((LOUD - loudness(full[start:start + size])) / 20); OUT.mkdir(parents=True, exist_ok=True)
    for stem, x in stems.items():
        x = loop(x, start, size) * level
        print(f'{id}-{stem}: {size / SR:.2f} s, {loudness(x):.1f} LUFS, peak {20 * np.log10(np.abs(x).max()):.1f} dB', flush=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libvorbis', '-q:a', '3', '-map_metadata', '-1', '-fflags', '+bitexact', OUT / f'{id}-{stem}.ogg'], input=x.astype('<f4').tobytes(), check=True)
if __name__ == '__main__':
    with Pool(3) as pool: pool.map(make, sys.argv[1:] or SONGS, chunksize=1)
