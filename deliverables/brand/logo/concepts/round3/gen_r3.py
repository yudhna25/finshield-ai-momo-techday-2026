"""Round 3 logo concepts: Ấn triện (folded seal), Guilloche lệch nhịp, Ảnh ẩn (latent F)."""
import math, os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

SP = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
INK, BONE, LIME, UV = '#0a0a0b', '#f2f3ee', '#c6ff3d', '#7b5cff'

def font(name):
    f = TTFont(os.path.join(SP, name)); return f.getGlyphSet(), f.getBestCmap()
TEK = font('tektur-700-92.ttf'); BVP = font('bvp-600.ttf')

def text(fnt, s, x, base, size, track=0.0):
    gs, cm = fnt; k = size / 1000; d = []
    for ch in s:
        g = cm[ord(ch)]; pen = SVGPathPen(gs)
        gs[g].draw(TransformPen(pen, (k, 0, 0, -k, x, base))); d.append(pen.getCommands())
        x += gs[g].width * k + track * size
    return ' '.join(d), x

def svg(w, h, body, defs=''):
    d = f'<defs>{defs}</defs>' if defs else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><title>FinShield</title>{d}{body}</svg>\n'

def save(name, s): open(os.path.join(OUT, name), 'w', encoding='utf-8').write(s)

# ---------------- A. Ấn triện: cửu điệp triện F + S folded into a square seal ----------------
F_MAP = [
    "#####",
    "#...#",
    "#.###",
    "#....",
    "#....",
    "####.",
    "#..#.",
    "#.##.",
    "#....",
    "#....",
    "#....",
    "##...",
]
S_MAP = [
    "######",
    "#....#",
    "#.##.#",
    "#.#...",
    "#.#...",
    "#.####",
    "#....#",
    "####.#",
    "...#.#",
    "#..#.#",
    "#....#",
    "######",
]
def seal(color, sw=13, chip=True):
    """Cửu điệp triện: F and S drawn as continuous folded strokes on an 8-unit grid inside a frame."""
    u = 22; o = 40
    P = lambda pts: 'M' + ' L'.join(f'{o+x*u:.1f} {o+y*u:.1f}' for x, y in pts)
    lines = [
        # F: stem + folded top arm + folded middle arm
        [(0.5, 7.6), (0.5, 0.5), (3.5, 0.5), (3.5, 1.5), (1.5, 1.5), (1.5, 2.5), (3.5, 2.5)],
        [(0.5, 4.0), (3.0, 4.0), (3.0, 5.0), (1.5, 5.0), (1.5, 6.5)],
        # S: squared meander with an inner fold in each bowl
        [(7.5, 1.6), (7.5, 0.5), (4.5, 0.5), (4.5, 4.0), (7.5, 4.0), (7.5, 7.5), (4.5, 7.5), (4.5, 6.4)],
        [(5.5, 2.9), (5.5, 1.5), (6.5, 1.5), (6.5, 2.9)],
        [(6.5, 5.0), (6.5, 6.5), (5.5, 6.5), (5.5, 5.0)],
    ]
    d = ' '.join(P(l) for l in lines)
    frame = 'M26 26 H230 V230 H26 Z'
    body = (f'<path fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="square" stroke-linejoin="miter" d="{d}"/>'
            f'<path fill="none" stroke="{color}" stroke-width="14" stroke-linejoin="miter" d="{frame}"/>')
    if chip:  # hand-pressed seal: a worn notch in the frame
        body += '<path fill="none" stroke="{0}" stroke-width="0" d=""/>'.format(color)
    return body

def seal_small(color):
    # 16–32 px: frame + bold squared F and S only
    return (f'<path fill="none" stroke="{color}" stroke-width="30" stroke-linejoin="miter" d="M31 31 H225 V225 H31 Z"/>'
            f'<path fill="none" stroke="{color}" stroke-width="26" stroke-linecap="square" stroke-linejoin="miter" '
            f'd="M84 182 V80 H112 M84 130 H108 M178 80 H148 V130 H178 V180 H146"/>')

