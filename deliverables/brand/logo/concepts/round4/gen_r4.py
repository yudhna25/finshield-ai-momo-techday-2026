"""Round 4 — angular, minimal F marks (Framer-like brief). Run: python gen_r4.py <fonts-dir>
A Cờ F · B F khiên gấp · C F cắt ghép; 3 palettes; wordmark Manrope 600 outlined."""
import math, os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

OUT = os.path.dirname(os.path.abspath(__file__))
PALETTES = {  # name: (deep, accent on dark, accent on light — contrast on white)
    'muc-ngoc': ('#0B1F3A', '#16C2A3', '#0E9C84'),   # (deep, accent on dark, accent on light)
    'reu-bacha': ('#0F3D2E', '#9FE8B8', '#2E9E63'),
    'cham-tim': ('#1E1A4D', '#8C7BFF', '#6C58F0'),
}

def P(pts): return 'M' + ' L'.join(f'{x:.2f} {y:.2f}' for x, y in pts) + 'Z'

# ---- A. Cờ F: pole + two swallowtail pennants (45° notches); lower pennant = the "red flag" ----
A_MAIN = [P([(54, 32), (82, 32), (82, 224), (54, 224)]),
          P([(92, 32), (206, 32), (170, 68), (206, 104), (92, 104)])]
A_ACC = [P([(92, 120), (176, 120), (150, 146), (176, 172), (92, 172)])]

# ---- B. F khiên gấp: top band + stem whose foot turns to the shield point + short arm, 45° cuts ----
B_MAIN = [P([(44, 36), (212, 36), (172, 76), (44, 76)]),
          P([(44, 88), (92, 88), (92, 196), (68, 220), (44, 196)])]
B_ACC = [P([(104, 88), (164, 88), (128, 124), (104, 124)])]

# ---- C. F cắt ghép: solid F, one 30° slice, upper piece slid along the cut ----
F_POLY = [(66, 36), (202, 36), (202, 78), (110, 78), (110, 114), (178, 114), (178, 152), (110, 152), (110, 222), (66, 222)]

def clip_half(poly, a, b, c):
    """Sutherland–Hodgman against the half-plane a*x + b*y + c >= 0."""
    out = []
    for i in range(len(poly)):
        p, q = poly[i], poly[(i + 1) % len(poly)]
        fp, fq = a * p[0] + b * p[1] + c, a * q[0] + b * q[1] + c
        if fp >= 0: out.append(p)
        if (fp >= 0) != (fq >= 0):
            t = fp / (fp - fq); out.append((p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])))
    return out

s30, c30 = math.sin(math.radians(30)), math.cos(math.radians(30))
a_, b_ = s30, c30; c_ = -(a_ * 128 + b_ * 150)  # cut line through (128,150), rising 30° to the right
lower = clip_half(F_POLY, a_, b_, c_)
upper = clip_half(F_POLY, -a_, -b_, -c_)
slide, gap = 10, 3
dx, dy = slide * c30 - gap * s30, -slide * s30 - gap * c30
C_MAIN = [P(lower)]
C_ACC = [P([(x + dx, y + dy) for x, y in upper])]

MARKS = {'a': (A_MAIN, A_ACC), 'b': (B_MAIN, B_ACC), 'c': (C_MAIN, C_ACC)}

def svg(w, h, body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><title>FinShield</title>{body}</svg>\n'
def mark(main, acc, c_main, c_acc):
    return ''.join(f'<path fill="{c_main}" d="{d}"/>' for d in main) + ''.join(f'<path fill="{c_acc}" d="{d}"/>' for d in acc)
def save(n, s): open(os.path.join(OUT, n), 'w', encoding='utf-8').write(s)

def main(fonts_dir):
    mf = TTFont(os.path.join(fonts_dir, 'Manrope-600.ttf')); upm = mf['head'].unitsPerEm
    gs, cm = mf.getGlyphSet(), mf.getBestCmap(); cap_units = mf['OS/2'].sCapHeight

    def word(color, x=292, base=172, cap=112):
        size = cap / (cap_units / upm); k = size / upm; d = []
        for ch in 'FinShield':
            g = cm[ord(ch)]; pen = SVGPathPen(gs)
            gs[g].draw(TransformPen(pen, (k, 0, 0, -k, x, base))); d.append(pen.getCommands())
            x += gs[g].width * k - 0.02 * size
        return f'<path fill="{color}" d="{" ".join(d)}"/>', x

    for key, (m, a) in MARKS.items():
        save(f'{key}-symbol.svg', svg(256, 256, mark(m, a, '#0a0a0b', '#0a0a0b')))
        for pn, (deep, acc, acc_light) in PALETTES.items():
            save(f'{key}-{pn}-icon.svg', svg(256, 256, f'<rect width="256" height="256" rx="58" fill="{deep}"/>'
                                               f'<g transform="translate(36 36) scale(.71875)">{mark(m, a, "#ffffff", acc)}</g>'))
            wd, end = word('#ffffff'); W = int(end + 28)
            save(f'{key}-{pn}-lockup-dark.svg', svg(W, 256, f'<rect width="{W}" height="256" fill="{deep}"/>' + mark(m, a, '#ffffff', acc) + wd))
            wd, _ = word(deep)
            save(f'{key}-{pn}-lockup-light.svg', svg(W, 256, mark(m, a, deep, acc_light) + wd))
    print('ok')

if __name__ == '__main__':
    main(sys.argv[1])
