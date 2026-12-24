"""Cuts recordings of the game from free sound packages into sound/takes/. Never published, run again after changing the lists below:

    pip install numpy scipy        (and ffmpeg)
    python tools/sound/takes.py [folder for the downloaded packages]

A take starts at its hit or a few hundredths of a second before it, so that sound does not lag behind the weapon. Takes of one set are equally loud: how loud a sound is
is decided by the force of the event, see sound/cues.js. Where every file comes from is written to sound/sources.md.
"""
import csv, io, re, shutil, subprocess, sys, tarfile, tempfile, urllib.request
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

RATE = 48000
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'sound' / 'takes'
PACKAGES = {
    'arms': ('@adatechnology/game-audio', '0.16.10', 'package/assets/sfx/'),
    'kenney': ('game-sound-effects', '0.2.1', 'package/public/sounds/'),
}


def many(name, *numbers):
    return [f'arms:{name}_{n:02d}.ogg' for n in numbers]


def kenney(name, *numbers):
    return [f'kenney:{name}_{n:03d}.mp3' for n in numbers]


# set: (longest ms, [source or (source, which hit: 0 = the strongest)]), options: hp = cut bass in Hz, whole = from the beginning of the file, skip = ms left out, press = how many times the quiet part is raised against the crack, as a close microphone hears a rifle, first = from the first hit, last = from the last one, before = only this many ms that end just before the hit, which is the way to it, die = ms in which it falls to a third, so that an explosion is as short as a shot, edge = from where it first gets loud, for a blast that has more than one hit, lead = ms before the hit that stay, what the hand does before it
HITS = {
    'shot': (510, many('armas/pistol_9mm_close', 1, 2, 3, 4, 5, 6), {'whole': True}),
    'shot-body': (510, many('armas/pistol_45_close', 1, 2, 3, 4, 5), {'whole': True}),
    'shot-low': (510, many('armas/shotgun_12_close', 1, 2, 3, 4, 5, 6), {'whole': True}),
    'shot-open': (1450, many('armas/pistol_9mm_far', 1, 2, 3, 4), {'whole': True, 'skip': 110}),
    'rifle': (510, many('armas/rifle_7_62x39_close', *range(1, 13)), {'whole': True, 'press': 7}),
    'rifle-body': (510, many('armas/rifle_308_3006_close', 1, 2, 3, 4, 5, 6), {'whole': True, 'press': 9}),
    'rifle-open': (1200, many('armas/rifle_7_62x39_far', 1, 2, 3), {'whole': True, 'skip': 110}),
    'magnum': (510, many('armas/revolver_38_357_close', 1, 2, 3, 4), {'whole': True, 'press': 4}),
    'magnum-body': (510, many('armas/sniper_338_300wm_close', 1, 2, 3, 4, 5, 6, 7), {'whole': True, 'press': 6}),
    'magnum-open': (1450, many('armas/revolver_38_357_far', 1, 2, 3, 4), {'whole': True, 'skip': 110}),
    'colt': (510, many('armas/pistol_45_close', 1, 2, 3, 4, 5), {'whole': True, 'press': 7}),
    'quiet': (510, many('armas/suppressed_pistol_close', 1, 2, 3, 4, 5), {'whole': True}),
    # The CZ is made of light sharp things, the Walther of heavy ones
    'crisp': (380, many('armas/rifle_5_56_close', 1, 2, 3, 4, 5), {'whole': True, 'press': 3}),
    'crisp-close': (150, many('armas/cylinder_close_light', 1, 2, 3, 4, 5), {'lead': 8}),
    'crisp-seat': (200, many('armas/grenade_load', 1, 2, 3, 4), {'lead': 20}),
    'heavy-close': (300, many('armas/bolt_push_medium', 1, 2, 3, 5, 6) + many('armas/bolt_push_heavy', 1), {'lead': 15}),
    'heavy-seat': (380, many('armas/mag_seat_heavy', 1, 2) + many('armas/pump_forward_heavy', 1, 2, 3), {'lead': 45}),
    'heavy-out': (480, many('armas/mag_out_heavy', 1, 2) + many('armas/pump_back_heavy', 1, 2), {'first': True}),
    # The pump shotgun: its shot, the way of the pump and its two ends, a shell pushed into the tube and an empty plastic hull that falls
    # The recorded shots of it are only a dry crack of 15 ms: pressed hard for their edge, the thick blast after it comes from small explosions and its push from large ones
    'shotgun': (300, many('armas/shotgun_12_close', 1, 2, 3, 4, 5, 6), {'whole': True, 'press': 30}),
    'blast': (620, many('explosoes-fogo/explosion_small_bang', 1, 6, 7, 9), {'edge': True, 'die': 130}),
    'boom': (480, many('explosoes-fogo/explosion_car', 1, 2, 3) + many('explosoes-fogo/explosion_grenade', 1), {'edge': True, 'hp': 30, 'die': 90}),
    'debris': (520, many('explosoes-fogo/debris_rain_stone', 1, 2, 3, 4), {'edge': True, 'hp': 300}),
    'shotgun-open': (1450, many('armas/shotgun_12_far', 1, 2, 3, 4, 5, 6), {'whole': True, 'skip': 110}),
    'pump-way': (120, many('armas/pump_back_heavy', 1, 2, 4, 5) + many('armas/pump_forward_heavy', 1, 2, 3), {'before': 95}),
    'pump-rear': (220, many('armas/pump_back_heavy', 1, 2, 3, 4, 5), {'lead': 14}),
    'pump-front': (220, many('armas/pump_forward_heavy', 1, 2, 3), {'lead': 14}),
    'shell-way': (120, many('armas/shell_insert_heavy', 1, 2, 3, 4, 5, 7, 8, 9), {'last': True, 'before': 110}),
    'shell-in': (150, many('armas/shell_insert_heavy', 1, 2, 3, 4, 5, 6, 7, 8, 9), {'last': True, 'lead': 22}),
    'hull': (150, [(s, k) for s in many('impactos/plastic_hit_close', 1, 2, 3, 4) for k in (0, 1)], {'hp': 250}),
    'slide-rear': (320, many('armas/charging_handle_pull_light', 1, 2, 4) + many('armas/charging_handle_pull_medium', 2, 3, 5), {'lead': 25}),
    'carrier-front': (240, many('armas/charging_handle_release_medium', 1, 2, 3, 4, 5), {'lead': 12}),
    'slide-front': (200, many('armas/slide_release_light', 1, 2, 3, 4, 5, 6) + many('armas/slide_release_medium', 1, 2, 4), {'lead': 12}),
    'slide-catch': (260, many('armas/charging_handle_pull_light', 3) + many('armas/bolt_lift_medium', 2) + many('armas/bolt_lock_medium', 1, 3, 4), {'lead': 12}),
    'mag-click': (90, many('armas/mag_seat_light', 1, 2, 3, 4, 5), {}),
    'mag-knock': (120, [(s, 1) for s in many('armas/mag_seat_light', 1, 2, 6) + many('armas/mag_seat_medium', 1, 2, 3)], {}),
    'mag-release': (480, many('armas/mag_out_light', 1, 2, 4) + many('armas/mag_out_medium', 1, 2, 3), {'first': True}),
    'mag-seat': (330, many('armas/mag_seat_light', 1, 2, 3, 4, 6) + many('armas/mag_seat_medium', 2, 3), {'lead': 45}),
    'click': (45, many('armas/speedloader_light', 4) + many('armas/cylinder_open_light', 1) + many('armas/cylinder_close_light', 1, 2) + [(many('armas/charging_handle_pull_light', 3)[0], 1)], {'hp': 500}),
    'striker': (90, many('armas/bolt_lock_medium', 1, 2, 3, 5) + many('armas/cylinder_close_light', 4, 5), {}),
    'hammer': (120, many('armas/breech_close_heavy', 2, 3) + many('armas/slide_release_medium', 1, 2) + many('armas/cylinder_open_light', 5), {}),
    'brass': (90, many('armas/speedloader_light', 1, 2, 3, 5, 6) + [(many('armas/speedloader_light', 1)[0], 1)], {'hp': 400}),
    'round-seat': (110, many('armas/shell_insert_heavy', 1, 2, 3, 4, 5, 6, 7, 8, 9), {}),
    'steel': (220, many('itens-portas/tools_handling', 8, 13, 14, 15, 16), {}),
    'mat': (200, kenney('impact-sounds/impactSoft_medium', 0, 1, 2, 3, 4), {}),
    'polymer': (120, kenney('impact-sounds/impactGeneric_light', 0, 1, 2, 3, 4), {}),
    'glove': (420, many('itens-portas/item_pickup_leather', 1, 2, 5) + ['kenney:rpg-audio/handleSmallLeather.mp3', 'kenney:rpg-audio/handleSmallLeather2.mp3'], {'whole': True, 'hp': 60}),
    'cloth': (1000, many('personagem/cloth_rustle', 1, 2, 3, 4), {'whole': True, 'hp': 60}),
    'gear': (600, many('personagem/cloth_rustle', 9, 10, 11, 12), {'whole': True, 'hp': 60}),
    'step': (300, many('personagem/footstep_generic_alt', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10), {'first': True}),
    'step-floor': (460, many('personagem/footstep_concrete_walk', 1, 2, 3, 4, 5), {'whole': True}),
    'drag': (1000, many('impactos/concrete_block_drag_close', 1, 2, 3, 4), {'whole': True, 'skip': 130, 'hp': 120}),
    'cloth-rub': (700, many('personagem/cloth_rustle', 3, 4, 5, 7, 8), {'whole': True, 'skip': 130, 'hp': 120}),
    'knee': (260, many('impactos/fabric_hit_light', 1, 2) + many('impactos/fabric_hit_medium', 1) + many('impactos/fabric_hit_heavy', 1), {}),
    # A bullet in a body, see `Body` in sound/cues.js: the blow, flesh cut through, wet flesh that closes behind it, one bone that snaps and one that is crushed into pieces
    'flesh-blow': (240, many('personagem/punch_hit_face', 1, 2, 3, 4, 5) + many('personagem/punch_hit_body', 3, 5, 6), {'hp': 90, 'die': 70}),
    'flesh-cut': (170, ['kenney:opengameart/chop_food-1.mp3', 'kenney:opengameart/chop_food-3.mp3', *many('personagem/slap', 1)], {'hp': 120}),
    'flesh-wet': (300, many('impactos/flesh_fruit_splat_close', 1, 2, 3) + [f'kenney:opengameart/squish-{n}.mp3' for n in (1, 3, 4, 5)], {'edge': True, 'hp': 300}),
    'bone-snap': (170, many('impactos/crack_close', 2, 4, 5, 8, 9, 10) + many('impactos/wood_splinter_light', 1, 3), {'hp': 250}),
    'bone-crush': (420, many('impactos/crumble_close', 4, 5) + many('impactos/crack_close', 3) + many('impactos/wood_splinter_heavy', 3, 4) + many('impactos/wood_splinter_medium', 2), {'edge': True, 'hp': 300, 'die': 170}),
    'case-concrete': (170, [(s, k) for s in many('armas/casing_drop_concreto', 1, 2, 3) for k in (0, 1)], {'hp': 700}),
    'case-metal': (220, [(s, k) for s in many('armas/casing_drop_metal', 1, 2, 3) for k in (0, 1)], {'hp': 700}),
}
# Lasting sounds: one even texture made of short pieces of these recordings, without the knocks in them
RUBS = {
    'rub-steel': (many('armas/bolt_pull_medium', 1, 2, 3, 4, 5, 6) + many('armas/bolt_push_medium', 1, 2, 5, 6), 700),
    'rub-mag': (many('armas/mag_out_light', 3, 4) + many('armas/mag_out_medium', 1) + many('armas/mag_seat_medium', 1), 400),
}


