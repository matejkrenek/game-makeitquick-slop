# Makes sound/songs/<id>.mp3, the playlist of the game: python tools/sound/songs.py [id ...]   (needs ffmpeg, it downloads the songs by itself)
# Only songs that may be shared: CC0 or CC BY on the page of the song, and nothing stricter written in the file itself. Titles, authors and licences are in sound/songs.js.
# Those of the zombies (ZOMBIES in sound/songs.js) are <id>.mp4, Opus of so many kb/s: a half of the size, the artifact has a limit
# The songs stay whole, they are only made equally loud and smaller
import re, subprocess, sys, tempfile, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

OUT, CACHE = Path(__file__).resolve().parents[2] / 'sound' / 'songs', Path(tempfile.gettempdir()) / 'makeitquick-songs'
LOUD, TOP, RATE = -16, -1.5, '112k'   # LUFS, dB of the highest peak
# id: name of the track in the addresses of freemusicarchive.org, or (author, name) at free-stock-music.com
SONGS = {
    'metaphonk': ('alex-productions', 'metaphonk'),
    'phxntxm': ('mehul-choudhary', 'phxntxm'),
    'demons': ('alex-productions', 'demons'),
    'acceleration': ('fsm-team', 'acceleration'),
    'last-call': ('alex-productions', 'last-call'),
    'no-chance': ('rexlambo', 'no-chance'),
    'massive': ('vtemo', 'massive'),
    'ascend': ('alex-productions', 'ascend-fast-version'),
    'moonlit': ('fsm-team', 'moonlit'),
    'night-drive': ('alex-productions', 'night-drive'),
    'shots-fired': 'shots-fired-soundtrack-trailer-music-electronica-dark', 'psychonought': 'psychonought-industrial-dark-fast-aggressive',
    'relentless': 'relentless-industrial', 'accelerated-mind': 'accelerated-mind-drumnbass-electronica-fast-filmic',
    'special-forces': 'special-forces', 'shogun': 'shogun',
    'overpower': 'overpower', 'take-dope': 'dj-hu15051-t4k3-d0p3',
    'heartless': 'heartless-2', 'vanish': 'vanish',
    'party-girls': 'party-girls', 'we-do': 'we-do', 'got-a-feeling': 'got-a-feeling', 'ill-fated-fantasy': 'ill-fated-fantasy', 'never-let-go': 'never-let-go',
    'caught-in-the-middle': 'caught-in-the-middle', 'lost-without-you': 'lost-without-you', 'northern-lights': 'northern-lights-1', 'moonlove-funk': '01%20-%20Moonlove_Funk',
    'dont-go': '02_KIRK_Dont_Go_Soul_Hop_FROSTCLICK_FROSTWIRE_CREATIVE_COMMONS_MIXTAPE_VOL_5', 'new-mercedes': 'New_Mercedes', 'all-of-me': 'SK_-_All_of_me',
    'in-the-dark': 'In_the_Dark', 'seeing-you-out': 'Seeing_You_Out', 'motor-on': 'motor-on',
    'subscara': 'subscara-soundtrack-eerie-spooky', 'soundscape-26': 'soundscape-26-deep-dark-frightening', 'horrors-persist': 'cue-1-tension-unease-spooky-fingerpicked-guitar-the-horrors-persist',
    'film-trailer': 'film-trailer-1-soundtrack-instrumental-frantic', 'pattern-recognition': 'pattern-recogntion-industrial',
    'eviscerate': 'eviscerate-industrial-electronica-experimental', 'chaos-id': 'chaos-id-tribal-instrumental-metal'
}
OPUS = {'subscara': 40, 'soundscape-26': 40, 'horrors-persist': 40, 'film-trailer': 56, 'pattern-recognition': 56, 'eviscerate': 56, 'chaos-id': 56}

# Address of the file and the page it is offered on, free-stock-music.com gives the file only to who comes from there
def source(id):
    at = SONGS[id]
    if isinstance(at, str): return f'https://freemusicarchive.org/track/{at}/stream/', 'https://freemusicarchive.org/'
    by, name = at; home = 'https://www.free-stock-music.com'
    return f'{home}/music/{by}/mp3/{by}-{name}.mp3', f'{home}/{by}-{name}.html'

def make(id):
    path = CACHE / f'{id}.mp3'
    if not path.exists():
        url, page = source(id)
        ask = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Referer': page})
        path.write_bytes(urllib.request.urlopen(ask, timeout=120).read())
    said = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
    loud = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1])
    code = ['-ar', '48000', '-ac', '2', '-c:a', 'libopus', '-b:a', f'{OPUS[id]}k', '-movflags', '+faststart'] if id in OPUS else ['-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', RATE]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-map', '0:a:0', '-af', f'volume={LOUD - loud:.2f}dB,alimiter=limit={10 ** (TOP / 20):.4f}:level=false', *code, '-map_metadata', '-1', '-fflags', '+bitexact', OUT / f'{id}.{"mp4" if id in OPUS else "mp3"}'], check=True)
    print(f'{id}: it was {loud:.1f} LUFS', flush=True)

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True); CACHE.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as pool: list(pool.map(make, sys.argv[1:] or SONGS))
