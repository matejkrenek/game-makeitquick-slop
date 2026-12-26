# Round shapes: distances to simple bodies, melted together, turned into a mesh
import numpy as np
from skimage.measure import marching_cubes
import bpy
from mathutils import Matrix, Euler
from math import radians
def T(x=0,y=0,z=0): return Matrix.Translation((x,y,z))
def R(x=0,y=0,z=0): return Euler((radians(x),radians(y),radians(z))).to_matrix().to_4x4()
def Z(k,b=None,c=None): return Matrix.Diagonal((k,b or k,c or k,1))
ln=lambda p:np.sqrt((p*p).sum(0))
V=lambda *c:np.array(c,np.float32).reshape(3,1,1,1)
def ball(c,r): return lambda p:ln(p-V(*c))-r
def egg(c,r):
    def f(p):
        q=p-V(*c); a=ln(q/V(*r)); return a*(a-1)/np.maximum(ln(q/V(*[i*i for i in r])),1e-4)
    return f
def cap(a,b,r,r2=None):
    def f(p):
        ba=V(*b)-V(*a); t=np.clip(((p-V(*a))*ba).sum(0)/(ba*ba).sum(),0,1); return ln(p-V(*a)-ba*t)-(r+((r if r2 is None else r2)-r)*t)
    return f
def path(pts,r,k=.0):
    rs=r if isinstance(r,(list,tuple)) else [r]*len(pts); return U(*[cap(pts[i],pts[i+1],rs[i],rs[i+1]) for i in range(len(pts)-1)],k=k)
def rbox(c,h,r):
    def f(p):
        q=abs(p-V(*c))-V(*[i-r for i in h]); return ln(np.maximum(q,0))+np.minimum(q.max(0),0)-r
    return f
def tor(c,R_,r,ax=2):
    def f(p):
        q=p-V(*c); o=[i for i in range(3) if i!=ax]; a=np.sqrt(q[o[0]]**2+q[o[1]]**2)-R_; return np.sqrt(a*a+q[ax]**2)-r
    return f
def cyl(c,r,h,ax=1,e=.15):
    def f(p):
        q=p-V(*c); o=[i for i in range(3) if i!=ax]; a=np.sqrt(q[o[0]]**2+q[o[1]]**2)-r+e; b=abs(q[ax])-h+e; return np.minimum(np.maximum(a,b),0)+np.sqrt(np.maximum(a,0)**2+np.maximum(b,0)**2)-e
    return f
def half(n,d):                                                        # everything where p·n < d
    return lambda p:(p*V(*n)).sum(0)/np.linalg.norm(n)-d
def smin(a,b,k):
    if not k: return np.minimum(a,b)
    h=np.maximum(k-abs(a-b),0)/k; return np.minimum(a,b)-h*h*k/4
def U(*f,k=.6):
    def g(p):
        d=f[0](p)
        for i in f[1:]: d=smin(d,i(p),k)
        return d
    return g
def cut(a,*b,k=.3):
    def g(p):
        d=a(p)
        for i in b: d=-smin(-d,i(p),k)
        return d
    return g
def both(*f,k=.3):
    def g(p):
        d=f[0](p)
        for i in f[1:]: d=-smin(-d,-i(p),k)
        return d
    return g
def shell(f,t): return lambda p:abs(f(p))-t
def at(f,m):                                                          # the body moved by a matrix
    i=np.array(m.inverted(),np.float32)
    return lambda p:f(np.einsum('ij,jabc->iabc',i[:3,:3],p)+i[:3,3].reshape(3,1,1,1))
def mesh(f,m,lo=(-11,-11,-11),hi=(11,11,11),s=.14):
    ax=[np.arange(a,b+s,s,dtype=np.float32) for a,b in zip(lo,hi)]; p=np.stack(np.meshgrid(*ax,indexing='ij')); d=f(p)
    v,t,_,_=marching_cubes(d,0,spacing=(s,)*3); v+=np.array(lo); return ('M',v,t[:,::-1],m,None)