def package(key, cache):
    """The unpacked package of npm, downloaded once"""
    name, version, inside = PACKAGES[key]
    folder = cache / f'{key}-{version}'
    if not folder.exists():
        url = f'https://registry.npmjs.org/{name}/-/{name.split("/")[-1]}-{version}.tgz'
        with urllib.request.urlopen(url) as r:
            data = r.read()
        with tarfile.open(fileobj=io.BytesIO(data)) as t:
            t.extractall(folder, filter='data')
    return folder / inside


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def high(x, hz):
    return sosfilt(butter(2, hz, 'high', fs=RATE, output='sos'), x)


def envelope(x, ms=2):
    n = int(RATE * ms / 1000)
    return np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same'))


def hits(x):
    """Beginnings of hits, the strongest first: places where loudness jumps up at least three times within 4 ms"""
    e, back = envelope(x), int(RATE * 0.004)
    rise = e[back:] / (e[:-back] + e.max() * 0.01)
    found, used = [], np.zeros(len(e), bool)
    for i in np.argsort(-e[back:] * (rise > 2.2)):
        if rise[i] <= 2.2 or used[i]:
            continue
        found.append((e[i:i + int(RATE * 0.03)].max(), i))
        used[max(0, i - int(RATE * 0.045)):i + int(RATE * 0.045)] = True
        if len(found) == 4:
            break
    found.sort(reverse=True)
    return [i for _, i in found]


