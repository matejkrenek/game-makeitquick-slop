"""The cloth of the shirt, the same on the sleeves of first person (arms.py) and on the man seen from outside (fighter.py). Light and without a colour of its own: the game multiplies it (figure.paint and arms.paint of the engine)."""
from surface import attr, make, weave

TINT = (0.050, 0.052, 0.055)                 # dark grey, until the game gives it another colour
SHIRT, WORN = (0.60, 0.60, 0.60), (0.78, 0.78, 0.78)


def jersey(n, p):
    """The mesh needs the attributes `seam` and `ribs`, 0 to 1."""
    shade = lambda k: tuple(c * k for c in SHIRT)
    fine = weave(n, 2.0)
    p['colour'] = n.colour(p['colour'], shade(0.6), n.math('MULTIPLY', n.math('SUBTRACT', 1.0, fine), 0.35))
    p['normal'] = n.bump(fine, 0.16, p['normal'])
    mottled = n.noise(0.35, 4, n.node('ShaderNodeMapping', Vector=n.at, Scale=(1.0, 0.25, 1.0)))
    p['colour'] = n.colour(p['colour'], shade(1.35), n.math('MULTIPLY', n.ramp(mottled, 0.45, 0.7), 0.35))
    p['colour'] = n.colour(p['colour'], shade(0.75), n.math('MULTIPLY', attr(n, 'ribs'), 0.5))
    p['colour'] = n.colour(p['colour'], shade(0.4), n.math('MULTIPLY', attr(n, 'seam'), 0.6))


def shirt_material():
    return make('shirt', SHIRT, WORN, rough=0.90, wear=0.12, edge=0, smudge=0.03, worn_rough=0.92, extra=jersey)
