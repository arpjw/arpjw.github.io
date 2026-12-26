import math
def summarize(rows):
    count,weight,err,bias=0,0.0,0.0,0.0
    for p,y,w in rows:
        if not all(math.isfinite(v) for v in (p,y,w)) or not 0<=p<=1 or y not in (0,1) or w<0:
            raise ValueError("invalid row")
        count+=1;weight+=w;err+=w*(p-y)**2;bias+=w*(p-y)
    return dict(count=count,weight=weight,brier=err/weight if weight else None,bias=bias/weight if weight else None)