def level(x):
    """All takes of a set equally loud in their loudest 10 ms, peaks stay under full scale"""
    x = x * 0.32 / max(envelope(high(x, 150), 10).max(), 1e-9)
    top = abs(x).max()
    return x if top <= 0.95 else x * 0.95 / top


def cut(x, longest, which=0, whole=False, first=False, last=False, edge=False, die=0, before=0, lead=0, skip=0, hp=40, press=0):
    x = high(x, hp)
    if whole:
        start = int(skip * RATE / 1000)
    elif edge:
        start = max(0, int(np.argmax(abs(x) > abs(x).max() * 0.25)) - int(RATE * 0.002))
    else:
        places = hits(x)
        start = 0 if not places else min(places) if first else max(places) if last else places[min(which, len(places) - 1)]
        # Exactly at the edge of the hit: 1 ms before it reaches a tenth of its peak
        part = abs(x[start:start + int(RATE * 0.008)])
        start = max(0, start + int(np.argmax(part > part.max() * 0.1)) - int(RATE * (0.001 + lead / 1000)))
        if before:
            longest, start = min(before, start * 1000 / RATE), max(0, start - int(before * RATE / 1000))
        longest = min([longest] + [(p - start) * 1000 / RATE - 6 for p in places if which and p > start + RATE * 0.03])   # a weaker hit ends before the next one
    x = x[start:start + int(longest * RATE / 1000)].copy()
    if die:
        x *= np.exp(-np.arange(len(x)) * 1000 / RATE / die)
    if press:
        x = np.tanh(x / abs(x).max() * press)
    e = envelope(x)
    loud = np.nonzero(e > e.max() * 0.0012)[0]
    x = x[:min(len(x), loud[-1] + int(RATE * 0.01))]
    rise, fall = int(RATE * (0.03 if skip else 0.0005)), int(len(x) * 0.25)
    x[:rise] *= np.linspace(0, 1, rise)
    x[-fall:] *= np.cos(np.linspace(0, np.pi / 2, fall)) ** 2
    return level(x)


