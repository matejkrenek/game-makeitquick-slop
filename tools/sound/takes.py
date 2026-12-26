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
from scipy.signal import butter, find_peaks, sosfilt

RATE = 48000
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'sound' / 'takes'
PACKAGES = {
    'arms': ('@adatechnology/game-audio', '0.16.10', 'package/assets/sfx/'),
    'kenney': ('game-sound-effects', '0.2.1', 'package/public/sounds/'),
}
# Single recordings of freesound.org from the dataset FSD50K, which states the licence of each one: number: (part of the dataset, author, licence)
FSD = 'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/'
SINGLE = {
    '401346': ('dev', 'GiocoSound', 'CC0 1.0'), '321841': ('dev', 'n_audioman', 'CC BY 3.0, cut'), '421791': ('dev', 'markbolden', 'CC0 1.0'), '30934': ('dev', 'aust_paul', 'CC0 1.0'),
    '328168': ('dev', 'InspectorJ', 'CC BY 3.0, cut'), '170505': ('dev', 'SpliceSound', 'CC0 1.0'), '118985': ('eval', 'ragamuffin', 'CC0 1.0'),
    '346695': ('dev', 'Adam_N', 'CC0 1.0'), '346694': ('dev', 'Adam_N', 'CC0 1.0'), '346693': ('dev', 'Adam_N', 'CC0 1.0'), '346692': ('dev', 'Adam_N', 'CC0 1.0'), '389665': ('dev', 'TylerAM', 'CC0 1.0'),
    '387892': ('eval', 'bajko', 'CC0 1.0'), '387897': ('eval', 'bajko', 'CC0 1.0'), '325316': ('eval', 'kemcdonald11', 'CC0 1.0'), '71221': ('eval', 'adegenerate', 'CC0 1.0'), '402759': ('eval', 'AnusProductions', 'CC0 1.0'),
    '403642': ('eval', 'LamaMakesMusic', 'CC0 1.0'), '403643': ('eval', 'LamaMakesMusic', 'CC0 1.0'), '403644': ('eval', 'LamaMakesMusic', 'CC0 1.0'), '403645': ('eval', 'LamaMakesMusic', 'CC0 1.0'), '145361': ('eval', 'kleanthism', 'CC0 1.0'), '144159': ('eval', 'cinevid', 'CC0 1.0'),
    '369117': ('dev', 'newagesoup', 'CC0 1.0'), '369115': ('dev', 'newagesoup', 'CC0 1.0'), '369130': ('dev', 'newagesoup', 'CC0 1.0'), '431535': ('dev', 'AnnaFalzzzz', 'CC0 1.0'),
    '241195': ('dev', 'presidentevil4zombie', 'CC0 1.0'), '415236': ('dev', 'Cheeseness', 'CC0 1.0'),
    # Dogs
    '395921': ('dev', 'locontrario23', 'CC0 1.0'), '337167': ('dev', 'akiuee', 'CC0 1.0'), '434049': ('eval', 'klangfabrik', 'CC0 1.0'), '341090': ('dev', 'strongbot', 'CC0 1.0'), '427871': ('dev', 'larebl', 'CC0 1.0'),
    '332176': ('dev', 'ivolipa', 'CC0 1.0'), '332173': ('dev', 'ivolipa', 'CC0 1.0'), '418156': ('dev', '14FPanskaZummer_Jakub', 'CC0 1.0'), '118968': ('dev', 'esperri', 'CC0 1.0'), '118969': ('dev', 'esperri', 'CC0 1.0'),
    # The siren
    '104031': ('dev', 'RutgerMuller', 'CC0 1.0'), '241592': ('dev', 'pushkin', 'CC0 1.0'), '82420': ('eval', 'Vampirella17', 'CC0 1.0'), '433735': ('eval', 'Voices_Of_Marz', 'CC0 1.0'),
    '65620': ('dev', 'otherthings', 'CC0 1.0'), '169931': ('eval', 'u3190', 'CC0 1.0'), '204606': ('eval', 'pikachu09', 'CC0 1.0'), '252241': ('dev', 'Reitanna', 'CC0 1.0'), '252242': ('dev', 'Reitanna', 'CC0 1.0'), '157835': ('eval', 'Tonsofpaperbrokenpen', 'CC0 1.0'),
}


def many(name, *numbers):
    return [f'arms:{name}_{n:02d}.ogg' for n in numbers]


def kenney(name, *numbers):
    return [f'kenney:{name}_{n:03d}.mp3' for n in numbers]