# ---------------- B. Guilloche lệch nhịp ----------------
def guilloche(color, sw=1.7, flaw=True):
    cx = cy = 128
    out = []
    rings = [(84, 22, 9, 14), (42, 11, 7, 10)]  # (R, A, lobes, curves)
    flaw_a = (math.radians(-80), math.radians(-40))  # upper-right sector (SVG y down)
    for R, A, k, n in rings:
        for i in range(n):
            ph = 2 * math.pi * i / n
            segs, cur, prev_in = [], [], None
            for s in range(0, 1441):
                t = 2 * math.pi * s / 1440
                a = (t + math.pi) % (2 * math.pi) - math.pi
                inside = flaw and flaw_a[0] <= a <= flaw_a[1] and R > 60
                r = R + A * math.sin(k * t + ph) + (9 if inside else 0)
                tt = t + (math.radians(4) if inside else 0)
                p = (cx + r * math.cos(tt), cy + r * math.sin(tt))
                if prev_in is not None and inside != prev_in:
                    segs.append(cur); cur = []
                cur.append(p); prev_in = inside
            segs.append(cur)
            for sg in segs:
                if len(sg) > 1:
                    out.append('M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in sg))
    body = f'<path fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round" d="{" ".join(out)}"/>'
    return body

def guilloche_small(color):
    cx = cy = 128; pts = []
    for s in range(0, 721):
        t = 2 * math.pi * s / 720
        a = (t + math.pi) % (2 * math.pi) - math.pi
        inside = math.radians(-80) <= a <= math.radians(-40)
        r = 100 + 8 * math.cos(9 * t) + (12 if inside else 0)
        pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'
    return f'<path fill="{color}" fill-rule="evenodd" d="{d} M128 92 A36 36 0 1 0 128.01 92Z"/>'

# ---------------- C. Ảnh ẩn: F appears only through a half-period stripe shift ----------------
def _f_path():
    gs, cm = TEK
    bp = BoundsPen(gs); gs[cm[ord('F')]].draw(bp); b = bp.bounds
    size = 300; k = size / 1000
    w = (b[2] - b[0]) * k; h = (b[3] - b[1]) * k
    return text(TEK, 'F', 128 - w / 2 - b[0] * k + 4, 128 + h / 2, size)[0]

def latent(color, uid, period=18):
    fd = _f_path()
    circle = 'M128 16 A112 112 0 1 0 128.01 16Z'
    th = period / 2
    def stripes(offset):
        return ' '.join(f'M0 {y:.1f}h256v{th}h-256Z' for y in [i * period + offset for i in range(-1, 256 // period + 2)])
    defs = (f'<clipPath id="o{uid}"><path clip-rule="evenodd" d="{circle} {fd}"/></clipPath>'
            f'<clipPath id="i{uid}"><path d="{fd}"/></clipPath>')
    body = (f'<path clip-path="url(#o{uid})" fill="{color}" d="{stripes(0)}"/>'
            f'<path clip-path="url(#i{uid})" fill="{color}" d="{stripes(th)}"/>')
    return body, defs

def latent_small(color):
    return f'<path fill="{color}" fill-rule="evenodd" d="M128 16 A112 112 0 1 0 128.01 16Z {_f_path()}"/>'

def word(color, x=300, base=170, size=132):
    d, end = text(BVP, 'FinShield', x, base, size, track=-0.025)
    return f'<path fill="{color}" d="{d}"/>', end

def tile(body, bg): return f'<rect width="256" height="256" rx="56" fill="{bg}"/><g transform="translate(28 28) scale(.78125)">{body}</g>'

concepts = {
    'a': (lambda c, u: (seal(c), ''), seal_small),
    'b': (lambda c, u: (guilloche(c), ''), guilloche_small),
    'c': (lambda c, u: latent(c, u), latent_small),
}
for key, (big, small) in concepts.items():
    b, d = big(INK, key + 'k'); save(f'{key}-symbol.svg', svg(256, 256, b, d))
    save(f'{key}-small.svg', svg(256, 256, small(INK)))
    b, d = big(LIME, key + 'l'); save(f'{key}-color-dark.svg', svg(256, 256, tile(b, INK), d))
    b, d = big(UV, key + 'u'); save(f'{key}-color-light.svg', svg(256, 256, b, d))
    wd, end = word(BONE); b, d = big(LIME, key + 'L')
    W = int(end + 24); save(f'{key}-lockup-dark.svg', svg(W, 256, f'<rect width="{W}" height="256" fill="{INK}"/>' + b + wd, d))
    wd, end = word(INK); b, d = big(UV, key + 'U')
    save(f'{key}-lockup-light.svg', svg(W, 256, b + wd, d))
    wd, end = word(INK); b, d = big(INK, key + 'K')
    save(f'{key}-lockup.svg', svg(W, 256, b + wd, d))
print('ok')
