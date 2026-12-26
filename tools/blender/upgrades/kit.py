# Flat shapes for the pictures of the upgrades: y up, a field from -11 to 11, all of it shapely. render.py gives them depth
import math, numpy as np
from math import sin, cos, pi, radians
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity as A
Q=24
def rnd(g,r): return g.buffer(-r,quad_segs=Q).buffer(2*r,quad_segs=Q).buffer(-r,quad_segs=Q) if r else g
def out(g,r): return g.buffer(-r,quad_segs=Q).buffer(r,quad_segs=Q)      # only the outer corners round
def rect(x,y,w,h,r=0): return out(box(x-w/2,y-h/2,x+w/2,y+h/2),r)
def circ(x,y,r): return Point(x,y).buffer(r,quad_segs=40)
def ell(x,y,a,b,rot=0): return A.rotate(A.scale(circ(x,y,1),a,b),rot)
def poly(*p,r=0): return rnd(Polygon(p),r)
def line(*p,w=2): return LineString(p).buffer(w/2,quad_segs=Q)
def bar(*p,w=2): return LineString(p).buffer(w/2,cap_style='flat',join_style='mitre')
def arcp(x,y,r,a,b,n=60): return [(x+r*cos(radians(t)),y+r*sin(radians(t))) for t in np.linspace(a,b,n)]
def arc(x,y,r,a,b,w=2,flat=True): return LineString(arcp(x,y,r,a,b)).buffer(w/2,cap_style='flat' if flat else 'round',quad_segs=Q)
def ring(x,y,r,w): return circ(x,y,r+w/2)-circ(x,y,r-w/2)
def star(x,y,n,R,r,rot=90): return Polygon([(x+(r if i%2 else R)*cos(radians(rot+i*180/n)),y+(r if i%2 else R)*sin(radians(rot+i*180/n))) for i in range(n*2)])
def smooth(*p,n=14):                                                    # closed curve through the points; a point (x,y,1) stays sharp
    segs=[];N=len(p);res=[]
    def tan(i):
        if len(p[i])>2: return None
        a,b=p[i-1],p[(i+1)%N]; return ((b[0]-a[0])/2,(b[1]-a[1])/2)
    for i in range(N):
        a,b=p[i],p[(i+1)%N];ta,tb=tan(i),tan((i+1)%N);d=(b[0]-a[0],b[1]-a[1])
        ta=ta or d; tb=tb or d
        for t in np.linspace(0,1,n,endpoint=False):
            h=(2*t**3-3*t*t+1,t**3-2*t*t+t,-2*t**3+3*t*t,t**3-t*t)
            res.append(tuple(h[0]*a[k]+h[1]*ta[k]+h[2]*b[k]+h[3]*tb[k] for k in(0,1)))
    return Polygon(res).buffer(0)
def heart(x,y,s): 
    t=np.linspace(0,2*pi,160,endpoint=False)
    return Polygon([(x+s*16*sin(a)**3/17,y+s*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)+2.5)/17) for a in t]).buffer(0)
def move(g,x,y,k=1,rot=0): return A.translate(A.rotate(A.scale(g,k,k,origin=(0,0)),rot,origin=(0,0)),x,y)
def cross(x,y,s,w): return rect(x,y,s,w)|rect(x,y,w,s)
def arrowhead(x,y,s,rot): return move(Polygon([(s,0),(-s*.6,s),(-s*.6,-s)]),x,y,1,rot)
def dollar(x,y,k,w=2.3):
    pts=arcp(0,2.3,2.6,35,270,40)+arcp(0,-2.300,2.300,90,-145,40)
    return move(LineString(pts).buffer(w/2,quad_segs=Q)|rect(0,0,1.7,12.4,.3),x,y,k)
import json, os
from shapely import from_wkt
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'outlines.json')) as f: OUTLINES={k:from_wkt(v) for k,v in json.load(f).items()}   # the skull of the logo, 1 large, and numbers in its letters
SKULL=OUTLINES['skull']
def skull(x,y,s): return move(SKULL,x,y,s)
