"""Two-piece shield-F marks (Framer-like: two planes, touching at one point or split by one cut)."""
DEEP, ACC, TINT, INK = '#0B1F3A', '#16C2A3', '#3A5A86', '#0a0a0b'
def P(pts): return 'M' + ' L'.join(f'{x:.3f} {y:.3f}' for x, y in pts) + 'Z'
def clip(poly, a, b, c):
    """Keep the part of poly where a*x + b*y + c >= 0 (Sutherland–Hodgman, one half-plane)."""
    out = []
    for i in range(len(poly)):
        p, q = poly[i], poly[(i + 1) % len(poly)]
        fp, fq = a*p[0] + b*p[1] + c, a*q[0] + b*q[1] + c
        if fp >= 0: out.append(p)
        if (fp >= 0) != (fq >= 0):
            t = fp / (fp - fq); out.append((p[0] + t*(q[0]-p[0]), p[1] + t*(q[1]-p[1])))
    return out
SHIELD_LOW = [(4,2),(3.3,2.7),(2,2.7),(2,4),(0,2)]  # right flank -> lower counter -> stem -> tip -> left flank
def khe(top_l, top_r, bot_l, bot_r):
    top = [(0,0),(4,0),(4,top_r),(0,top_l)]
    low = [(0,bot_l),(4,bot_r)] + SHIELD_LOW
    return [(P(top),'acc'), (P(low),'deep')]
def song(g_top, g_tip):
    """Lit plane (arms + upper-right of the left half) vs shadow plane (lower-left), split along (0,0)-(2,4)."""
    lit = [(0,0),(4,0),(4,0.75),(2,1.25),(2,1.85),(4,1.35),(4,2),(3.3,2.7),(2,2.7),(2,4)]
    # shadow: left half below the ridge, pulled off the ridge by a gap that can widen toward the tip
    # ridge line through (g_top,0)->(2-g_tip*0.9,4) offset; keep points left of it
    x0, x1 = g_top, 2 - g_tip
    a, b = -(4 - 0), (x1 - x0)          # normal of line from (x0,0) to (x1,4): (dy, -dx) flipped to point left
    c = -(a*x0 + b*0)
    half = [(0,0),(2,0),(2,4),(0,2)]
    shadow = clip(half, a, b, c)
    return [(P(lit),'tint'), (P(shadow),'deep')]
VARIANTS = {
    'x1-khe-song-song': khe(1.15, 0.65, 1.65, 1.15),
    'x2-khe-mo':        khe(1.40, 0.65, 1.40, 1.25),
    's1-song-deu':      song(0.12, 0.12),
    's2-song-mo':       song(0.0, 0.32),
}
def render(parts, colors, box=256, pad=30, ys=4.0):
    u = (box - 2*pad) / max(4.0, ys); ox = (box - 4*u)/2; oy = (box - ys*u)/2
    return ''.join(f'<path fill="{colors[t]}" transform="translate({ox:.2f} {oy:.2f}) scale({u:.4f})" d="{d}"/>' for d, t in parts)
