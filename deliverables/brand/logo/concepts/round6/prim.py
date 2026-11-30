"""Cell DSL: each cell token
  ##  square        ..  empty
  tN  right triangle with the right angle at corner N (1 TL,2 TR,3 BR,4 BL)
  qN  quarter disc centred at corner N (bulges toward the opposite corner)
  hN  half disc, flat side on edge N (1 top,2 right,3 bottom,4 left)
  oo  inscribed disc
Uppercase first letter (e.g. T1, Q3, H2, OO, ==) = accent tone; '==' accent square."""
C={1:(0,0),2:(1,0),3:(1,1),4:(0,1)}
def cell(tok, x, y, u):
    P=lambda px,py:(x+px*u, y+py*u)
    k=tok[0].lower(); n=tok[1]
    if tok in ('##','=='): pts=[P(0,0),P(1,0),P(1,1),P(0,1)]; return 'M'+' L'.join(f'{a:.2f} {b:.2f}' for a,b in pts)+'Z'
    if k=='t':
        n=int(n); ra=C[n]; others=[C[(n%4)+1], C[((n-2)%4)+1]]
        pts=[P(*ra),P(*others[0]),P(*others[1])]
        return 'M'+' L'.join(f'{a:.2f} {b:.2f}' for a,b in pts)+'Z'
    if k=='q':
        n=int(n); cx,cy=P(*C[n]); a=C[(n%4)+1]; b=C[((n-2)%4)+1]
        ax,ay=P(*a); bx,by=P(*b)
        # arc from a to b around centre, radius u; sweep chosen so it bulges to the opposite corner
        sweep=1 if n in (1,3) else 1
        return f'M{cx:.2f} {cy:.2f} L{ax:.2f} {ay:.2f} A{u:.2f} {u:.2f} 0 0 {sweep} {bx:.2f} {by:.2f}Z'
    if k=='h':
        n=int(n); r=u/2
        edges={1:((0,0),(1,0)),2:((1,0),(1,1)),3:((1,1),(0,1)),4:((0,1),(0,0))}
        (ax,ay),(bx,by)=P(*edges[n][0]),P(*edges[n][1])
        return f'M{ax:.2f} {ay:.2f} A{r:.2f} {r:.2f} 0 0 1 {bx:.2f} {by:.2f}Z'
    if k=='o':
        cx,cy=P(.5,.5); r=u/2
        return f'M{cx-r:.2f} {cy:.2f} A{r:.2f} {r:.2f} 0 1 0 {cx+r:.2f} {cy:.2f} A{r:.2f} {r:.2f} 0 1 0 {cx-r:.2f} {cy:.2f}Z'
    return ''
def compose(rows, main='#0B1F3A', acc='#16C2A3', box=256, pad=28, gap=0):
    toks=[r.split() for r in rows]; w=max(map(len,toks)); h=len(toks)
    u=(box-2*pad)/max(w,h); ox=(box-w*u)/2; oy=(box-h*u)/2
    M,A=[],[]
    for r,row in enumerate(toks):
        for c,t in enumerate(row):
            if t=='..': continue
            d=cell(t, ox+c*u+gap/2, oy+r*u+gap/2, u-gap)
            (A if (t[0].isupper() or t=='==') else M).append(d)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {box} {box}"><path fill="{main}" d="{" ".join(M)}"/>'
            + (f'<path fill="{acc}" d="{" ".join(A)}"/>' if A else '') + '</svg>\n')