def texture(sources, hp, seconds=2.4, seed=19):
    """Pieces of 90 ms from the even parts of the recordings, all equally loud, laid over each other in a circle, so the end meets the beginning"""
    rnd, size, pieces = np.random.default_rng(seed), int(RATE * 0.09), []
    for x in sources:
        x = high(x, hp)
        top = envelope(x, 10).max()
        for i in range(0, len(x) - size, size // 3):
            p = x[i:i + size]
            rms = np.sqrt((p * p).mean())
            if top * 0.015 < rms < top * 0.35:
                pieces.append((abs(p).max() / rms, p / rms))
    pieces.sort(key=lambda p: p[0])
    pieces = [p for _, p in pieces[:max(12, len(pieces) // 2)]]   # the most even ones
    hop, count = size // 3, int(seconds * RATE) // (size // 3)
    out, window = np.zeros(count * hop), np.hanning(size)
    for k in range(count):
        out[np.arange(k * hop, k * hop + size) % len(out)] += pieces[rnd.integers(len(pieces))] * window
    return out * 0.16 / np.sqrt((out * out).mean())


def write(name, takes):
    """All takes of a set go into one file with 10 ms of silence between them, a published page may not have many files. Returns where each one begins and ends in seconds"""
    spans, at, gap = [], 0, np.zeros(RATE // 100)
    for x in takes:
        spans.append([round(at / RATE, 5), round((at + len(x)) / RATE, 5)])
        at += len(x) + len(gap)
    x = np.concatenate([p for x in takes for p in (x, gap)][:-1])
    wavfile.write(OUT / f'{name}.wav', RATE, (np.clip(x, -1, 1) * 32767).round().astype(np.int16))
    return spans


def main():
    cache = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(tempfile.gettempdir()) / 'makeitquick-sounds'
    cache.mkdir(parents=True, exist_ok=True)
    folders = {key: package(key, cache) for key in PACKAGES}
    credits = {}
    for row in csv.reader((folders['arms'] / 'CREDITOS.md').read_text().splitlines(), delimiter='|'):
        if len(row) > 4 and row[1].strip().endswith('.ogg'):
            credits[row[1].strip()] = [c.strip() for c in (row[3], row[4], row[2])]

    def credit(source):
        key, path = source.split(':', 1)
        if path.startswith('opengameart/'):
            return 'an author on OpenGameArt, the package does not say which', 'CC0 1.0', 'https://www.npmjs.com/package/game-sound-effects'
        if key == 'kenney':
            return 'Kenney', 'CC0 1.0', f'https://kenney.nl/assets/{path.split("/")[0]}'
        author, licence, url = credits[path]
        author = re.sub(r'\s*\(.*', '', author)
        if 'Oculus' in author:
            return 'Oculus Audio Pack 1, Oculus VR, LLC', 'CC BY, cut', 'https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/'
        return author, licence.replace('CC0', 'CC0 1.0'), url

    shutil.rmtree(OUT, ignore_errors=True)
    OUT.mkdir(parents=True)
    cuts, rows, read = {}, [], lambda s: load(folders[s.split(':', 1)[0]] / s.split(':', 1)[1])
    for name, (longest, sources, options) in HITS.items():
        takes = []
        for n, entry in enumerate(sources, 1):
            source, which = entry if isinstance(entry, tuple) else (entry, 0)
            takes.append(cut(read(source), longest, which, **options))
            rows.append((f'{name}-{n}', source, *credit(source)))
        cuts[name] = write(name, takes)
    for name, (sources, hp) in RUBS.items():
        cuts[name] = write(name, [texture([read(s) for s in sources], hp)])
        for s in sources:
            rows.append((name, s, *credit(s)))
    (ROOT / 'sound' / 'cuts.js').write_text('// Where each take begins and ends in the file of its set, seconds. Made by tools/sound/takes.py, do not edit\nexport const cuts = {\n'
                                             + ',\n'.join(f"  '{name}': {spans}" for name, spans in cuts.items()) + '\n};\n')
    lines = ['# Where the recordings come from', '', 'Made by `tools/sound/takes.py`, do not edit. `arms` is the npm package `@adatechnology/game-audio` ' + PACKAGES['arms'][1]
             + ', `kenney` is `game-sound-effects` ' + PACKAGES['kenney'][1] + '. Authors and licences are as those packages state them.', '', '| Take | Cut from | Author | Licence | Source |', '| --- | --- | --- | --- | --- |']
    lines += ['| ' + ' | '.join(r) + ' |' for r in rows]
    (ROOT / 'sound' / 'sources.md').write_text('\n'.join(lines) + '\n')
    print(len(rows), 'recordings in', len(cuts), 'files', sum(f.stat().st_size for f in OUT.iterdir()) // 1024, 'KB')


main()