def oculus(name):
    return many(f'personagem/footstep_{name}_walk', 1, 2, 3, 4, 5) + many(f'personagem/footstep_{name}_run', 1, 2, 3, 4, 5)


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
    # A shop window that falls apart, the crash and the rain of pieces after it
    'glass': (1500, many('impactos/glass_shatter_close', 1, 2, 3, 4, 5, 6, 7, 8, 9), {'edge': True, 'hp': 120}),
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
    # People who throw themselves on the ground, each with the knees, the trunk and the arms after each other as they came, and a big soft thing for the push under it
    'fall': (720, ['fsd:346695', 'fsd:346694', 'fsd:346693', 'fsd:346692', 'fsd:389665'], {'edge': True, 'hp': 35}),
    'fall-weight': (420, many('personagem/body_fall', 1, 2, 3, 4, 5), {'edge': True, 'hp': 30}),
    # The dead: long ones while they walk, short ones when they strike, a howl of those that run, the last breath, and something soft that bursts
    'groan': (2500, many('personagem/zombie_groan', 1, 2, 3, 4, 5), {'whole': True, 'hp': 70, 'dull': 9000}),
    'snarl': (900, many('personagem/zombie_groan', 6, 7, 8, 9, 10, 11), {'whole': True, 'hp': 80, 'dull': 9000}),
    'howl': (2100, many('personagem/zombie_creature', 1, 2, 3), {'whole': True, 'hp': 70, 'dull': 9000}),
    'last-breath': (1700, many('personagem/zombie_death', 2, 3, 5, 7, 8), {'whole': True, 'hp': 70, 'dull': 9000}),
    'splat': (380, many('impactos/flesh_fruit_splat_close', 1, 2, 3), {'whole': True, 'hp': 50}),
    # The broken one: single knuckles that pop, bones that crack one after the other, a bare hand on a wall and nails
    'joint': (150, [(f'fsd:{s}', k) for s, n in (('387892', 3), ('387897', 2), ('325316', 3), ('71221', 3), ('402759', 2)) for k in range(n)], {'hp': 160}),
    'bone': (560, ['fsd:403642', 'fsd:403643', 'fsd:403644', 'fsd:403645', 'fsd:145361', 'fsd:144159'], {'edge': True, 'hp': 110}),
    'slap': (240, ['fsd:369117', 'fsd:369115', 'fsd:369130'], {'edge': True, 'hp': 150}),
    'nails': (90, [('fsd:431535', k) for k in range(4)], {'hp': 700}),
    'case-concrete': (170, [(s, k) for s in many('armas/casing_drop_concreto', 1, 2, 3) for k in (0, 1)], {'hp': 700}),
    'case-metal': (220, [(s, k) for s in many('armas/casing_drop_metal', 1, 2, 3) for k in (0, 1)], {'hp': 700}),
}
# Feet on other grounds than concrete, all takes of a set from one pair of shoes where it is possible. set: (longest ms, [source]), options as in cut() and
# walk = this many steps out of each recording of somebody walking, clean = how much of the noise behind it goes away, 0 to 1
STEPS = {
    'on-asphalt': (300, many('personagem/footstep_concrete_run', 1, 2, 3, 4, 5), {'whole': True, 'hp': 70}),
    'on-tile': (300, ['fsd:170505'], {'walk': 8, 'hp': 120}),
    'on-marble': (420, ['fsd:118985'], {'walk': 6, 'hp': 90, 'clean': 0.85}),
    'on-gravel': (420, ['fsd:401346'], {'walk': 9, 'hp': 80}),
    'on-sand': (460, ['fsd:321841'], {'walk': 5, 'hp': 70, 'clean': 0.9}),
    'on-snow': (430, oculus('snow'), {'first': True, 'lead': 25, 'hp': 70}),
    'on-dirt': (400, oculus('dirt'), {'first': True, 'lead': 15, 'hp': 70}),
    'on-grass': (400, oculus('grass'), {'first': True, 'lead': 15, 'hp': 60}),
    'on-leaves': (430, ['fsd:421791'], {'walk': 8, 'hp': 120}),
    'on-mud': (460, ['fsd:30934'], {'walk': 6, 'hp': 80}),
    'on-puddle': (480, ['fsd:328168'], {'walk': 10, 'hp': 120, 'clean': 0.8}),
    'on-wood': (300, oculus('wood'), {'whole': True, 'hp': 60}),
    'on-metal': (450, oculus('metal'), {'whole': True, 'hp': 50}),
    'on-carpet': (260, many('personagem/footstep_carpet_alt', 1, 2, 3, 4, 5), {'whole': True, 'hp': 60}),
    'land-dirt': (520, many('personagem/land_dirt', 1, 2), {'whole': True, 'hp': 60}),
    'land-grass': (480, many('personagem/land_grass', 1, 2), {'whole': True, 'hp': 60}),
    'land-snow': (520, many('personagem/land_snow', 1, 2), {'whole': True, 'hp': 60}),
    'land-wood': (380, many('personagem/land_wood', 1, 2), {'whole': True, 'hp': 50}),
    'land-metal': (400, many('personagem/land_metal', 1, 2), {'whole': True, 'hp': 45}),
}
# Voices of the guard dogs and of the siren, pieces of longer recordings: set: ([(source, from s, to s)], cut bass in Hz)
VOICES = {
    'hound-growl': ([('fsd:395921', 0.95, 2.55), ('fsd:395921', 3.15, 4.3), ('fsd:395921', 5.35, 6.8), ('fsd:337167', 3.1, 5.15), ('fsd:337167', 5.95, 8.0), ('fsd:337167', 9.8, 11.9)], 60),
    'hound-snarl': ([('fsd:434049', 5.68, 6.85), ('fsd:434049', 12.6, 13.4), ('fsd:341090', 4.0, 4.8), ('fsd:341090', 11.4, 12.4), ('fsd:427871', 2.3, 3.1), ('fsd:427871', 7.85, 8.8)], 80),
    'hound-bark': ([('fsd:332176', 0.12, 0.4), ('fsd:332176', 0.38, 0.62), ('fsd:332176', 0.62, 0.9), ('fsd:332176', 1.06, 1.45), ('fsd:418156', 2.42, 2.75), ('fsd:418156', 3.55, 3.9)], 80),
    'hound-whine': ([('fsd:118969', 0.2, 1.3), ('fsd:118969', 1.55, 2.4), ('fsd:118969', 3.0, 3.8), ('fsd:118968', 0.5, 1.45)], 250),
    'shriek': ([('fsd:104031', 0.28, 3.5), ('fsd:241592', 0.02, 3.1), ('fsd:82420', 1.28, 4.7), ('fsd:433735', 8.08, 11.4)], 220),
    'gasp': ([('fsd:65620', 0.25, 1.18), ('fsd:169931', 0.0, 0.86), ('fsd:204606', 0.4, 0.86)], 150),
    'choke': ([('fsd:252242', 0.0, 1.54), ('fsd:252241', 0.0, 0.9), ('fsd:157835', 0.95, 2.3)], 90),
}
# A body that slides through something loose is thousands of the same grains that a step crushes: pieces of the steps thrown over each other, dense at first and rarer as it slows down. set: (steps, cut bass in Hz, length of a piece in ms)
SLIPS = {
    'slip-gravel': ('on-gravel', 260, 55), 'slip-sand': ('on-sand', 220, 110), 'slip-snow': ('on-snow', 240, 90), 'slip-dirt': ('on-dirt', 240, 80),
    'slip-grass': ('on-grass', 260, 100), 'slip-leaves': ('on-leaves', 350, 70), 'slip-mud': ('on-mud', 220, 130), 'slip-puddle': ('on-puddle', 450, 90),
}
# Weather and such, heard round and round: set: (source, cut bass in Hz)
LOOPS = {'rain': ('fsd:241195', 140), 'rain-roof': ('fsd:415236', 90)}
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


