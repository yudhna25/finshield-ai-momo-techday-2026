"""Build marks from a cell grid: '#' full, '.' empty, a/b/c/d = 45° half-cells
a: TL-TR-BL  b: TL-TR-BR  c: TR-BR-BL  d: TL-BR-BL."""
import sys
HALF = {'a': [(0,0),(1,0),(0,1)], 'b': [(0,0),(1,0),(1,1)], 'c': [(1,0),(1,1),(0,1)], 'd': [(0,0),(1,1),(0,1)]}
def cells(rows, u, ox, oy):
    out = []
    for r, row in enumerate(rows):
        for c, ch in enumerate(row):
            if ch == '#': pts = [(0,0),(1,0),(1,1),(0,1)]
            elif ch in HALF: pts = HALF[ch]
            else: continue
            out.append('M' + ' L'.join(f'{ox+(c+x)*u:.2f} {oy+(r+y)*u:.2f}' for x, y in pts) + 'Z')
    return ' '.join(out)
def mark_svg(rows, color='#0a0a0b', box=256, pad=28):
    w, h = max(len(r) for r in rows), len(rows)
    u = (box - 2*pad) / max(w, h); ox = (box - w*u)/2; oy = (box - h*u)/2
    # crispEdges avoids hairline seams between adjacent cells
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {box} {box}"><title>FinShield</title><path fill="{color}" shape-rendering="geometricPrecision" d="{cells(rows,u,ox,oy)}"/></svg>\n'
