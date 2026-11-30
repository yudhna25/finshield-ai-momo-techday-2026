"""Nếp lật — Team Lead's edit of v1: top-right corner cut on the diagonal (2,0)-(3,1).
Two pieces touching at one vertex (1,1). Grid 3x3."""
TOP = [(0,0),(2,0),(3,1),(1,1)]            # parallelogram (top bar, both ends on '\')
FLAP = [(1,1),(2,1),(2,2)]                 # folded flap hanging under the bar (shares edge (1,1)-(2,1))
PIECE_A = [(0,0),(2,0),(3,1),(2,1),(2,2),(1,1)]   # TOP ∪ FLAP as one outline
PIECE_B = [(0,1),(1,1),(1,3),(0,2)]        # stem block + tail
GHOST = [(2,0),(3,0),(3,1)]                # the corner that was flipped away (optional outline)
def frame(box=256, pad=34):
    u = (box - 2*pad) / 3; o = (box - 3*u) / 2
    return lambda pts: 'M' + ' L'.join(f'{o+x*u:.2f} {o+y*u:.2f}' for x, y in pts) + 'Z', u, o
def mark(c_main, c_flap, ghost=None, box=256, pad=34):
    P, u, o = frame(box, pad)
    if c_flap == c_main:
        s = f'<path fill="{c_main}" d="{P(PIECE_A)} {P(PIECE_B)}"/>'
    else:
        s = f'<path fill="{c_main}" d="{P(TOP)} {P(PIECE_B)}"/><path fill="{c_flap}" d="{P(FLAP)}"/>'
    if ghost:
        sw = u * 0.075  # stroke drawn inside the ghost triangle so it stays within the grid
        (x0,y0),(x1,y1),(x2,y2) = GHOST
        inset = [(x0 + 0.13, y0 + 0.055), (x1 - 0.055, y1 + 0.055), (x2 - 0.055, y2 - 0.13)]
        s += f'<path fill="none" stroke="{ghost}" stroke-width="{sw:.2f}" stroke-linejoin="miter" d="{P(inset)}"/>'
    return s