def cut(x, longest, which=0, whole=False, first=False, last=False, edge=False, die=0, before=0, lead=0, skip=0, hp=40, press=0, dull=0):
    x = high(x, hp)
    if dull:   # what a throat does not make is only noise, without it the file is a third smaller
        x = sosfilt(butter(4, dull, 'low', fs=RATE, output='sos'), x)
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


def circle(x, hp, over=0.9):
    """A whole recording of something that lasts, its end laid over its beginning, so it goes round"""
    x = high(x, hp)[int(RATE * 0.2):-int(RATE * 0.2)]
    n = int(RATE * over)
    k = np.linspace(0, np.pi / 2, n)
    out = x[:-n].copy()
    out[:n] = out[:n] * np.sin(k) + x[-n:] * np.cos(k)
    return np.clip(out * 0.12 / np.sqrt((out * out).mean()), -0.98, 0.98)


def clean(x, much):
    """Takes away the even noise behind a recording: what is there in its quietest tenth"""
    size, hop = 1024, 256
    window = np.hanning(size + 1)[:-1]
    x = np.concatenate([np.zeros(size), x, np.zeros(size)])
    f = np.stack([np.fft.rfft(x[i:i + size] * window) for i in range(0, len(x) - size, hop)])
    power = abs(f) ** 2
    loud = power.sum(1)
    inside = loud > loud.max() * 1e-7
    noise = power[inside][np.argsort(loud[inside])[:max(8, inside.sum() // 10)]].mean(0)
    keep = np.clip(1 - 3 * noise / (power + 1e-15), 0, 1)
    # Smooth in time and in pitch, single points that come and go would twitter
    for axis, n in ((0, 5), (1, 7)):
        keep = np.apply_along_axis(lambda v: np.convolve(v, np.ones(n) / n, 'same'), axis, keep)
    f *= 1 - much * (1 - keep)
    out, sum_ = np.zeros(len(x)), np.zeros(len(x))
    for k, i in enumerate(range(0, len(x) - size, hop)):
        out[i:i + size] += np.fft.irfft(f[k]) * window
        sum_[i:i + size] += window ** 2
    return (out / np.maximum(sum_, 1e-3))[size:-size]


def walk(x, count, longest, hp):
    """Single steps out of a recording of somebody walking: from the quietest place before each to the quietest place after it. The clearest ones, in their order"""
    x = high(x, hp)
    n = RATE // 100
    e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1))
    e = np.convolve(e, np.ones(7) / 7, 'same')
    peaks, _ = find_peaks(e, distance=24, prominence=e.max() * 0.12)
    edges = [0] + [a + int(np.argmin(e[a:b])) for a, b in zip(peaks, peaks[1:])] + [len(e) - 1]
    found, middle = [], np.median(e[peaks])
    for p, a, b in zip(peaks, edges, edges[1:]):
        if e[p] < middle * 0.55:
            continue
        rest = max(e[a], e[b]) / e[p]
        found.append((rest + 0.15 * abs(np.log2(e[p] / middle)), a * n, b * n, p * n))
    steps = []
    for _, a, b, p in sorted(sorted(found)[:count], key=lambda f: f[1]):
        near = envelope(x[a:b], 6)
        start = max(a + int(np.argmax(near > near.max() * 0.12)) - int(RATE * 0.004), a, p - int(RATE * 0.07))   # never long before the foot is down, that would lag
        steps.append(ends(x[start:min(b, start + int(longest * RATE / 1000))].copy()))
    return steps


def ends(x, rise=0.003, fall=0.3):
    """No click at the beginning, silence at the end"""
    a, b = int(RATE * rise), int(len(x) * fall)
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return level(x)


def slip(steps, hp, piece, count=3, seconds=1.05):
    """A slide out of pieces of steps, see SLIPS"""
    rnd, size, pieces, takes = np.random.default_rng(23), int(RATE * piece / 1000), [], []
    for x in steps:
        x = high(high(x, hp), hp)
        top = envelope(x, 10).max()
        for i in range(0, len(x) - size, size // 4):
            p = x[i:i + size]
            rms = np.sqrt((p * p).mean())
            if rms > top * 0.12:
                pieces.append((abs(p).max() / rms, p / rms))
    pieces.sort(key=lambda p: p[0])
    pieces = [p for _, p in pieces[:max(16, len(pieces) * 3 // 4)]]   # without the hardest knocks, those are steps
    window = np.hanning(size)
    for _ in range(count):
        out, t = np.zeros(int(RATE * seconds) + size), 0
        while t < seconds:
            k = t / seconds
            i = int(t * RATE)
            out[i:i + size] += pieces[rnd.integers(len(pieces))] * window * (1 - k) ** 0.8 * rnd.uniform(0.55, 1.2)
            t += piece / 1000 * (0.2 + 0.35 * k) * rnd.uniform(0.6, 1.4)
        takes.append(ends(out[:int(RATE * seconds)], 0.05, 0.4))
    return takes


def write(name, takes):
    """All takes of a set go into one file with 10 ms of silence between them, a published page may not have many files. Returns where each one begins and ends in seconds"""
    spans, at, gap = [], 0, np.zeros(RATE // 100)
    for x in takes:
        spans.append([round(at / RATE, 5), round((at + len(x)) / RATE, 5)])
        at += len(x) + len(gap)
    x = np.concatenate([p for x in takes for p in (x, gap)][:-1])
    # Lossless, FLAC inside of .mp4: half the size of .wav and an artifact takes neither .flac nor .m4a as sound
    pcm = (np.clip(x, -1, 1) * 32767).round().astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'flac', '-compression_level', '12', '-f', 'mp4', '-movflags', '+faststart', str(OUT / f'{name}.mp4')], input=pcm, check=True)
    return spans


def main():
    cache = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(tempfile.gettempdir()) / 'makeitquick-sounds'
    cache.mkdir(parents=True, exist_ok=True)
    folders = {key: package(key, cache) for key in PACKAGES}
    for number, (part, *_) in SINGLE.items():
        file = cache / 'fsd' / f'{number}.wav'
        if not file.exists():
            file.parent.mkdir(exist_ok=True)
            with urllib.request.urlopen(f'{FSD}{part}/{number}.wav') as r:
                file.write_bytes(r.read())
    folders['fsd'] = cache / 'fsd'
    credits = {}
    for row in csv.reader((folders['arms'] / 'CREDITOS.md').read_text().splitlines(), delimiter='|'):
        if len(row) > 4 and row[1].strip().endswith('.ogg'):
            credits[row[1].strip()] = [c.strip() for c in (row[3], row[4], row[2])]

    def credit(source):
        key, path = source.split(':', 1)
        if key == 'kenney':
            return 'Kenney', 'CC0 1.0', f'https://kenney.nl/assets/{path.split("/")[0]}'
        if key == 'fsd':
            return *SINGLE[path][1:], f'https://freesound.org/s/{path}/'
        author, licence, url = credits[path]
        author = re.sub(r'\s*\(.*', '', author)
        if 'Oculus' in author:
            return 'Oculus Audio Pack 1, Oculus VR, LLC', 'CC BY, cut', 'https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/'
        return author, licence.replace('CC0', 'CC0 1.0'), url

    shutil.rmtree(OUT, ignore_errors=True)
    OUT.mkdir(parents=True)
    cuts, rows, read = {}, [], lambda s: load(folders[s.split(':', 1)[0]] / (s.split(':', 1)[1] + ('.wav' if s.startswith('fsd') else '')))
    for name, (longest, sources, options) in HITS.items():
        takes = []
        for n, entry in enumerate(sources, 1):
            source, which = entry if isinstance(entry, tuple) else (entry, 0)
            takes.append(cut(read(source), longest, which, **options))
            rows.append((f'{name}-{n}', source, *credit(source)))
        cuts[name] = write(name, takes)
    for name, (sources, hp) in VOICES.items():
        cuts[name] = write(name, [ends(high(read(s), hp)[int(a * RATE):int(b * RATE)].copy(), 0.012, 0.2) for s, a, b in sources])
        rows += [(f'{name}-{n}', s, *credit(s)) for n, (s, *_) in enumerate(sources, 1)]
    made = {}
    for name, (longest, sources, options) in STEPS.items():
        options, takes = dict(options), []
        count, much = options.pop('walk', 0), options.pop('clean', 0)
        for source in sources:
            x = clean(read(source), much) if much else read(source)
            new = walk(x, count, longest, options['hp']) if source.startswith('fsd') else [cut(x, longest, **options)]
            takes += new
            rows += [(f'{name}-{len(takes) - len(new) + n + 1}', source, *credit(source)) for n in range(len(new))]
        made[name], cuts[name] = takes, write(name, takes)
    for name, (of, hp, piece) in SLIPS.items():
        cuts[name] = write(name, slip(made[of], hp, piece))
        rows += [(name, s, *credit(s)) for s in STEPS[of][1]]
    for name, (sources, hp) in RUBS.items():
        cuts[name] = write(name, [texture([read(s) for s in sources], hp)])
        for s in sources:
            rows.append((name, s, *credit(s)))
    for name, (source, hp) in LOOPS.items():
        cuts[name] = write(name, [circle(read(source), hp)])
        rows.append((name, source, *credit(source)))
    (ROOT / 'sound' / 'cuts.js').write_text('// Where each take begins and ends in the file of its set, seconds. Made by tools/sound/takes.py, do not edit\nexport const cuts = {\n'
                                             + ',\n'.join(f"  '{name}': {spans}" for name, spans in cuts.items()) + '\n};\n')
    lines = ['# Where the recordings come from', '', 'Made by `tools/sound/takes.py`, do not edit. `arms` is the npm package `@adatechnology/game-audio` ' + PACKAGES['arms'][1]
             + ', `kenney` is `game-sound-effects` ' + PACKAGES['kenney'][1] + ', `fsd` are recordings of freesound.org from the dataset [FSD50K](https://huggingface.co/datasets/Fhrozen/FSD50k). Authors and licences are as those collections state them.', '', '| Take | Cut from | Author | Licence | Source |', '| --- | --- | --- | --- | --- |']
    lines += ['| ' + ' | '.join(r) + ' |' for r in rows]
    (ROOT / 'sound' / 'sources.md').write_text('\n'.join(lines) + '\n')
    print(len(rows), 'recordings in', len(cuts), 'files', sum(f.stat().st_size for f in OUT.iterdir()) // 1024, 'KB')


main()
