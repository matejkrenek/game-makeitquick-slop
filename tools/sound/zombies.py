# Makes sound/songs/zombie-<id>.mp4, phonk of the zombies cut into phases: python tools/sound/zombies.py [id ...]   (needs numpy and ffmpeg, it downloads the songs by itself)
# A phase is a loop of whole bars: its last moment goes over into what is right before its beginning in the song, so it goes round without a click.
# Before each one there are PRE seconds of the song. sound/zombies.js has the same tempo and numbers of bars, `npm test` compares them
import re, subprocess, sys, tempfile, urllib.request
from pathlib import Path
import numpy as np

OUT, CACHE = Path(__file__).resolve().parents[2] / 'sound' / 'songs', Path(tempfile.gettempdir()) / 'makeitquick-songs'
SR, PRE, OVER, LOUD, RATE = 48000, 0.05, 0.015, -15, 96   # Hz, s, s of the change at the end of a loop, LUFS of the fight, kb/s
# id: (author and name at free-stock-music.com, beats a minute, s of the first beat of bar 0, {phase: (first bar, how many)}). Bars were found from where the bass comes and goes
SONGS = {
    'metaphonk': ('alex-productions', 'metaphonk', 150, 1.421, {'calm': (31, 4), 'tense': (35, 4), 'fight': (7, 16), 'fury': (39, 16)}),
    'phxntxm': ('mehul-choudhary', 'phxntxm', 135, 1.595, {'calm': (3, 4), 'tense': (7, 8), 'fight': (15, 16), 'fury': (55, 16)}),
    'fear': ('maittre', 'fear', 140, 0.457, {'calm': (32, 8), 'tense': (40, 8), 'fight': (48, 16), 'fury': (112, 16)}),
    'incident': ('rexlambo', 'incident', 150, 1.280, {'calm': (0, 7), 'tense': (7, 8), 'fight': (15, 16), 'fury': (31, 16)}),
    'zim': ('yuey', 'zim', 145, 1.612, {'calm': (0, 8), 'tense': (8, 8), 'fight': (16, 16), 'fury': (63, 16)}),
    'dark-web': ('yoitrax', 'dark-web', 190, 0.037, {'calm': (1, 8), 'tense': (8, 8), 'fight': (16, 32), 'fury': (64, 32)}),
    'acceleration': ('fsm-team', 'acceleration', 154, 1.543, {'calm': (23, 4), 'tense': (27, 4), 'fight': (31, 16), 'fury': (7, 16)}),
    'demons': ('alex-productions', 'demons', 122, 1.498, {'calm': (10, 4), 'fight': (14, 16), 'fury': (34, 8)})
}

def make(id):
    by, name, bpm, first, phases = SONGS[id]; path = CACHE / f'{name}.mp3'
    if not path.exists():
        home = 'https://www.free-stock-music.com'
        ask = urllib.request.Request(f'{home}/music/{by}/mp3/{by}-{name}.mp3', headers={'User-Agent': 'Mozilla/5.0', 'Referer': f'{home}/{by}-{name}.html'})
        path.write_bytes(urllib.request.urlopen(ask, timeout=120).read())
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    song, bar, parts = np.frombuffer(raw, np.float32).reshape(-1, 2), 240 / bpm, []
    pre, over = round(PRE * SR), round(OVER * SR); at = made = 0
    for phase, (start, bars) in phases.items():
        a = round((first + start * bar) * SR)
        at += PRE + bars * bar; n = round(at * SR) - made; made += n   # so that roundings do not add up
        part = song[a - pre:a - pre + n].copy()
        assert a >= pre and len(part) == n, (id, phase)
        k = np.linspace(0, 1, over)[:, None]
        part[-over:] = part[-over:] * np.sqrt(1 - k) + song[a - over:a] * np.sqrt(k)
        parts.append(part)
        if phase == 'fight': fight = part
    said = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=fight.tobytes(), capture_output=True, check=True).stderr.decode()
    gain = 10 ** ((LOUD - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1])) / 20)
    out = np.concatenate(parts) * gain
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libopus', '-b:a', f'{RATE}k', '-movflags', '+faststart', '-map_metadata', '-1', '-fflags', '+bitexact', OUT / f'zombie-{id}.mp4'], input=out.astype(np.float32).tobytes(), check=True)
    print(f'{id}: {len(out) / SR:.1f} s, peak {20 * np.log10(np.abs(out).max()):.1f} dB', flush=True)

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True); CACHE.mkdir(parents=True, exist_ok=True)
    for id in sys.argv[1:] or SONGS: make(id)
