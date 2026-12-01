"""Shield-F in 2–3 pieces with a Framer-like top/bottom split, keeping the left/right of Khe xiên & Sống khiên."""
from two_part import P, clip, DEEP, ACC, TINT, INK
g, gv = 0.07, 0.10
yl = lambda x, off=0.0: 1.75 - 0.25 * x + off      # slot top line, continued across the stem
TOP = [(0,0),(4,0),(4,0.75),(0,1.75)]              # full-width top arm (shield top)
STEM = [(0,yl(0,gv)),(2-g,yl(2-g,gv)),(2-g,4-g),(0,2)]
ARM = [(2+g,1.85),(4,1.35),(4,2),(3.3,2.7),(2+g,2.7)]
def khe3(): return [(P(TOP),'acc'),(P(STEM),'deep'),(P(ARM),'acc')]
def khe2():
    low=[(0,yl(0,gv)),(2,yl(2,gv)),(2,1.85),(4,1.35),(4,2),(3.3,2.7),(2,2.7),(2,4),(0,2)]
    return [(P(TOP),'acc'),(P(low),'deep')]
def song3(crease=0.09):
    y0 = yl(0,gv); y2 = yl(2,gv)
    lit = [(0,y0),(2,y2),(2,1.85),(4,1.35),(4,2),(3.3,2.7),(2,2.7),(2,4)]
    # shadow: lower-left facet of the stem, pulled off the ridge (0,y0)->(2,4) by a crease
    x0, y0_, x1, y1 = 0, y0, 2, 4
    a, b = (y1 - y0_), -(x1 - x0)          # normal pointing to the lower-left side
    n = (a*a + b*b) ** 0.5
    c = -(a*x0 + b*y0_) - crease * n
    shadow = clip([(0,y0),(2,y2),(2,4),(0,2)], -a, -b, -c)
    return [(P(TOP),'acc'),(P(lit),'tint'),(P(shadow),'deep')]
VARIANTS = {'khe-3-manh': khe3(), 'khe-2-manh': khe2(), 'song-3-manh': song3()}
