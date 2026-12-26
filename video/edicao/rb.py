def c(px,py,z=1.0): return ((140+px*1.706)/610, py*1.706/280, z)
C=c(82,82); W0=[('whoosh',0)]; BO=[('boom',0)]; D=[('ding',.4)]
def trav(a,b): return (a,b,max(3.6,(b-a)/.8),[],'ok',C,C,W0)
