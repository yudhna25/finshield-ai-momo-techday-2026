"""FinShield logo masters — "Nếp lật" (Team Lead edit, 30/11/2026).
Symbol: two pieces on a 3x3 grid touching at one vertex. Wordmark: Manrope Bold (OFL), outlined.
Run: python build_logo.py   (writes SVG masters next to this file and prints TSX path data)."""
import os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

HERE = os.path.dirname(os.path.abspath(__file__))
PIECE_A = [(0,0),(2,0),(3,1),(2,1),(2,2),(1,1)]   # top bar (parallelogram) + folded flap
PIECE_B = [(0,1),(1,1),(1,3),(0,2)]               # stem block + tail
def sym_path(u, ox=0.0, oy=0.0):
    P = lambda pts: 'M' + ' L'.join(f'{ox+x*u:g} {oy+y*u:g}' for x, y in pts) + 'Z'
    return P(PIECE_A) + ' ' + P(PIECE_B)

f = TTFont(os.path.join(HERE, 'Manrope-OFL-variable.ttf'))
f = instancer.instantiateVariableFont(f, {'wght': 700})
gs, cm = f.getGlyphSet(), f.getBestCmap(); upm = f['head'].unitsPerEm; CAP = f['OS/2'].sCapHeight
def word_path(x, base, cap_px, track=-0.03):
    size = cap_px / (CAP / upm); k = size / upm; d = []
    for ch in 'FinShield':
        pen = SVGPathPen(gs, ntos=lambda v: ('%.2f' % v).rstrip('0').rstrip('.')); gs[cm[ord(ch)]].draw(TransformPen(pen, (k, 0, 0, -k, x, base)))
        d.append(pen.getCommands()); x += gs[cm[ord(ch)]].width * k + track * size
    return ' '.join(d), x
def word_bounds(d_x, base, cap_px):
    size = cap_px / (CAP / upm); k = size / upm; bp = BoundsPen(gs); x = d_x
    xmax = x
    for ch in 'FinShield':
        b = BoundsPen(gs); gs[cm[ord(ch)]].draw(b)
        if b.bounds: xmax = max(xmax, x + b.bounds[2] * k)
        x += gs[cm[ord(ch)]].width * k - 0.03 * size
    return xmax

def svg(w, h, body, title='FinShield'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}" width="{w:g}" height="{h:g}"><title>{title}</title>{body}</svg>\n'
def save(n, s): open(os.path.join(HERE, n), 'w', encoding='utf-8').write(s)

# 1) symbol master: tight 3x3 grid, u = 80 -> 240 x 240
save('finshield-symbol.svg', svg(240, 240, f'<path fill="#000000" d="{sym_path(80)}"/>'))
# 2) horizontal lockup: symbol height 150 (u=50), cap height 96, gap 0.36 * symbol height, cap centred on symbol
U = 50; SH = 3 * U; CAPPX = 96; GAP = round(0.36 * SH)
base = SH / 2 + CAPPX / 2
wd, _ = word_path(SH + GAP, base, CAPPX)
W = word_bounds(SH + GAP, base, CAPPX)
save('finshield-horizontal.svg', svg(round(W + 1), SH, f'<path fill="#000000" d="{sym_path(U)} {wd}"/>'))
# 3) stacked lockup: symbol centred above wordmark
CAP2 = 64; wW = word_bounds(0, 0, CAP2); SW = 180; u2 = SW / 3; gap2 = 44
Wt = max(SW, wW); sx = (Wt - SW) / 2
wd2, _ = word_path((Wt - wW) / 2, SW + gap2 + CAP2, CAP2)
save('finshield-stacked.svg', svg(round(Wt + 1), SW + gap2 + CAP2 + 2, f'<path fill="#000000" d="{sym_path(u2, sx)} {wd2}"/>'))

# TSX data (viewBox units = font px), printed for BrandLogo.tsx
print('SYMBOL_24', sym_path(8))           # 24x24 symbol for small UI
print('LOCKUP_VIEWBOX', f'0 0 {round(W + 1)} {SH}')
print('LOCKUP_PATH', f'{sym_path(U)} {wd}')
