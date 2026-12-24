"""The cloth of the shirt, the same on the sleeves of first person (arms.py) and on the man seen from outside (fighter.py). Dark, because the hands are right under the lamps."""
from surface import attr, make, weave

SHIRT, WORN = (0.030, 0.031, 0.033), (0.050, 0.051, 0.053)


def jersey(n, p):
    """The mesh needs the attributes `seam` and `ribs`, 0 to 1."""
    shade = lambda k: tuple(c * k for c in SHIRT)
    fine = weave(n, 2.0)
    p['colour'] = n.colour(p['colour'], shade(0.6), n.math('MULTIPLY', n.math('SUBTRACT', 1.0, fine), 0.35))
    p['normal'] = n.bump(fine, 0.16, p['normal'])
    mottled = n.noise(0.35, 4, n.node('ShaderNodeMapping', Vector=n.at, Scale=(1.0, 0.25, 1.0)))
    p['colour'] = n.colour(p['colour'], shade(1.5), n.math('MULTIPLY', n.ramp(mottled, 0.45, 0.7), 0.35))
    p['colour'] = n.colour(p['colour'], shade(0.75), n.math('MULTIPLY', attr(n, 'ribs'), 0.5))
    p['colour'] = n.colour(p['colour'], shade(0.4), n.math('MULTIPLY', attr(n, 'seam'), 0.6))
    p['colour'] = n.colour(p['colour'], (0.085, 0.072, 0.054), n.math('MULTIPLY', n.ramp(n.noise(0.011, 5), 0.45, 0.75), 0.05))


def shirt_material():
    return make('shirt', SHIRT, WORN, rough=0.90, wear=0.12, edge=0, smudge=0.03, worn_rough=0.92, extra=jersey)
