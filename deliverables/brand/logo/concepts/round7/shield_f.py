"""Shield made from the letter F. Units: shield width 4. Each variant = list of (polygon|path, tone)."""
DEEP, ACC, TINT, INK = '#0B1F3A', '#16C2A3', '#3A5A86', '#0a0a0b'
def poly(pts): return 'M' + ' L'.join(f'{x:.3f} {y:.3f}' for x, y in pts) + 'Z'
def variants(g=0.07):
    V = {}
    # v1: straight slot, left half = stem (deep), arms (accent)
    V['v1-thang'] = [(poly([(0,0),(2-g,0),(2-g,4-g),(0,2)]), 'deep'),
                     (poly([(2+g,0),(4,0),(4,1),(2+g,1)]), 'acc'),
                     (poly([(2+g,1.6),(4,1.6),(4,2),(3.4,2.6),(2+g,2.6)]), 'acc')]
    # v2: slanted slot (arms become forward-leaning planes)
    V['v2-xien'] = [(poly([(0,0),(2-g,0),(2-g,4-g),(0,2)]), 'deep'),
                    (poly([(2+g,0),(4,0),(4,0.75),(2+g,1.25)]), 'acc'),
                    (poly([(2+g,1.85),(4,1.35),(4,2),(3.3,2.7),(2+g,2.7)]), 'acc')]
    # v3: v2 with ridge facets: left half split into two tones along its own diagonal
    V['v3-song'] = [(poly([(0,0),(2-g,0),(2-g,4-g)]), 'tint'),
                    (poly([(0,0),(2-g,4-g),(0,2)]), 'deep'),
                    (poly([(2+g,0),(4,0),(4,0.75),(2+g,1.25)]), 'acc'),
                    (poly([(2+g,1.85),(4,1.35),(4,2),(3.3,2.7),(2+g,2.7)]), 'acc')]
    # v4: taller heater proportions, straight slot, top arm runs across the whole shield (F top = shield top)
    V['v4-cao'] = [(poly([(0,0),(4,0),(4,1),(2+g,1),(2+g,1.08),(2-g,1.08)]), 'deep'),
                   (poly([(0,1.08+0),(2-g,1.08),(2-g,4.4-g),(0,2.4)]), 'deep'),
                   (poly([(2+g,1.7),(4,1.7),(4,2.4),(3.5,2.9),(2+g,2.9)]), 'acc')]
    # v5: curved heater bottom (arc) + slanted slot: mix of curve and angle
    V['v5-cong'] = [(f'M0 0 L{2-g:.3f} 0 L{2-g:.3f} {4.2-g:.3f} C0.9 3.7 0 3.0 0 2.0 Z', 'deep'),
                    (poly([(2+g,0),(4,0),(4,0.75),(2+g,1.25)]), 'acc'),
                    (f'M{2+g:.3f} 1.85 L4 1.35 L4 2.0 C4 2.35 3.92 2.62 3.78 2.85 L{2+g:.3f} 2.85 Z', 'acc')]
    # v6: three planes only, no centre seam: stem+top as one deep fold, middle arm accent (Framer-like economy)
    V['v6-gon'] = [(poly([(0,0),(4,0),(4,0.9),(1.25,0.9),(1.25,3.25),(2,4),(0,2)]), 'deep'),
                   (poly([(1.25+g*1.4,1.5),(4,1.5),(4,2),(3.25,2.75),(1.25+g*1.4,2.75)]), 'acc')]
    return V
def render(parts, colors, box=256, pad=30, H=None):
    xs = 4.0; ys = H or 4.4
    u = (box - 2*pad) / max(xs, ys); ox = (box - xs*u)/2; oy = (box - ys*u)/2
    out = []
    for d, tone in parts:
        out.append(f'<path fill="{colors[tone]}" transform="translate({ox:.2f} {oy:.2f}) scale({u:.4f})" d="{d}"/>')
    return ''.join(out)
